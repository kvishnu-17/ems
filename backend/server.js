"use strict";

require("dotenv").config();

const crypto = require("node:crypto");
const path = require("node:path");
const { createApp, hashPassword } = require("./app");
const { openDatabase } = require("./database");

async function start() {
  const isProduction = process.env.NODE_ENV === "production";
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const sessionSecret = process.env.SESSION_SECRET;
  const databasePath = process.env.DB_PATH || path.join(__dirname, "..", "database", "sap-people.sqlite");

  if (!username || !password) {
    throw new Error("Set ADMIN_USERNAME and ADMIN_PASSWORD before starting the application.");
  }
  if (isProduction && password.length < 12) {
    throw new Error("Use an ADMIN_PASSWORD with at least 12 characters in production.");
  }
  if (!sessionSecret || (isProduction && sessionSecret.length < 32)) {
    throw new Error("Set SESSION_SECRET to a random value of at least 32 characters.");
  }
  if (!username.trim() || username.trim().length > 80 || password.length > 1024) {
    throw new Error("ADMIN_USERNAME or ADMIN_PASSWORD exceeds the supported length.");
  }

  const db = openDatabase(databasePath);
  const passwordHash = await hashPassword(password);
  const now = new Date().toISOString();
  db.prepare(
    "INSERT INTO admin_users (username, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?) " +
    "ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, updated_at = excluded.updated_at"
  ).run(username.trim(), passwordHash, now, now);
  db.prepare("DELETE FROM web_sessions WHERE expires_at <= ?").run(Date.now());

  const dummyPasswordHash = await hashPassword(crypto.randomBytes(32).toString("hex"));
  const app = createApp({ db, sessionSecret, isProduction, dummyPasswordHash });
  const port = Number(process.env.PORT || 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("PORT must be a valid TCP port.");
  const server = app.listen(port, "0.0.0.0", () => {
    console.log("SAP PEOPLE is listening on port " + port + ".");
    console.log("SQLite database: " + databasePath);
  });

  function close() {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  }
  process.on("SIGTERM", close);
  process.on("SIGINT", close);
  return { server, db };
}

if (require.main === module) {
  start().catch((error) => {
    console.error("SAP PEOPLE failed to start:", error.message);
    process.exitCode = 1;
  });
}

module.exports = { start };
