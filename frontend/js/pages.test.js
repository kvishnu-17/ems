"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { test } = require("node:test");

const frontend = path.resolve(__dirname, "..");

test("GitHub Pages HTML and CSS references are relative to the project subdirectory", () => {
  const htmlFiles = fs.readdirSync(frontend).filter((file) => file.endsWith(".html"));
  assert.ok(htmlFiles.includes("index.html"));

  for (const file of htmlFiles) {
    const source = fs.readFileSync(path.join(frontend, file), "utf8");
    const references = source.matchAll(/(?:href|src)=["']([^"']+)["']/gi);
    for (const [, reference] of references) {
      if (/^(?:https?:|mailto:|tel:|#|data:)/i.test(reference)) continue;
      assert.equal(reference.startsWith("/"), false, `${file} contains root-absolute reference: ${reference}`);
    }
  }

  for (const file of fs.readdirSync(path.join(frontend, "css")).filter((name) => name.endsWith(".css"))) {
    const source = fs.readFileSync(path.join(frontend, "css", file), "utf8");
    const urls = source.matchAll(/url\((?:["']?)([^)"']+)(?:["']?)\)/gi);
    for (const [, reference] of urls) {
      if (/^(?:https?:|data:|#)/i.test(reference)) continue;
      assert.equal(reference.startsWith("/"), false, `${file} contains root-absolute asset: ${reference}`);
    }
  }
});

test("GitHub Pages frontend does not call the Express API", () => {
  for (const file of fs.readdirSync(path.join(frontend, "js")).filter((name) => name.endsWith(".js"))) {
    const source = fs.readFileSync(path.join(frontend, "js", file), "utf8");
    assert.doesNotMatch(source, /\/api\/|localhost:\d+|window\.fetch|fetch\s*\(/, `${file} must remain backend-independent`);
  }
});
