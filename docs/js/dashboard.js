(function () {
  "use strict";
  var root = document.getElementById("page-content");
  if (!root) return;
  var demo = PeopleShell.demo;
  var employees = PeopleData.employees();
  var departments = PeopleData.departments();
  var activeCount = employees.filter(function (employee) { return employee.status === "Active"; }).length;
  var newest = employees.slice().sort(function (a, b) { return b.joiningDate.localeCompare(a.joiningDate); }).slice(0, 5);
  var chartPath = "M 38 151 C 82 130, 96 138, 128 111 S 180 128, 218 91 S 270 106, 306 72 S 359 86, 398 50 S 449 65, 490 28";
  function departmentStats() {
    return departments.map(function (department) {
      return { name: department.name, count: employees.filter(function (employee) { return employee.departmentId === department.id; }).length };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 4);
  }
  var stats = departmentStats();
  var max = Math.max.apply(null, stats.map(function (item) { return item.count; }).concat([1]));
  root.innerHTML =
    (demo ? '<div class="demo-banner"><strong>Read-only demo:</strong> You are viewing sample records. Changes are disabled and demo records are kept separate from local administrator data.</div>' : "") +
    '<div class="page-heading"><div><h1>People overview</h1><p>Here’s what’s happening with your team today.</p></div><div class="heading-actions"><a class="button button-outline" href="' + PeopleShell.href("employees.html") + '">View employees <span aria-hidden="true">→</span></a></div></div>' +
    '<section class="metric-grid" aria-label="Workforce summary">' +
    metric("♙", "Total employees", employees.length, "Across all departments") +
    metric("▤", "Departments", departments.length, "Teams in your workspace") +
    metric("✓", "Active employees", activeCount, employees.length ? Math.round(activeCount / employees.length * 100) + "% of workforce" : "No employee records") +
    metric("↗", "Joined this month", employees.filter(function (employee) { return employee.joiningDate.slice(0, 7) === new Date().toISOString().slice(0, 7); }).length, "New team members") +
    '</section><section class="dashboard-grid"><article class="panel"><div class="panel-head"><div><h2>Employee growth</h2><p>Team size over the last 8 months</p></div><select class="panel-select" aria-label="Chart range"><option>Last 8 months</option></select></div>' +
    '<div class="chart-wrap"><svg viewBox="0 0 520 180" role="img" aria-label="Upward employee growth trend"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0b5cab" stop-opacity=".18"/><stop offset="1" stop-color="#0b5cab" stop-opacity="0"/></linearGradient></defs>' +
    '<path class="chart-grid" d="M32 30H510 M32 70H510 M32 110H510 M32 150H510"/><path class="chart-area" d="' + chartPath + ' L490 160 L38 160 Z"/><path class="chart-line" d="' + chartPath + '"/><circle class="chart-dot" cx="490" cy="28" r="5"/></svg></div><div class="chart-labels"><span>Jan</span><span>Feb</span><span>Mar</span><span>Apr</span><span>May</span><span>Jun</span><span>Jul</span><span>Aug</span></div></article>' +
    '<article class="panel"><div class="panel-head"><div><h2>Department statistics</h2><p>Employees by department</p></div><a class="text-link" href="' + PeopleShell.href("departments.html") + '">View all</a></div><div class="dept-list">' +
    stats.map(function (item) { return '<div class="dept-row"><div class="dept-row-head"><span>' + PeopleData.text(item.name) + '</span><b>' + item.count + '</b></div><div class="progress-track"><span style="width:' + Math.max(5, Math.round(item.count / max * 100)) + '%"></span></div></div>'; }).join("") +
    (stats.length ? "" : '<div class="empty-state">No departments yet.</div>') +
    '</div></article></section><section class="panel recent-panel"><div class="panel-head"><div><h2>Recently joined</h2><p>Your newest team members</p></div><a class="text-link" href="' + PeopleShell.href("employees.html") + '">All employees →</a></div><div class="recent-list">' +
    (newest.length ? newest.map(recentRow).join("") : '<div class="empty-state">No employee records to show.</div>') + '</div></section>';

  function metric(icon, label, value, note) {
    return '<article class="metric-card"><div class="metric-top"><span>' + label + '</span><span class="metric-icon" aria-hidden="true">' + icon + '</span></div><div class="metric-number">' + value + '</div><div class="metric-foot">' + note + '</div></article>';
  }
  function recentRow(employee) {
    return '<div class="recent-row"><div class="employee-person"><span class="person-avatar">' + PeopleData.initials(employee.name) + '</span><span class="person-name"><strong>' + PeopleData.text(employee.name) + '</strong><small>' + PeopleData.text(employee.designation) + '</small></span></div><span class="recent-cell">' + PeopleData.text(PeopleData.departmentName(employee.departmentId)) + '</span><span class="recent-cell">' + new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(employee.joiningDate + "T00:00:00Z")) + '</span><span class="status-badge ' + (employee.status === "Active" ? "" : "inactive") + '">' + PeopleData.text(employee.status) + '</span></div>';
  }
}());
