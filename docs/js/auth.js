(function () {
  "use strict";
  function isDemo() {
    return new URLSearchParams(window.location.search).get("mode") === "demo";
  }

  function requireAccess() {
    if (isDemo()) return true;
    window.location.replace("index.html");
    return false;
  }

  function logout() {
    window.location.replace("index.html");
  }

  window.PeopleAuth = {
    isDemo: isDemo,
    canManage: function () { return false; },
    requireAccess: requireAccess,
    logout: logout
  };

  var form = document.getElementById("login-form");
  if (!form) return;

  var hostedNotice = document.getElementById("hosted-notice");
  var submit = document.getElementById("login-submit");
  var errorMessage = document.getElementById("login-error");
  var password = document.getElementById("password");
  var toggle = document.getElementById("toggle-password");
  hostedNotice.textContent = "Administrator access is available only through the authenticated Node.js application.";
  hostedNotice.hidden = false;
  submit.disabled = true;
  submit.classList.add("is-disabled");

  toggle.addEventListener("click", function () {
    var visible = password.type === "password";
    password.type = visible ? "text" : "password";
    toggle.textContent = visible ? "Hide" : "Show";
    toggle.setAttribute("aria-label", visible ? "Hide password" : "Show password");
  });

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    errorMessage.hidden = true;
    errorMessage.textContent = "Administrator access is available only through the authenticated Node.js application.";
    errorMessage.hidden = false;
  });
}());
