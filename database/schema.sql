PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS departments (
  department_id TEXT PRIMARY KEY COLLATE NOCASE,
  department_name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  manager_name TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS employees (
  employee_id TEXT PRIMARY KEY COLLATE NOCASE,
  employee_name TEXT NOT NULL,
  email_address TEXT NOT NULL COLLATE NOCASE UNIQUE,
  phone_number TEXT NOT NULL DEFAULT '',
  gender TEXT NOT NULL,
  department_id TEXT NOT NULL,
  designation TEXT NOT NULL,
  joining_date TEXT NOT NULL,
  annual_salary REAL NOT NULL CHECK (annual_salary >= 0),
  employee_status TEXT NOT NULL CHECK (employee_status IN ('Active', 'Inactive')),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  FOREIGN KEY (department_id) REFERENCES departments (department_id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS employees_department_idx ON employees (department_id);
CREATE INDEX IF NOT EXISTS employees_status_idx ON employees (employee_status);
CREATE INDEX IF NOT EXISTS employees_joining_date_idx ON employees (joining_date);

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY,
  username TEXT NOT NULL COLLATE NOCASE UNIQUE,
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS activity_logs (
  id INTEGER PRIMARY KEY,
  admin_user_id INTEGER NOT NULL,
  action TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  entity_id TEXT NOT NULL,
  details TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL,
  FOREIGN KEY (admin_user_id) REFERENCES admin_users (id)
    ON UPDATE CASCADE ON DELETE RESTRICT
);

CREATE INDEX IF NOT EXISTS activity_logs_created_idx ON activity_logs (created_at DESC);

CREATE TABLE IF NOT EXISTS web_sessions (
  session_id TEXT PRIMARY KEY,
  session_data TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS web_sessions_expiry_idx ON web_sessions (expires_at);
