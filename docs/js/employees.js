(function () {
  "use strict";
  var root = document.getElementById("page-content");
  if (!root) return;
  var demo = PeopleShell.demo;
  var query = "";
  var departmentFilter = "";
  var statusFilter = "";
  var sortBy = "name";

  function render() {
    var employees = PeopleData.employees();
    var departments = PeopleData.departments();
    var filtered = employees.filter(function (employee) {
      var matchesQuery = [employee.id, employee.name, employee.email, employee.designation].join(" ").toLowerCase().indexOf(query.toLowerCase()) >= 0;
      return matchesQuery && (!departmentFilter || employee.departmentId === departmentFilter) && (!statusFilter || employee.status === statusFilter);
    }).sort(function (a, b) {
      return String(a[sortBy] || "").localeCompare(String(b[sortBy] || ""), undefined, { numeric: true });
    });
    root.innerHTML =
      (demo ? '<div class="demo-banner"><strong>Read-only demo:</strong> Sample employee data only. Add, edit, delete, and export are available only in the local admin demo.</div>' : "") +
      '<div class="page-heading"><div><h1>Employees</h1><p>Manage your people and keep their details up to date.</p></div><div class="heading-actions">' +
      (demo ? "" : '<button id="export-csv" class="button button-outline" type="button"><span aria-hidden="true">↓</span> Export CSV</button><button id="add-employee" class="button button-primary" type="button"><span aria-hidden="true">＋</span> Add employee</button>') +
      '</div></div><section class="table-panel"><div class="table-tools"><label class="search-box"><span aria-hidden="true">⌕</span><input id="employee-search" type="search" placeholder="Search employees..." value="' + PeopleData.text(query) + '" aria-label="Search employees"></label>' +
      '<select id="department-filter" class="filter-select" aria-label="Filter by department"><option value="">All departments</option>' + departments.map(function (item) { return '<option value="' + PeopleData.text(item.id) + '"' + (departmentFilter === item.id ? " selected" : "") + '>' + PeopleData.text(item.name) + '</option>'; }).join("") + '</select>' +
      '<select id="status-filter" class="filter-select" aria-label="Filter by status"><option value="">All statuses</option><option' + (statusFilter === "Active" ? " selected" : "") + '>Active</option><option' + (statusFilter === "Inactive" ? " selected" : "") + '>Inactive</option></select>' +
      '<select id="sort-select" class="sort-select" aria-label="Sort employees"><option value="name"' + (sortBy === "name" ? " selected" : "") + '>Sort: Name</option><option value="joiningDate"' + (sortBy === "joiningDate" ? " selected" : "") + '>Sort: Join date</option><option value="departmentId"' + (sortBy === "departmentId" ? " selected" : "") + '>Sort: Department</option><option value="id"' + (sortBy === "id" ? " selected" : "") + '>Sort: Employee ID</option></select></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>EMPLOYEE</th><th>EMPLOYEE ID</th><th>DEPARTMENT</th><th>JOINING DATE</th><th>STATUS</th>' +       '<th>' + (demo ? "VIEW" : "ACTIONS") + '</th></tr></thead><tbody>' +
      (filtered.length ? filtered.map(row).join("") : '<tr><td colspan="6"><div class="empty-state"><strong>No employees found</strong>Try changing your search or filters.</div></td></tr>') +
      '</tbody></table></div><div class="table-footer"><span>Showing ' + filtered.length + ' of ' + employees.length + ' employees</span><span>' + (demo ? "Read-only demo" : "Saved in this browser") + '</span></div></section>';
    bind();
  }
  function row(employee) {
    var date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(employee.joiningDate + "T00:00:00Z"));
    return '<tr><td><div class="employee-person"><span class="person-avatar">' + PeopleData.initials(employee.name) + '</span><span class="person-name"><strong>' + PeopleData.text(employee.name) + '</strong><small>' + PeopleData.text(employee.email) + '</small></span></div></td><td>' + PeopleData.text(employee.id) + '</td><td>' + PeopleData.text(PeopleData.departmentName(employee.departmentId)) + '<br><small class="muted">' + PeopleData.text(employee.designation) + '</small></td><td>' + date + '</td><td><span class="status-badge ' + (employee.status === "Active" ? "" : "inactive") + '">' + PeopleData.text(employee.status) + '</span></td>' +
      '<td><div class="row-actions"><button class="icon-button" data-view="' + PeopleData.text(employee.id) + '" aria-label="View ' + PeopleData.text(employee.name) + '" title="View">◉</button>' +
      (demo ? "" : '<button class="icon-button" data-edit="' + PeopleData.text(employee.id) + '" aria-label="Edit ' + PeopleData.text(employee.name) + '" title="Edit">✎</button><button class="icon-button danger" data-delete="' + PeopleData.text(employee.id) + '" aria-label="Delete ' + PeopleData.text(employee.name) + '" title="Delete">×</button>') + '</div></td></tr>';
  }
  function bind() {
    document.getElementById("employee-search").addEventListener("input", function (event) { query = event.target.value; render(); var search = document.getElementById("employee-search"); search.focus(); search.setSelectionRange(query.length, query.length); });
    document.getElementById("department-filter").addEventListener("change", function (event) { departmentFilter = event.target.value; render(); });
    document.getElementById("status-filter").addEventListener("change", function (event) { statusFilter = event.target.value; render(); });
    document.getElementById("sort-select").addEventListener("change", function (event) { sortBy = event.target.value; render(); });
    root.querySelectorAll("[data-view]").forEach(function (button) { button.addEventListener("click", function () { viewEmployee(button.getAttribute("data-view")); }); });
    if (demo) return;
    document.getElementById("add-employee").addEventListener("click", function () { showForm(); });
    document.getElementById("export-csv").addEventListener("click", exportCsv);
    root.querySelectorAll("[data-edit]").forEach(function (button) { button.addEventListener("click", function () { showForm(button.getAttribute("data-edit")); }); });
    root.querySelectorAll("[data-delete]").forEach(function (button) { button.addEventListener("click", function () { remove(button.getAttribute("data-delete")); }); });
  }
  function showForm(id) {
    var existing = id ? PeopleData.employees().find(function (item) { return item.id === id; }) : null;
    var departments = PeopleData.departments();
    var overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = '<section class="modal" role="dialog" aria-modal="true" aria-labelledby="employee-form-title"><div class="modal-header"><h2 id="employee-form-title">' + (existing ? "Edit employee" : "Add employee") + '</h2><button class="modal-close" type="button" aria-label="Close">×</button></div><form id="employee-form" class="modal-body"><div class="form-grid">' +
      field("id", "Employee ID", existing ? existing.id : nextId(), "text", true) + field("name", "Employee name", existing ? existing.name : "", "text", false) +
      field("email", "Email address", existing ? existing.email : "", "email", false) + field("phone", "Phone number", existing ? existing.phone : "", "tel", false) +
      '<div class="form-field"><label for="field-departmentId">Department</label><select id="field-departmentId" name="departmentId" required>' + departments.map(function (department) { return '<option value="' + PeopleData.text(department.id) + '"' + (existing && existing.departmentId === department.id ? " selected" : "") + '>' + PeopleData.text(department.name) + '</option>'; }).join("") + '</select></div>' +
      field("designation", "Designation", existing ? existing.designation : "", "text", false) + field("joiningDate", "Joining date", existing ? existing.joiningDate : new Date().toISOString().slice(0, 10), "date", false) +
      field("salary", "Annual salary (USD)", existing ? existing.salary : "", "number", false, 'min="0" step="1"') +
      '<div class="form-field"><label for="field-status">Status</label><select id="field-status" name="status"><option' + (!existing || existing.status === "Active" ? " selected" : "") + '>Active</option><option' + (existing && existing.status === "Inactive" ? " selected" : "") + '>Inactive</option></select></div>' +
      '</div><div class="modal-actions"><button class="button button-outline modal-cancel" type="button">Cancel</button><button class="button button-primary" type="submit">Save employee</button></div></form></section>';
    document.body.appendChild(overlay);
    overlay.querySelector(".modal-close").addEventListener("click", function () { overlay.remove(); });
    overlay.querySelector(".modal-cancel").addEventListener("click", function () { overlay.remove(); });
    overlay.addEventListener("click", function (event) { if (event.target === overlay) overlay.remove(); });
    overlay.querySelector("form").addEventListener("submit", function (event) {
      event.preventDefault();
      var form = new FormData(event.currentTarget);
      var item = {};
      form.forEach(function (value, key) { item[key] = value; });
      item.salary = Number(item.salary);
      var records = PeopleData.employees();
      var duplicate = records.some(function (employee) { return employee.id.toLowerCase() === item.id.toLowerCase() && (!existing || employee.id !== existing.id); });
      if (duplicate) { PeopleData.toast("That employee ID is already in use.", true); return; }
      if (!item.id || !item.name || !item.email || !item.departmentId || !item.joiningDate || item.salary < 0) { PeopleData.toast("Complete all required fields with valid values.", true); return; }
      if (existing) records = records.map(function (employee) { return employee.id === existing.id ? item : employee; });
      else records.unshift(item);
      try { PeopleData.saveEmployees(records); overlay.remove(); render(); PeopleData.toast(existing ? "Employee updated." : "Employee added."); }
      catch (error) { PeopleData.toast(error.message, true); }
    });
    overlay.querySelector("#field-name").focus();
  }
  function viewEmployee(id) {
    var employee = PeopleData.employees().find(function (item) { return item.id === id; });
    if (!employee) return;
    var overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = '<section class="modal" role="dialog" aria-modal="true" aria-labelledby="employee-details-title"><div class="modal-header"><h2 id="employee-details-title">Employee details</h2><button class="modal-close" type="button" aria-label="Close">×</button></div><div class="modal-body"><div class="employee-person" style="margin-bottom:20px"><span class="person-avatar">' + PeopleData.initials(employee.name) + '</span><span class="person-name"><strong>' + PeopleData.text(employee.name) + '</strong><small>' + PeopleData.text(employee.designation) + '</small></span><span class="status-badge ' + (employee.status === "Active" ? "" : "inactive") + '">' + PeopleData.text(employee.status) + '</span></div><div class="form-grid">' +
      detail("Employee ID", employee.id) + detail("Department", PeopleData.departmentName(employee.departmentId)) +
      detail("Email", employee.email) + detail("Phone", employee.phone) +
      detail("Joining date", employee.joiningDate) + detail("Annual salary", PeopleData.money(employee.salary)) +
      '</div><div class="modal-actions"><button class="button button-outline modal-close-action" type="button">Close</button></div></div></section>';
    document.body.appendChild(overlay);
    overlay.querySelectorAll(".modal-close,.modal-close-action").forEach(function (button) { button.addEventListener("click", function () { overlay.remove(); }); });
    overlay.addEventListener("click", function (event) { if (event.target === overlay) overlay.remove(); });
  }
  function detail(label, value) {
    return '<div class="form-field"><label>' + label + '</label><div style="font-size:12px;color:#334b62;overflow-wrap:anywhere">' + PeopleData.text(value || "—") + '</div></div>';
  }
  function field(name, label, value, type, readonly, extra) {
    return '<div class="form-field"><label for="field-' + name + '">' + label + '</label><input id="field-' + name + '" name="' + name + '" type="' + type + '" value="' + PeopleData.text(value) + '" ' + (readonly ? "readonly" : "required") + " " + (extra || "") + '></div>';
  }
  function nextId() {
    var highest = PeopleData.employees().reduce(function (max, employee) {
      var number = Number(employee.id.replace(/\D/g, "")) || 0;
      return Math.max(max, number);
    }, 2000);
    return "EMP-" + (highest + 1);
  }
  function remove(id) {
    var employee = PeopleData.employees().find(function (item) { return item.id === id; });
    if (!employee || !window.confirm("Delete " + employee.name + "? This cannot be undone.")) return;
    try { PeopleData.saveEmployees(PeopleData.employees().filter(function (item) { return item.id !== id; })); render(); PeopleData.toast("Employee deleted."); }
    catch (error) { PeopleData.toast(error.message, true); }
  }
  function exportCsv() {
    var rows = PeopleData.employees().filter(function (employee) {
      return [employee.id, employee.name, employee.email, employee.designation].join(" ").toLowerCase().indexOf(query.toLowerCase()) >= 0 &&
        (!departmentFilter || employee.departmentId === departmentFilter) && (!statusFilter || employee.status === statusFilter);
    });
    var columns = ["id", "name", "email", "phone", "department", "designation", "joiningDate", "salary", "status"];
    var csv = [columns.join(",")].concat(rows.map(function (employee) {
      return [employee.id, employee.name, employee.email, employee.phone, PeopleData.departmentName(employee.departmentId), employee.designation, employee.joiningDate, employee.salary, employee.status]
        .map(function (value) { return '"' + String(value == null ? "" : value).replace(/"/g, '""') + '"'; }).join(",");
    })).join("\r\n");
    var link = document.createElement("a");
    var objectUrl = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    link.href = objectUrl;
    link.download = "peoplehub-employees.csv";
    link.click();
    window.setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 1000);
  }
  render();
}());
