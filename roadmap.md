# Security hardening

- [x] Remove passcode-based admin self-promotion, restrict role writes, and require the database admin role at `/admin`.
- [x] Restrict role and verification lookups to the signed-in user and revoke unnecessary function access.
- [x] Remove public signup lookups that reveal registered email, phone, or student-ID values.
- [x] Test admin-role handling, check the live route, and rerun available security checks.