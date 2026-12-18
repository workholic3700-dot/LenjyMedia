
require("dotenv").config();

const bcrypt = require("bcrypt");
const pool = require("./config/db");

async function createAdmin() {
  try {
    const fullName = "LenjyMedia Administrator";
    const email = "admin@lenjymedia.com";
    const password = "AdminPass123!";

    const existing = await pool.query(
      "SELECT id FROM admins WHERE email = $1",
      [email]
    );

    if (existing.rows.length > 0) {
      console.log("Admin account already exists.");
      return;
    }

    const passwordHash = await bcrypt.hash(password, 12);

    await pool.query(
      `INSERT INTO admins
       (full_name, email, password_hash, role)
       VALUES ($1, $2, $3, $4)`,
      [fullName, email, passwordHash, "admin"]
    );

    console.log("Admin account created successfully.");
    console.log("Email:", email);
    console.log("Password:", password);
    console.log("Change this password before production use.");
  } catch (error) {
    console.error("Admin creation error:", error);
  } finally {
    await pool.end();
  }
}

createAdmin();
