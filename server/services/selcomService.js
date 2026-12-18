
const crypto = require("crypto");
const axios = require("axios");

function generateOrderId(paymentId) {
  return `LM${paymentId}${Date.now()}`;
}

function hasAnySelcomConfig() {
  return Boolean(
    process.env.SELCOM_BASE_URL ||
    process.env.SELCOM_API_KEY ||
    process.env.SELCOM_API_SECRET ||
    process.env.SELCOM_VENDOR_ID
  );
}

function isSelcomConfigured() {
  return Boolean(
    process.env.SELCOM_BASE_URL &&
    process.env.SELCOM_API_KEY &&
    process.env.SELCOM_API_SECRET &&
    process.env.SELCOM_VENDOR_ID
  );
}

function validateCurrency(currency) {
  const normalized = String(currency || "").toUpperCase();

  // LenjyMedia currently uses Tanzanian Shillings.
  if (normalized !== "TZS") {
    throw new Error(
      "Unsupported payment currency. LenjyMedia currently accepts TZS only."
    );
  }

  return normalized;
}

function encodeUrl(url) {
  if (!url) return undefined;

  return Buffer.from(url, "utf8").toString("base64");
}

function decodeUrl(encodedUrl) {
  if (!encodedUrl) return null;

  return Buffer.from(encodedUrl, "base64").toString("utf8");
}

function generateDigest(payload, timestamp, apiSecret) {
  const fields = Object.keys(payload);

  const signedString = [
    `timestamp=${timestamp}`,
    ...fields.map((field) => `${field}=${payload[field]}`),
  ].join("&");

  return crypto
    .createHmac("sha256", apiSecret)
    .update(signedString)
    .digest("base64");
}

function getSelcomHeaders(payload, timestamp) {
  const digest = generateDigest(
    payload,
    timestamp,
    process.env.SELCOM_API_SECRET
  );

  const apiKey = Buffer.from(
    process.env.SELCOM_API_KEY,
    "utf8"
  ).toString("base64");

  return {
    Accept: "application/json",
    "Content-Type": "application/json",
    Authorization: `SELCOM ${apiKey}`,
    "Digest-Method": "HS256",
    Digest: digest,
    Timestamp: timestamp,
    "Signed-Fields": Object.keys(payload).join(","),
  };
}

function getSelcomBaseUrl() {
  return process.env.SELCOM_BASE_URL.replace(/\/+$/, "");
}

async function createSelcomOrder(payment, customer, movie) {
  if (!isSelcomConfigured()) {
    if (
      process.env.NODE_ENV === "production" ||
      hasAnySelcomConfig()
    ) {
      throw new Error(
        "Selcom configuration is incomplete. Check your environment variables."
      );
    }

    return {
      mode: "development",
      order_id: payment.selcom_order_id,
      checkout_url: null,
      message:
        "Development mode: Selcom credentials are not configured.",
    };
  }

  const amount = Number(payment.amount);
  const currency = validateCurrency(payment.currency);

  if (!Number.isFinite(amount) || amount <= 0) {
    throw new Error("Invalid payment amount.");
  }

  if (!customer.email || !customer.full_name || !customer.phone) {
    throw new Error("Customer payment details are incomplete.");
  }

  const payload = {
    vendor: process.env.SELCOM_VENDOR_ID,
    order_id: payment.selcom_order_id,
    buyer_email: customer.email,
    buyer_name: customer.full_name,
    buyer_phone: customer.phone,
    amount,
    currency,
  };

  const redirectUrl = encodeUrl(process.env.SELCOM_REDIRECT_URL);
  const cancelUrl = encodeUrl(process.env.SELCOM_CANCEL_URL);
  const webhookUrl = encodeUrl(process.env.SELCOM_WEBHOOK_URL);

  if (redirectUrl) payload.redirect_url = redirectUrl;
  if (cancelUrl) payload.cancel_url = cancelUrl;
  if (webhookUrl) payload.webhook = webhookUrl;

  payload.buyer_remarks = `Payment for ${movie.title}`;
  payload.merchant_remarks = "LenjyMedia movie purchase";
  payload.no_of_items = 1;

  const timestamp = new Date().toISOString();

  const response = await axios.post(
    `${getSelcomBaseUrl()}/v1/checkout/create-order-minimal`,
    payload,
    {
      headers: getSelcomHeaders(payload, timestamp),
      timeout: 20000,
    }
  );

  const data = response.data;

  if (
    data.result !== "SUCCESS" ||
    !data.data?.[0]?.payment_gateway_url
  ) {
    throw new Error(
      data.message || "Selcom did not return a valid checkout URL."
    );
  }

  const checkoutUrl = decodeUrl(
    data.data[0].payment_gateway_url
  );

  if (!checkoutUrl || !/^https:\/\//i.test(checkoutUrl)) {
    throw new Error("Selcom returned an invalid checkout URL.");
  }

  return {
    mode: "live",
    order_id: payment.selcom_order_id,
    checkout_url: checkoutUrl,
    response: data,
  };
}

async function getSelcomOrderStatus(orderId) {
  if (!isSelcomConfigured()) {
    throw new Error("Selcom is not configured.");
  }

  if (!orderId || typeof orderId !== "string") {
    throw new Error("A valid Selcom order ID is required.");
  }

  const payload = {
    order_id: orderId,
  };

  const timestamp = new Date().toISOString();

  const response = await axios.get(
    `${getSelcomBaseUrl()}/v1/checkout/order-status`,
    {
      params: payload,
      headers: getSelcomHeaders(payload, timestamp),
      timeout: 20000,
    }
  );

  const data = response.data;

  if (data.result !== "SUCCESS" || !data.data?.[0]) {
    throw new Error(
      data.message || "Could not retrieve Selcom order status."
    );
  }

  return data.data[0];
}

async function verifySelcomPayment(callback, expectedPayment) {
  if (!callback || !expectedPayment) {
    throw new Error("Payment verification details are missing.");
  }

  const callbackOrderId = String(callback.order_id || "");
  const expectedOrderId = String(
    expectedPayment.selcom_order_id || ""
  );

  if (
    !callbackOrderId ||
    !expectedOrderId ||
    callbackOrderId !== expectedOrderId
  ) {
    throw new Error("Callback order ID does not match the payment.");
  }

  // Verify that this payment was created in TZS.
  const expectedCurrency = validateCurrency(
    expectedPayment.currency
  );

  // Ask Selcom for the authoritative order status.
  const selcomOrder = await getSelcomOrderStatus(expectedOrderId);

  if (String(selcomOrder.order_id) !== expectedOrderId) {
    throw new Error("Selcom returned a different order ID.");
  }

  // If Selcom supplies a currency field, compare it.
  // Its documented order-status response does not list this field.
  if (selcomOrder.currency) {
    const receivedCurrency = String(
      selcomOrder.currency
    ).toUpperCase();

    if (receivedCurrency !== expectedCurrency) {
      throw new Error(
        "Selcom payment currency does not match the expected currency."
      );
    }
  }

  const paymentStatus = String(
    selcomOrder.payment_status || ""
  ).toUpperCase();

  if (paymentStatus !== "COMPLETED") {
    return {
      verified: false,
      payment_status: paymentStatus,
    };
  }

  const expectedAmount = Math.round(
    Number(expectedPayment.amount) * 100
  );

  const receivedAmount = Math.round(
    Number(selcomOrder.amount) * 100
  );

  if (
    !Number.isFinite(expectedAmount) ||
    !Number.isFinite(receivedAmount) ||
    expectedAmount !== receivedAmount
  ) {
    throw new Error(
      "Selcom payment amount does not match the order."
    );
  }

  return {
    verified: true,
    order_id: selcomOrder.order_id,
    transaction_id: selcomOrder.transid || null,
    reference: selcomOrder.reference || null,
    amount: selcomOrder.amount,
    currency: expectedCurrency,
    payment_status: paymentStatus,
    channel: selcomOrder.channel || null,
  };
}

module.exports = {
  generateOrderId,
  isSelcomConfigured,
  createSelcomOrder,
  getSelcomOrderStatus,
  verifySelcomPayment,
};
