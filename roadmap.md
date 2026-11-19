# Authorized Supabase security corrections
- [x] Revoke only the requested function execution privileges.
- [x] Restrict report reads to active administrators and assigned referees.
- [x] Verify automatic RLS in a reverted table-creation test.
- [x] Test anonymous, simulated ordinary authenticated subject, and existing administrator privileges and internal helper calls without persisting data.
- [x] Deliver executed SQL and test results with explicit verification limits.
- [ ] Assigned-referee report visibility and positive report reads: blocked by no referee assignments or reports; user declined temporary data.