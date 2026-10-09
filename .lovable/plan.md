# EventHive — Faithful Rebuild with Real Backend

## What I found
Your repo is a single-page Vite app (about 8,600 lines): 8 views (Home, Explore, Event Details, Login, My Passes, Profile, Wishlist, Admin Portal) and 7 components (Navbar, Footer, Feedback, Pass Claim, QR code, Settings, UPI Payment). All data lives in the browser (`dbStore.ts`, `eventsData.ts`). Login, OTPs, admin access and payments are simulated in the browser.

## Approach
Port your existing components and styling straight across (not redesigned), split the views into real pages, and replace the in-browser data with Lovable Cloud.

```text
/              Home            /events/$id   Event details
/explore       Explore         /auth         Sign in / Sign up / Admin login
/wishlist      (signed in)     /passes       My Passes (signed in)
/profile       (signed in)     /admin        Admin dashboard (admin role only)
/verify        Email + mobile OTP step       /reset-password
/verify-pass/$code   Public QR check page
```

## Phases
1. **Port the design**: copy your palette, fonts, Navbar, Footer, cards, modals and event data. Check side by side with the live site.
2. **Backend**: tables for profiles, events, bookings/passes, wishlist, activity log, feedback, notifications, admin settings, and OTP challenges. Roles kept in a separate table. Access rules so each user only sees their own data.
3. **Accounts**: sign-up for student, faculty and guest; sign-in with email or mobile plus password; the exact error messages from your spec; forgot password.
   - Email OTP sent by Lovable's built-in email (needs a sender domain set up).
   - SMS OTP via Twilio (you connect your Twilio account). Codes made and checked on the server, 5-minute expiry, single use, limited resends.
   - Normal access only after both are verified.
4. **Admin**: separate admin login. `trident1593` is stored hashed as the starting passcode and can be changed from the dashboard. Admin can manage events, bookings, users, feedback, and scan or check QR passes.
5. **Bookings**: free events book for real, with seat limits and no double-booking (checked on the server), plus a QR pass with a signed code. Paid events show "Booking unavailable — payments not yet enabled"; the fake UPI screen is removed.
6. **Other features**: wishlist, profile editing, activity history, notifications, settings and theme, feedback.
7. **Testing**: check sign-up, OTPs, permissions, seat limits, duplicate bookings, QR checks, admin actions, and mobile layouts in a real browser. You'll get an honest report of what passed and what's still blocked.

## Needed from you
- A Twilio account (SID, auth token, sender number) for SMS. Until it's connected, mobile verification will be blocked. It won't be faked.
- An email sender domain for OTP emails.

## Technical notes
- TanStack Start routes. Auth-only pages sit under `_authenticated`; admin uses a `has_role` check on the server.
- OTPs are stored as hashes in `otp_challenges` (attempts, expiry, consumed_at) and sent and checked in `createServerFn` handlers. `profiles.email_verified` and `profiles.phone_verified` are only set on the server.
- Bookings go through a `book_event` database function with row locking for capacity and a unique (user, event) rule.
- The admin passcode is bcrypt-hashed in `admin_settings`. A successful passcode check grants the admin role to the signed-in account.
- Event seed data from `eventsData.ts` is included in the migration.
