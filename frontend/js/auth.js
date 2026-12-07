(function () {
  "use strict";

  var SESSION_KEY = "sapPeople.clientDemoSession.v1";
  var DEMO_USERNAME = "vishnu";
  var DEMO_PASSWORD = "1712";

  function isDemo() {
    return new URLSearchParams(window.location.search).get("mode") === "demo";
  }

  function isAdmin() {
    try {
      var session = JSON.parse(window.localStorage.getItem(SESSION_KEY) || "null");
      return Boolean(session && session.mode === "admin-demo" && session.username === DEMO_USERNAME);
    } catch (error) {
      return false;
    }
  }

  function logout() {
    window.localStorage.removeItem(SESSION_KEY);
    window.location.replace("index.html");
  }

  window.PeopleAuth = {
    isDemo: isDemo,
    isAdmin: isAdmin,
    logout: logout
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

  if (isAdmin()) window.location.replace("dashboard.html");

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    errorMessage.hidden = true;
    if (!form.reportValidity()) return;
    submit.disabled = true;
    submit.setAttribute("aria-busy", "true");

    if (username.value !== DEMO_USERNAME || password.value !== DEMO_PASSWORD) {
      errorMessage.textContent = "Invalid demo username or password. Use the sample credentials shown below.";
      errorMessage.hidden = false;
      password.focus();
      submit.disabled = false;
      submit.removeAttribute("aria-busy");
      return;
    }

    try {
      window.localStorage.setItem(SESSION_KEY, JSON.stringify({
        mode: "admin-demo",
        username: DEMO_USERNAME
      }));
      var requestedPage = new URLSearchParams(window.location.search).get("next");
      window.location.replace(pageNames.indexOf(requestedPage) >= 0 ? requestedPage : "dashboard.html");
    } catch (error) {
      errorMessage.textContent = "This browser could not save the demo session. Check local storage settings and try again.";
      errorMessage.hidden = false;
      submit.disabled = false;
      submit.removeAttribute("aria-busy");
    }
  });
}());
