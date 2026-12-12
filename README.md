# ☀️ Sunsplit

*share the sunrise, split the bill*

**Live:** https://sunsplit.vercel.app

<p>
  <img src="docs/home-light.png" width="200" alt="Home screen with sunrise balance card">
  <img src="docs/home-dark.png" width="200" alt="Home screen in dark mode">
  <img src="docs/activity.png" width="200" alt="Activity list grouped by day">
  <img src="docs/profile.png" width="200" alt="Avatar editor">
</p>

An offline-first web app for splitting trip costs with your travel buddies. Add an expense in three taps,
in your home currency or the local one, and always see one clear line: who owes who.

- **Any two currencies**, or one for a local trip. Pre-trip bookings in your home currency, daily spending in the local one.
- **Live sync** between phones, and keeps working with no signal. Changes sync when you're back online.
- **No sign-up.** Share an invite link; each person picks their name.
- **Two people or a group** (up to 12). Split any expense between everyone or just some of you; settle up with the fewest payments.
- **Your own avatar**: 10 shapes, 10 colours.
- **Splits:** equally, exact amounts, owed in full, or personal.
- **Refunds** (tax-free refunds, returns) take money off the total and are split the same way.
- **Card payments at the real rate:** optionally enter what your card actually charged.
- **Undo** after deleting anything.
- Spending by category, who paid what, daily spend, CSV export, a text summary, and a sunrise image of the balance to share in chat.
- Keeps a list of your trips on each device.
- Installs to the home screen on iPhone and Android.

Built with Vite, React, TypeScript, Tailwind CSS, Firebase (Firestore + anonymous auth) and Recharts.

## Quick start

```
npm install
npm run dev        # http://localhost:5173 (also on your LAN for phone testing)
```

Without Firebase keys the app still runs: tap **Try the demo** (data stays on that device).

```
npm test           # balance and currency maths
npm run test:rules # Firestore security rules against the local emulator (needs Java)
npm run test:e2e   # browser tests of the main flows (first time: npx playwright install chromium)
npm run build      # production build in dist/
npm run icons      # regenerate the app icons in public/
```

## Your own Firebase project

1. Create a project at console.firebase.google.com (the free Spark plan is plenty).
2. Authentication → Sign-in method → enable **Anonymous**.
3. Firestore Database → create (Standard edition, pick a region near you).
4. Project settings → add a Web app → copy the config into `.env.local` (start from `.env.example`).
5. Deploy the security rules:
   ```
   npm i -g firebase-tools
   firebase login
   firebase use --add
   firebase deploy --only firestore:rules
   ```

### App Check (recommended once public)

App Check makes Firebase reject requests that don't come from your site.

1. Google Cloud console → reCAPTCHA Enterprise → create a **website** key for your domain.
2. Firebase → App Check → register the web app with that key.
3. Put the site key in `VITE_APPCHECK_SITE_KEY` (locally and on your host) and redeploy.
4. Watch the App Check metrics for a few days, then press **Enforce** for Firestore.

## Deploy

Any static host works. On Vercel: import the repo, add the same `VITE_FIREBASE_*` variables,
then add your domain under Firebase → Authentication → Settings → Authorized domains.

## How it works

- Amounts are stored as whole numbers in the smallest unit (cents, sen, yen). Never floats.
- Balances are summed per currency first and converted to your home currency once, so they stay exact.
  Less than one unit of the trip currency left over counts as settled.
- The trip id in the invite link is the secret. Anyone with it can see member names and join;
  only members can read or write expenses, and the rules check every expense and payment has a sane shape
  (`firestore.rules`, tested in `tests/rules.test.ts`).
- The pure logic lives in `src/lib` and is unit tested. Screens read and write through one
  interface (`src/data/TripStore.ts`), with a Firestore version and an in-memory demo version.

## Contributing

Issues and pull requests are welcome. CI runs the unit, rules and browser tests plus the build on every PR
(`.github/workflows/ci.yml`). Please run `npm test` and `npm run build` before opening one, and keep the app
usable with one hand on a phone.

## Licence

MIT. See `LICENSE`.
