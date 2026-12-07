(function () {
  "use strict";
  var root = document.getElementById("page-content");
  if (!root) return;
  var demo = PeopleShell.demo;
  function render() {
    var departments = PeopleData.departments();
    var employees = PeopleData.employees();
    root.innerHTML =
      (demo ? '<div class="demo-banner"><strong>Read-only demo:</strong> Department data and employee counts are sample-only. Management is disabled in this view.</div>' : "") +
      '<div class="page-heading"><div><h1>Departments</h1><p>Organize your teams and understand how they’re growing.</p></div>' +
      (demo ? "" : '<div class="heading-actions"><button class="button button-primary" id="add-department" type="button"><span aria-hidden="true">＋</span> Add department</button></div>') +
      '</div><section class="table-panel"><div class="table-scroll"><table class="data-table"><thead><tr><th>DEPARTMENT</th><th>DESCRIPTION</th><th>EMPLOYEES</th>' + (demo ? "" : "<th>ACTIONS</th>") + '</tr></thead><tbody>' +
      (departments.length ? departments.map(function (department) {
        var count = employees.filter(function (employee) { return employee.departmentId === department.id; }).length;
        return '<tr><td><div class="employee-person"><span class="metric-icon" aria-hidden="true">▤</span><span class="person-name"><strong>' + PeopleData.text(department.name) + '</strong><small>' + PeopleData.text(department.id) + '</small></span></div></td><td>' + PeopleData.text(department.description || "—") + '</td><td><strong>' + count + '</strong></td>' +
          (demo ? "" : '<td><div class="row-actions"><button class="icon-button" data-edit="' + PeopleData.text(department.id) + '" aria-label="Edit ' + PeopleData.text(department.name) + '" title="Edit">✎</button><button class="icon-button danger" data-delete="' + PeopleData.text(department.id) + '" aria-label="Delete ' + PeopleData.text(department.name) + '" title="Delete">×</button></div></td>') + '</tr>';
      }).join("") : '<tr><td colspan="' + (demo ? 3 : 4) + '"><div class="empty-state"><strong>No departments yet</strong>Add a department to organize your employees.</div></td></tr>') +
      '</tbody></table></div><div class="table-footer"><span>' + departments.length + ' departments</span><span>' + employees.length + ' employees across teams</span></div></section>';
    bind();
  }
  function bind() {
    if (demo) return;
    document.getElementById("add-department").addEventListener("click", function () { editForm(); });
    root.querySelectorAll("[data-edit]").forEach(function (button) { button.addEventListener("click", function () { editForm(button.getAttribute("data-edit")); }); });
    root.querySelectorAll("[data-delete]").forEach(function (button) { button.addEventListener("click", function () { remove(button.getAttribute("data-delete")); }); });
  }
  function editForm(id) {
    var existing = id ? PeopleData.departments().find(function (item) { return item.id === id; }) : null;
    var overlay = document.createElement("div");
    overlay.className = "overlay";
    overlay.innerHTML = '<section class="modal" role="dialog" aria-modal="true" aria-labelledby="department-form-title"><div class="modal-header"><h2 id="department-form-title">' + (existing ? "Edit department" : "Add department") + '</h2><button class="modal-close" aria-label="Close" type="button">×</button></div><form class="modal-body" id="department-form"><div class="form-grid">' +
      '<div class="form-field"><label for="department-id">Department ID</label><input id="department-id" name="id" value="' + PeopleData.text(existing ? existing.id : nextId()) + '" required ' + (existing ? "readonly" : "") + '></div>' +
      '<div class="form-field"><label for="department-name">Department name</label><input id="department-name" name="name" value="' + PeopleData.text(existing ? existing.name : "") + '" required></div>' +
      '<div class="form-field field-full"><label for="department-description">Description</label><input id="department-description" name="description" value="' + PeopleData.text(existing ? existing.description : "") + '"></div>' +
      '</div><div class="modal-actions"><button class="button button-outline modal-cancel" type="button">Cancel</button><button class="button button-primary" type="submit">Save department</button></div></form></section>';
    document.body.appendChild(overlay);
    overlay.querySelector(".modal-close").addEventListener("click", function () { overlay.remove(); });
    overlay.querySelector(".modal-cancel").addEventListener("click", function () { overlay.remove(); });
    overlay.addEventListener("click", function (event) { if (event.target === overlay) overlay.remove(); });
    overlay.querySelector("form").addEventListener("submit", function (event) {
      event.preventDefault();
      var values = new FormData(event.currentTarget);
      var department = { id: String(values.get("id")).trim(), name: String(values.get("name")).trim(), description: String(values.get("description")).trim() };
      var records = PeopleData.departments();
      if (!existing && records.some(function (item) { return item.id.toLowerCase() === department.id.toLowerCase(); })) {
        PeopleData.toast("That department ID is already in use.", true); return;
      }
      if (records.some(function (item) { return item.name.toLowerCase() === department.name.toLowerCase() && (!existing || item.id !== existing.id); })) {
        PeopleData.toast("A department with that name already exists.", true); return;
      }
      if (existing) records = records.map(function (item) { return item.id === existing.id ? department : item; });
      else records.push(department);
      try { PeopleData.saveDepartments(records); overlay.remove(); render(); PeopleData.toast(existing ? "Department updated." : "Department added."); }
      catch (error) { PeopleData.toast(error.message, true); }
    });
    overlay.querySelector("#department-name").focus();
  }
  function nextId() {
    var highest = PeopleData.departments().reduce(function (max, department) {
      return Math.max(max, Number(department.id.replace(/\D/g, "")) || 0);
    }, 0);
    return "D-" + String(highest + 1).padStart(3, "0");
  }
  function remove(id) {
    var department = PeopleData.departments().find(function (item) { return item.id === id; });
    if (!department) return;
    var assigned = PeopleData.employees().some(function (employee) { return employee.departmentId === id; });
    if (assigned) { PeopleData.toast("Move employees out of this department before deleting it.", true); return; }
    if (!window.confirm("Delete " + department.name + "? This cannot be undone.")) return;
    try { PeopleData.saveDepartments(PeopleData.departments().filter(function (item) { return item.id !== id; })); render(); PeopleData.toast("Department deleted."); }
    catch (error) { PeopleData.toast(error.message, true); }
  }
  render();
}());
