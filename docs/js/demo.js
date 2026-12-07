(function () {
  "use strict";
  window.EmployeeDemo = {
    employees: [
      { id: "EMP-1042", name: "Ava Morgan", email: "ava.morgan@example.test", phone: "+1 415 555 0102", departmentId: "D-ENG", designation: "Senior Product Designer", joiningDate: "2024-02-12", salary: 118000, status: "Active" },
      { id: "EMP-1038", name: "Noah Bennett", email: "noah.bennett@example.test", phone: "+1 415 555 0114", departmentId: "D-ENG", designation: "Software Engineer", joiningDate: "2023-10-03", salary: 132000, status: "Active" },
      { id: "EMP-1031", name: "Mia Chen", email: "mia.chen@example.test", phone: "+1 415 555 0126", departmentId: "D-PEO", designation: "People Partner", joiningDate: "2023-07-18", salary: 96000, status: "Active" },
      { id: "EMP-1026", name: "Ethan Brooks", email: "ethan.brooks@example.test", phone: "+1 415 555 0138", departmentId: "D-MKT", designation: "Brand Strategist", joiningDate: "2023-04-24", salary: 91000, status: "Active" },
      { id: "EMP-1019", name: "Sofia Patel", email: "sofia.patel@example.test", phone: "+1 415 555 0141", departmentId: "D-FIN", designation: "Financial Analyst", joiningDate: "2022-12-05", salary: 87500, status: "Inactive" },
      { id: "EMP-1012", name: "Lucas Reed", email: "lucas.reed@example.test", phone: "+1 415 555 0153", departmentId: "D-ENG", designation: "QA Engineer", joiningDate: "2022-08-15", salary: 99000, status: "Active" },
      { id: "EMP-1007", name: "Isabella James", email: "isabella.james@example.test", phone: "+1 415 555 0165", departmentId: "D-PEO", designation: "Talent Specialist", joiningDate: "2022-05-09", salary: 82000, status: "Active" },
      { id: "EMP-1003", name: "Oliver Kim", email: "oliver.kim@example.test", phone: "+1 415 555 0177", departmentId: "D-MKT", designation: "Content Designer", joiningDate: "2022-02-21", salary: 88000, status: "Active" }
    ],
    departments: [
      { id: "D-ENG", name: "Engineering", description: "Product engineering and quality" },
      { id: "D-PEO", name: "People & Culture", description: "Talent and employee experience" },
      { id: "D-MKT", name: "Marketing", description: "Brand, content and growth" },
      { id: "D-FIN", name: "Finance", description: "Planning and financial operations" }
    ]
  };
}());
