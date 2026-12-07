(function () {
  "use strict";
  var root = document.getElementById("page-content");
  if (!root) return;
  root.innerHTML = '<div class="loading-state" role="status"><span class="loading-spinner" aria-hidden="true"></span>Loading departments…</div>';
  var demo = PeopleShell.demo;
  var departments = [];
  var search = "";

  function render() {
    var filtered = departments.filter(function (department) {
      return [department.departmentId, department.departmentName, department.managerName, department.description]
        .join(" ").toLowerCase().indexOf(search.toLowerCase()) >= 0;
    });
    root.innerHTML =
      (demo ? '<div class="demo-banner"><strong>PUBLIC DEMO · READ ONLY</strong> Fictional sample department data only. Changes are disabled.</div>' :
        '<div class="demo-banner"><strong>ADMIN DEMO · LOCAL STORAGE</strong> Changes stay in this browser; this client-side demo is not secure authentication.</div>') +
      '<div class="page-heading"><div><h1>Departments</h1><p>Organize your teams and understand how they’re growing.</p></div>' +
      (demo ? "" : '<div class="heading-actions"><button class="button button-primary" id="add-department" type="button"><span aria-hidden="true">＋</span> Add department</button></div>') +
      '</div><section class="table-panel"><div class="table-tools"><label class="search-box"><span aria-hidden="true">⌕</span><input id="department-search" type="search" placeholder="Search departments..." value="' + PeopleData.text(search) + '" aria-label="Search departments"></label></div>' +
      '<div class="table-scroll"><table class="data-table department-table"><thead><tr><th>DEPARTMENT</th><th>MANAGER</th><th>DESCRIPTION</th><th>EMPLOYEES</th>' + (demo ? "" : "<th>ACTIONS</th>") + '</tr></thead><tbody>' +
      (filtered.length ? filtered.map(function (department) {
        return '<tr><td><button class="department-name-button" data-view="' + PeopleData.text(department.departmentId) + '"><strong>' + PeopleData.text(department.departmentName) + '</strong><small>' + PeopleData.text(department.departmentId) + '</small></button></td><td>' + PeopleData.text(department.managerName) + '</td><td>' + PeopleData.text(department.description || "—") + '</td><td><strong>' + department.employeeCount + '</strong></td>' +
          (demo ? "" : '<td><div class="row-actions"><button class="icon-button" data-edit="' + PeopleData.text(department.departmentId) + '" aria-label="Edit ' + PeopleData.text(department.departmentName) + '" title="Edit">✎</button><button class="icon-button danger" data-delete="' + PeopleData.text(department.departmentId) + '" aria-label="Delete ' + PeopleData.text(department.departmentName) + '" title="Delete">×</button></div></td>') + '</tr>';
      }).join("") : '<tr><td colspan="' + (demo ? 4 : 5) + '"><div class="empty-state"><strong>No departments found</strong>Add a department or change your search.</div></td></tr>') +
      '</tbody></table></div><div class="table-footer"><span>' + filtered.length + ' of ' + departments.length + ' departments</span><span>' + departments.reduce(function (total, item) { return total + item.employeeCount; }, 0) + ' employees across teams</span></div></section>';
    bind();
  }

  function bind() {
    document.getElementById("department-search").addEventListener("input", function (event) {
      search = event.target.value;
      render();
      var input = document.getElementById("department-search");
      input.focus();
      input.setSelectionRange(search.length, search.length);
    });
    root.querySelectorAll("[data-view]").forEach(function (button) {
      button.addEventListener("click", function () { viewDepartment(button.getAttribute("data-view")); });
    });
    if (demo) return;
    document.getElementById("add-department").addEventListener("click", function () { editForm(); });
    root.querySelectorAll("[data-edit]").forEach(function (button) {
      button.addEventListener("click", function () { editForm(button.getAttribute("data-edit")); });
    });
    root.querySelectorAll("[data-delete]").forEach(function (button) {
      button.addEventListener("click", function () { remove(button.getAttribute("data-delete")); });
    });
  }

  function editForm(departmentId) {
    var existing = departmentId ? departments.find(function (item) { return item.departmentId === departmentId; }) : null;
    var overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = '<section class="modal" role="dialog" aria-modal="true" aria-labelledby="department-form-title"><div class="modal-header"><h2 id="department-form-title">' + (existing ? "Edit department" : "Add department") + '</h2><button class="modal-close" aria-label="Close" type="button">×</button></div><form class="modal-body" id="department-form"><div class="form-grid">' +
      field("departmentId", "Department ID", existing ? existing.departmentId : nextId(), existing ? "readonly" : "required") +
      field("departmentName", "Department name", existing ? existing.departmentName : "", "required") +
      field("managerName", "Department manager", existing ? existing.managerName : "", "required") +
      '<div class="form-field field-full"><label for="department-description">Description</label><textarea id="department-description" name="description" rows="3" maxlength="255">' + PeopleData.text(existing ? existing.description : "") + '</textarea></div>' +
      '</div><div class="modal-actions"><button class="button button-outline modal-cancel" type="button">Cancel</button><button class="button button-primary" type="submit">Save department</button></div></form></section>';
    document.body.appendChild(overlay);
    closeOnBackdrop(overlay);
    overlay.querySelector("#department-name").focus();
    overlay.querySelector("form").addEventListener("submit", async function (event) {
      event.preventDefault();
      if (!event.currentTarget.reportValidity()) return;
      var values = new FormData(event.currentTarget);
      var department = {
        departmentId: String(values.get("departmentId")).trim(),
        departmentName: String(values.get("departmentName")).trim(),
        managerName: String(values.get("managerName")).trim(),
        description: String(values.get("description")).trim()
      };
      try {
        if (existing) await PeopleData.updateDepartment(existing.departmentId, department);
        else await PeopleData.createDepartment(department);
        await reload();
        overlay.remove();
        PeopleData.toast(existing ? "Department updated." : "Department added.");
      } catch (error) {
        PeopleData.toast(error.message, true);
      }
    });
  }

  function field(name, label, value, validation) {
    var inputId = name === "departmentId" ? "department-id" : name === "departmentName" ? "department-name" : "department-manager";
    return '<div class="form-field"><label for="' + inputId + '">' + label + '</label><input id="' + inputId + '" name="' + name + '" value="' + PeopleData.text(value) + '" ' + validation + '></div>';
  }

  function closeOnBackdrop(overlay) {
    overlay.querySelectorAll(".modal-close,.modal-cancel").forEach(function (button) {
      button.addEventListener("click", function () { overlay.remove(); });
    });
    overlay.addEventListener("click", function (event) { if (event.target === overlay) overlay.remove(); });
  }

  async function viewDepartment(departmentId) {
    try {
      var results = await Promise.all([PeopleData.department(departmentId), PeopleData.employees()]);
      var department = results[0];
      var members = results[1].filter(function (employee) { return employee.departmentId === departmentId; });
      var overlay = document.createElement("div");
      overlay.className = "overlay";
      overlay.innerHTML = '<section class="modal" role="dialog" aria-modal="true" aria-labelledby="department-details-title"><div class="modal-header"><h2 id="department-details-title">Department details</h2><button class="modal-close" type="button" aria-label="Close">×</button></div><div class="modal-body"><div class="form-grid">' +
        detail("Department", department.departmentName) + detail("Department ID", department.departmentId) +
        detail("Manager", department.managerName) + detail("Employees", department.employeeCount) +
        '<div class="form-field field-full"><label>Description</label><div class="detail-value">' + PeopleData.text(department.description || "—") + '</div></div></div>' +
        '<div class="member-list"><h3>Team members</h3>' + (members.length ? members.map(function (employee) {
          return '<div class="member-row"><span class="person-avatar">' + PeopleData.initials(employee.employeeName) + '</span><span><strong>' + PeopleData.text(employee.employeeName) + '</strong><small>' + PeopleData.text(employee.designation) + '</small></span></div>';
        }).join("") : '<p class="muted">No employees are assigned to this department.</p>') + '</div>' +
        '<div class="modal-actions"><button class="button button-outline modal-cancel" type="button">Close</button></div></div></section>';
      document.body.appendChild(overlay);
      closeOnBackdrop(overlay);
    } catch (error) {
      PeopleData.toast(error.message, true);
    }
  }

  function detail(label, value) {
    return '<div class="form-field"><label>' + label + '</label><div class="detail-value">' + PeopleData.text(value == null ? "—" : value) + '</div></div>';
  }

  function nextId() {
    var highest = departments.reduce(function (max, department) {
      return Math.max(max, Number(department.departmentId.replace(/\D/g, "")) || 0);
    }, 0);
    return "D-" + String(highest + 1).padStart(3, "0");
  }

  async function remove(departmentId) {
    var department = departments.find(function (item) { return item.departmentId === departmentId; });
    if (!department || !window.confirm("Delete " + department.departmentName + "? This cannot be undone.")) return;
    try {
      await PeopleData.deleteDepartment(departmentId);
      await reload();
      PeopleData.toast("Department deleted.");
    } catch (error) {
      PeopleData.toast(error.message, true);
    }
  }

  async function reload() {
    departments = await PeopleData.departments();
    render();
  }

  async function initialize() {
    try {
      departments = await PeopleData.departments();
      render();
      if (!demo && new URLSearchParams(window.location.search).get("create") === "1") editForm();
    } catch (error) {
      root.innerHTML = '<div class="notice notice-info" role="alert">' + PeopleData.text(error.message) + '</div>';
    }
  }

  initialize();
}());
