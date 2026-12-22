
require("dotenv").config();

const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const session = require("express-session");
const pgSession = require("connect-pg-simple")(session);
const path = require("path");

const pool = require("./config/db");

// Routes
const movieRoutes = require("./routes/movies");
const customerAuthRoutes = require("./routes/customerAuth");
const adminAuthRoutes = require("./routes/adminAuth");
const categoryRoutes = require("./routes/categories");
const videoRoutes = require("./routes/videos");
const paymentRoutes = require("./routes/payments");
const adminDashboardRoutes = require("./routes/adminDashboard");
const adminCustomerRoutes = require("./routes/adminCustomers");

// Initialize Express
const app = express();

// Security and middleware
app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    credentials: true,
  })
);

// Preserve the original request body for Settlo webhook verification.
app.use(
  "/api/payments/settlo/webhook",
  express.raw({ type: "application/json" })
);

// Parse JSON for all other API routes.
app.use(express.json());

// Serve movie posters
app.use(
  "/uploads/posters",
  express.static(path.join(__dirname, "uploads/posters"))
);

// Session configuration
app.use(
  session({
    name: "lenjymedia.sid",
    store: new pgSession({
      pool,
      createTableIfMissing: true,
    }),
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: false,
      sameSite: "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    },
  })
);

// Health check
app.get("/", (req, res) => {
  res.json({
    success: true,
    message: "LenjyMedia backend is running!",
  });
});

app.get("/api/health", (req, res) => {
  res.json({
    success: true,
    message: "API is working correctly!",
  });
});

// Database test
app.get("/api/db-test", async (req, res) => {
  try {
    const result = await pool.query("SELECT NOW()");

    res.json({
      success: true,
      message: "LenjyMedia database connected successfully!",
      time: result.rows[0].now,
    });
  } catch (error) {
    console.error("Database error:", error);

    res.status(500).json({
      success: false,
      message: "Database connection failed.",
    });
  }
});

// Authentication routes
app.use("/api/customer-auth", customerAuthRoutes);
app.use("/api/admin-auth", adminAuthRoutes);

// Main routes
app.use("/api/movies", movieRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/videos", videoRoutes);
app.use("/api/payments", paymentRoutes);

// Admin routes
app.use("/api/admin/dashboard", adminDashboardRoutes);
app.use("/api/admin/customers", adminCustomerRoutes);

// Start server
const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`LenjyMedia server running on port ${PORT}`);
});
