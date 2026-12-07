"use strict";

const crypto = require("node:crypto");
const path = require("node:path");
const { promisify } = require("node:util");
const express = require("express");
const session = require("express-session");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const { createSessionStore } = require("./database");
const demoData = require("./demo-data");

const scrypt = promisify(crypto.scrypt);
const FRONTEND_DIR = path.join(__dirname, "..", "frontend");
const SESSION_TTL_MS = 8 * 60 * 60 * 1000;
const GENDERS = new Set(["Female", "Male", "Non-binary", "Prefer not to say"]);
const STATUSES = new Set(["Active", "Inactive"]);
const SORT_COLUMNS = {
  employeeId: "e.employee_id",
  name: "e.employee_name",
  department: "d.department_name",
  joiningDate: "e.joining_date",
  status: "e.employee_status"
};
const DEPARTMENT_SORT_COLUMNS = {
  name: "d.department_name",
  employeeCount: "employee_count"
};

class ValidationError extends Error {}

function escapeLike(value) {
  return value.replace(/[\\%_]/g, "\\$&");
}

function requiredText(value, label, maxLength, options) {
  if (typeof value !== "string") throw new ValidationError(label + " is required.");
  const trimmed = value.trim();
  if (!trimmed) throw new ValidationError(label + " is required.");
  if (trimmed.length > maxLength) throw new ValidationError(label + " must be " + maxLength + " characters or fewer.");
  if (options && options.pattern && !options.pattern.test(trimmed)) {
    throw new ValidationError(options.message || label + " has an invalid format.");
  }
  return trimmed;
}

function validateEmployee(input, creating) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new ValidationError("Provide employee details.");
  const salary = typeof input.salary === "number" ? input.salary :
    typeof input.salary === "string" && input.salary.trim() ? Number(input.salary) : NaN;
  const employee = {
    employeeId: requiredText(input.employeeId, "Employee ID", 12, {
      pattern: /^[A-Za-z0-9][A-Za-z0-9_-]*$/,
      message: "Employee ID may contain letters, numbers, hyphens, and underscores."
    }).toUpperCase(),
    employeeName: requiredText(input.employeeName, "Employee name", 80),
    email: requiredText(input.email, "Email address", 241).toLowerCase(),
    phone: input.phone == null ? "" : typeof input.phone === "string" ? input.phone.trim() : null,
    gender: requiredText(input.gender, "Gender", 30),
    departmentId: requiredText(input.departmentId, "Department", 12).toUpperCase(),
    designation: requiredText(input.designation, "Designation", 80),
    joiningDate: requiredText(input.joiningDate, "Joining date", 10),
    salary: salary,
    status: requiredText(input.status, "Status", 10)
  };
  if (employee.phone === null) throw new ValidationError("Phone number must be text.");
  if (employee.phone.length > 30) throw new ValidationError("Phone number must be 30 characters or fewer.");
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(employee.email)) throw new ValidationError("Enter a valid email address.");
  if (!GENDERS.has(employee.gender)) throw new ValidationError("Select a valid gender.");
  const joiningDate = new Date(employee.joiningDate + "T00:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(employee.joiningDate) ||
      Number.isNaN(joiningDate.valueOf()) ||
      joiningDate.toISOString().slice(0, 10) !== employee.joiningDate) {
    throw new ValidationError("Enter a valid joining date.");
  }
  if (!Number.isFinite(employee.salary) || employee.salary < 0 || employee.salary > 999999999 ||
      Math.round(employee.salary * 100) !== employee.salary * 100) {
    throw new ValidationError("Salary must be a non-negative amount with at most two decimal places.");
  }
  if (!STATUSES.has(employee.status)) throw new ValidationError("Select a valid employee status.");
  if (!creating) delete employee.employeeId;
  return employee;
}

function validateDepartment(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) throw new ValidationError("Provide department details.");
  if (input.description != null && typeof input.description !== "string") {
    throw new ValidationError("Description must be text.");
  }
  const department = {
    departmentId: requiredText(input.departmentId, "Department ID", 12, {
      pattern: /^[A-Za-z0-9][A-Za-z0-9_-]*$/,
      message: "Department ID may contain letters, numbers, hyphens, and underscores."
    }).toUpperCase(),
    departmentName: requiredText(input.departmentName, "Department name", 80),
    managerName: requiredText(input.managerName, "Department manager", 80),
    description: typeof input.description === "string" ? input.description.trim() : ""
  };
  if (department.description.length > 255) throw new ValidationError("Description must be 255 characters or fewer.");
  return department;
}

function toEmployee(row) {
  return {
    employeeId: row.employee_id,
    employeeName: row.employee_name,
    email: row.email_address,
    phone: row.phone_number,
    gender: row.gender,
    departmentId: row.department_id,
    departmentName: row.department_name,
    designation: row.designation,
    joiningDate: row.joining_date,
    salary: row.annual_salary,
    status: row.employee_status
  };
}

function toDepartment(row) {
  return {
    departmentId: row.department_id,
    departmentName: row.department_name,
    managerName: row.manager_name,
    description: row.description,
    employeeCount: Number(row.employee_count || 0)
  };
}

async function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const key = await scrypt(password, salt, 64);
  return "scrypt$" + salt.toString("hex") + "$" + key.toString("hex");
}

async function verifyPassword(password, passwordHash) {
  const parts = passwordHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt" || !/^[a-f0-9]{32}$/.test(parts[1]) || !/^[a-f0-9]{128}$/.test(parts[2])) {
    throw new Error("Stored admin password hash has an unsupported format.");
  }
  const expected = Buffer.from(parts[2], "hex");
  const actual = await scrypt(password, Buffer.from(parts[1], "hex"), expected.length);
  return crypto.timingSafeEqual(expected, actual);
}

function audit(db, req, action, entityType, entityId, details) {
  db.prepare(
    "INSERT INTO activity_logs (admin_user_id, action, entity_type, entity_id, details, created_at) " +
    "VALUES (?, ?, ?, ?, ?, ?)"
  ).run(req.admin.id, action, entityType, entityId, JSON.stringify(details || {}), new Date().toISOString());
}

function runTransaction(db, operation) {
  db.exec("BEGIN IMMEDIATE");
  try {
    const result = operation();
    db.exec("COMMIT");
    return result;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

function buildDashboard(employees, departments, activities) {
  const now = new Date();
  const months = [];
  for (let offset = 7; offset >= 0; offset -= 1) {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1));
    const monthKey = date.toISOString().slice(0, 7);
    const throughDate = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth() + 1, 0)).toISOString().slice(0, 10);
    const count = employees.filter((employee) => employee.joiningDate <= throughDate).length;
    months.push({
      key: monthKey,
      label: new Intl.DateTimeFormat("en", { month: "short", timeZone: "UTC" }).format(date),
      count
    });
  }
  const departmentStats = departments.map((department) => ({
    departmentId: department.departmentId,
    departmentName: department.departmentName,
    employeeCount: employees.filter((employee) => employee.departmentId === department.departmentId).length
  })).sort((a, b) => b.employeeCount - a.employeeCount);
  const currentMonth = now.toISOString().slice(0, 7);
  return {
    totalEmployees: employees.length,
    totalDepartments: departments.length,
    activeEmployees: employees.filter((employee) => employee.status === "Active").length,
    joinedThisMonth: employees.filter((employee) => employee.joiningDate.slice(0, 7) === currentMonth).length,
    recentEmployees: employees.slice().sort((a, b) => b.joiningDate.localeCompare(a.joiningDate)).slice(0, 5),
    departmentStats,
    growth: months,
    activities
  };
}

const publicEmployees = demoData.employees.map((employee) => ({
  ...employee,
  departmentName: demoData.departments.find((department) => department.departmentId === employee.departmentId).departmentName
}));

function demoDashboard() {
  return buildDashboard(publicEmployees, demoData.departments.map((department) => ({
    ...department,
    employeeCount: publicEmployees.filter((employee) => employee.departmentId === department.departmentId).length
  })), [
    { action: "employee.joined", entityType: "employee", entityId: "EMP-1042", createdAt: new Date().toISOString() },
    { action: "department.updated", entityType: "department", entityId: "D-ENG", createdAt: new Date(Date.now() - 86400000).toISOString() }
  ]);
}

function createApp(options) {
  const { db, sessionSecret, isProduction } = options;
  const app = express();
  const store = createSessionStore(session, db);
  const cookieName = "sappeople.sid";
  const dummySalt = crypto.randomBytes(16);
  const dummyPasswordHash = options.dummyPasswordHash ||
    "scrypt$" + dummySalt.toString("hex") + "$" +
    crypto.scryptSync(crypto.randomBytes(32).toString("hex"), dummySalt, 64).toString("hex");

  if (isProduction) app.set("trust proxy", 1);
  app.disable("x-powered-by");
  app.use((req, res, next) => {
    const startedAt = Date.now();
    res.on("finish", () => {
      if ((req.path === "/api" || req.path.startsWith("/api/")) &&
          (res.statusCode === 403 || res.statusCode >= 500)) {
        const route = "/" + req.path.split("/").filter(Boolean).slice(0, 3).join("/");
        const log = res.statusCode >= 500 ? console.error : console.warn;
        log.call(console, "API request failed", {
          method: req.method,
          route,
          status: res.statusCode,
          contentType: res.get("Content-Type") || "",
          durationMs: Date.now() - startedAt
        });
      }
    });
    next();
  });
  app.use(helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", "data:"],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        baseUri: ["'self'"],
        frameAncestors: ["'none'"]
      }
    }
  }));
  app.use(express.json({ limit: "32kb", strict: true }));
  app.use(session({
    name: cookieName,
    secret: sessionSecret,
    store,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: "strict",
      secure: isProduction,
      maxAge: SESSION_TTL_MS
    }
  }));

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: { error: "Too many sign-in attempts. Try again in 15 minutes." }
  });

  app.use("/api/auth", (req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  });

  function requireAdmin(req, res, next) {
    const adminId = req.session.adminId;
    if (!adminId) return res.status(401).json({ error: "Administrator sign-in is required." });
    const admin = db.prepare("SELECT id, username FROM admin_users WHERE id = ?").get(adminId);
    if (!admin) {
      return req.session.destroy((error) => {
        if (error) return next(error);
        res.clearCookie(cookieName, { httpOnly: true, sameSite: "strict", secure: isProduction });
        return res.status(401).json({ error: "Administrator sign-in is required." });
      });
    }
    req.admin = admin;
    return next();
  }

  function requireCsrf(req, res, next) {
    const supplied = req.get("x-csrf-token");
    const expected = req.session.csrfToken;
    if (typeof supplied !== "string" || typeof expected !== "string") {
      return res.status(403).json({ error: "A valid CSRF token is required." });
    }
    const suppliedBuffer = Buffer.from(supplied);
    const expectedBuffer = Buffer.from(expected);
    if (suppliedBuffer.length !== expectedBuffer.length || !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)) {
      return res.status(403).json({ error: "A valid CSRF token is required." });
    }
    return next();
  }

  function validate(handler) {
    return (req, res, next) => {
      try {
        const result = handler(req, res);
        if (result && typeof result.then === "function") result.catch(next);
      } catch (error) {
        if (error instanceof ValidationError) return res.status(400).json({ error: error.message });
        if (error instanceof Error && error.statusCode) return res.status(error.statusCode).json({ error: error.message });
        return next(error);
      }
    };
  }

  function uniqueConstraint(error) {
    return error && error.code === "ERR_SQLITE_ERROR" &&
      /UNIQUE constraint failed|PRIMARY KEY constraint failed/i.test(error.message);
  }

  function getEmployees(query) {
    const clauses = [];
    const values = [];
    if (query.q) {
      const like = "%" + escapeLike(String(query.q).trim()) + "%";
      clauses.push("(e.employee_id LIKE ? ESCAPE '\\' OR e.employee_name LIKE ? ESCAPE '\\' OR e.email_address LIKE ? ESCAPE '\\' OR e.designation LIKE ? ESCAPE '\\')");
      values.push(like, like, like, like);
    }
    if (query.departmentId) {
      clauses.push("e.department_id = ?");
      values.push(String(query.departmentId).toUpperCase());
    }
    if (query.status && STATUSES.has(String(query.status))) {
      clauses.push("e.employee_status = ?");
      values.push(String(query.status));
    }
    const where = clauses.length ? " WHERE " + clauses.join(" AND ") : "";
    const sortColumn = SORT_COLUMNS[query.sort] || SORT_COLUMNS.name;
    const sortDirection = String(query.direction).toLowerCase() === "desc" ? "DESC" : "ASC";
    const rows = db.prepare(
      "SELECT e.employee_id, e.employee_name, e.email_address, e.phone_number, e.gender, " +
      "e.department_id, d.department_name, e.designation, e.joining_date, e.annual_salary, e.employee_status " +
      "FROM employees e JOIN departments d ON d.department_id = e.department_id" + where +
      " ORDER BY " + sortColumn + " " + sortDirection
    ).all(...values);
    return rows.map(toEmployee);
  }

  function getDepartments(query) {
    const sortColumn = DEPARTMENT_SORT_COLUMNS[query.sort] || DEPARTMENT_SORT_COLUMNS.name;
    const sortDirection = String(query.direction).toLowerCase() === "desc" ? "DESC" : "ASC";
    return db.prepare(
      "SELECT d.department_id, d.department_name, d.manager_name, d.description, " +
      "COUNT(e.employee_id) AS employee_count " +
      "FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id " +
      "GROUP BY d.department_id ORDER BY " + sortColumn + " " + sortDirection
    ).all().map(toDepartment);
  }

  function getEmployee(employeeId) {
    const row = db.prepare(
      "SELECT e.employee_id, e.employee_name, e.email_address, e.phone_number, e.gender, " +
      "e.department_id, d.department_name, e.designation, e.joining_date, e.annual_salary, e.employee_status " +
      "FROM employees e JOIN departments d ON d.department_id = e.department_id WHERE e.employee_id = ?"
    ).get(employeeId);
    return row ? toEmployee(row) : null;
  }

  function getDepartment(departmentId) {
    const row = db.prepare(
      "SELECT d.department_id, d.department_name, d.manager_name, d.description, " +
      "COUNT(e.employee_id) AS employee_count " +
      "FROM departments d LEFT JOIN employees e ON e.department_id = d.department_id " +
      "WHERE d.department_id = ? GROUP BY d.department_id"
    ).get(departmentId);
    return row ? toDepartment(row) : null;
  }

  app.get("/api/health", (req, res) => res.json({
    status: "ok",
    message: "SAP PEOPLE API is running"
  }));

  app.get("/api/auth/csrf", (req, res, next) => {
    if (!req.session.csrfToken) req.session.csrfToken = crypto.randomBytes(32).toString("hex");
    req.session.save((error) => {
      if (error) return next(error);
      return res.json({ token: req.session.csrfToken });
    });
  });

  app.post("/api/auth/login", loginLimiter, requireCsrf, validate(async (req, res, next) => {
    const username = typeof req.body.username === "string" ? req.body.username.trim() : "";
    const password = typeof req.body.password === "string" ? req.body.password : "";
    const admin = db.prepare("SELECT id, username, password_hash FROM admin_users WHERE username = ?").get(username);
    const passwordMatches = admin
      ? await verifyPassword(password, admin.password_hash)
      : await verifyPassword(password, dummyPasswordHash);
    if (!admin || !passwordMatches) return res.status(401).json({ error: "The username or password is incorrect." });

    req.session.regenerate((error) => {
      if (error) return next(error);
      req.session.adminId = admin.id;
      req.session.csrfToken = crypto.randomBytes(32).toString("hex");
      req.session.save((saveError) => {
        if (saveError) return next(saveError);
        return res.json({ user: { username: admin.username } });
      });
    });
  }));

  app.get("/api/auth/me", requireAdmin, (req, res) => {
    res.json({ user: { username: req.admin.username } });
  });

  app.post("/api/auth/logout", requireAdmin, requireCsrf, (req, res, next) => {
    req.session.destroy((error) => {
      if (error) return next(error);
      res.clearCookie(cookieName, { httpOnly: true, sameSite: "strict", secure: isProduction });
      return res.status(204).end();
    });
  });

  const publicDepartments = demoData.departments.map((department) => ({
    ...department,
    employeeCount: publicEmployees.filter((employee) => employee.departmentId === department.departmentId).length
  }));
  app.get("/api/demo/dashboard", (req, res) => res.json(demoDashboard()));
  app.get("/api/demo/employees", (req, res) => {
    let rows = publicEmployees.slice();
    const q = typeof req.query.q === "string" ? req.query.q.trim().toLowerCase() : "";
    if (q) rows = rows.filter((employee) =>
      [employee.employeeId, employee.employeeName, employee.email, employee.designation]
        .join(" ").toLowerCase().includes(q));
    if (req.query.departmentId) rows = rows.filter((employee) => employee.departmentId === req.query.departmentId);
    if (req.query.status && STATUSES.has(String(req.query.status))) rows = rows.filter((employee) => employee.status === req.query.status);
    rows.sort((a, b) => String(a[req.query.sort === "joiningDate" ? "joiningDate" : req.query.sort === "employeeId" ? "employeeId" : "employeeName"])
      .localeCompare(String(b[req.query.sort === "joiningDate" ? "joiningDate" : req.query.sort === "employeeId" ? "employeeId" : "employeeName"])));
    res.json({ employees: rows });
  });
  app.get("/api/demo/employees/:employeeId", (req, res) => {
    const employee = publicEmployees.find((item) => item.employeeId === req.params.employeeId);
    if (!employee) return res.status(404).json({ error: "Employee not found." });
    return res.json({ employee });
  });
  app.get("/api/demo/departments", (req, res) => res.json({ departments: publicDepartments }));
  app.get("/api/demo/departments/:departmentId", (req, res) => {
    const department = publicDepartments.find((item) => item.departmentId === req.params.departmentId);
    if (!department) return res.status(404).json({ error: "Department not found." });
    return res.json({ department });
  });

  const adminApi = express.Router();
  adminApi.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    next();
  }, requireAdmin);
  adminApi.get("/dashboard", (req, res) => {
    const employees = getEmployees({});
    const departments = getDepartments({});
    const activities = db.prepare(
      "SELECT action, entity_type AS entityType, entity_id AS entityId, created_at AS createdAt " +
      "FROM activity_logs ORDER BY created_at DESC LIMIT 8"
    ).all();
    return res.json(buildDashboard(employees, departments, activities));
  });
  adminApi.get("/employees", (req, res) => res.json({ employees: getEmployees(req.query, false) }));
  adminApi.get("/employees/:employeeId", (req, res) => {
    const employee = getEmployee(req.params.employeeId);
    if (!employee) return res.status(404).json({ error: "Employee not found." });
    return res.json({ employee });
  });
  adminApi.post("/employees", requireCsrf, validate((req, res, next) => {
    const employee = validateEmployee(req.body, true);
    const timestamp = new Date().toISOString();
    try {
      runTransaction(db, () => {
        db.prepare(
          "INSERT INTO employees (employee_id, employee_name, email_address, phone_number, gender, department_id, " +
          "designation, joining_date, annual_salary, employee_status, created_at, updated_at) " +
          "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        ).run(employee.employeeId, employee.employeeName, employee.email, employee.phone, employee.gender,
          employee.departmentId, employee.designation, employee.joiningDate, employee.salary, employee.status,
          timestamp, timestamp);
        audit(db, req, "employee.created", "employee", employee.employeeId);
      });
      return res.status(201).json({ employee: getEmployee(employee.employeeId) });
    } catch (error) {
      if (uniqueConstraint(error)) {
        const conflictField = db.prepare("SELECT employee_id FROM employees WHERE employee_id = ?").get(employee.employeeId)
          ? "Employee ID" : "Email address";
        return res.status(409).json({ error: conflictField + " is already in use." });
      }
      if (/FOREIGN KEY constraint failed/.test(error.message)) return res.status(400).json({ error: "Select an existing department." });
      return next(error);
    }
  }));
  adminApi.put("/employees/:employeeId", requireCsrf, validate((req, res, next) => {
    const employee = validateEmployee(req.body, false);
    const existing = getEmployee(req.params.employeeId);
    if (!existing) return res.status(404).json({ error: "Employee not found." });
    const timestamp = new Date().toISOString();
    try {
      runTransaction(db, () => {
        db.prepare(
          "UPDATE employees SET employee_name = ?, email_address = ?, phone_number = ?, gender = ?, department_id = ?, " +
          "designation = ?, joining_date = ?, annual_salary = ?, employee_status = ?, updated_at = ? WHERE employee_id = ?"
        ).run(employee.employeeName, employee.email, employee.phone, employee.gender, employee.departmentId,
          employee.designation, employee.joiningDate, employee.salary, employee.status, timestamp, req.params.employeeId);
        audit(db, req, "employee.updated", "employee", req.params.employeeId);
      });
      return res.json({ employee: getEmployee(req.params.employeeId) });
    } catch (error) {
      if (uniqueConstraint(error)) return res.status(409).json({ error: "Email address is already in use." });
      if (/FOREIGN KEY constraint failed/.test(error.message)) return res.status(400).json({ error: "Select an existing department." });
      return next(error);
    }
  }));
  adminApi.delete("/employees/:employeeId", requireCsrf, validate((req, res, next) => {
    const existing = getEmployee(req.params.employeeId);
    if (!existing) return res.status(404).json({ error: "Employee not found." });
    runTransaction(db, () => {
      db.prepare("DELETE FROM employees WHERE employee_id = ?").run(req.params.employeeId);
      audit(db, req, "employee.deleted", "employee", req.params.employeeId);
    });
    return res.status(204).end();
  }));
  adminApi.get("/departments", (req, res) => res.json({ departments: getDepartments(req.query) }));
  adminApi.get("/departments/:departmentId", (req, res) => {
    const department = getDepartment(req.params.departmentId);
    if (!department) return res.status(404).json({ error: "Department not found." });
    return res.json({ department });
  });
  adminApi.post("/departments", requireCsrf, validate((req, res, next) => {
    const department = validateDepartment(req.body);
    const timestamp = new Date().toISOString();
    try {
      runTransaction(db, () => {
        db.prepare(
          "INSERT INTO departments (department_id, department_name, manager_name, description, created_at, updated_at) " +
          "VALUES (?, ?, ?, ?, ?, ?)"
        ).run(department.departmentId, department.departmentName, department.managerName, department.description, timestamp, timestamp);
        audit(db, req, "department.created", "department", department.departmentId);
      });
      return res.status(201).json({ department: getDepartment(department.departmentId) });
    } catch (error) {
      if (uniqueConstraint(error)) return res.status(409).json({ error: "Department ID or name is already in use." });
      return next(error);
    }
  }));
  adminApi.put("/departments/:departmentId", requireCsrf, validate((req, res, next) => {
    const department = validateDepartment({
      ...req.body,
      departmentId: req.params.departmentId
    });
    const existing = getDepartment(req.params.departmentId);
    if (!existing) return res.status(404).json({ error: "Department not found." });
    try {
      runTransaction(db, () => {
        db.prepare(
          "UPDATE departments SET department_name = ?, manager_name = ?, description = ?, updated_at = ? WHERE department_id = ?"
        ).run(department.departmentName, department.managerName, department.description, new Date().toISOString(), req.params.departmentId);
        audit(db, req, "department.updated", "department", req.params.departmentId);
      });
      return res.json({ department: getDepartment(req.params.departmentId) });
    } catch (error) {
      if (uniqueConstraint(error)) return res.status(409).json({ error: "A department with that name already exists." });
      return next(error);
    }
  }));
  adminApi.delete("/departments/:departmentId", requireCsrf, validate((req, res, next) => {
    const existing = getDepartment(req.params.departmentId);
    if (!existing) return res.status(404).json({ error: "Department not found." });
    if (existing.employeeCount > 0) return res.status(409).json({ error: "Reassign employees before deleting this department." });
    try {
      runTransaction(db, () => {
        db.prepare("DELETE FROM departments WHERE department_id = ?").run(req.params.departmentId);
        audit(db, req, "department.deleted", "department", req.params.departmentId);
      });
      return res.status(204).end();
    } catch (error) {
      if (/FOREIGN KEY constraint failed/.test(error.message)) return res.status(409).json({ error: "Reassign employees before deleting this department." });
      return next(error);
    }
  }));
  adminApi.use((req, res) => res.status(404).json({ error: "Administrator API route not found." }));
  app.use("/api/admin", adminApi);

  app.use("/api/demo", (req, res) => res.status(405).json({ error: "The public demo is read-only." }));
  app.get(["/dashboard.html", "/employees.html", "/departments.html"], (req, res, next) => {
    if (req.query.mode === "demo") return next();
    const adminId = req.session.adminId;
    const admin = adminId ? db.prepare("SELECT id FROM admin_users WHERE id = ?").get(adminId) : null;
    if (!admin) {
      const page = path.basename(req.path);
      return res.redirect("/login.html?next=" + encodeURIComponent(page));
    }
    return res.sendFile(path.join(FRONTEND_DIR, path.basename(req.path)));
  });
  app.get("/demo", (req, res) => res.redirect(302, "/dashboard.html?mode=demo"));

  app.use("/sap-abap/documentation", express.static(path.join(__dirname, "..", "sap-abap", "documentation"), {
    fallthrough: false,
    dotfiles: "deny",
    index: false
  }));
  app.use(express.static(FRONTEND_DIR, { dotfiles: "deny", index: "index.html" }));

  app.use("/api", (req, res) => res.status(404).json({ error: "API route not found." }));
  app.use((req, res) => res.status(404).send("Not found."));
  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error);
    if (error && error.type === "entity.parse.failed") return res.status(400).json({ error: "Request body must contain valid JSON." });
    if (error && error.type === "entity.too.large") return res.status(413).json({ error: "Request body is too large." });
    console.error("Request failed:", error);
    return res.status(500).json({ error: "An unexpected server error occurred." });
  });

  return app;
}

module.exports = { createApp, hashPassword, verifyPassword };
