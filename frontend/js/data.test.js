"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const authSource = fs.readFileSync(path.join(__dirname, "auth.js"), "utf8");
const demoSource = fs.readFileSync(path.join(__dirname, "demo.js"), "utf8");
const dataSource = fs.readFileSync(path.join(__dirname, "data.js"), "utf8");
const sessionKey = "sapPeople.clientDemoSession.v1";

function createApp(mode, values) {
  const store = new Map(Object.entries(values || {}));
  const localStorage = {
    getItem(key) { return store.has(key) ? store.get(key) : null; },
    setItem(key, value) { store.set(key, String(value)); },
    removeItem(key) { store.delete(key); }
  };
  const context = {
    URLSearchParams,
    localStorage,
    location: { pathname: "/ems/dashboard.html", search: mode ? "?mode=demo" : "", replace() {} },
    document: { getElementById() { return null; } },
    setTimeout() {}
  };
  context.window = context;
  context.window.localStorage = localStorage;
  vm.createContext(context);
  vm.runInContext(authSource, context);
  vm.runInContext(demoSource, context);
  vm.runInContext(dataSource, context);
  return { data: context.PeopleData, store };
}

test("public demo reads fictional sample records and rejects every write", async () => {
  const { data, store } = createApp(true);
  assert.equal((await data.employees()).length, 8);
  assert.equal((await data.departments()).length, 4);
  assert.equal((await data.dashboard()).totalEmployees, 8);
  await assert.rejects(data.createEmployee({}), /public demo is read-only/);
  await assert.rejects(data.updateEmployee("EMP-1042", {}), /public demo is read-only/);
  await assert.rejects(data.deleteEmployee("EMP-1042"), /public demo is read-only/);
  await assert.rejects(data.createDepartment({}), /public demo is read-only/);
  await assert.rejects(data.updateDepartment("D-ENG", {}), /public demo is read-only/);
  await assert.rejects(data.deleteDepartment("D-ENG"), /public demo is read-only/);
  assert.equal(store.size, 0);
});

test("admin demo CRUD persists locally and enforces IDs, email, and department assignments", async () => {
  const { data, store } = createApp(false, {
    [sessionKey]: JSON.stringify({ mode: "admin-demo", username: "vishnu" })
  });
  const employee = {
    employeeId: "EMP-2001",
    employeeName: "Riley Sample",
    email: "riley.sample@example.test",
    phone: "2025550199",
    gender: "Non-binary",
    departmentId: "D-ENG",
    designation: "Demo Analyst",
    joiningDate: "2026-10-12",
    salary: "75000",
    status: "Active"
  };

  await data.createEmployee(employee);
  assert.equal((await data.employees()).length, 9);
  await assert.rejects(data.createEmployee(Object.assign({}, employee, { employeeId: "EMP-2002" })), /email address is already in use/);
  await assert.rejects(data.updateEmployee("EMP-2001", Object.assign({}, employee, { employeeId: "EMP-2002" })), /Employee ID cannot be changed/);
  await data.updateEmployee("EMP-2001", Object.assign({}, employee, { designation: "Senior Demo Analyst" }));
  assert.equal((await data.employee("EMP-2001")).designation, "Senior Demo Analyst");
  await assert.rejects(data.deleteDepartment("D-ENG"), /Reassign this department's employees/);

  await data.createDepartment({
    departmentId: "D-NEW",
    departmentName: "Sample Research",
    managerName: "Jamie Demo",
    description: "Fictional demo team"
  });
  await data.updateDepartment("D-NEW", {
    departmentId: "D-NEW",
    departmentName: "Sample Research Group",
    managerName: "Jamie Demo",
    description: "Updated fictional team"
  });
  await assert.rejects(data.updateDepartment("D-NEW", {
    departmentId: "D-OTHER",
    departmentName: "Sample Research Group",
    managerName: "Jamie Demo",
    description: "Updated fictional team"
  }), /Department ID cannot be changed/);
  await data.deleteDepartment("D-NEW");
  await data.deleteEmployee("EMP-2001");

  assert.equal((await data.employees()).length, 8);
  assert.equal(JSON.parse(store.get("sapPeople.adminDemoData.v1")).employees.length, 8);
});

test("public sample data stays independent of admin browser data", async () => {
  const admin = createApp(false, {
    [sessionKey]: JSON.stringify({ mode: "admin-demo", username: "vishnu" })
  });
  await admin.data.deleteEmployee("EMP-1042");

  const publicDemo = createApp(true, Object.fromEntries(admin.store));
  assert.equal((await publicDemo.data.employees()).length, 8);
  assert.equal((await admin.data.employees()).length, 7);
});
