"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const authSource = fs.readFileSync(path.join(__dirname, "auth.js"), "utf8");

function createAuth(fetch) {
  const window = {
    fetch,
    location: { pathname: "/login.html", search: "", replace() {} }
  };
  vm.runInNewContext(authSource, {
    window,
    URLSearchParams,
    Headers,
    document: { getElementById() { return null; } }
  });
  return window.PeopleAuth;
}

function response(status, contentType, body) {
  return {
    status,
    ok: status >= 200 && status < 300,
    headers: new Headers({ "Content-Type": contentType }),
    text: async () => body
  };
}

test("login reports a non-JSON CSRF denial as an API/hosting error", async () => {
  const auth = createAuth(async (url) => {
    assert.equal(url, "/api/auth/csrf");
    return response(403, "text/plain", "Forbidden.");
  });

  await assert.rejects(
    auth.api("/api/auth/login", { method: "POST", body: { username: "admin", password: "secret" } }),
    /HTTP 403 with a non-JSON response.*Express application/
  );
});

test("public demo reports a non-JSON Forbidden response without parsing it as JSON", async () => {
  const auth = createAuth(async (url) => {
    assert.equal(url, "/api/demo/dashboard");
    return response(403, "text/plain", "Forbidden.");
  });

  await assert.rejects(
    auth.api("/api/demo/dashboard"),
    /HTTP 403 with a non-JSON response.*verify \/api\/health/
  );
});
