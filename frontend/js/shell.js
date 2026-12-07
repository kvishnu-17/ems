(function () {
  "use strict";
  var demo = PeopleAuth.isDemo();
  if (!demo && !PeopleAuth.isAdmin()) {
    var requestedPage = window.location.pathname.split("/").pop() || "dashboard.html";
    window.location.replace("login.html?next=" + encodeURIComponent(requestedPage));
    return;
  }
  var current = window.location.pathname.split("/").pop() || "dashboard.html";
  var nav = [
    { href: "dashboard.html", label: "Overview", icon: "⌂" },
    { href: "employees.html", label: "Employees", icon: "♙" },
    { href: "departments.html", label: "Departments", icon: "▤" }
  ];
  function href(path) { return path + (demo ? "?mode=demo" : ""); }
  document.getElementById("app-root").innerHTML =
    '<div class="app-shell"><aside class="sidebar" id="sidebar"><a class="brand" href="' + href("dashboard.html") + '"><span class="brand-mark">S</span><span>SAP <span class="brand-light">PEOPLE</span></span></a>' +
    '<div class="sidebar-label">WORKSPACE</div><nav class="side-nav" aria-label="Main navigation">' +
    nav.map(function (item) { return '<a class="nav-link ' + (current === item.href ? "active" : "") + '" href="' + href(item.href) + '"><span class="nav-icon" aria-hidden="true">' + item.icon + '</span>' + item.label + '</a>'; }).join("") +
    '</nav><div class="sidebar-bottom"><div class="sidebar-label">SUPPORT</div><div class="help-card"><strong>Need a hand?</strong><p>Explore the SAP integration design and activation notes.</p><a href="https://github.com/kvishnu-17/ems/tree/main/sap-abap/documentation" target="_blank" rel="noopener noreferrer">Integration guide →</a></div>' +
    '<div class="user-row"><span class="user-avatar">' + (demo ? "DM" : "AD") + '</span><span class="user-meta"><strong>' + (demo ? "Demo visitor" : "Admin demo") + '</strong><small>' + (demo ? "Read-only access" : "Client-side demo") + '</small></span>' +
    (demo ? "" : '<button class="logout-button" id="logout" type="button" aria-label="Log out" title="Log out">↪</button>') +
    '</div></div></aside><div class="mobile-backdrop" id="mobile-backdrop"></div><main class="main-area"><header class="topbar"><button class="mobile-toggle" id="mobile-toggle" type="button" aria-label="Open navigation" aria-expanded="false">☰</button><div class="breadcrumb">Workspace <span aria-hidden="true">/</span> <strong>' + (nav.find(function (item) { return item.href === current; }) || nav[0]).label + '</strong></div><div class="topbar-right">' +
    (demo ? '<span class="demo-pill">DEMO MODE · READ ONLY</span>' : '<span class="admin-pill">ADMIN DEMO</span>') +
    '<span class="top-date" id="top-date"></span></div></header><div class="content" id="page-content"></div></main></div>';
  var date = document.getElementById("top-date");
  date.textContent = new Intl.DateTimeFormat("en", { weekday: "short", month: "short", day: "numeric" }).format(new Date());
  var sidebar = document.getElementById("sidebar");
  var backdrop = document.getElementById("mobile-backdrop");
  var mobileToggle = document.getElementById("mobile-toggle");
  function closeMenu() {
    sidebar.classList.remove("open");
    backdrop.classList.remove("visible");
    mobileToggle.setAttribute("aria-expanded", "false");
  }
  mobileToggle.addEventListener("click", function () {
    var isOpen = sidebar.classList.toggle("open");
    backdrop.classList.toggle("visible", isOpen);
    mobileToggle.setAttribute("aria-expanded", String(isOpen));
  });
  backdrop.addEventListener("click", closeMenu);
  if (!demo) document.getElementById("logout").addEventListener("click", PeopleAuth.logout);
  window.PeopleShell = { demo: demo, href: href };
}());
