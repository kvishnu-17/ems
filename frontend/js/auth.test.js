"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const authSource = fs.readFileSync(path.join(__dirname, "auth.js"), "utf8");

function createAuth(search, values) {
  const store = new Map(Object.entries(values || {}));
  const replacements = [];
  const window = {
    location: { pathname: "/ems/dashboard.html", search, replace(value) { replacements.push(value); } },
    localStorage: {
      getItem(key) { return store.has(key) ? store.get(key) : null; },
      setItem(key, value) { store.set(key, String(value)); },
      removeItem(key) { store.delete(key); }
    }
  };
  vm.runInNewContext(authSource, {
    window,
    URLSearchParams,
    document: { getElementById() { return null; } }
  });
  return { auth: window.PeopleAuth, store, replacements };
}

function createLogin(search, values) {
  const store = new Map(Object.entries(values || {}));
  const replacements = [];
  const listeners = {};
  const attributes = {};
  const nodes = {
    "login-form": {
      addEventListener(type, callback) { listeners[type] = callback; },
      reportValidity() { return true; }
    },
    "login-submit": {
      disabled: false,
      setAttribute(name, value) { attributes[name] = value; },
      removeAttribute(name) { delete attributes[name]; }
    },
    "login-error": { hidden: true, textContent: "" },
    password: { value: "", type: "password", focus() {} },
    "toggle-password": {
      textContent: "Show",
      addEventListener(type, callback) { listeners["toggle-" + type] = callback; },
      setAttribute(name, value) { attributes[name] = value; }
    },
    username: { value: "" }
  };
  const window = {
    location: { pathname: "/ems/login.html", search, replace(value) { replacements.push(value); } },
    localStorage: {
      getItem(key) { return store.has(key) ? store.get(key) : null; },
      setItem(key, value) { store.set(key, String(value)); },
      removeItem(key) { store.delete(key); }
    }
  };
  vm.runInNewContext(authSource, {
    window,
    URLSearchParams,
    document: { getElementById(id) { return nodes[id] || null; } }
  });
  return {
    auth: window.PeopleAuth,
    nodes,
    store,
    replacements,
    listeners,
    attributes,
    submit() { listeners.submit({ preventDefault() {} }); }
  };
}

test("public demo is available without an admin session", () => {
  const { auth } = createAuth("?mode=demo");
  assert.equal(auth.isDemo(), true);
  assert.equal(auth.isAdmin(), false);
});

test("only the local admin-demo session is recognized and logout clears it", () => {
  const key = "sapPeople.clientDemoSession.v1";
  const { auth, store, replacements } = createAuth("", {
    [key]: JSON.stringify({ mode: "admin-demo", username: "vishnu" })
  });

  assert.equal(auth.isAdmin(), true);
  auth.logout();
  assert.equal(store.has(key), false);
  assert.deepEqual(replacements, ["login.html"]);
});

test("arbitrary browser role values do not create an admin demo session", () => {
  const { auth } = createAuth("", {
    "sapPeople.clientDemoSession.v1": JSON.stringify({ mode: "admin", username: "vishnu" })
  });
  assert.equal(auth.isAdmin(), false);
});

test("exact sample credentials create the admin demo session and open the dashboard", () => {
  const login = createLogin("?next=employees.html");
  login.nodes.username.value = "vishnu";
  login.nodes.password.value = "1712";

  login.submit();

  assert.deepEqual(login.replacements, ["dashboard.html"]);
  assert.deepEqual(JSON.parse(login.store.get("sapPeople.clientDemoSession.v1")), {
    mode: "admin-demo",
    username: "vishnu"
  });
  assert.equal(login.auth.isAdmin(), true);
});

test("opening the login page always shows the form, even with an existing admin session", () => {
  const login = createLogin("", {
    "sapPeople.clientDemoSession.v1": JSON.stringify({ mode: "admin-demo", username: "vishnu" })
  });

  assert.equal(login.auth.isAdmin(), true);
  assert.deepEqual(login.replacements, []);
});

test("incorrect or non-exact credentials show a useful error and do not log in", () => {
  for (const credentials of [
    { username: "Vishnu", password: "1712" },
    { username: "vishnu", password: "1713" },
    { username: " vishnu", password: "1712" }
  ]) {
    const login = createLogin("");
    login.nodes.username.value = credentials.username;
    login.nodes.password.value = credentials.password;

    login.submit();

    assert.equal(login.nodes["login-error"].hidden, false);
    assert.match(login.nodes["login-error"].textContent, /Invalid demo username or password/);
    assert.equal(login.nodes["login-error"].textContent.includes("Those demo credentials do not match"), false);
    assert.equal(login.auth.isAdmin(), false);
    assert.deepEqual(login.replacements, []);
  }
});

test("password visibility button toggles the password input and accessible label", () => {
  const login = createLogin("");
  const toggle = login.listeners["toggle-click"];

  toggle();
  assert.equal(login.nodes.password.type, "text");
  assert.equal(login.nodes["toggle-password"].textContent, "Hide");
  assert.equal(login.attributes["aria-label"], "Hide password");

  toggle();
  assert.equal(login.nodes.password.type, "password");
  assert.equal(login.nodes["toggle-password"].textContent, "Show");
  assert.equal(login.attributes["aria-label"], "Show password");
});
