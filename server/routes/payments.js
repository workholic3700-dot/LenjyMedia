
const express = require("express");
const crypto = require("crypto");
const axios = require("axios");

const pool = require("../config/db");
const requireCustomer = require("../middleware/requireCustomer");
const requireAdmin = require("../middleware/adminAuth");

const {
  verifySelcomPayment,
} = require("../services/selcomService");

const router = express.Router();

const SETTLO_BASE_URL = (
  process.env.SETTLO_BASE_URL || "https://api.settlopay.co.tz"
).replace(/\/+$/, "");

const SETTLO_VERSION = "2026-04-29";

const SUPPORTED_SETTLO_NETWORKS = new Set([
  "vodacom",
  "tigo",
  "airtel",
  "halotel",
]);

const FINAL_SETTLO_STATES = [
  "FAILED",
  "EXPIRED",
  "CANCELLED",
  "BLOCKED",
  "REFUNDED",
];

// --------------------------------------------------
// SETTLO HELPERS
// --------------------------------------------------

function getSettloHeaders(extraHeaders = {}) {
  const secretKey = process.env.SETTLO_SECRET_KEY;

  if (!secretKey) {
    throw new Error("SETTLO_SECRET_KEY is not configured.");
  }

  return {
    Authorization: `Bearer ${secretKey}`,
    "Settlo-Version": SETTLO_VERSION,
    "Content-Type": "application/json",
    ...extraHeaders,
  };
}

function normalizeTanzanianPhone(phone) {
  let value = String(phone || "").replace(/[\s-]/g, "");

  if (value.startsWith("0")) {
    value = `+255${value.substring(1)}`;
  } else if (value.startsWith("255")) {
    value = `+${value}`;
  }

  if (!/^\+255[67]\d{8}$/.test(value)) {
    return null;
  }

  return value;
}

function getMerchantReference(paymentId) {
  return `LENJYMEDIA-${paymentId}`;
}

async function createSettloPayment(payment, movie, network) {
  const phone = normalizeTanzanianPhone(payment.settlo_phone);

  if (!phone) {
    throw new Error("Invalid payment phone number.");
  }

  const amount = Number(payment.amount);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid payment amount.");
  }

  const merchantReference = getMerchantReference(payment.id);

  const methodData = { phone };

  if (network) {
    methodData.network = network;
  }

  const payload = {
    amount: {
      value: amount,
      currency: "TZS",
    },
    method: "mobile_money",
    method_data: methodData,
    merchant_reference: merchantReference,
    description: `LenjyMedia movie: ${movie.title}`,
  };

  const response = await axios.post(
    `${SETTLO_BASE_URL}/v1/payments`,
    payload,
    {
      headers: getSettloHeaders({
        "Idempotency-Key": `lenjymedia-payment-${payment.id}-attempt-1`,
      }),
      timeout: 15000,
    }
  );

  return response.data;
}

async function retrieveSettloPayment(settloPaymentId) {
  if (
    typeof settloPaymentId !== "string" ||
    !settloPaymentId.startsWith("pi_")
  ) {
    throw new Error("Invalid Settlo payment ID.");
  }

  const response = await axios.get(
    `${SETTLO_BASE_URL}/v1/payments/${encodeURIComponent(
      settloPaymentId
    )}`,
    {
      headers: getSettloHeaders(),
      timeout: 8000,
    }
  );

  return response.data;
}

function isMatchingSettloPayment(payment, providerPayment) {
  return Boolean(
    providerPayment &&
      providerPayment.id === payment.settlo_payment_id &&
      providerPayment.ref === payment.settlo_reference &&
      providerPayment.state === "SUCCEEDED" &&
      providerPayment.amount?.currency === "TZS" &&
      Number(providerPayment.amount?.value) === Number(payment.amount) &&
      providerPayment.merchant_reference ===
        getMerchantReference(payment.id) &&
      providerPayment.origin === "merchant_initiated"
  );
}

async function markSettloPaymentVerified(payment, providerPayment) {
  if (!isMatchingSettloPayment(payment, providerPayment)) {
    return false;
  }

  const result = await pool.query(
    `UPDATE payments
     SET status = 'verified',
         verified_at = CURRENT_TIMESTAMP,
         transaction_reference = $1,
         gateway_response = $2,
         updated_at = CURRENT_TIMESTAMP
     WHERE id = $3
       AND status = 'pending'
       AND payment_method = 'Settlo'
       AND settlo_payment_id = $4
       AND settlo_reference = $1
       AND amount = $5
       AND currency = 'TZS'
     RETURNING id`,
    [
      providerPayment.ref,
      JSON.stringify(providerPayment),
      payment.id,
      providerPayment.id,
      providerPayment.amount.value,
    ]
  );

  return result.rows.length > 0;
}

// --------------------------------------------------
// SETTLO WEBHOOK SIGNATURE
// --------------------------------------------------

function verifySettloWebhookSignature(req) {
  const secret = process.env.SETTLO_WEBHOOK_SECRET;

  if (!secret || !Buffer.isBuffer(req.body)) {
    return false;
  }

  const signatureHeader = req.headers["settlo-signature"];

  if (typeof signatureHeader !== "string") {
    return false;
  }

  const parts = {};

  for (const part of signatureHeader.split(",")) {
    const separator = part.indexOf("=");

    if (separator === -1) continue;

    const key = part.substring(0, separator).trim();
    const value = part.substring(separator + 1).trim();

    parts[key] = value;
  }

  const timestamp = Number(parts.t);
  const signature = parts.v1;

  if (
    !Number.isFinite(timestamp) ||
    !signature ||
    !/^[a-f0-9]{64}$/i.test(signature)
  ) {
    return false;
  }

  const currentTime = Date.now() / 1000;

  if (Math.abs(currentTime - timestamp) >= 300) {
    return false;
  }

  const expectedSignature = crypto
    .createHmac("sha256", secret)
    .update(`${parts.t}.`)
    .update(req.body)
    .digest("hex");

  const receivedBuffer = Buffer.from(signature, "hex");
  const expectedBuffer = Buffer.from(expectedSignature, "hex");

  if (receivedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(
    receivedBuffer,
    expectedBuffer
  );
}

// --------------------------------------------------
// CUSTOMER: CREATE OR RESUME SETTLO PAYMENT
// --------------------------------------------------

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

    lockClient = await pool.connect();

    await lockClient.query(
      "SELECT pg_advisory_lock($1::integer, $2::integer)",
      [customerId, movieId]
    );

    lockAcquired = true;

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

    const requestedPhone = normalizeTanzanianPhone(
      req.body.phone || customer.phone
    );

    const requestedNetwork = req.body.network ?? null;

    if (!requestedPhone) {
      return res.status(400).json({
        success: false,
        message:
          "Enter a valid Tanzanian mobile number, for example 0712345678.",
      });
    }

    if (
      requestedNetwork !== null &&
      (typeof requestedNetwork !== "string" ||
        !SUPPORTED_SETTLO_NETWORKS.has(requestedNetwork))
    ) {
      return res.status(400).json({
        success: false,
        message: "Select a supported mobile network.",
      });
    }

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

    const existingPending = await lockClient.query(
      `SELECT *
       FROM payments
       WHERE customer_id = $1
         AND movie_id = $2
         AND payment_method = 'Settlo'
         AND status = 'pending'
       ORDER BY created_at DESC
       LIMIT 1`,
      [customerId, movieId]
    );

    // --------------------------------------------------
    // CHECK AND RESUME EXISTING PAYMENT
    // --------------------------------------------------

    let payment = null;

    if (existingPending.rows.length > 0) {
      payment = existingPending.rows[0];

      // Check Settlo's latest status BEFORE deciding
      // whether the customer can start another payment.
      let providerPayment = null;

      if (payment.settlo_payment_id) {
        providerPayment = await retrieveSettloPayment(
          payment.settlo_payment_id
        );

        // Payment already succeeded.
        if (providerPayment.state === "SUCCEEDED") {
          const verified = await markSettloPaymentVerified(
            payment,
            providerPayment
          );

          if (verified) {
            return res.json({
              success: true,
              message: "Payment verified successfully.",
              payment_id: payment.id,
              status: "verified",
            });
          }

          return res.status(409).json({
            success: false,
            message:
              "Payment details did not match. Please contact support.",
          });
        }

        // Settlo confirms the old payment reached a final state.
        // Mark it failed so a new payment can be created.
        if (FINAL_SETTLO_STATES.includes(providerPayment.state)) {
          await lockClient.query(
            `UPDATE payments
             SET status = 'failed',
                 gateway_response = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
               AND status = 'pending'`,
            [JSON.stringify(providerPayment), payment.id]
          );

          payment = null;
        }
      }

      // The old payment is still pending, or it has no provider ID.
      if (payment) {
        const savedPhone = normalizeTanzanianPhone(
          payment.settlo_phone || customer.phone
        );

        const savedNetwork = payment.settlo_network ?? null;

        // Do not reuse a payment with a different phone number.
        if (!savedPhone || savedPhone !== requestedPhone) {
          return res.status(409).json({
            success: false,
            message:
              "A payment is already pending for another phone number. Resolve the existing payment before using another number.",
            payment_id: payment.id,
          });
        }

        // Do not reuse a payment with a different network.
        if (savedNetwork !== requestedNetwork) {
          return res.status(409).json({
            success: false,
            message:
              "A payment is already pending with a different network selection. Wait until the existing payment is completed or reaches a final status before selecting another network.",
            payment_id: payment.id,
            saved_network: savedNetwork,
          });
        }

        // Existing provider payment is still pending.
        // Reuse it instead of creating another payment.
        if (payment.settlo_payment_id && providerPayment) {
          return res.json({
            success: true,
            message:
              providerPayment.message ||
              "Your payment is still pending. Check your phone and approve the request if it has arrived.",
            payment_id: payment.id,
            settlo_payment_id: payment.settlo_payment_id,
            reference: payment.settlo_reference,
            payment_status: providerPayment.state,
            next_action: providerPayment.next_action || null,
          });
        }

        // Existing payment has no provider ID.
        // Only update its phone if the phone was previously missing.
        if (!payment.settlo_phone) {
          await lockClient.query(
            `UPDATE payments
             SET settlo_phone = $1,
                 updated_at = CURRENT_TIMESTAMP
             WHERE id = $2
               AND status = 'pending'`,
            [savedPhone, payment.id]
          );

          payment.settlo_phone = savedPhone;
        }
      }
    }

    // --------------------------------------------------
    // CREATE A NEW PAYMENT
    // --------------------------------------------------

    if (!payment) {
      const amount = Number(movie.price);

      if (!Number.isFinite(amount) || amount < 500) {
        return res.status(400).json({
          success: false,
          message:
            "This movie's price is below the TZS 500 minimum for mobile-money payments.",
        });
      }

      const insertResult = await lockClient.query(
        `INSERT INTO payments (
          customer_id,
          movie_id,
          amount,
          currency,
          payment_method,
          status,
          settlo_phone,
          settlo_network
        )
        VALUES ($1, $2, $3, 'TZS', 'Settlo', 'pending', $4, $5)
        RETURNING *`,
        [
          customerId,
          movieId,
          amount,
          requestedPhone,
          requestedNetwork,
        ]
      );

      payment = insertResult.rows[0];
    }

    // --------------------------------------------------
    // SEND PAYMENT REQUEST TO SETTLO
    // --------------------------------------------------

    const settloPayment = await createSettloPayment(
      payment,
      movie,
      payment.settlo_network
    );

    if (
      !settloPayment.id ||
      !settloPayment.ref ||
      !settloPayment.state ||
      settloPayment.merchant_reference !==
        getMerchantReference(payment.id) ||
      Number(settloPayment.amount?.value) !== Number(payment.amount) ||
      settloPayment.amount?.currency !== "TZS"
    ) {
      throw new Error("Settlo returned an invalid payment response.");
    }

    const updateResult = await lockClient.query(
      `UPDATE payments
       SET settlo_payment_id = $1,
           settlo_reference = $2,
           gateway_response = $3,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $4
         AND status = 'pending'
       RETURNING id`,
      [
        settloPayment.id,
        settloPayment.ref,
        JSON.stringify(settloPayment),
        payment.id,
      ]
    );

    if (updateResult.rows.length === 0) {
      throw new Error("Could not save the Settlo payment.");
    }

    return res.status(201).json({
      success: true,
      message:
        settloPayment.message ||
        "Payment request created. Check your phone for a payment prompt.",
      payment_id: payment.id,
      settlo_payment_id: settloPayment.id,
      reference: settloPayment.ref,
      payment_status: settloPayment.state,
      next_action: settloPayment.next_action || null,
    });
  } catch (error) {
    console.error(
      "Create Settlo payment error:",
      error.response?.data || error.message
    );

    return res.status(502).json({
      success: false,
      message:
        "Could not create or retrieve the payment. Check the payment status before attempting another payment.",
    });
  } finally {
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

// --------------------------------------------------
// CUSTOMER: CHECK SETTLO PAYMENT STATUS
// --------------------------------------------------

router.get("/:id/status", requireCustomer, async (req, res) => {
  try {
    const paymentId = Number(req.params.id);
    const customerId = Number(req.session.customerId);

    if (!Number.isInteger(paymentId) || paymentId <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid payment ID.",
      });
    }

    const result = await pool.query(
      `SELECT *
       FROM payments
       WHERE id = $1
         AND customer_id = $2
         AND payment_method = 'Settlo'
       LIMIT 1`,
      [paymentId, customerId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Payment not found.",
      });
    }

    const payment = result.rows[0];

    if (payment.status === "verified") {
      return res.json({
        success: true,
        payment_status: "SUCCEEDED",
        status: "verified",
      });
    }

    if (payment.status === "failed") {
      return res.json({
        success: true,
        payment_status: "FAILED",
        status: "failed",
      });
    }

    if (!payment.settlo_payment_id) {
      return res.json({
        success: true,
        payment_status: "PENDING",
        status: payment.status,
      });
    }

    const providerPayment = await retrieveSettloPayment(
      payment.settlo_payment_id
    );

    if (providerPayment.state === "SUCCEEDED") {
      const verified = await markSettloPaymentVerified(
        payment,
        providerPayment
      );

      if (!verified) {
        return res.status(409).json({
          success: false,
          message:
            "Payment verification failed because the payment details did not match.",
        });
      }
    }

    if (FINAL_SETTLO_STATES.includes(providerPayment.state)) {
      await pool.query(
        `UPDATE payments
         SET status = 'failed',
             gateway_response = $1,
             updated_at = CURRENT_TIMESTAMP
         WHERE id = $2
           AND status = 'pending'`,
        [JSON.stringify(providerPayment), payment.id]
      );
    }

    return res.json({
      success: true,
      payment_status: providerPayment.state,
      status:
        providerPayment.state === "SUCCEEDED"
          ? "verified"
          : FINAL_SETTLO_STATES.includes(providerPayment.state)
            ? "failed"
            : "pending",
      message: providerPayment.message || null,
    });
  } catch (error) {
    console.error(
      "Settlo payment status error:",
      error.response?.data || error.message
    );

    return res.status(502).json({
      success: false,
      message: "Could not retrieve payment status.",
    });
  }
});

// --------------------------------------------------
// SETTLO: SECURE WEBHOOK
// --------------------------------------------------

router.post("/settlo/webhook", async (req, res) => {
  const client = await pool.connect();

  let transactionStarted = false;

  try {
    if (!verifySettloWebhookSignature(req)) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook signature.",
      });
    }

    let event;

    try {
      event = JSON.parse(req.body.toString("utf8"));
    } catch (parseError) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook JSON.",
      });
    }

    const eventId = String(
      req.headers["settlo-event-id"] || ""
    ).trim();

    if (!eventId || eventId.length > 150 || !event.type) {
      return res.status(400).json({
        success: false,
        message: "Invalid webhook event.",
      });
    }

    await client.query("BEGIN");
    transactionStarted = true;

    const eventInsert = await client.query(
      `INSERT INTO settlo_webhook_events (
        event_id,
        event_type,
        api_version
      )
      VALUES ($1, $2, $3)
      ON CONFLICT (event_id) DO NOTHING
      RETURNING event_id`,
      [
        eventId,
        event.type,
        event.api_version || null,
      ]
    );

    if (eventInsert.rows.length === 0) {
      await client.query("COMMIT");
      transactionStarted = false;

      return res.json({
        success: true,
        message: "Duplicate event already received.",
      });
    }

    if (event.type !== "payment_intent.succeeded") {
      await client.query(
        `UPDATE settlo_webhook_events
         SET processed_at = CURRENT_TIMESTAMP
         WHERE event_id = $1`,
        [eventId]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.json({
        success: true,
        message: "Event received.",
      });
    }

    const data = event.data || {};

    if (
      !data.id ||
      !data.ref ||
      data.state !== "SUCCEEDED" ||
      data.origin !== "merchant_initiated"
    ) {
      throw new Error("Invalid successful payment event.");
    }

    const paymentResult = await client.query(
      `SELECT *
       FROM payments
       WHERE settlo_payment_id = $1
         AND payment_method = 'Settlo'
       LIMIT 1`,
      [data.id]
    );

    if (paymentResult.rows.length === 0) {
      throw new Error("Matching LenjyMedia payment not found.");
    }

    const payment = paymentResult.rows[0];

    if (
      payment.status !== "pending" ||
      payment.settlo_reference !== data.ref ||
      data.merchant_reference !== getMerchantReference(payment.id) ||
      data.currency !== "TZS" ||
      Number(data.amount) !== Number(payment.amount)
    ) {
      throw new Error("Webhook payment details do not match.");
    }

    const providerPayment = await retrieveSettloPayment(data.id);

    if (!isMatchingSettloPayment(payment, providerPayment)) {
      throw new Error(
        "Settlo's current payment status or details do not match."
      );
    }

    const updateResult = await client.query(
      `UPDATE payments
       SET status = 'verified',
           verified_at = CURRENT_TIMESTAMP,
           transaction_reference = $1,
           gateway_response = $2,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $3
         AND status = 'pending'
         AND payment_method = 'Settlo'
         AND settlo_payment_id = $4
         AND settlo_reference = $1
         AND amount = $5
         AND currency = 'TZS'
       RETURNING id`,
      [
        providerPayment.ref,
        JSON.stringify({
          webhook_event: event,
          verified_payment: providerPayment,
        }),
        payment.id,
        providerPayment.id,
        providerPayment.amount.value,
      ]
    );

    if (updateResult.rows.length === 0) {
      throw new Error("Payment could not be marked as verified.");
    }

    await client.query(
      `UPDATE settlo_webhook_events
       SET processed_at = CURRENT_TIMESTAMP
       WHERE event_id = $1`,
      [eventId]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.json({
      success: true,
      message: "Settlo payment verified successfully.",
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error(
      "Settlo webhook error:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      success: false,
      message: "Webhook processing failed.",
    });
  } finally {
    client.release();
  }
});

// --------------------------------------------------
// SELCOM: LEGACY PAYMENT CALLBACK
// --------------------------------------------------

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

// --------------------------------------------------
// CUSTOMER: PAYMENT HISTORY
// --------------------------------------------------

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
         p.settlo_payment_id,
         p.settlo_reference,
         p.settlo_phone,
         p.settlo_network,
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

    return res.json({
      success: true,
      payments: result.rows,
    });
  } catch (error) {
    console.error("Customer payment history error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch payment history.",
    });
  }
});

// --------------------------------------------------
// ADMIN: VIEW ALL PAYMENTS
// --------------------------------------------------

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

    return res.json({
      success: true,
      payments: result.rows,
    });
  } catch (error) {
    console.error("Admin payment list error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch payments.",
    });
  }
});

// --------------------------------------------------
// ADMIN: MANUAL VERIFICATION DISABLED
// --------------------------------------------------

router.patch(
  "/admin/:id/verify",
  requireAdmin,
  async (req, res) => {
    return res.status(403).json({
      success: false,
      message:
        "Manual payment verification is disabled. Payments must be verified by the payment provider.",
    });
  }
);

// --------------------------------------------------
// ADMIN: MARK A PAYMENT AS FAILED
// --------------------------------------------------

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

    return res.json({
      success: true,
      message: "Payment marked as failed.",
      payment: result.rows[0],
    });
  } catch (error) {
    console.error("Mark payment failed error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update payment.",
    });
  }
});

module.exports = router;
