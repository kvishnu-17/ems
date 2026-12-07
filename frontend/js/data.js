(function () {
  "use strict";

  function queryString(values) {
    var params = new URLSearchParams();
    Object.keys(values || {}).forEach(function (key) {
      if (values[key] !== "" && values[key] != null) params.set(key, values[key]);
    });
    var result = params.toString();
    return result ? "?" + result : "";
  }
  function apiPath(resource, filters) {
    return (PeopleAuth.isDemo() ? "/api/demo/" : "/api/admin/") + resource + queryString(filters);
  }
  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
  }
  function initials(name) {
    return String(name || "").trim().split(/\s+/).slice(0, 2).map(function (part) {
      return part.charAt(0);
    }).join("").toUpperCase();
  }
  function money(value) {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0
    }).format(Number(value) || 0);
  }
  function toast(message, isError) {
    var old = document.querySelector(".toast");
    if (old) old.remove();
    var element = document.createElement("div");
    element.className = "toast" + (isError ? " error" : "");
    element.setAttribute("role", isError ? "alert" : "status");
    element.textContent = message;
    document.body.appendChild(element);
    window.setTimeout(function () { element.remove(); }, 3200);
  }

  window.PeopleData = {
    dashboard: function () {
      return PeopleAuth.api(apiPath("dashboard"));
    },
    employees: async function (filters) {
      var result = await PeopleAuth.api(apiPath("employees", filters));
      return result.employees;
    },
    employee: async function (employeeId) {
      var result = await PeopleAuth.api(apiPath("employees/" + encodeURIComponent(employeeId)));
      return result.employee;
    },
    createEmployee: async function (employee) {
      var result = await PeopleAuth.api(apiPath("employees"), { method: "POST", body: employee });
      return result.employee;
    },
    updateEmployee: async function (employeeId, employee) {
      var result = await PeopleAuth.api(apiPath("employees/" + encodeURIComponent(employeeId)), {
        method: "PUT",
        body: employee
      });
      return result.employee;
    },
    deleteEmployee: function (employeeId) {
      return PeopleAuth.api(apiPath("employees/" + encodeURIComponent(employeeId)), { method: "DELETE" });
    },
    departments: async function (filters) {
      var result = await PeopleAuth.api(apiPath("departments", filters));
      return result.departments;
    },
    department: async function (departmentId) {
      var result = await PeopleAuth.api(apiPath("departments/" + encodeURIComponent(departmentId)));
      return result.department;
    },
    createDepartment: async function (department) {
      var result = await PeopleAuth.api(apiPath("departments"), { method: "POST", body: department });
      return result.department;
    },
    updateDepartment: async function (departmentId, department) {
      var result = await PeopleAuth.api(apiPath("departments/" + encodeURIComponent(departmentId)), {
        method: "PUT",
        body: department
      });
      return result.department;
    },
    deleteDepartment: function (departmentId) {
      return PeopleAuth.api(apiPath("departments/" + encodeURIComponent(departmentId)), { method: "DELETE" });
    },
    initials: initials,
    escapeHtml: escapeHtml,
    text: escapeHtml,
    money: money,
    toast: toast
  };
}());
