(function () {
  "use strict";
  var csrfToken = "";

  function isDemo() {
    return new URLSearchParams(window.location.search).get("mode") === "demo";
  }

  async function getCsrfToken() {
    if (csrfToken) return csrfToken;
    var response = await window.fetch("/api/auth/csrf", { credentials: "same-origin" });
    var data = await responseData(response);
    if (!response.ok) throw new Error(data.error || "Could not start a secure session.");
    if (!data || typeof data.token !== "string") {
      throw new Error("The server returned an invalid CSRF token response.");
    }
    csrfToken = data.token;
    return csrfToken;
  }

  async function responseData(response) {
    if (response.status === 204) return null;

    var contentType = response.headers.get("content-type") || "";
    var body = await response.text();
    if (contentType.toLowerCase().indexOf("json") === -1) {
      var nonJsonMessage = "The API returned HTTP " + response.status +
        " with a non-JSON response. This page may be using a static or proxy URL instead of the Express application; verify /api/health.";
      if (response.ok) throw new Error(nonJsonMessage);
      return { error: nonJsonMessage };
    }

    try {
      if (!body) throw new Error("Empty JSON response.");
      return JSON.parse(body);
    } catch (error) {
      var invalidJsonMessage = "The API returned invalid JSON (HTTP " + response.status + ").";
      if (response.ok) throw new Error(invalidJsonMessage);
      return { error: invalidJsonMessage };
    }
  }

  async function request(url, options) {
    options = options || {};
    var method = String(options.method || "GET").toUpperCase();
    var headers = new Headers(options.headers || {});
    var body = options.body;
    if (body && typeof body !== "string") {
      headers.set("Content-Type", "application/json");
      body = JSON.stringify(body);
    }
    if (method !== "GET" && method !== "HEAD") {
      headers.set("X-CSRF-Token", await getCsrfToken());
    }
    var response = await window.fetch(url, {
      method: method,
      headers: headers,
      body: body,
      credentials: "same-origin"
    });
    var data = await responseData(response);
    if (!response.ok) {
      if (response.status === 401 && url.indexOf("/api/admin/") === 0) {
        var page = window.location.pathname.split("/").pop() || "dashboard.html";
        window.location.replace("/login.html?next=" + encodeURIComponent(page));
      }
      throw new Error(data && data.error ? data.error : "The request could not be completed.");
    }
    return data;
  }

  function resetCsrfToken() {
    csrfToken = "";
  }

  async function logout() {
    try {
      await request("/api/auth/logout", { method: "POST" });
      resetCsrfToken();
      window.location.replace("/index.html");
    } catch (error) {
      if (window.PeopleData) window.PeopleData.toast(error.message, true);
    }
  }

  window.PeopleAuth = {
    api: request,
    isDemo: isDemo,
    logout: logout,
    resetCsrfToken: resetCsrfToken
  };

  var form = document.getElementById("login-form");
  if (!form) return;

  var submit = document.getElementById("login-submit");
  var errorMessage = document.getElementById("login-error");
  var password = document.getElementById("password");
  var toggle = document.getElementById("toggle-password");
  var username = document.getElementById("username");
  var pageNames = ["dashboard.html", "employees.html", "departments.html"];

  toggle.addEventListener("click", function () {
    var visible = password.type === "password";
    password.type = visible ? "text" : "password";
    toggle.textContent = visible ? "Hide" : "Show";
    toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
  });

  form.addEventListener("submit", async function (event) {
    event.preventDefault();
    errorMessage.hidden = true;
    if (!form.reportValidity()) return;
    submit.disabled = true;
    submit.setAttribute("aria-busy", "true");
    try {
      await request("/api/auth/login", {
        method: "POST",
        body: { username: username.value.trim(), password: password.value }
      });
      resetCsrfToken();
      var requestedPage = new URLSearchParams(window.location.search).get("next");
      window.location.replace(pageNames.indexOf(requestedPage) >= 0 ? "/" + requestedPage : "/dashboard.html");
    } catch (error) {
      errorMessage.textContent = error.message;
      errorMessage.hidden = false;
      password.focus();
    } finally {
      submit.disabled = false;
      submit.removeAttribute("aria-busy");
    }
  });
}());
