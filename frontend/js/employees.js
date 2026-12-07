(function () {
  "use strict";
  var root = document.getElementById("page-content");
  if (!root) return;
  root.innerHTML = '<div class="loading-state" role="status"><span class="loading-spinner" aria-hidden="true"></span>Loading employees…</div>';
  var demo = PeopleShell.demo;
  var employees = [];
  var departments = [];
  var query = "";
  var departmentFilter = "";
  var statusFilter = "";
  var sortBy = "name";

  function render() {
    var filtered = employees.filter(function (employee) {
      var matchesQuery = [employee.employeeId, employee.employeeName, employee.email, employee.designation, employee.departmentName]
        .join(" ").toLowerCase().indexOf(query.toLowerCase()) >= 0;
      return matchesQuery && (!departmentFilter || employee.departmentId === departmentFilter) &&
        (!statusFilter || employee.status === statusFilter);
    }).sort(function (a, b) {
      var left = sortBy === "name" ? a.employeeName : sortBy === "joiningDate" ? a.joiningDate :
        sortBy === "department" ? a.departmentName : a.employeeId;
      var right = sortBy === "name" ? b.employeeName : sortBy === "joiningDate" ? b.joiningDate :
        sortBy === "department" ? b.departmentName : b.employeeId;
      return String(left || "").localeCompare(String(right || ""), undefined, { numeric: true });
    });
    root.innerHTML =
      (demo ? '<div class="demo-banner"><strong>PUBLIC DEMO · READ ONLY</strong> Fictional sample employee data only. Changes are disabled.</div>' :
        '<div class="demo-banner"><strong>ADMIN DEMO · LOCAL STORAGE</strong> Changes stay in this browser; this client-side demo is not secure authentication.</div>') +
      '<div class="page-heading"><div><h1>Employees</h1><p>Manage your people and keep their details up to date.</p></div><div class="heading-actions">' +
      (demo ? "" : '<button id="export-csv" class="button button-outline" type="button"><span aria-hidden="true">↓</span> Export CSV</button><button id="add-employee" class="button button-primary" type="button"><span aria-hidden="true">＋</span> Add employee</button>') +
      '</div></div><section class="table-panel"><div class="table-tools"><label class="search-box"><span aria-hidden="true">⌕</span><input id="employee-search" type="search" placeholder="Search employees..." value="' + PeopleData.text(query) + '" aria-label="Search employees"></label>' +
      '<select id="department-filter" class="filter-select" aria-label="Filter by department"><option value="">All departments</option>' +
      departments.map(function (item) { return '<option value="' + PeopleData.text(item.departmentId) + '"' + (departmentFilter === item.departmentId ? " selected" : "") + '>' + PeopleData.text(item.departmentName) + '</option>'; }).join("") + '</select>' +
      '<select id="status-filter" class="filter-select" aria-label="Filter by status"><option value="">All statuses</option><option value="Active"' + (statusFilter === "Active" ? " selected" : "") + '>Active</option><option value="Inactive"' + (statusFilter === "Inactive" ? " selected" : "") + '>Inactive</option></select>' +
      '<select id="sort-select" class="sort-select" aria-label="Sort employees"><option value="name"' + (sortBy === "name" ? " selected" : "") + '>Sort: Name</option><option value="joiningDate"' + (sortBy === "joiningDate" ? " selected" : "") + '>Sort: Join date</option><option value="department"' + (sortBy === "department" ? " selected" : "") + '>Sort: Department</option><option value="employeeId"' + (sortBy === "employeeId" ? " selected" : "") + '>Sort: Employee ID</option></select></div>' +
      '<div class="table-scroll"><table class="data-table"><thead><tr><th>EMPLOYEE</th><th>EMPLOYEE ID</th><th>DEPARTMENT</th><th>JOINING DATE</th><th>STATUS</th><th>' + (demo ? "VIEW" : "ACTIONS") + '</th></tr></thead><tbody>' +
      (filtered.length ? filtered.map(row).join("") : '<tr><td colspan="6"><div class="empty-state"><strong>No employees found</strong>Try changing your search or filters.</div></td></tr>') +
      '</tbody></table></div><div class="table-footer"><span>Showing ' + filtered.length + ' of ' + employees.length + ' employees</span><span>' + (demo ? "Read-only sample data" : "Saved in this browser") + '</span></div></section>';
    bind();
  }

  function row(employee) {
    var date = new Intl.DateTimeFormat("en", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" })
      .format(new Date(employee.joiningDate + "T00:00:00Z"));
    return '<tr><td><div class="employee-person"><span class="person-avatar">' + PeopleData.initials(employee.employeeName) + '</span><span class="person-name"><strong>' + PeopleData.text(employee.employeeName) + '</strong><small>' + PeopleData.text(employee.email) + '</small></span></div></td><td>' + PeopleData.text(employee.employeeId) + '</td><td>' + PeopleData.text(employee.departmentName) + '<br><small class="muted">' + PeopleData.text(employee.designation) + '</small></td><td>' + date + '</td><td><span class="status-badge ' + (employee.status === "Active" ? "" : "inactive") + '">' + PeopleData.text(employee.status) + '</span></td>' +
      '<td><div class="row-actions"><button class="icon-button" data-view="' + PeopleData.text(employee.employeeId) + '" aria-label="View ' + PeopleData.text(employee.employeeName) + '" title="View">◉</button>' +
      (demo ? "" : '<button class="icon-button" data-edit="' + PeopleData.text(employee.employeeId) + '" aria-label="Edit ' + PeopleData.text(employee.employeeName) + '" title="Edit">✎</button><button class="icon-button danger" data-delete="' + PeopleData.text(employee.employeeId) + '" aria-label="Delete ' + PeopleData.text(employee.employeeName) + '" title="Delete">×</button>') +
      '</div></td></tr>';
  }

  function bind() {
    document.getElementById("employee-search").addEventListener("input", function (event) {
      query = event.target.value;
      render();
      var search = document.getElementById("employee-search");
      search.focus();
      search.setSelectionRange(query.length, query.length);
    });
    document.getElementById("department-filter").addEventListener("change", function (event) { departmentFilter = event.target.value; render(); });
    document.getElementById("status-filter").addEventListener("change", function (event) { statusFilter = event.target.value; render(); });
    document.getElementById("sort-select").addEventListener("change", function (event) { sortBy = event.target.value; render(); });
    root.querySelectorAll("[data-view]").forEach(function (button) {
      button.addEventListener("click", function () { viewEmployee(button.getAttribute("data-view")); });
    });
    if (demo) return;
    document.getElementById("add-employee").addEventListener("click", function () { showForm(); });
    document.getElementById("export-csv").addEventListener("click", exportCsv);
    root.querySelectorAll("[data-edit]").forEach(function (button) {
      button.addEventListener("click", function () { showForm(button.getAttribute("data-edit")); });
    });
    root.querySelectorAll("[data-delete]").forEach(function (button) {
      button.addEventListener("click", function () { remove(button.getAttribute("data-delete")); });
    });
  }

  function showForm(employeeId) {
    var existing = employeeId ? employees.find(function (item) { return item.employeeId === employeeId; }) : null;
    var overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = '<section class="modal" role="dialog" aria-modal="true" aria-labelledby="employee-form-title"><div class="modal-header"><h2 id="employee-form-title">' + (existing ? "Edit employee" : "Add employee") + '</h2><button class="modal-close" type="button" aria-label="Close">×</button></div><form id="employee-form" class="modal-body"><div class="form-grid">' +
      field("employeeId", "Employee ID", existing ? existing.employeeId : nextId(), "text", true, existing ? "readonly" : "") +
      field("employeeName", "Employee name", existing ? existing.employeeName : "", "text", true) +
      field("email", "Email address", existing ? existing.email : "", "email", true) +
      field("phone", "Phone number", existing ? existing.phone : "", "tel", false) +
      '<div class="form-field"><label for="field-gender">Gender</label><select id="field-gender" name="gender" required>' +
      option("Female", existing && existing.gender) + option("Male", existing && existing.gender) + option("Non-binary", existing && existing.gender) + option("Prefer not to say", existing && existing.gender) + '</select></div>' +
      '<div class="form-field"><label for="field-departmentId">Department</label><select id="field-departmentId" name="departmentId" required>' +
      departments.map(function (department) { return '<option value="' + PeopleData.text(department.departmentId) + '"' + (existing && existing.departmentId === department.departmentId ? " selected" : "") + '>' + PeopleData.text(department.departmentName) + '</option>'; }).join("") + '</select></div>' +
      field("designation", "Designation", existing ? existing.designation : "", "text", true) +
      field("joiningDate", "Joining date", existing ? existing.joiningDate : new Date().toISOString().slice(0, 10), "date", true) +
      field("salary", "Annual salary (USD)", existing ? existing.salary : "", "number", true, 'min="0" step="0.01"') +
      '<div class="form-field"><label for="field-status">Status</label><select id="field-status" name="status"><option value="Active"' + (!existing || existing.status === "Active" ? " selected" : "") + '>Active</option><option value="Inactive"' + (existing && existing.status === "Inactive" ? " selected" : "") + '>Inactive</option></select></div>' +
      '</div><div class="modal-actions"><button class="button button-outline modal-cancel" type="button">Cancel</button><button class="button button-primary" type="submit">Save employee</button></div></form></section>';
    document.body.appendChild(overlay);
    closeOnBackdrop(overlay);
    overlay.querySelector("#field-employeeName").focus();
    overlay.querySelector("form").addEventListener("submit", async function (event) {
      event.preventDefault();
      if (!event.currentTarget.reportValidity()) return;
      var values = new FormData(event.currentTarget);
      var employee = {};
      values.forEach(function (value, key) { employee[key] = value; });
      employee.salary = Number(employee.salary);
      try {
        if (existing) await PeopleData.updateEmployee(existing.employeeId, employee);
        else await PeopleData.createEmployee(employee);
        await reload();
        overlay.remove();
        PeopleData.toast(existing ? "Employee updated." : "Employee added.");
      } catch (error) {
        PeopleData.toast(error.message, true);
      }
    });
  }

  function option(value, selected) {
    return '<option value="' + value + '"' + (selected === value ? " selected" : "") + '>' + value + '</option>';
  }

  function viewEmployee(employeeId) {
    var employee = employees.find(function (item) { return item.employeeId === employeeId; });
    if (!employee) return;
    var overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = '<section class="modal" role="dialog" aria-modal="true" aria-labelledby="employee-details-title"><div class="modal-header"><h2 id="employee-details-title">Employee details</h2><button class="modal-close" type="button" aria-label="Close">×</button></div><div class="modal-body"><div class="employee-person detail-person"><span class="person-avatar">' + PeopleData.initials(employee.employeeName) + '</span><span class="person-name"><strong>' + PeopleData.text(employee.employeeName) + '</strong><small>' + PeopleData.text(employee.designation) + '</small></span><span class="status-badge ' + (employee.status === "Active" ? "" : "inactive") + '">' + PeopleData.text(employee.status) + '</span></div><div class="form-grid">' +
      detail("Employee ID", employee.employeeId) + detail("Department", employee.departmentName) +
      detail("Email", employee.email) + detail("Phone", employee.phone || "—") +
      detail("Gender", employee.gender) + detail("Joining date", employee.joiningDate) +
      (demo ? "" : detail("Annual salary", PeopleData.money(employee.salary))) +
      '</div><div class="modal-actions"><button class="button button-outline modal-cancel" type="button">Close</button></div></div></section>';
    document.body.appendChild(overlay);
    closeOnBackdrop(overlay);
  }

  function detail(label, value) {
    return '<div class="form-field"><label>' + label + '</label><div class="detail-value">' + PeopleData.text(value || "—") + '</div></div>';
  }

  function field(name, label, value, type, required, extra) {
    return '<div class="form-field"><label for="field-' + name + '">' + label + '</label><input id="field-' + name + '" name="' + name + '" type="' + type + '" value="' + PeopleData.text(value) + '" ' + (required ? "required" : "") + " " + (extra || "") + '></div>';
  }

  function closeOnBackdrop(overlay) {
    overlay.querySelectorAll(".modal-close,.modal-cancel").forEach(function (button) {
      button.addEventListener("click", function () { overlay.remove(); });
    });
    overlay.addEventListener("click", function (event) { if (event.target === overlay) overlay.remove(); });
  }

  function nextId() {
    var highest = employees.reduce(function (max, employee) {
      return Math.max(max, Number(employee.employeeId.replace(/\D/g, "")) || 0);
    }, 2000);
    return "EMP-" + (highest + 1);
  }

  async function remove(employeeId) {
    var employee = employees.find(function (item) { return item.employeeId === employeeId; });
    if (!employee || !window.confirm("Delete " + employee.employeeName + "? This cannot be undone.")) return;
    try {
      await PeopleData.deleteEmployee(employeeId);
      await reload();
      PeopleData.toast("Employee deleted.");
    } catch (error) {
      PeopleData.toast(error.message, true);
    }
  }

  function exportCsv() {
    var columns = ["employeeId", "employeeName", "email", "phone", "gender", "departmentName", "designation", "joiningDate", "salary", "status"];
    var csv = [columns.join(",")].concat(employees.filter(function (employee) {
      return [employee.employeeId, employee.employeeName, employee.email, employee.designation, employee.departmentName]
        .join(" ").toLowerCase().indexOf(query.toLowerCase()) >= 0 &&
        (!departmentFilter || employee.departmentId === departmentFilter) && (!statusFilter || employee.status === statusFilter);
    }).map(function (employee) {
      return columns.map(function (key) {
        var value = employee[key] == null ? "" : employee[key];
        return '"' + String(value).replace(/"/g, '""') + '"';
      }).join(",");
    })).join("\r\n");
    var link = document.createElement("a");
    var objectUrl = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8" }));
    link.href = objectUrl;
    link.download = "sap-people-employees.csv";
    link.click();
    window.setTimeout(function () { URL.revokeObjectURL(objectUrl); }, 1000);
  }

  async function reload() {
    employees = await PeopleData.employees();
    render();
  }

  async function initialize() {
    try {
      var results = await Promise.all([PeopleData.employees(), PeopleData.departments()]);
      employees = results[0];
      departments = results[1];
      render();
      if (!demo && new URLSearchParams(window.location.search).get("create") === "1") showForm();
    } catch (error) {
      root.innerHTML = '<div class="notice notice-info" role="alert">' + PeopleData.text(error.message) + '</div>';
    }
  }

  initialize();
}());
