# LifeSync · World 11

Version 55.0.0 is a five-seat mobile web pilot. It uses React, TypeScript, Vite, Supabase Auth, PostgreSQL and Vercel. The production app is separate from the earlier ChatGPT-backed preview. Existing preview data is not copied.

## Assign pilot accounts

Only a Supabase project operator can manage seats. No application account has table-write privileges. The five rows already exist on the original pilot project.

1. In Supabase, open Authentication → Users → Add user → Create new user. Set the tester's email and a unique password and confirm the address. Share credentials privately with the intended tester. Keep sign-ups disabled if you want Auth to accept only manually created identities.
2. Copy the user's UID. In Table Editor → public → pilot_seats edit the existing row's user_id and save. Seat 1 is the only administrator. Seats 2–5 are testers. The role is computed from the seat. Avoid changing the seat number.
3. Repeat for the remaining accounts. Access requires a confirmed, unbanned Auth account, a current session and an assigned seat. An unassigned Auth identity cannot load data or call any app action. Clearing user_id revokes that identity's app access. Changing the UID never transfers the prior member's history. To swap roles, clear the two affected seats before reassigning them.
4. Sign in at /login. On first use, choose a name and shortcuts. The admin can go directly to /admin. The profile includes a company link for seat 1. /demo and /admin/demo are authenticated sample workspaces. Demo changes do not affect real records.

All five users receive all personal tracking, appearance, exports, reminders and comparison options while assigned, without expiry or payment. Pricing is illustrative. Subscription changes record plan terms for testing without reducing pilot access. No app form can grant the admin role.

## Behaviour

- Settings → Appearance applies light, dark, system, six accents and compact spacing immediately. The app stores the visual preference on the device and queues account updates in order. Use Save changes for avatar, illustration, reminder and email edits. Open the project in a trusted browser and sign out on shared devices.
- Reminders use India time and need an open page. A separate recurring calendar event can be downloaded for use while the page is closed. The app has no background push service.
- All device data is manual or captured during supported in-app actions. Walk estimates require an open session. The app does not measure blood pressure or lab values. Voice recognition may send audio to a browser provider. This journal does not provide medical diagnoses. Use synthetic data during testing.
- Company reports show member names, activity dates/counts, aliases, membership status and financial information. They exclude journal contents. Supabase project operators have wider database access. Profile deletion removes entries, private awards and preferences and anonymises corresponding ledger records. Auth and the seat remain under operator control.
- Optional challenges credit 10 points for a same-day entry once per India calendar day. Leaving clears earned points. Rankings use points, then the earliest final credit, then the user ID. Select a completed month to issue in-app awards. The top group contains up to ten eligible participants, so this pilot can have at most five. Award debits and grants commit together.
- Revenue is a manual record of confirmed external receipts less refunds. Retention counts returning members from the previous month. The newsletter and digest controls store preferences and show previews. Checkout, email delivery and prize payouts are disabled. No live money moves.

## Development

Use Node 24 and npm. Copy .env.example to .env.local, then fill in the project URL and the browser publishable key. Keep service credentials out of the client and repository. On a **new, empty project only**, run supabase/world11.sql once. The optional owner_trigger.sql limits direct execute access to the platform's RLS event trigger when present. Both migrations have been applied on the original project. No migrations execute at application startup.

Run npm ci, npm test, npm run build and npm run dev. Tests use disposable PGlite PostgreSQL, fixture identities and sessions. They exercise the actual SQL and browser-facing RPC, including rejected operations. They do not authenticate real users. The app calls the public invoker function lifesync. Only the private dispatcher has privileged access, and it verifies the current Auth user, session and seat before acting. RLS intentionally has no direct table policies. Never expose the w11 schema in Data API settings.

Deploy as a Vite project with output directory dist. Supply VITE_SUPABASE_URL and VITE_SUPABASE_PUBLISHABLE_KEY as build variables. The repository includes a Vercel configuration for browser routes and response headers. Check /login, /app, /admin and /pricing after deployment. For a release smoke test, use a tester and the admin in separate browsers, log water, change a colour, refresh, check the other user's empty journal and confirm that only the admin can open company reports.

## Credits

Cartoon portraits use DiceBear Adventurer by Lisa Wischofsky, with custom settings, under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). DM Sans is supplied with its OFL license. The illustration gallery contains 80 individual images.
