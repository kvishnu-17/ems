(function () {
  "use strict";

  function monthsAgo(months, day) {
    var now = new Date();
    var month = now.getUTCMonth() - months;
    var sampleDay = day || 12;
    if (months === 0) sampleDay = Math.min(sampleDay, Math.max(1, now.getUTCDate() - 1));
    return new Date(Date.UTC(now.getUTCFullYear(), month, sampleDay))
      .toISOString().slice(0, 10);
  }

  function daysAgo(days) {
    return new Date(Date.now() - days * 86400000).toISOString();
  }

  window.EmployeeDemo = {
    employees: [
      { employeeId: "EMP-1042", employeeName: "Ava Morgan", email: "ava.morgan@example.test", phone: "+1 202 555 0102", gender: "Female", departmentId: "D-ENG", designation: "Senior Product Designer", joiningDate: monthsAgo(0, 8), salary: 118000, status: "Active" },
      { employeeId: "EMP-1038", employeeName: "Noah Bennett", email: "noah.bennett@example.test", phone: "+1 202 555 0114", gender: "Male", departmentId: "D-ENG", designation: "Software Engineer", joiningDate: monthsAgo(1, 10), salary: 132000, status: "Active" },
      { employeeId: "EMP-1031", employeeName: "Mia Chen", email: "mia.chen@example.test", phone: "+1 202 555 0126", gender: "Female", departmentId: "D-PEO", designation: "People Partner", joiningDate: monthsAgo(2, 18), salary: 96000, status: "Active" },
      { employeeId: "EMP-1026", employeeName: "Ethan Brooks", email: "ethan.brooks@example.test", phone: "+1 202 555 0138", gender: "Male", departmentId: "D-MKT", designation: "Brand Strategist", joiningDate: monthsAgo(3, 24), salary: 91000, status: "Active" },
      { employeeId: "EMP-1019", employeeName: "Sofia Patel", email: "sofia.patel@example.test", phone: "+1 202 555 0141", gender: "Female", departmentId: "D-FIN", designation: "Financial Analyst", joiningDate: monthsAgo(4, 5), salary: 87500, status: "Inactive" },
      { employeeId: "EMP-1012", employeeName: "Lucas Reed", email: "lucas.reed@example.test", phone: "+1 202 555 0153", gender: "Male", departmentId: "D-ENG", designation: "QA Engineer", joiningDate: monthsAgo(5, 15), salary: 99000, status: "Active" },
      { employeeId: "EMP-1007", employeeName: "Isabella James", email: "isabella.james@example.test", phone: "+1 202 555 0165", gender: "Female", departmentId: "D-PEO", designation: "Talent Specialist", joiningDate: monthsAgo(6, 9), salary: 82000, status: "Active" },
      { employeeId: "EMP-1003", employeeName: "Oliver Kim", email: "oliver.kim@example.test", phone: "+1 202 555 0177", gender: "Male", departmentId: "D-MKT", designation: "Content Designer", joiningDate: monthsAgo(7, 21), salary: 88000, status: "Active" }
    ],
    departments: [
      { departmentId: "D-ENG", departmentName: "Engineering", managerName: "Jordan Lee", description: "Product engineering and quality" },
      { departmentId: "D-PEO", departmentName: "People & Culture", managerName: "Taylor Brooks", description: "Talent and employee experience" },
      { departmentId: "D-MKT", departmentName: "Marketing", managerName: "Casey Rivera", description: "Brand, content and growth" },
      { departmentId: "D-FIN", departmentName: "Finance", managerName: "Morgan Ellis", description: "Planning and financial operations" }
    ],
    activities: [
      { action: "employee.joined", entityId: "EMP-1042", createdAt: daysAgo(2) },
      { action: "employee.updated", entityId: "EMP-1038", createdAt: daysAgo(4) },
      { action: "department.updated", entityId: "D-ENG", createdAt: daysAgo(7) }
    ]
  };
}());
