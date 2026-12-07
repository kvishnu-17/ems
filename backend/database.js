"use strict";

const fs = require("node:fs");
const path = require("node:path");
const { DatabaseSync } = require("node:sqlite");

function openDatabase(databasePath) {
  if (databasePath !== ":memory:") {
    fs.mkdirSync(path.dirname(databasePath), { recursive: true });
  }

  const db = new DatabaseSync(databasePath);
  db.exec("PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000;");
  if (databasePath !== ":memory:") db.exec("PRAGMA journal_mode = WAL;");
  const schema = fs.readFileSync(path.join(__dirname, "..", "database", "schema.sql"), "utf8");
  db.exec(schema);
  return db;
}

function createSessionStore(session, db) {
  const Store = session.Store;

  class SqliteSessionStore extends Store {
    get(sessionId, callback) {
      try {
        const row = db.prepare(
          "SELECT session_data, expires_at FROM web_sessions WHERE session_id = ?"
        ).get(sessionId);
        if (!row) return callback(null, null);
        if (row.expires_at <= Date.now()) {
          db.prepare("DELETE FROM web_sessions WHERE session_id = ?").run(sessionId);
          return callback(null, null);
        }
        return callback(null, JSON.parse(row.session_data));
      } catch (error) {
        return callback(error);
      }
    }

    set(sessionId, value, callback) {
      try {
        const expiresAt = value.cookie && value.cookie.expires
          ? new Date(value.cookie.expires).getTime()
          : Date.now() + 8 * 60 * 60 * 1000;
        db.prepare(
          "INSERT INTO web_sessions (session_id, session_data, expires_at) VALUES (?, ?, ?) " +
          "ON CONFLICT(session_id) DO UPDATE SET session_data = excluded.session_data, expires_at = excluded.expires_at"
        ).run(sessionId, JSON.stringify(value), expiresAt);
        if (callback) callback(null);
      } catch (error) {
        if (callback) callback(error);
      }
    }

    touch(sessionId, value, callback) {
      try {
        const expiresAt = value.cookie && value.cookie.expires
          ? new Date(value.cookie.expires).getTime()
          : Date.now() + 8 * 60 * 60 * 1000;
        db.prepare("UPDATE web_sessions SET session_data = ?, expires_at = ? WHERE session_id = ?")
          .run(JSON.stringify(value), expiresAt, sessionId);
        if (callback) callback(null);
      } catch (error) {
        if (callback) callback(error);
      }
    }

    destroy(sessionId, callback) {
      try {
        db.prepare("DELETE FROM web_sessions WHERE session_id = ?").run(sessionId);
        if (callback) callback(null);
      } catch (error) {
        if (callback) callback(error);
      }
    }
  }

  return new SqliteSessionStore();
}

module.exports = { openDatabase, createSessionStore };
