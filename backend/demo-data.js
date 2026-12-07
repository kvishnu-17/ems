"use strict";

function dateMonthsAgo(monthsAgo, day) {
  const date = new Date();
  const dateOfMonth = Math.min(date.getUTCDate(), day || 8);
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() - monthsAgo, dateOfMonth))
    .toISOString().slice(0, 10);
}

const departments = [
  { departmentId: "D-ENG", departmentName: "Engineering", managerName: "Alex Morgan", description: "Product engineering and quality" },
  { departmentId: "D-PEO", departmentName: "People & Culture", managerName: "Taylor Reed", description: "Talent and employee experience" },
  { departmentId: "D-MKT", departmentName: "Marketing", managerName: "Sam Jordan", description: "Brand, content and growth" },
  { departmentId: "D-FIN", departmentName: "Finance", managerName: "Jamie Chen", description: "Planning and financial operations" }
];

const employees = [
  { employeeId: "EMP-1042", employeeName: "Ava Morgan", email: "ava.morgan@example.test", phone: "+1 415 555 0102", gender: "Female", departmentId: "D-ENG", designation: "Senior Product Designer", joiningDate: dateMonthsAgo(0), status: "Active" },
  { employeeId: "EMP-1038", employeeName: "Noah Bennett", email: "noah.bennett@example.test", phone: "+1 415 555 0114", gender: "Male", departmentId: "D-ENG", designation: "Software Engineer", joiningDate: dateMonthsAgo(1), status: "Active" },
  { employeeId: "EMP-1031", employeeName: "Mia Chen", email: "mia.chen@example.test", phone: "+1 415 555 0126", gender: "Female", departmentId: "D-PEO", designation: "People Partner", joiningDate: dateMonthsAgo(2), status: "Active" },
  { employeeId: "EMP-1026", employeeName: "Ethan Brooks", email: "ethan.brooks@example.test", phone: "+1 415 555 0138", gender: "Male", departmentId: "D-MKT", designation: "Brand Strategist", joiningDate: dateMonthsAgo(3), status: "Active" },
  { employeeId: "EMP-1019", employeeName: "Sofia Patel", email: "sofia.patel@example.test", phone: "+1 415 555 0141", gender: "Female", departmentId: "D-FIN", designation: "Financial Analyst", joiningDate: dateMonthsAgo(4), status: "Inactive" },
  { employeeId: "EMP-1012", employeeName: "Lucas Reed", email: "lucas.reed@example.test", phone: "+1 415 555 0153", gender: "Male", departmentId: "D-ENG", designation: "QA Engineer", joiningDate: dateMonthsAgo(5), status: "Active" },
  { employeeId: "EMP-1007", employeeName: "Isabella James", email: "isabella.james@example.test", phone: "+1 415 555 0165", gender: "Female", departmentId: "D-PEO", designation: "Talent Specialist", joiningDate: dateMonthsAgo(6), status: "Active" },
  { employeeId: "EMP-1003", employeeName: "Oliver Kim", email: "oliver.kim@example.test", phone: "+1 415 555 0177", gender: "Male", departmentId: "D-MKT", designation: "Content Designer", joiningDate: dateMonthsAgo(7), status: "Active" }
];

module.exports = { departments, employees };
