(function () {
  "use strict";
  var EMPLOYEES_KEY = "peoplehub.adminEmployees";
  var DEPARTMENTS_KEY = "peoplehub.adminDepartments";
  var seedEmployees = [
    { id: "EMP-2041", name: "Jordan Lee", email: "jordan.lee@example.test", phone: "+1 415 555 0201", departmentId: "D-ENG", designation: "Platform Engineer", joiningDate: "2024-06-03", salary: 124000, status: "Active" },
    { id: "EMP-2037", name: "Priya Shah", email: "priya.shah@example.test", phone: "+1 415 555 0202", departmentId: "D-PEO", designation: "People Operations Lead", joiningDate: "2024-04-15", salary: 105000, status: "Active" },
    { id: "EMP-2032", name: "Theo Martin", email: "theo.martin@example.test", phone: "+1 415 555 0203", departmentId: "D-MKT", designation: "Marketing Analyst", joiningDate: "2024-02-19", salary: 89000, status: "Active" }
  ];
  var seedDepartments = [
    { id: "D-ENG", name: "Engineering", description: "Product engineering and quality" },
    { id: "D-PEO", name: "People & Culture", description: "Talent and employee experience" },
    { id: "D-MKT", name: "Marketing", description: "Brand, content and growth" },
    { id: "D-FIN", name: "Finance", description: "Planning and financial operations" }
  ];

  function read(key, fallback) {
    var raw;
    try {
      raw = window.localStorage.getItem(key);
    } catch (error) {
      throw new Error("Browser storage is unavailable. Enable local storage to use the administrator demo.");
    }
    if (!raw) return fallback.map(function (item) { return Object.assign({}, item); });
    try {
      var value = JSON.parse(raw);
      if (!Array.isArray(value)) throw new Error("Stored data is not a list.");
      return value;
    } catch (error) {
      throw new Error("Saved employee data could not be read. Clear this site's local demo storage to restore it.");
    }
  }
  function allEmployees() {
    return PeopleAuth.isDemo() ? EmployeeDemo.employees.map(function (item) { return Object.assign({}, item); }) : read(EMPLOYEES_KEY, seedEmployees);
  }
  function allDepartments() {
    return PeopleAuth.isDemo() ? EmployeeDemo.departments.map(function (item) { return Object.assign({}, item); }) : read(DEPARTMENTS_KEY, seedDepartments);
  }
  function save(key, records) {
    if (!PeopleAuth.canManage()) throw new Error("Changes are available only in the local administrator demo.");
    try {
      window.localStorage.setItem(key, JSON.stringify(records));
    } catch (error) {
      throw new Error("Your browser could not save these changes. Check available local storage and try again.");
    }
  }
  function byId(id) { return allDepartments().find(function (department) { return department.id === id; }); }
  function departmentName(id) { return (byId(id) || {}).name || "Unassigned"; }
  function initials(name) {
    return name.trim().split(/\s+/).slice(0, 2).map(function (part) { return part.charAt(0); }).join("").toUpperCase();
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function money(value) {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }).format(Number(value) || 0);
  }
  function saveEmployees(records) { save(EMPLOYEES_KEY, records); }
  function saveDepartments(records) { save(DEPARTMENTS_KEY, records); }
  function safeText(value) { return escapeHtml(value); }
  function toast(message, isError) {
    var old = document.querySelector(".toast");
    if (old) old.remove();
    var element = document.createElement("div");
    element.className = "toast" + (isError ? " error" : "");
    element.setAttribute("role", "status");
    element.textContent = message;
    document.body.appendChild(element);
    window.setTimeout(function () { element.remove(); }, 3200);
  }
  window.PeopleData = {
    employees: allEmployees,
    departments: allDepartments,
    departmentName: departmentName,
    initials: initials,
    escapeHtml: escapeHtml,
    text: safeText,
    money: money,
    saveEmployees: saveEmployees,
    saveDepartments: saveDepartments,
    toast: toast
  };
}());
