<div align="center">

<img src="public/icon-192.png" width="96" alt="Sunsplit icon" />

# Sunsplit

*share the sunrise, split the bill*

An open-source, offline-first app for splitting trip costs with your travel buddies.
Add an expense in three taps, in your home currency or the local one, and always see one clear line: **who owes who**.

**[Live app](https://sunsplit.vercel.app)** · **[Try the demo](https://sunsplit.vercel.app/#/t/demo)** · [Set up your own](#-run-your-own-copy) · [How it works](#-how-it-works)

![MIT licence](https://img.shields.io/badge/licence-MIT-E24B2A)
![PWA](https://img.shields.io/badge/installable-PWA-556F59)
![Offline first](https://img.shields.io/badge/works-offline-F29A4A)

<img src="docs/hero.png" alt="Sunsplit on three phones: home screen, add expense, dark mode" />

</div>

---

## ✨ Features

| | |
|---|---|
| 💱 **Any two currencies** | Pick a home currency and a spending currency (27 built in), or one currency for a local trip. Pre-trip bookings in your currency, daily spending in theirs. The exchange rate is fetched for you. |
| 🔄 **Live sync** | Every phone in the trip sees changes instantly. |
| 📴 **Works offline** | Add expenses on a plane or in a subway. They sync when you're back online. |
| 🙅 **No sign-up** | Share an invite link. Each person picks their name. That's it. |
| 👥 **Two people or a group** | Up to 12 travellers. Split any expense between everyone or just some of you. Settling up uses the fewest payments. |
| ➗ **Flexible splits** | Equally, exact amounts, one person owes it all, or personal (not split). |
| ↩️ **Refunds** | Tax-free refunds and returns take money off the total and are split the same way. |
| 💳 **Card payments at the real rate** | Optionally type what your card actually charged. That expense uses the bank's rate instead of the trip rate. |
| 🛡️ **Safe settle-up** | Shows exactly what's owed and warns you if you pay too much or the wrong way round. |
| ↶ **Undo** | Every delete can be undone. |
| 📊 **Insights** | Spending by category, who paid what, daily spend, per-person view. |
| 🫧 **Your own avatar** | 10 shapes × 10 colours of squishy 3D characters. |
| 📤 **Share** | A sunrise image of the balance for group chats, a text summary, and CSV export. |
| 📱 **Installable** | Add to the home screen on iPhone and Android. Light and dark mode. |

## 📸 Screenshots

<table>
  <tr>
    <td align="center"><img src="docs/screenshots/01-welcome.png" width="200" /><br /><sub>Welcome</sub></td>
    <td align="center"><img src="docs/screenshots/02-create-trip.png" width="200" /><br /><sub>Create a trip</sub></td>
    <td align="center"><img src="docs/screenshots/03-home-light.png" width="200" /><br /><sub>Home</sub></td>
    <td align="center"><img src="docs/screenshots/03-home-dark.png" width="200" /><br /><sub>Dark mode</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/06-add-expense.png" width="200" /><br /><sub>Add an expense</sub></td>
    <td align="center"><img src="docs/screenshots/07-split-options.png" width="200" /><br /><sub>Split options</sub></td>
    <td align="center"><img src="docs/screenshots/08-settle-up.png" width="200" /><br /><sub>Settle up</sub></td>
    <td align="center"><img src="docs/screenshots/09-settle-warning.png" width="200" /><br /><sub>Wrong-way warning</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/04-charts.png" width="200" /><br /><sub>Spending by category</sub></td>
    <td align="center"><img src="docs/screenshots/05-trend.png" width="200" /><br /><sub>Who paid · daily spend</sub></td>
    <td align="center"><img src="docs/screenshots/10-activity.png" width="200" /><br /><sub>Activity</sub></td>
    <td align="center"><img src="docs/screenshots/11-avatar.png" width="200" /><br /><sub>Avatar editor</sub></td>
  </tr>
  <tr>
    <td align="center"><img src="docs/screenshots/12-settings.png" width="200" /><br /><sub>Settings</sub></td>
    <td align="center" colspan="2"><img src="docs/screenshots/13-share-card.png" width="260" /><br /><sub>Shareable balance image</sub></td>
    <td></td>
  </tr>
</table>

## 🚀 Using it

1. Open the app and tap **Start a trip**. Enter the trip name, your name, your travel buddies, and the two currencies.
2. Send the **invite link** to your buddies. They open it and tap their name.
3. Tap **+** whenever someone pays. Pick the amount, category and who paid. It's split equally unless you change it.
4. The card at the top always shows who owes who. Tap **Settle up** when someone pays someone back.

**Install it on your phone:**
- **iPhone:** open the link in Safari → Share → **Add to Home Screen**.
- **Android:** open it in Chrome → ⋮ → **Install app**.

> On iPhone, the home-screen app has its own storage, separate from Safari. If it opens empty, paste the invite link once.

---

## 🛠 Run your own copy

You need about **15 minutes**, **Node.js 20.19+** (22 recommended) and a free **Google account** for Firebase.

### 1. Get the code

```bash
git clone https://github.com/Seann004/sun-split.git
cd sun-split
npm install
npm run dev
```

Open http://localhost:5173 and tap **Try the demo**. The demo runs entirely in your browser, with no database needed.
To create real trips that sync between phones, set up Firebase below.

### 2. Create a Firebase project

Firebase hosts the database and gives each phone an anonymous login. The free **Spark** plan is far more than a group of friends needs.

1. Go to **[console.firebase.google.com](https://console.firebase.google.com)** → **Create a project**.
2. Name it anything (e.g. `sunsplit`). Google Analytics is optional: you can turn it off.

### 3. Turn on anonymous sign-in

Each phone signs in anonymously, so nobody needs an account.

1. In the left menu: **Build → Authentication → Get started**.
2. **Sign-in method** tab → **Anonymous** → **Enable** → **Save**.

### 4. Create the database

1. **Build → Firestore Database → Create database**.
2. Choose **Standard edition**.
3. Pick a **location** close to your users (e.g. `asia-southeast1` for Southeast Asia). You can't change this later.
4. Choose **Start in production mode**. You'll upload the real security rules in step 6.

### 5. Connect the app to your project

1. Click the ⚙️ next to **Project Overview** → **Project settings**.
2. Under **Your apps**, click the **web icon `</>`**. Give it a nickname. You don't need Firebase Hosting.
3. Firebase shows a `firebaseConfig` block. Copy `.env.example` to `.env.local` and fill it in:

```bash
cp .env.example .env.local
```

```ini
# .env.local  (never commit this file; it's already in .gitignore)
VITE_FIREBASE_API_KEY=AIza...            # apiKey
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_STORAGE_BUCKET=your-project.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=1234567890
VITE_FIREBASE_APP_ID=1:1234567890:web:abc123
VITE_APPCHECK_SITE_KEY=                  # optional, see App Check below
```

> These web keys are not secrets. They only identify your project, and every visitor's browser receives them anyway. What protects your data is the security rules in the next step.

Restart `npm run dev`. The welcome screen should now say **Start a trip** instead of "Sync isn't set up".

### 6. Upload the security rules

The rules in [`firestore.rules`](firestore.rules) decide who can read and write what. Without them, the database blocks everything.

```bash
npm install -g firebase-tools
firebase login
firebase use --add          # pick your project, call the alias "default"
firebase deploy --only firestore:rules
```

Or paste the contents of `firestore.rules` into **Firestore Database → Rules** in the console and click **Publish**.

### 7. Deploy it

Sunsplit is a static site, so any static host works. With **Vercel** (free):

1. Push your copy to GitHub.
2. On **[vercel.com](https://vercel.com)** → **Add New → Project** → import the repo. Vercel detects Vite, so keep the defaults.
3. Add the **environment variables**. Easiest way: copy everything in `.env.local`, click into the first **Key** box, and paste. Vercel splits it into rows.
4. Click **Deploy**.
5. Back in Firebase: **Authentication → Settings → Authorized domains → Add domain** → your Vercel domain (e.g. `your-app.vercel.app`).

> Changed an environment variable? **Redeploy.** Variables are baked in at build time.

Other hosts: run `npm run build` and serve the `dist/` folder. Make sure `sw.js` is served with `Cache-Control: no-cache` (see [`vercel.json`](vercel.json)) so updates reach users quickly.

### 8. Optional: App Check

App Check makes Firebase reject requests that don't come from your site. Recommended once your link is public.

1. Google Cloud console → **reCAPTCHA Enterprise** → create a **website** key for your domain.
2. Firebase → **App Check** → register your web app with that key.
3. Set `VITE_APPCHECK_SITE_KEY` in `.env.local` and on your host, then redeploy.
4. Watch App Check's metrics for a few days, then click **Enforce** for Firestore.

### Troubleshooting

| Problem | Fix |
|---|---|
| "Sync isn't set up on this copy yet" | The `VITE_FIREBASE_*` variables are missing. Check `.env.local` locally, or add them on your host and **redeploy**. |
| Stuck on "Connecting…" | Anonymous sign-in isn't enabled (step 3), or your domain isn't in **Authorized domains** (step 7.5). |
| "Missing or insufficient permissions" | Security rules not uploaded (step 6), or the rules were edited. |
| Old version still showing after a deploy | Close the app fully and reopen it. The offline cache updates in the background. |
| Phone app opens empty | iPhone home-screen apps don't share storage with Safari. Paste the invite link once. |

---

## 🧠 How it works

**Money is never a float.** Every amount is a whole number in the smallest unit (sen, cents, yen). `RM12.34` is stored as `1234`, and `¥1,500` as `1500`.

**Balances stay exact across currencies.** Each person's balance is summed separately per currency, then converted to the home currency once at the end. Less than one unit of the trip currency left over counts as settled. Card payments with a known charged amount are booked directly in the home currency.

**Fewest payments.** Settling up matches the biggest debtor with the biggest creditor until everyone is even, so 3 people never need more than 2 payments.

**Offline first.** Firestore keeps a local copy in IndexedDB. Writes are saved instantly on the device and sent when the connection returns. The service worker caches the app itself, fonts and icons included.

**Privacy model.** The trip ID in the invite link is a random 20-character secret. Anyone with the link can see the member names and join. Only members can read or write expenses. The rules also reject malformed data: non-integer or negative amounts, unknown categories, bad dates.

### Data model

```
trips/{tripId}
  name, homeCurrency, tripCurrency, rate, startDate, createdAt
  members:    [{ id, name, uids[], avatar: { shape, color } }]
  memberUids: [uid, ...]          # who may read the subcollections

trips/{tripId}/expenses/{id}
  description, amount, currency, category, paidBy, date, note
  splitType:  equal | exact | full | personal
  shares:     { memberId: amount }   # always adds up to amount exactly
  kind:       expense | refund
  homeAmount: number | null          # what the card actually charged
  splitAmong: [memberId]             # optional subset

trips/{tripId}/settlements/{id}
  from, to, amount, currency, date
```

### Project layout

```
src/
  lib/          pure logic, no React: balance, split, money, dates, summary, share image
  data/         TripStore interface + Firestore and in-memory (demo) versions
  hooks/        trip data, routing, sheets, online status, tilt
  components/   cards, charts, sheets, avatars, icons
  pages/        Home, Activity, Settings, Onboarding, Join
  constants/    categories, currencies, avatar shapes and colours
tests/          Firestore security-rules tests (run against the emulator)
e2e/            Playwright browser tests (run against the demo)
scripts/        icon generator
```

Screens never talk to Firestore directly. They go through `TripStore`, so the demo and the real database behave the same.

### Tech stack

[Vite](https://vite.dev) · [React](https://react.dev) · TypeScript · [Tailwind CSS](https://tailwindcss.com) · [Firebase](https://firebase.google.com) (Firestore + anonymous auth) · [Recharts](https://recharts.org) · [vite-plugin-pwa](https://vite-pwa-org.netlify.app) · [Vitest](https://vitest.dev) · [Playwright](https://playwright.dev)

---

## 🧪 Development

```bash
npm run dev         # dev server, also reachable from your phone on the same Wi-Fi
npm test            # unit tests: balances, splits, currencies, rounding
npm run test:rules  # security rules against the Firestore emulator (needs Java 21+)
npm run test:e2e    # browser tests (first time: npx playwright install chromium)
npm run build       # type-check and production build into dist/
npm run icons       # regenerate app icons from scripts/make-icons.mjs
```

Every push and pull request runs all of the above on GitHub Actions ([`ci.yml`](.github/workflows/ci.yml)).

## 🤝 Contributing

Contributions are welcome: bug reports, translations, new currencies, design ideas. See **[CONTRIBUTING.md](CONTRIBUTING.md)**.

Ideas we'd love help with:
- Translations (the UI is English only)
- A QR code for invites
- Receipt photos
- More currencies

## 🙏 Credits

- Category icons: [Fluent Emoji 3D](https://github.com/microsoft/fluentui-emoji) by Microsoft (MIT)
- Fonts: [Fraunces](https://github.com/undercasetype/Fraunces), [DM Sans](https://github.com/googlefonts/dm-fonts), [Caveat](https://github.com/googlefonts/caveat) (SIL Open Font Licence), via [Fontsource](https://fontsource.org)
- Exchange rates: [Frankfurter](https://frankfurter.dev) and [open.er-api.com](https://www.exchangerate-api.com)

## 📄 Licence

[MIT](LICENSE). Use it, fork it, ship it for your own trips.
