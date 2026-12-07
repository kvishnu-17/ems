"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { test } = require("node:test");

const shellSource = fs.readFileSync(path.join(__dirname, "shell.js"), "utf8");

function runShell(pathname, search, demo, admin) {
  const replacements = [];
  const elements = {
    "app-root": { innerHTML: "" },
    "top-date": { textContent: "" },
    sidebar: {
      classList: { remove() {}, toggle() {} },
      addEventListener() {}
    },
    "mobile-backdrop": {
      classList: { remove() {}, toggle() {} },
      addEventListener() {}
    },
    "mobile-toggle": {
      addEventListener() {},
      setAttribute() {}
    }
  };
  const window = {
    location: {
      pathname,
      search,
      replace(value) { replacements.push(value); }
    }
  };

  vm.runInNewContext(shellSource, {
    PeopleAuth: {
      isDemo() { return demo; },
      isAdmin() { return admin; },
      logout() {}
    },
    window,
    document: {
      getElementById(id) { return elements[id] || null; }
    }
  });

  return { elements, replacements, window };
}

test("direct admin page access without a session redirects to login", () => {
  for (const page of ["dashboard.html", "employees.html", "departments.html"]) {
    const result = runShell("/ems/" + page, "", false, false);
    assert.deepEqual(result.replacements, ["login.html"]);
  }
});

test("public demo dashboard renders directly without admin session or logout control", () => {
  const result = runShell("/ems/dashboard.html", "?mode=demo", true, false);

  assert.deepEqual(result.replacements, []);
  assert.equal(result.window.PeopleShell.demo, true);
  assert.match(result.elements["app-root"].innerHTML, /DEMO MODE · READ ONLY/);
  assert.doesNotMatch(result.elements["app-root"].innerHTML, /id="logout"/);
});
