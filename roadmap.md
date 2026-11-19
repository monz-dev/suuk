# Authorized Supabase security corrections
- [ ] Revoke only the requested function execution privileges.
- [ ] Restrict report reads to active administrators and assigned referees.
- [ ] Verify automatic RLS in a reverted table-creation test.
- [ ] Test caller privileges and internal helper calls without persisting data.
- [ ] Deliver executed SQL and test results; identify cases blocked by missing fixtures.