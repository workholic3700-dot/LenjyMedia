
const express = require("express");
const pool = require("../config/db");
const requireCustomer = require("../middleware/requireCustomer");
const requireAdmin = require("../middleware/adminAuth");

const {
  generateOrderId,
  createSelcomOrder,
  verifySelcomPayment,
} = require("../services/selcomService");

const router = express.Router();

// CUSTOMER: Create or resume a Selcom checkout
router.post("/", requireCustomer, async (req, res) => {
  let lockClient = null;
  let lockAcquired = false;

  let customerId;
  let movieId;

  try {
    customerId = Number(req.session.customerId);
    movieId = Number(req.body.movie_id);

    if (!Number.isInteger(movieId) || movieId <= 0) {
      return res.status(400).json({
        success: false,
        message: "A valid movie ID is required.",
      });
    }

    if (!Number.isInteger(customerId) || customerId <= 0) {
      return res.status(401).json({
        success: false,
        message: "Customer authentication is required.",
      });
    }

    // Acquire a PostgreSQL advisory lock for this customer/movie.
    // Simultaneous requests for the same movie must wait.
    lockClient = await pool.connect();

    await lockClient.query(
      "SELECT pg_advisory_lock($1::integer, $2::integer)",
      [customerId, movieId]
    );

    lockAcquired = true;

    // Find the published premium movie.
    const movieResult = await lockClient.query(
      `SELECT id, title, price
       FROM movies
       WHERE id = $1
         AND status = 'published'
         AND access_type = 'premium'`,
      [movieId]
    );

    if (movieResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Premium movie not found.",
      });
    }

    const movie = movieResult.rows[0];

    // Find the customer.
    const customerResult = await lockClient.query(
      `SELECT id, full_name, email, phone, country
       FROM customers
       WHERE id = $1`,
      [customerId]
    );

    if (customerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Customer account not found.",
      });
    }

    const customer = customerResult.rows[0];

    // Check whether the customer already purchased this movie.
    const existingPurchase = await lockClient.query(
      `SELECT id
       FROM payments
       WHERE customer_id = $1
         AND movie_id = $2
         AND status = 'verified'
       LIMIT 1`,
      [customerId, movieId]
    );

    if (existingPurchase.rows.length > 0) {
      return res.status(409).json({
        success: false,
        message: "You already have access to this movie.",
      });
    }

    // Check for an existing pending payment.
    const existingPending = await lockClient.query(
      `SELECT *
       FROM payments
       WHERE customer_id = $1
         AND movie_id = $2
         AND status = 'pending'
       ORDER BY created_at DESC
       LIMIT 1`,
      [customerId, movieId]
    );

    let payment;

    if (existingPending.rows.length > 0) {
      payment = existingPending.rows[0];

      // Old manual payments cannot be resumed through Selcom.
      if (!payment.selcom_order_id) {
        return res.status(409).json({
          success: false,
          message:
            "You have an older pending payment. Please contact support or have an administrator review it.",
          payment_id: payment.id,
        });
      }

      // Reuse an existing checkout link.
      if (payment.checkout_url) {
        return res.json({
          success: true,
          mode: "live",
          message: "Your existing checkout is ready.",
          payment_id: payment.id,
          order_id: payment.selcom_order_id,
          checkout_url: payment.checkout_url,
        });
      }
    } else {
      // Movie prices are currently stored in TZS.
      const amount = Number(movie.price);

      if (!Number.isFinite(amount) || amount <= 0) {
        return res.status(400).json({
          success: false,
          message: "This movie has an invalid price.",
        });
      }

      // Create a new pending payment.
      const insertResult = await lockClient.query(
        `INSERT INTO payments (
          customer_id,
          movie_id,
          amount,
          currency,
          payment_method,
          status
        )
        VALUES ($1, $2, $3, 'TZS', 'Selcom', 'pending')
        RETURNING *`,
        [customerId, movieId, amount]
      );

      payment = insertResult.rows[0];

      // Generate and save the Selcom order ID.
      const orderId = generateOrderId(payment.id);

      const updateResult = await lockClient.query(
        `UPDATE payments
         SET selcom_order_id = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
         RETURNING *`,
        [orderId, payment.id]
      );

      payment = updateResult.rows[0];
    }

    // Create or resume the Selcom checkout.
    // The advisory lock remains held during this operation.
    const checkout = await createSelcomOrder(
      payment,
      customer,
      movie
    );

    // Save the checkout URL and gateway response.
    await lockClient.query(
      `UPDATE payments
       SET checkout_url = $1,
           gateway_response = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3`,
      [
        checkout.checkout_url,
        JSON.stringify(
          checkout.response || {
            mode: checkout.mode,
            message: checkout.message,
          }
        ),
        payment.id,
      ]
    );

    return res.status(201).json({
      success: true,
      mode: checkout.mode,
      message: checkout.message || "Selcom checkout created.",
      payment_id: payment.id,
      order_id: checkout.order_id,
      checkout_url: checkout.checkout_url,
    });
  } catch (error) {
    console.error("Create Selcom checkout error:", error);

    return res.status(502).json({
      success: false,
      message:
        "Could not create the payment checkout. Your payment record remains pending and can be retried.",
    });
  } finally {
    // Always release the advisory lock and database connection.
    if (lockClient) {
      if (lockAcquired) {
        try {
          await lockClient.query(
            "SELECT pg_advisory_unlock($1::integer, $2::integer)",
            [customerId, movieId]
          );
        } catch (unlockError) {
          console.error(
            "Payment lock release error:",
            unlockError
          );
        }
      }

      lockClient.release();
    }
  }
});

// SELCOM: Payment notification callback
// This endpoint is public so Selcom can reach it.
// The callback body alone is NEVER trusted as proof of payment.
router.post("/selcom/callback", async (req, res) => {
  try {
    const callback = req.body || {};
    const orderId = String(callback.order_id || "").trim();

    if (!orderId) {
      return res.status(400).json({
        success: false,
        message: "Order ID is required.",
      });
    }

    const paymentResult = await pool.query(
      `SELECT *
       FROM payments
       WHERE selcom_order_id = $1
       LIMIT 1`,
      [orderId]
    );

    if (paymentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Payment order not found.",
      });
    }

    const payment = paymentResult.rows[0];

    // Idempotency: repeated callbacks cannot grant access again.
    if (payment.status === "verified") {
      return res.json({
        success: true,
        message: "Payment was already verified.",
      });
    }

    if (payment.status !== "pending") {
      return res.json({
        success: true,
        message: "Payment is no longer pending.",
      });
    }

    // Independently ask Selcom for the authoritative order status.
    const verification = await verifySelcomPayment(
      callback,
      payment
    );

    if (!verification.verified) {
      const status = String(
        verification.payment_status || ""
      ).toUpperCase();

      const finalFailureStatuses = [
        "CANCELLED",
        "USERCANCELLED",
        "REJECTED",
        "FAILED",
      ];

      if (finalFailureStatuses.includes(status)) {
        await pool.query(
          `UPDATE payments
           SET status = 'failed',
               gateway_response = $1,
               updated_at = CURRENT_TIMESTAMP
           WHERE id = $2
             AND status = 'pending'`,
          [
            JSON.stringify({
              callback,
              selcom_status: verification,
            }),
            payment.id,
          ]
        );
      }

      return res.json({
        success: true,
        message: "Payment has not been confirmed as completed.",
        payment_status: status || "UNKNOWN",
      });
    }

    // Verify and update in a database transaction.
    const client = await pool.connect();

    try {
      await client.query("BEGIN");

      const updateResult = await client.query(
        `UPDATE payments
         SET status = 'verified',
             verified_at = CURRENT_TIMESTAMP,
             selcom_transaction_id = $1,
             selcom_reference = $2,
             gateway_response = $3,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $4
           AND status = 'pending'
         RETURNING id`,
        [
          verification.transaction_id,
          verification.reference,
          JSON.stringify({
            callback,
            selcom_verification: verification,
          }),
          payment.id,
        ]
      );

      await client.query("COMMIT");

      return res.json({
        success: true,
        message:
          updateResult.rows.length > 0
            ? "Payment verified successfully."
            : "Payment was already processed.",
      });
    } catch (databaseError) {
      await client.query("ROLLBACK");
      throw databaseError;
    } finally {
      client.release();
    }
  } catch (error) {
    console.error(
      "Selcom callback verification error:",
      error
    );

    return res.status(500).json({
      success: false,
      message: "Payment notification could not be verified.",
    });
  }
});

// CUSTOMER: View their payment history
router.get("/my", requireCustomer, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         p.id,
         p.movie_id,
         m.title AS movie_title,
         p.amount,
         p.currency,
         p.payment_method,
         p.transaction_reference,
         p.selcom_order_id,
         p.selcom_reference,
         p.selcom_transaction_id,
         p.checkout_url,
         p.status,
         p.created_at,
         p.verified_at
       FROM payments p
       JOIN movies m ON m.id = p.movie_id
       WHERE p.customer_id = $1
       ORDER BY p.created_at DESC`,
      [req.session.customerId]
    );

    res.json({
      success: true,
      payments: result.rows,
    });
  } catch (error) {
    console.error("Customer payment history error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch payment history.",
    });
  }
});

// ADMIN: View all payments
router.get("/admin/all", requireAdmin, async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT
         p.*,
         c.full_name AS customer_name,
         c.email AS customer_email,
         m.title AS movie_title
       FROM payments p
       JOIN customers c ON c.id = p.customer_id
       JOIN movies m ON m.id = p.movie_id
       ORDER BY
         CASE WHEN p.status = 'pending' THEN 0 ELSE 1 END,
         p.created_at DESC`
    );

    res.json({
      success: true,
      payments: result.rows,
    });
  } catch (error) {
    console.error("Admin payment list error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to fetch payments.",
    });
  }
});

// ADMIN: Manual verification override
router.patch("/admin/:id/verify", requireAdmin, async (req, res) => {
  try {
    const paymentId = Number(req.params.id);

    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID.",
      });
    }

    const result = await pool.query(
      `UPDATE payments
       SET status = 'verified',
           verified_at = CURRENT_TIMESTAMP,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
         AND status = 'pending'
       RETURNING *`,
      [paymentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Pending payment not found.",
      });
    }

    res.json({
      success: true,
      message: "Payment manually verified by administrator.",
      payment: result.rows[0],
    });
  } catch (error) {
    console.error("Verify payment error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to verify payment.",
    });
  }
});

// ADMIN: Mark a payment as failed
router.patch("/admin/:id/fail", requireAdmin, async (req, res) => {
  try {
    const paymentId = Number(req.params.id);

    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID.",
      });
    }

    const result = await pool.query(
      `UPDATE payments
       SET status = 'failed',
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $1
         AND status = 'pending'
       RETURNING *`,
      [paymentId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Pending payment not found.",
      });
    }

    res.json({
      success: true,
      message: "Payment marked as failed.",
      payment: result.rows[0],
    });
  } catch (error) {
    console.error("Mark payment failed error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to update payment.",
    });
  }
});

module.exports = router;
