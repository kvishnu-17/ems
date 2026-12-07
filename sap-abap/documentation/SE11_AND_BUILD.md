# SE11 tables and ABAP build notes

The `.tabl.abap` files are table-definition references for ABAP development tools that support DDL sources. For classic SE11 systems, create transparent tables manually with the following fields. Confirm data elements, domains, currency references, and naming conventions with the SAP data dictionary owner before activation.

## `ZDEPARTMENT`

| Field | Key | Suggested type | Notes |
|---|---:|---|---|
| `MANDT` | Yes | `CLNT` | Client field |
| `DEPARTMENT_ID` | Yes | `CHAR12` | Department business key |
| `DEPARTMENT_NAME` | No | `CHAR80` | Required; enforce uniqueness |
| `MANAGER_NAME` | No | `CHAR80` | Department manager |
| `DESCRIPTION` | No | `CHAR255` | Optional |
| `CREATED_AT` | No | `UTCLONG` | Creation timestamp |
| `CHANGED_AT` | No | `UTCLONG` | Last change timestamp |

## `ZEMPLOYEE`

| Field | Key | Suggested type | Notes |
|---|---:|---|---|
| `MANDT` | Yes | `CLNT` | Client field |
| `EMPLOYEE_ID` | Yes | `CHAR12` | Employee business key |
| `EMPLOYEE_NAME` | No | `CHAR80` | Required |
| `EMAIL_ADDRESS` | No | `CHAR241` | Add an appropriate unique secondary index if required |
| `PHONE_NUMBER` | No | `CHAR30` | Optional |
| `GENDER` | No | `CHAR30` | Restrict values to the application's approved options |
| `DEPARTMENT_ID` | No | `CHAR12` | Foreign key/check table to `ZDEPARTMENT` |
| `DESIGNATION` | No | `CHAR80` | Optional |
| `JOINING_DATE` | No | `DATS` | Required by business rule |
| `ANNUAL_SALARY` | No | `CURR 15,2` | Restrict reads by authorization |
| `CURRENCY_CODE` | No | `CUKY` | Reference field for salary |
| `EMPLOYEE_STATUS` | No | `CHAR10` | Restrict to approved values, e.g. Active/Inactive |
| `CREATED_AT` | No | `UTCLONG` | Creation timestamp |
| `CHANGED_AT` | No | `UTCLONG` | Last change timestamp |

In SE11, set delivery/maintenance properties to your organization's standards. Add the foreign-key relationship on `ZEMPLOYEE-DEPARTMENT_ID`, indexes needed for actual workload, and table logging/archiving decisions. Never use example personal data as production data.

## Activation order

1. Create and activate both tables and their data elements/domains.
2. Create and activate `ZCL_EMPLOYEE_SERVICE`.
3. Create and run report `ZEMPLOYEE_OVERVIEW`.
4. Generate the Gateway model/runtime in SEGW and bind the service class methods to generated entity types; the DPC extension file is an adaptation outline, not copy/paste-ready generated code.
5. Register and activate the service in `/IWFND/MAINT_SERVICE`, then test using an authorized SAP Gateway client.

The ABAP example checks authorization object `Z_EMP_MGMT` for display (`03`), create (`01`), change (`02`), and delete (`06`). Define and maintain this authorization object/roles in the target system before testing the service. Salary and currency are cleared from reads when the caller lacks `Z_EMP_SALARY` activity `03`; creating a non-zero salary requires activity `01`, and updates require activity `02`. Define and assign that object separately to approved roles. Validate all referenced IDs and business rules, add locking/concurrency handling, and align syntax with the target ABAP release.
