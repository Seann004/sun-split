# Sunsplit: Build Plan

A Splitwise style expense splitting app for travel buddies, in any two currencies. Open source (MIT).
First real use: a Japan trip (27 Feb to 9 Mar 2027, MYR home, JPY spending).
Installable on iPhone and Android as a PWA. Both phones see the same data live. Works offline.

## 0. Update (Dec 2026): generic, open source, new look

- **Any currency pair.** Trip has `homeCurrency`, `tripCurrency` and `rate` (1 trip = rate home). Same currency = local trip, toggle hidden. Old trips without these fields load as JPY/MYR using `rateJpyToMyr`.
- **Categories** (from the real itinerary): Food, Transport, Flights, Activities, Shopping, Stay, Essentials (SIM, insurance, visas, city tax), Others. Fixed order; colours validated for colour blindness.
- **Profiles:** each member has an `avatar: { shape, color }` (10 shapes, 10 colours), edited from the header avatar or Settings → Travellers.
- **Look:** sunrise palette (#E24B2A vermilion, #0F1616 ink, #556F59 sage, #F3EDD1 / #FFFAE4 creams), Fraunces + DM Sans + Caveat (self-hosted for offline), layered warm shadows, press-down buttons, tilt and gentle motion (off with reduced motion). Warm dark mode.
- **Home:** sunrise balance card, stat tiles, 3D donut, who-paid bars, daily spend curve, recent.
- Name: **Sunsplit**.
- **Groups** up to 12, with "split between" per expense; add/remove travellers in Settings (only people with no expenses can be removed).
- **Refunds** (`kind: 'refund'`) count negative everywhere. **Card amount** (`homeAmount`) books that expense in home currency at the charged amount.
- **Undo** replaces delete confirmations. **Trip list** per device (`sunsplit.trips`), `#/trips` shows it.
- **Rules** validate expense/settlement shape. Optional **App Check** via `VITE_APPCHECK_SITE_KEY`.
- **Share image** of the balance. Charts lazy-loaded. Keyboard-aware sheets on iPhone.
- **CI:** unit, rules (emulator) and Playwright tests + build on each PR.

The sections below are the original plan; where they mention JPY/MYR, read "trip currency / home currency".

Build it phase by phase. Finish each phase, run it, check the "Done when" list, then move on.

---

## 1. Goals

- Record a shared expense in about 3 taps
- Handle two currencies: MYR (pre trip bookings like flights, hostels, Klook) and JPY (spending in Japan)
- Always show one clear line: who owes who, and how much
- Ring (donut) chart of spending by category
- Live sync between two phones, and keep working with no signal (subway, Mt Fuji)
- No budget feature. No login screens. Keep it simple.

## 2. Tech stack

| Part | Choice | Why |
|---|---|---|
| Framework | Vite + React + TypeScript | Fast, simple |
| Styling | Tailwind CSS | Quick mobile UI |
| Data + sync | Firebase Firestore | Realtime sync and offline cache built in |
| Auth | Firebase Anonymous Auth | No sign up, but still lets us lock data with rules |
| PWA | vite-plugin-pwa | Manifest, service worker, offline app shell |
| Chart | Recharts (PieChart with innerRadius) | Easy donut chart |
| Tests | Vitest | For the balance maths |
| Hosting | Vercel (free) | Push to GitHub, auto deploy |

## 3. How joining works (no accounts)

1. Person A opens the app, taps **Create trip**, enters trip name, their name, partner's name, exchange rate.
2. App creates a trip with a random, hard to guess ID and shows an **invite link** like `https://app.vercel.app/#/t/<tripId>` with a Copy button.
3. Person B opens the link, sees the two names, taps **"I'm <name>"**. Their anonymous user ID is added to that member's `uids`.
4. The trip ID is saved in localStorage so the app opens straight into the trip next time.
5. iOS gives a home screen app separate storage from Safari, so the installed app starts empty. Onboarding therefore has a **"Paste invite link or code"** field, and the same person can rejoin from any new device (a member can have several uids).

## 4. Data model (Firestore)

### `trips/{tripId}`
```ts
{
  name: string;                 // "Japan 2027"
  members: { id: string; name: string; uids: string[] }[]; // 2 people, one or more devices each
  memberUids: string[];         // all uids, for security rules (max 8)
  rateJpyToMyr: number;         // e.g. 0.0305 (1 JPY = 0.0305 MYR)
  startDate: string;            // "YYYY-MM-DD", for "Day 1" labels and default currency
  createdAt: Timestamp;
}
```

**Rate rule:** one rate per trip, converted at the current rate. Set it once to the rate you actually get at the money changer and avoid changing it after settling, since a change shifts old balances slightly.

**Timestamps:** read snapshots with `{ serverTimestamps: "estimate" }` so offline writes are not `null`. Sort by `date`, then `createdAt`.

### `trips/{tripId}/expenses/{expenseId}`
```ts
{
  description: string;          // optional in UI; falls back to category label
  amount: number;               // in original currency. JPY = whole yen, MYR = sen as integer (store as minor units)
  currency: "JPY" | "MYR";
  category: "food" | "transport" | "flights" | "activities" | "shopping" | "stay" | "fees" | "others";
  paidBy: string;               // member id
  splitType: "equal" | "exact" | "full" | "personal";
  shares: Record<string, number>; // member id -> share in minor units of same currency, must sum to amount
  date: string;                 // "YYYY-MM-DD" in local time, never toISOString
  note?: string;
  createdBy: string;            // uid
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

### `trips/{tripId}/settlements/{settlementId}`
```ts
{
  from: string;                 // member id who paid back
  to: string;                   // member id who received
  amount: number;               // minor units
  currency: "JPY" | "MYR";
  date: string;
  createdAt: Timestamp;
}
```

**Money rule:** store all amounts as integers in minor units (yen, sen). Never store floats for money.

## 5. Balance logic (put in `src/lib/balance.ts`, fully unit tested)

1. Convert every expense and settlement to MYR sen using the trip's current `rateJpyToMyr`.
2. For each member: `net = total paid - total share owed`.
3. For each settlement: `net[from] += amount`, `net[to] -= amount`.
4. Positive net means others owe them. Negative means they owe. Nets are summed per currency first and converted once, so they stay exact.
5. Less than ¥1 left over counts as settled (paying back in yen can't hit the sen exactly).
6. For 2 people: show one line, e.g. **"Partner owes Sean RM130.40 (about ¥4,275)"**. If both nets are 0 (within 1 sen), show **"All settled up 🎉"**.
7. Write it generic for N members (greedy: largest debtor pays largest creditor) so it can grow later.

**Splits:**
- `equal`: divide amount by members. Give any leftover yen/sen to the payer so shares always sum exactly.
- `full`: the person who did NOT pay owes the whole amount (Splitwise "you are owed the full amount"). Also allow "paid for themselves only" = shares all on payer (personal expense, no debt, still counts in chart).
- `exact`: user types each person's share, Save is disabled until they add up to the total.

**Tests to write (Vitest):**
- Equal split JPY 1,001 yen, odd number rounds correctly
- Mixed JPY and MYR expenses give correct net in MYR
- Settlement brings balance to zero
- Exact split that does not sum is rejected
- Changing exchange rate updates balance
- Deleting an expense updates balance

## 6. Screens

Bottom tab bar: **Home**, **Activity**, **Settings**. Big floating **+** button on Home and Activity.

### 6.1 Home
- **Balance card** (top, large): who owes who, in RM with ¥ in smaller text below
- **Settle up** button under it
- **Donut chart**: spending by category, total in RM in the centre
  - Toggle above the chart: **Total / Me / Partner** (Me = my shares only)
  - Legend under chart: category icon, name, RM amount, percentage
  - Tap a slice or legend row: opens Activity filtered to that category
- **Recent**: last 5 expenses, "See all" link to Activity

### 6.2 Add expense (bottom sheet, opens from +)
Order is designed for speed:
1. **Amount** field focused immediately, numeric keypad (`inputmode="decimal"`). **¥ / RM** toggle beside it. Default: RM before the trip start date, ¥ from then on; a manual toggle is remembered in localStorage.
2. **Category**: 6 big icon buttons in a 3x2 grid
   🍜 Food, 🚆 Transport, 🏨 Stay, 🎟️ Activities, 🛍️ Shopping, ➕ Others
3. **Paid by**: two big buttons with the names. Default = current user.
4. **Split**: default "Split equally". Small link "Change split" opens options: Equally / Exact amounts / Owed full amount / Personal (no split)
5. **Description** (optional) and **Date** (defaults to today) collapsed under "More details"
6. **Save** button, sticky at bottom, disabled until amount > 0 and category chosen

Under the amount, show live preview: "Each pays ¥600 (RM18.30)".

### 6.3 Activity
- List grouped by date, newest first, with day header ("Sat, 20 Feb · Day 1") and day total in RM
- Each row: category icon, description, original amount (¥1,200 or RM450), and a coloured line in Splitwise style relative to the current user:
  - "you lent ¥600" (green) or "you borrowed ¥600" (orange) or "not involved"
- Settlements show as a separate row style: "Sean paid Partner RM130"
- Filter chips at top: category, paid by
- Search box for description
- Tap a row to open edit sheet (same as Add, prefilled) with Delete button (with an in app confirm dialog, no `confirm()`)

### 6.4 Settle up (bottom sheet)
- Prefilled: from = debtor, to = creditor, amount = full balance in RM
- Can change amount and currency (pay back in yen cash in Japan is common)
- Save records a settlement

### 6.5 Settings
- Trip name
- Member names (editable)
- Trip start date
- Exchange rate: number input "1 JPY = ___ MYR" plus a **"Get today's rate"** button that calls `https://api.frankfurter.dev/v1/latest?base=JPY&symbols=MYR` (fallback `https://api.frankfurter.app/latest?from=JPY&to=MYR`). If it fails, show a small error and keep the manual value.
- Invite link with Copy button
- **Copy summary** button: copies a WhatsApp friendly text, e.g.
  ```
  Japan 2027 summary
  Total spent: RM6,240.50
  Food RM1,820 · Transport RM1,100 · Stay RM1,900 · ...
  Sean paid RM3,400 · Partner paid RM2,840
  Partner owes Sean RM280.25
  ```
- **Export CSV** button (all expenses)
- "Switch user" (in case the wrong name was picked)

### 6.6 Onboarding
- Landing: **Create trip** or **"Paste invite link or code"** (needed inside the installed app)
- Create form: trip name, your name, partner's name, start date, exchange rate (with Get today's rate button)
- Join: "I'm <name>" for each member; picking a name that already has a device just adds this device
- After create: show invite link + "Add to Home Screen" instructions for iPhone (Share button, then Add to Home Screen)

## 7. Look and feel

- Mobile first, max width 480px centred on desktop
- Light and dark mode (follow system)
- Japan inspired but clean: off white background, deep indigo as main colour, vermilion red (torii gate red) as accent for the + button and "you borrowed"
- Font: "Noto Sans" or "Inter"
- Big tap targets (min 44px), 16px inputs so iPhone does not zoom
- Respect iPhone safe areas (`env(safe-area-inset-*)`), viewport-fit=cover
- Show a small "Offline, will sync" pill when there are pending writes (Firestore `hasPendingWrites` / `fromCache`)

## 8. PWA setup

- `vite-plugin-pwa` with `registerType: "autoUpdate"`
- Manifest: name "Sunsplit", short_name "Sunsplit", `display: "standalone"`, theme colour sun gold (#F7C873), background sand (#F6E9CC)
- Icons: 192, 512, maskable 512, plus `apple-touch-icon` 180x180 (simple torii or yen coin icon)
- iOS meta tags: `apple-mobile-web-app-capable`, `apple-mobile-web-app-status-bar-style`
- Service worker caches app shell so the app opens with no signal
- Firestore: `initializeFirestore(app, { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) })` so data loads and writes queue while offline

## 9. Firebase security rules

```
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /trips/{tripId} {
      allow create: if request.auth != null
        && request.auth.uid in request.resource.data.memberUids
        && request.resource.data.memberUids.size() <= 8;
      allow read: if request.auth != null;  // trip id is the secret; needed so invitee can see names before joining
      allow update: if request.auth != null
        && request.resource.data.memberUids.size() <= 8
        && (
          request.auth.uid in resource.data.memberUids ||
          // joining: may only touch members/memberUids, and only add own uid
          (request.resource.data.diff(resource.data).affectedKeys().hasOnly(['members', 'memberUids'])
            && request.resource.data.memberUids.hasAll(resource.data.memberUids)
            && request.resource.data.memberUids.size() == resource.data.memberUids.size() + 1
            && request.auth.uid in request.resource.data.memberUids)
        );
      match /{sub=**} {
        allow read, write: if request.auth != null
          && request.auth.uid in get(/databases/$(db)/documents/trips/$(tripId)).data.memberUids;
      }
    }
  }
}
```

## 10. Project structure

```
src/
  main.tsx
  App.tsx                 // routes: onboarding, join, trip
  firebase.ts             // init app, auth, firestore with offline cache
  types.ts
  lib/
    balance.ts            // pure functions, no Firebase
    balance.test.ts
    money.ts              // format ¥ / RM, minor units helpers, conversion
    date.ts               // local date helpers
    summary.ts            // copy summary + CSV text
  lib/split.ts            // equal / full / personal / exact share helpers
  data/
    TripData.ts           // one interface for reads + writes used by all screens
    firestoreData.ts      // Firestore implementation (Phase 3)
    memoryData.ts         // in memory implementation (Phase 2, demo mode)
  hooks/
    useTripData.ts        // trip, expenses, settlements, me, pending writes
  components/
    BalanceCard.tsx
    CategoryDonut.tsx
    ExpenseSheet.tsx      // add + edit
    SettleSheet.tsx
    ExpenseRow.tsx
    BottomSheet.tsx
    ConfirmDialog.tsx
    TabBar.tsx
  pages/
    Onboarding.tsx
    Join.tsx
    Home.tsx
    Activity.tsx
    Settings.tsx
  constants/categories.ts // id, label, emoji, colour
```

## 11. Build phases

Deploy to Vercel early (end of Phase 1) and test every later phase on a real iPhone through the live URL. Do the Firebase console setup (section 12, steps 1 to 4) in parallel with Phase 1.

### Phase 1: Core logic (no UI)
- Scaffold Vite + React + TS + Tailwind
- `money.ts`, `balance.ts`, `date.ts` with Vitest tests from section 5
- **Done when:** `npm test` passes all cases

### Phase 2: Local UI with fake data
- All screens built with in memory state (no Firebase yet)
- Add, edit, delete expenses; settle up; donut chart; activity grouping
- **Done when:** can add 10 mixed ¥/RM expenses on a phone sized browser and the balance and chart are correct

### Phase 3: Firebase
- Anonymous auth, Firestore with offline cache, onboarding and join flow, security rules
- Replace in memory state with Firestore hooks
- **Done when:** two browsers (one incognito) on the same trip see each other's changes live, and an expense added while offline appears on the other device after reconnecting

### Phase 4: PWA + polish
- Manifest, icons, service worker, iOS meta tags, safe areas, dark mode
- Offline pill, Copy summary, CSV export, Get today's rate
- **Done when:** Lighthouse PWA check passes, app installs to iPhone home screen, opens full screen, and loads with airplane mode on

### Phase 5: Deploy
- Push to GitHub, deploy on Vercel, add Firebase env vars (`VITE_FIREBASE_*`) in Vercel settings
- Add the Vercel domain to Firebase Auth authorised domains
- **Done when:** both phones installed from the live URL and synced

## 12. Things I (the human) need to do manually

1. Create a Firebase project at console.firebase.google.com
2. Enable **Authentication → Anonymous**
3. Create **Firestore Database** (region `asia-southeast1` Singapore)
4. Add a Web App, copy the config into `.env.local` as `VITE_FIREBASE_API_KEY`, etc.
5. Install Firebase CLI and run `firebase deploy --only firestore:rules`
6. Create a Vercel account, import the GitHub repo, add the same env vars
7. On iPhone: open the link in Safari, Share, Add to Home Screen

## 13. Out of scope (do not build)

- Budgets or budget alerts
- Receipt photo upload
- More than one trip at a time (structure allows it later)
- Push notifications
- User accounts or passwords
