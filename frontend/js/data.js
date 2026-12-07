(function () {
  "use strict";

  var ADMIN_STORE_KEY = "sapPeople.adminDemoData.v1";

  function clone(value) {
    return JSON.parse(JSON.stringify(value));
  }

  function sampleState() {
    if (!window.EmployeeDemo) throw new Error("Sample data is unavailable. Reload the page to try again.");
    return {
      employees: clone(window.EmployeeDemo.employees),
      departments: clone(window.EmployeeDemo.departments),
      activities: clone(window.EmployeeDemo.activities || [])
    };
  }

  function readAdminState() {
    var raw = window.localStorage.getItem(ADMIN_STORE_KEY);
    if (raw === null) {
      var initial = sampleState();
      writeAdminState(initial);
      return initial;
    }

    var state;
    try {
      state = JSON.parse(raw);
    } catch (error) {
      throw new Error("Saved admin demo data is invalid. Clear this site's local storage to restore the sample data.");
    }
    if (!state || !Array.isArray(state.employees) || !Array.isArray(state.departments) ||
        !Array.isArray(state.activities)) {
      throw new Error("Saved admin demo data has an unsupported format. Clear this site's local storage to restore the sample data.");
    }
    return state;
  }

  function stateForRead() {
    return PeopleAuth.isDemo() ? sampleState() : readAdminState();
  }

  function writeAdminState(state) {
    window.localStorage.setItem(ADMIN_STORE_KEY, JSON.stringify(state));
  }

  function requireAdminDemo() {
    if (PeopleAuth.isDemo()) {
      throw new Error("The public demo is read-only. Sign in to the client-side admin demo to make local changes.");
    }
    if (!PeopleAuth.isAdmin()) {
      throw new Error("Admin demo access has expired. Sign in again to continue.");
    }
  }

  function departmentName(state, departmentId) {
    var department = state.departments.find(function (item) {
      return item.departmentId === departmentId;
    });
    return department ? department.departmentName : "Unknown department";
  }

  function employeesWithDepartment(state) {
    return state.employees.map(function (employee) {
      var result = clone(employee);
      result.departmentName = departmentName(state, employee.departmentId);
      return result;
    });
  }

  function departmentsWithCounts(state) {
    return state.departments.map(function (department) {
      var result = clone(department);
      result.employeeCount = state.employees.filter(function (employee) {
        return employee.departmentId === department.departmentId;
      }).length;
      return result;
    });
  }

  function addActivity(state, action, entityId) {
    state.activities.unshift({
      action: action,
      entityId: entityId,
      createdAt: new Date().toISOString()
    });
  }

  function requiredText(value, label) {
    var result = String(value == null ? "" : value).trim();
    if (!result) throw new Error(label + " is required.");
    return result;
  }

  function normalizedEmployee(values, state, currentId) {
    var employeeId = requiredText(values.employeeId, "Employee ID");
    var employeeName = requiredText(values.employeeName, "Employee name");
    var email = requiredText(values.email, "Email address").toLowerCase();
    var departmentId = requiredText(values.departmentId, "Department");
    var designation = requiredText(values.designation, "Designation");
    var joiningDate = requiredText(values.joiningDate, "Joining date");
    var salary = Number(values.salary);
    var gender = requiredText(values.gender, "Gender");
    var status = requiredText(values.status, "Status");

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Error("Enter a valid email address.");
    if (!state.departments.some(function (item) { return item.departmentId === departmentId; })) {
      throw new Error("Select an existing department.");
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(joiningDate) || isNaN(Date.parse(joiningDate + "T00:00:00Z"))) {
      throw new Error("Enter a valid joining date.");
    }
    if (!Number.isFinite(salary) || salary < 0) throw new Error("Salary must be a non-negative number.");
    if (["Female", "Male", "Non-binary", "Prefer not to say"].indexOf(gender) < 0) {
      throw new Error("Select a valid gender option.");
    }
    if (["Active", "Inactive"].indexOf(status) < 0) throw new Error("Select a valid employee status.");
    if (state.employees.some(function (item) { return item.employeeId === employeeId && item.employeeId !== currentId; })) {
      throw new Error("That employee ID is already in use.");
    }
    if (state.employees.some(function (item) {
      return item.employeeId !== currentId && String(item.email || "").toLowerCase() === email;
    })) {
      throw new Error("That email address is already in use.");
    }

    return {
      employeeId: employeeId,
      employeeName: employeeName,
      email: email,
      phone: String(values.phone || "").trim(),
      gender: gender,
      departmentId: departmentId,
      designation: designation,
      joiningDate: joiningDate,
      salary: salary,
      status: status
    };
  }

  function normalizedDepartment(values, state, currentId) {
    var departmentId = requiredText(values.departmentId, "Department ID");
    var departmentName = requiredText(values.departmentName, "Department name");
    var managerName = requiredText(values.managerName, "Department manager");

    if (state.departments.some(function (item) {
      return item.departmentId === departmentId && item.departmentId !== currentId;
    })) {
      throw new Error("That department ID is already in use.");
    }
    if (state.departments.some(function (item) {
      return item.departmentId !== currentId && item.departmentName.toLowerCase() === departmentName.toLowerCase();
    })) {
      throw new Error("A department with that name already exists.");
    }

    return {
      departmentId: departmentId,
      departmentName: departmentName,
      managerName: managerName,
      description: String(values.description || "").trim()
    };
  }

  function dashboardFor(state) {
    var employees = employeesWithDepartment(state);
    var departments = departmentsWithCounts(state);
    var now = new Date();
    var currentMonth = now.toISOString().slice(0, 7);
    var growth = [];

    for (var offset = 7; offset >= 0; offset -= 1) {
      var month = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
      var nextMonth = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1));
      var lastDay = new Date(nextMonth.getTime() - 86400000).toISOString().slice(0, 10);
      growth.push({
        label: new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(month),
        count: employees.filter(function (employee) { return employee.joiningDate <= lastDay; }).length
      });
    }

    return {
      totalEmployees: employees.length,
      totalDepartments: departments.length,
      activeEmployees: employees.filter(function (employee) { return employee.status === "Active"; }).length,
      joinedThisMonth: employees.filter(function (employee) {
        return employee.joiningDate.slice(0, 7) === currentMonth;
      }).length,
      departmentStats: departments,
      growth: growth,
      recentEmployees: employees.slice().sort(function (a, b) {
        return b.joiningDate.localeCompare(a.joiningDate);
      }).slice(0, 5),
      activities: state.activities.slice().sort(function (a, b) {
        return b.createdAt.localeCompare(a.createdAt);
      }).slice(0, 8)
    };
  }

  function findById(items, key, id, label) {
    var item = items.find(function (entry) { return entry[key] === id; });
    if (!item) throw new Error(label + " was not found.");
    return item;
  }

  function queryMatches(value, query) {
    return !query || String(value || "").toLowerCase().indexOf(String(query).toLowerCase()) >= 0;
  }

  function initials(name) {
    return escapeHtml(String(name || "").trim().split(/\s+/).slice(0, 2).map(function (part) {
      return part.charAt(0);
    }).join("").toUpperCase());
  }

  function escapeHtml(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (char) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char];
    });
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
    dashboard: async function () {
      return dashboardFor(stateForRead());
    },
    employees: async function (filters) {
      filters = filters || {};
      return employeesWithDepartment(stateForRead()).filter(function (employee) {
        return queryMatches([employee.employeeId, employee.employeeName, employee.email, employee.designation,
          employee.departmentName].join(" "), filters.search) &&
          (!filters.departmentId || employee.departmentId === filters.departmentId) &&
          (!filters.status || employee.status === filters.status);
      });
    },
    employee: async function (employeeId) {
      var state = stateForRead();
      return clone(findById(employeesWithDepartment(state), "employeeId", employeeId, "Employee"));
    },
    createEmployee: async function (values) {
      requireAdminDemo();
      var state = readAdminState();
      var employee = normalizedEmployee(values, state, null);
      state.employees.push(employee);
      addActivity(state, "employee.created", employee.employeeId);
      writeAdminState(state);
      return clone(employee);
    },
    updateEmployee: async function (employeeId, values) {
      requireAdminDemo();
      values = values || {};
      var state = readAdminState();
      var existing = findById(state.employees, "employeeId", employeeId, "Employee");
      if (values.employeeId !== existing.employeeId) throw new Error("Employee ID cannot be changed.");
      var employee = normalizedEmployee(values, state, employeeId);
      var index = state.employees.indexOf(existing);
      state.employees[index] = employee;
      addActivity(state, "employee.updated", employee.employeeId);
      writeAdminState(state);
      return clone(employee);
    },
    deleteEmployee: async function (employeeId) {
      requireAdminDemo();
      var state = readAdminState();
      findById(state.employees, "employeeId", employeeId, "Employee");
      state.employees = state.employees.filter(function (employee) {
        return employee.employeeId !== employeeId;
      });
      addActivity(state, "employee.deleted", employeeId);
      writeAdminState(state);
      return { success: true };
    },
    departments: async function (filters) {
      filters = filters || {};
      return departmentsWithCounts(stateForRead()).filter(function (department) {
        return queryMatches([department.departmentId, department.departmentName, department.managerName,
          department.description].join(" "), filters.search);
      });
    },
    department: async function (departmentId) {
      return clone(findById(departmentsWithCounts(stateForRead()), "departmentId", departmentId, "Department"));
    },
    createDepartment: async function (values) {
      requireAdminDemo();
      var state = readAdminState();
      var department = normalizedDepartment(values, state, null);
      state.departments.push(department);
      addActivity(state, "department.created", department.departmentId);
      writeAdminState(state);
      return clone(department);
    },
    updateDepartment: async function (departmentId, values) {
      requireAdminDemo();
      values = values || {};
      var state = readAdminState();
      var existing = findById(state.departments, "departmentId", departmentId, "Department");
      if (values.departmentId !== existing.departmentId) throw new Error("Department ID cannot be changed.");
      var department = normalizedDepartment(values, state, departmentId);
      var index = state.departments.indexOf(existing);
      state.departments[index] = department;
      addActivity(state, "department.updated", department.departmentId);
      writeAdminState(state);
      return clone(department);
    },
    deleteDepartment: async function (departmentId) {
      requireAdminDemo();
      var state = readAdminState();
      var department = findById(state.departments, "departmentId", departmentId, "Department");
      if (state.employees.some(function (employee) { return employee.departmentId === departmentId; })) {
        throw new Error("Reassign this department's employees before deleting it.");
      }
      state.departments = state.departments.filter(function (item) {
        return item.departmentId !== departmentId;
      });
      addActivity(state, "department.deleted", departmentId);
      writeAdminState(state);
      return { success: true, departmentName: department.departmentName };
    },
    initials: initials,
    escapeHtml: escapeHtml,
    text: escapeHtml,
    money: money,
    toast: toast
  };
}());
