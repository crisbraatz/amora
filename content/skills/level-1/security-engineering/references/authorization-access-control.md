# Authorization and Access Control (OWASP)

Actionable guidance synthesized from the OWASP Authorization Cheat Sheet.

## Core Rules

1. **Deny by Default**: Every protected endpoint, action, and resource must reject unauthenticated or unauthorized access unless an explicit permission check succeeds.
2. **Enforce Object-Level Authorization (Prevent IDOR/BOLA)**: Never trust client-supplied resource IDs alone. Verify on the server that the authenticated principal owns or is explicitly authorized for that exact object on every read, update, and delete.
3. **Centralize Policy Checks**: Enforce authorization in a consistent server-side policy layer (RBAC/ABAC/ReBAC) rather than scattered ad-hoc UI checks; hiding buttons in a client is never authorization.
4. **Apply Principle of Least Privilege**: Grant every user, token, service account, and subprocess the smallest scope and shortest lifetime required.
5. **Test Negative Access Paths**: Write automated tests asserting unauthorized users and cross-tenant requests receive deterministic rejection (`403`/`404`).
