"use strict";

const assert = require("node:assert/strict");
const { after, before, test } = require("node:test");
const { createApp, hashPassword } = require("./app");
const { openDatabase } = require("./database");

let db;
let server;
let baseUrl;
let adminCookie;
let csrfToken;

async function jsonRequest(path, options) {
  const response = await fetch(baseUrl + path, options);
  const body = response.status === 204 ? null : await response.json();
  return { response, body };
}

function cookieFrom(response) {
  const cookie = response.headers.get("set-cookie");
  assert.ok(cookie, "response should set the session cookie");
  return cookie.split(";")[0];
}

async function getCsrf(cookie) {
  const response = await fetch(baseUrl + "/api/auth/csrf", {
    headers: cookie ? { Cookie: cookie } : {}
  });
  assert.equal(response.status, 200);
  const body = await response.json();
  return { cookie: cookieFrom(response), token: body.token, response };
}

async function adminRequest(path, options) {
  options = options || {};
  const headers = new Headers(options.headers || {});
  headers.set("Cookie", adminCookie);
  if (options.method && options.method !== "GET") headers.set("X-CSRF-Token", csrfToken);
  return jsonRequest(path, { ...options, headers });
}

before(async () => {
  db = openDatabase(":memory:");
  const now = new Date().toISOString();
  const passwordHash = await hashPassword("test-password-for-admin");
  db.prepare("INSERT INTO admin_users (username, password_hash, created_at, updated_at) VALUES (?, ?, ?, ?)")
    .run("test-admin", passwordHash, now, now);
  server = createApp({ db, sessionSecret: "a-test-session-secret-with-more-than-thirty-two-characters", isProduction: false })
    .listen(0, "127.0.0.1");
  await new Promise((resolve) => server.once("listening", resolve));
  baseUrl = "http://127.0.0.1:" + server.address().port;
});

after(async () => {
  if (server) await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  if (db) db.close();
});

test("health endpoint returns the backend connection contract", async () => {
  const health = await jsonRequest("/api/health");
  assert.equal(health.response.status, 200);
  assert.deepEqual(health.body, {
    status: "ok",
    message: "SAP PEOPLE API is running"
  });
});

test("public demo is read-only and administrator APIs reject unauthenticated callers", async () => {
  const dashboardPage = await fetch(baseUrl + "/dashboard.html");
  assert.equal(dashboardPage.status, 200);
  assert.match(dashboardPage.headers.get("content-type"), /text\/html/i);

  const dashboard = await jsonRequest("/api/demo/dashboard");
  assert.equal(dashboard.response.status, 200);
  assert.ok(dashboard.body.totalEmployees > 0);

  const demo = await jsonRequest("/api/demo/employees");
  assert.equal(demo.response.status, 200);
  assert.ok(demo.body.employees.length > 0);
  assert.equal(Object.prototype.hasOwnProperty.call(demo.body.employees[0], "salary"), false);

  const departments = await jsonRequest("/api/demo/departments");
  assert.equal(departments.response.status, 200);
  assert.ok(departments.body.departments.length > 0);

  const publicWrites = [
    ["POST", "/api/demo/employees"],
    ["PUT", "/api/demo/employees/EMP-1042"],
    ["PATCH", "/api/demo/employees/EMP-1042"],
    ["DELETE", "/api/demo/employees/EMP-1042"],
    ["POST", "/api/demo/departments"],
    ["PUT", "/api/demo/departments/D-ENG"],
    ["PATCH", "/api/demo/departments/D-ENG"],
    ["DELETE", "/api/demo/departments/D-ENG"]
  ];
  for (const [method, path] of publicWrites) {
    const write = await jsonRequest(path, { method });
    assert.equal(write.response.status, 405, method + " " + path + " must be rejected");
    assert.equal(write.response.headers.get("content-type").includes("application/json"), true);
    assert.ok(write.body.error);
  }

  const fakeRole = await jsonRequest("/api/admin/employees", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ role: "admin" })
  });
  assert.equal(fakeRole.response.status, 401);
  const unauthenticatedRead = await jsonRequest("/api/admin/employees");
  assert.equal(unauthenticatedRead.response.status, 401);
});

test("session authentication, CSRF, employee and department CRUD enforce server rules", async () => {
  const initial = await getCsrf("");
  const cookieHeader = initial.cookie;
  assert.match(initial.response.headers.get("set-cookie"), /HttpOnly/i);
  assert.match(initial.response.headers.get("set-cookie"), /SameSite=Strict/i);

  const invalid = await jsonRequest("/api/auth/login", {
    method: "POST",
    headers: { Cookie: cookieHeader, "Content-Type": "application/json", "X-CSRF-Token": initial.token },
    body: JSON.stringify({ username: "test-admin", password: "wrong-password" })
  });
  assert.equal(invalid.response.status, 401);

  const login = await jsonRequest("/api/auth/login", {
    method: "POST",
    headers: { Cookie: cookieHeader, "Content-Type": "application/json", "X-CSRF-Token": initial.token },
    body: JSON.stringify({ username: "test-admin", password: "test-password-for-admin" })
  });
  assert.equal(login.response.status, 200);
  adminCookie = cookieFrom(login.response);
  const csrf = await getCsrf(adminCookie);
  adminCookie = csrf.cookie;
  csrfToken = csrf.token;

  const csrfMissing = await jsonRequest("/api/admin/departments", {
    method: "POST",
    headers: { Cookie: adminCookie, "Content-Type": "application/json" },
    body: JSON.stringify({ departmentId: "D-OPS", departmentName: "Operations", managerName: "Taylor Reed" })
  });
  assert.equal(csrfMissing.response.status, 403);
  assert.match(csrfMissing.response.headers.get("content-type"), /application\/json/i);
  assert.ok(csrfMissing.body.error);

  const department = await adminRequest("/api/admin/departments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      departmentId: "D-OPS",
      departmentName: "Operations",
      managerName: "Taylor Reed",
      description: "Operations and support"
    })
  });
  assert.equal(department.response.status, 201);
  assert.equal(department.body.department.employeeCount, 0);

  const employeeInput = {
    employeeId: "EMP-2001",
    employeeName: "Jamie Rivera",
    email: "jamie@example.test",
    phone: "+1 555 0100",
    gender: "Prefer not to say",
    departmentId: "D-OPS",
    designation: "Operations Analyst",
    joiningDate: "2025-03-10",
    salary: 75000.25,
    status: "Active"
  };
  const created = await adminRequest("/api/admin/employees", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(employeeInput)
  });
  assert.equal(created.response.status, 201);
  assert.equal(created.body.employee.gender, employeeInput.gender);

  const invalidDate = await adminRequest("/api/admin/employees", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      ...employeeInput,
      employeeId: "EMP-2003",
      email: "invalid-date@example.test",
      joiningDate: "2025-02-31"
    })
  });
  assert.equal(invalidDate.response.status, 400);

  const duplicateId = await adminRequest("/api/admin/employees", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...employeeInput, email: "another@example.test" })
  });
  assert.equal(duplicateId.response.status, 409);

  const duplicateEmail = await adminRequest("/api/admin/employees", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...employeeInput, employeeId: "EMP-2002" })
  });
  assert.equal(duplicateEmail.response.status, 409);

  const injectionSearch = await adminRequest("/api/admin/employees?q=%27%20OR%201%3D1%20--");
  assert.equal(injectionSearch.response.status, 200);
  assert.equal(injectionSearch.body.employees.length, 0);
  const wildcardSearch = await adminRequest("/api/admin/employees?q=%25");
  assert.equal(wildcardSearch.body.employees.length, 0);

  const blockedDepartmentDelete = await adminRequest("/api/admin/departments/D-OPS", { method: "DELETE" });
  assert.equal(blockedDepartmentDelete.response.status, 409);

  const createdSecondDepartment = await adminRequest("/api/admin/departments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      departmentId: "D-HR",
      departmentName: "Human Resources",
      managerName: "Riley Brown"
    })
  });
  assert.equal(createdSecondDepartment.response.status, 201);

  const updated = await adminRequest("/api/admin/employees/EMP-2001", {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ ...employeeInput, departmentId: "D-HR", status: "Inactive" })
  });
  assert.equal(updated.response.status, 200);
  assert.equal(updated.body.employee.departmentId, "D-HR");
  assert.equal(updated.body.employee.status, "Inactive");

  const deletedDepartment = await adminRequest("/api/admin/departments/D-OPS", { method: "DELETE" });
  assert.equal(deletedDepartment.response.status, 204);
  const deletedEmployee = await adminRequest("/api/admin/employees/EMP-2001", { method: "DELETE" });
  assert.equal(deletedEmployee.response.status, 204);

  const logout = await adminRequest("/api/auth/logout", { method: "POST" });
  assert.equal(logout.response.status, 204);
  const afterLogout = await jsonRequest("/api/admin/dashboard", { headers: { Cookie: adminCookie } });
  assert.equal(afterLogout.response.status, 401);
  const demoPage = await fetch(baseUrl + "/employees.html", { redirect: "manual" });
  assert.equal(demoPage.status, 200);
  assert.match(demoPage.headers.get("content-type"), /text\/html/i);
});
