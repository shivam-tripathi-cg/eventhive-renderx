<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## EventHive architecture
- Email login authenticates against Auth directly; phone login resolves the actual Auth email server-side, never an editable profile email — profile drift must not block valid credentials.
- Original EventHive views/components live in `src/eh/` and keep their prop APIs; routes in `src/routes/` are thin wrappers that pull props from `AppContext` — preserves the original design with minimal edits.
- `src/eh/data/dbStore.ts` `DatabaseService` is a cache over Lovable Cloud tables so views keep synchronous reads; writes go to the DB then re-sync via window events.
- Booking only via the `book_event` SQL function (capacity lock, duplicate check, free-only, verified-only) — never insert bookings from the client.
- Admin access is determined only by protected `user_roles` rows; client-side passcodes and user-editable flags never grant privileges.
- Public signup flows must not reveal whether another person's private account identifiers are already registered; enforce uniqueness without exposing lookup results.
- Phone OTP is generated/hashed/verified in `src/lib/auth.functions.ts` server functions and sent through the Twilio connector; `profiles.phone_verified` is server-only (trigger-protected).
