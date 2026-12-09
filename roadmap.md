# Security hardening

- [ ] Remove passcode-based admin self-promotion and enforce the existing database admin role at the `/admin` entry.
- [ ] Restrict role and verification lookups to the signed-in user and revoke unnecessary function access.
- [ ] Remove public signup lookups that reveal registered email, phone, or student-ID values.
- [ ] Test admin-role handling, check the live route, and rerun available security checks.