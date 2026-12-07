# SAP OData integration and security

## Suggested OData contract

Expose an OData service such as `ZEMPLOYEE_SRV` with:

- `EmployeeSet` keyed by `EmployeeId`; fields for name, email, phone, department, designation, joining date, salary/currency, and status.
- `DepartmentSet` keyed by `DepartmentId`; fields for name and description.
- Employee fields include gender; department fields include manager name. Employee counts are aggregated from the employee table.
- Employee CRUD through GET collection/entity, POST, PUT or PATCH, and DELETE.
- Department CRUD through the corresponding entity operations.
- Server-side `$filter`, `$orderby`, and paging with bounded page sizes. Do not fetch an unrestricted workforce collection.
- A dashboard summary endpoint or aggregated queries when datasets become large.

Generate the service artifacts in SEGW for the specific SAP Gateway version. Use the `ZCL_ZEMPLOYEE_DPC_EXT.abap` file as an implementation outline only; generated method signatures, entity types, property names, and key extraction vary by project/release. Return standard OData error payloads with suitable HTTP status codes rather than exposing internal exception text.

## Authentication and authorization

- Put SAP Gateway behind the organization's HTTPS ingress and trusted identity provider (for example, SAML/OIDC through the approved SAP architecture).
- Use per-user or approved technical-user authentication; never embed an SAP password, client secret, or permanent bearer token in HTML or JavaScript.
- Enforce SAP authorization checks server-side for read/create/update/delete and salary access. Hiding a button in JavaScript is not authorization.
- Apply least privilege, CSRF-token validation for state-changing requests, session expiry, audit logging, rate limits, and appropriate CORS allow-listing.
- Minimize personal and salary data in responses and logs; apply retention and privacy controls.

## Connect the frontend

The standalone web application currently uses its own authenticated Express/SQLite API. It does not connect to SAP. A future SAP integration should:

1. Add a same-origin authenticated backend/BFF or use the organization's approved SAP connectivity pattern; do not call a private SAP endpoint with embedded credentials from a public static page.
2. Replace or extend the Express data adapter with API calls to the approved SAP-facing backend and handle authentication expiry, paging, validation errors, and CSRF tokens.
3. Configure the OData service URL and allowed origins outside the static bundle; never commit secrets.
4. Keep public sample/demo records separate from server responses and preserve read-only demo capabilities.
5. Complete a security, privacy, and authorization review before enabling hosted employee management.

## Standalone demo security boundary

The public demo reads fixed fictional sample data from `/api/demo/*`; those routes expose no write operations and never query administrator tables. All `/api/admin/*` reads and writes require an authenticated server-side administrator session. The administrator password is supplied through environment configuration, hashed with scrypt for the `admin_users` table, and never included in the frontend bundle. Deploy the Express application for administrator access; the static `docs/` GitHub Pages copy is read-only and has no administrator login.
