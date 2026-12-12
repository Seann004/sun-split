# Contributing to Sunsplit

Thanks for helping! Sunsplit is small on purpose: a calm, one-handed app for splitting trip costs.

## Getting started

```bash
git clone https://github.com/Seann004/sun-split.git
cd sun-split
npm install
npm run dev
```

Use **Try the demo** for most work. It needs no Firebase project. For sync features, follow
"Run your own copy" in the [README](README.md) and use your own Firebase project.

## Before you open a pull request

```bash
npm test            # unit tests
npm run build       # type-check + build
npm run test:e2e    # browser tests (first time: npx playwright install chromium)
npm run test:rules  # only if you changed firestore.rules (needs Java 21+)
```

CI runs all of these on every pull request.

## Guidelines

- **Money is integers.** Store amounts in the smallest unit (cents, sen, yen). Never use floats for money.
- **Logic goes in `src/lib`** as plain functions, with a test in `src/lib/*.test.ts`.
- **Screens go through `TripStore`** (`src/data/TripStore.ts`), never straight to Firestore, so the demo keeps working.
- **Changing the data shape?** Update `firestore.rules` and `tests/rules.test.ts` too, and keep old trips readable.
- **Phone first.** Tap targets at least 44 px, usable with one thumb, check light and dark mode.
- **Motion is gentle** and must switch off with `prefers-reduced-motion`.
- **Accessibility:** buttons need a name, colour is never the only signal.
- Keep comments short. Explain *why*, not *what*.

## Reporting bugs

Please include:
- your phone and browser (e.g. iPhone 15, Safari, installed to home screen)
- the steps to reproduce, with amounts, currencies and split type
- what you expected and what you saw (a screenshot helps)

Don't post your invite link publicly: anyone with it can join your trip.

## Licence

By contributing, you agree your work is released under the [MIT licence](LICENSE).
