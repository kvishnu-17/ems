(function () {
  "use strict";
  var root = document.getElementById("page-content");
  if (!root) return;
  var demo = PeopleShell.demo;
  root.innerHTML = '<div class="loading-state" role="status"><span class="loading-spinner" aria-hidden="true"></span>Loading your workspace…</div>';

  function chartPath(growth) {
    if (!growth.length) return "";
    var max = Math.max.apply(null, growth.map(function (item) { return item.count; }).concat([1]));
    var points = growth.map(function (item, index) {
      var x = 38 + (472 * index / Math.max(growth.length - 1, 1));
      var y = 150 - (item.count / max) * 112;
      return [Math.round(x), Math.round(y)];
    });
    return "M " + points.map(function (point) { return point.join(" "); }).join(" L ");
  }

  function render(dashboard) {
    var stats = dashboard.departmentStats.slice(0, 5);
    var max = Math.max.apply(null, stats.map(function (item) { return item.employeeCount; }).concat([1]));
    var growth = dashboard.growth || [];
    var path = chartPath(growth);
    root.innerHTML =
      (demo ? '<div class="demo-banner"><strong>PUBLIC DEMO · READ ONLY</strong> Fictional sample records only. Changes are disabled.</div>' :
        '<div class="demo-banner"><strong>ADMIN DEMO · LOCAL STORAGE</strong> Changes are saved in this browser only. This client-side demo is not secure authentication.</div>') +
      '<div class="page-heading"><div><h1>People overview</h1><p>Here’s what’s happening with your team today.</p></div><div class="heading-actions"><a class="button button-outline" href="' + PeopleShell.href("employees.html") + '">View employees <span aria-hidden="true">→</span></a></div></div>' +
      '<section class="metric-grid" aria-label="Workforce summary">' +
      metric("♙", "Total employees", dashboard.totalEmployees, "Across all departments") +
      metric("▤", "Departments", dashboard.totalDepartments, "Teams in your workspace") +
      metric("✓", "Active employees", dashboard.activeEmployees, dashboard.totalEmployees ? Math.round(dashboard.activeEmployees / dashboard.totalEmployees * 100) + "% of workforce" : "No employee records") +
      metric("↗", "Joined this month", dashboard.joinedThisMonth, "New team members") +
      '</section><section class="dashboard-grid"><article class="panel"><div class="panel-head"><div><h2>Employee growth</h2><p>Workforce size over the last 8 months</p></div></div>' +
      '<div class="chart-wrap"><svg viewBox="0 0 520 180" role="img" aria-label="Employee growth chart"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0b5cab" stop-opacity=".18"/><stop offset="1" stop-color="#0b5cab" stop-opacity="0"/></linearGradient></defs>' +
      '<path class="chart-grid" d="M32 30H510 M32 70H510 M32 110H510 M32 150H510"/>' +
      (path ? '<path class="chart-area" d="' + path + ' L510 160 L32 160 Z"/><path class="chart-line" d="' + path + '"/>' : "") +
      '</svg></div><div class="chart-labels">' + growth.map(function (item) { return '<span>' + PeopleData.text(item.label) + '</span>'; }).join("") + '</div></article>' +
      '<article class="panel"><div class="panel-head"><div><h2>Department statistics</h2><p>Employees by department</p></div><a class="text-link" href="' + PeopleShell.href("departments.html") + '">View all</a></div><div class="dept-list">' +
      stats.map(function (item) {
        return '<div class="dept-row"><div class="dept-row-head"><span>' + PeopleData.text(item.departmentName) + '</span><b>' + item.employeeCount + '</b></div><div class="progress-track"><span style="width:' + Math.max(5, Math.round(item.employeeCount / max * 100)) + '%"></span></div></div>';
      }).join("") + (stats.length ? "" : '<div class="empty-state">No departments yet.</div>') +
      '</div></article></section><section class="panel recent-panel"><div class="panel-head"><div><h2>Recently joined</h2><p>Your newest team members</p></div><a class="text-link" href="' + PeopleShell.href("employees.html") + '">All employees →</a></div><div class="recent-list">' +
      (dashboard.recentEmployees.length ? dashboard.recentEmployees.map(recentRow).join("") : '<div class="empty-state">No employee records to show.</div>') +
      '</div></section><section class="dashboard-grid dashboard-bottom"><article class="panel"><div class="panel-head"><div><h2>Recent activity</h2><p>Latest changes to your workspace</p></div></div><div class="activity-list">' +
      (dashboard.activities.length ? dashboard.activities.map(activityRow).join("") : '<div class="empty-state">No recent activity yet.</div>') +
      '</div></article><article class="panel quick-actions"><div class="panel-head"><div><h2>Quick actions</h2><p>Common tasks, one click away</p></div></div>' +
      '<a class="quick-action" href="' + (demo ? PeopleShell.href("employees.html") : "employees.html?create=1") + '"><span class="quick-action-icon">＋</span><span><strong>' + (demo ? "Browse employees" : "Add an employee") + '</strong><small>' + (demo ? "Search the sample directory" : "Create a new employee record") + '</small></span><b>→</b></a>' +
      '<a class="quick-action" href="' + (demo ? PeopleShell.href("departments.html") : "departments.html?create=1") + '"><span class="quick-action-icon">▤</span><span><strong>' + (demo ? "Explore departments" : "Manage departments") + '</strong><small>View teams and assigned employees</small></span><b>→</b></a>' +
      '</article></section>';
  }

  function metric(icon, label, value, note) {
    return '<article class="metric-card"><div class="metric-top"><span>' + label + '</span><span class="metric-icon" aria-hidden="true">' + icon + '</span></div><div class="metric-number">' + value + '</div><div class="metric-foot">' + PeopleData.text(note) + '</div></article>';
  }

  function recentRow(employee) {
    var date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
      .format(new Date(employee.joiningDate + "T00:00:00Z"));
    return '<div class="recent-row"><div class="employee-person"><span class="person-avatar">' + PeopleData.initials(employee.employeeName) + '</span><span class="person-name"><strong>' + PeopleData.text(employee.employeeName) + '</strong><small>' + PeopleData.text(employee.designation) + '</small></span></div><span class="recent-cell">' + PeopleData.text(employee.departmentName) + '</span><span class="recent-cell">' + date + '</span><span class="status-badge ' + (employee.status === "Active" ? "" : "inactive") + '">' + PeopleData.text(employee.status) + '</span></div>';
  }

  function activityRow(activity) {
    var labels = {
      "employee.joined": "Employee joined",
      "employee.created": "Employee added",
      "employee.updated": "Employee information updated",
      "employee.deleted": "Employee removed",
      "department.created": "Department added",
      "department.updated": "Department information updated",
      "department.deleted": "Department removed"
    };
    var label = labels[activity.action] || "Workspace updated";
    var date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })
      .format(new Date(activity.createdAt));
    return '<div class="activity-row"><span class="activity-dot"></span><span><strong>' + label + '</strong><small>' + PeopleData.text(activity.entityId) + ' · ' + date + '</small></span></div>';
  }

  PeopleData.dashboard().then(render).catch(function (error) {
    root.innerHTML = '<div class="notice notice-info" role="alert">' + PeopleData.text(error.message) + '</div>';
  });
}());
