# Mauri

Mauri (मौरी) is the Nepali word for honey bee. A bee fills its hive one drop at a time, and I built this app to help with everyday money the same way: a simple, private place to keep track of what comes in, what goes out, and what's still owed.

Until version 3.0.0 the app was called Khutruke. It is the same app, and your records carry over.

It runs entirely on your phone. There's no account, no server and no ads, and your records never leave the device.

**Use it:** [madanp4.github.io](https://madanp4.github.io)

---

## What it does

- **Income and expenses**: add a transaction in a few taps, with categories, notes and dates
- **Bank accounts and e-wallets**: give each account its own balance and page, choose one when you add income or spending, and move money between them
- **Savings accounts**: mark a bank account as savings and keep your goals' money in it
- **Credit cards**: spending lowers the available limit, and paying the bill brings it back
- **Card rewards**: record cashback, redeemed points, sign-up and referral bonuses as credit on a card, which lowers what you owe
- **Loans**: keep track of money you borrowed or lent, including partial repayments and the account the money came into or went from
- **Budgets and savings goals**: set monthly limits per category and save toward goals
- **Repeating payments**: switch on "Repeat every month" for rent, salary or bills and the app adds them for you
- **Receipt scanner**: take a photo of a receipt and the amount, date, store and category are filled in for you. It reads the receipt on the phone, even offline.
- **Reports and statements**: monthly summaries, a monthly review, PDF reports and CSV export for Excel
- **App lock**: protect the app with a 4-digit PIN or Face ID
- **Backups**: export everything to one file and import it again on another phone
- **Currencies**: more than 150, including USD, NPR, INR, EUR, GBP, CAD, AUD, JPY and QAR
- **Themes**: light and dark, with 18 colour styles

## Install on iPhone

1. Open **madanp4.github.io** in Safari.
2. Tap **Share**, then **Add to Home Screen**.
3. Open Mauri from the home screen once with internet and give it about 30 seconds. After that, it works offline.

On Android or a computer, tap **Install** when Mauri offers it, if your browser supports installing apps.

When a new version is ready, the app shows **A new version is ready**. Tap **Update** to switch to it. Your data stays where it is.

> A home-screen icon added before 3.0.0 may keep the old name and picture, especially on iPhone. The app it opens is still the updated one.

> Tip: removing the home-screen icon also deletes the app's data. Use **Settings → Export backup** first if you want to keep it.

## Privacy

Nothing you enter is sent anywhere. Everything is stored on your phone and only you can see it. The full policy is here: [Privacy Policy and Terms of Use](https://madanp4.github.io/privacy.html).

## What's in this repo

| File | Purpose |
| --- | --- |
| `index.html` | The app, as a compiled build |
| `404.html` | A copy of the app for unknown addresses, which also sends old Faretale links to the Faretale app |
| `mauri-extra.js` | Keeps the status bar the same colour as the screen under it |
| `sw.js` | Service worker that saves the app for offline use |
| `ocr/` | Offline text-recognition engine used by the receipt scanner |
| `manifest.webmanifest`, icons | Home-screen install details |
| `privacy.html` | Privacy Policy and Terms of Use |

## Releases

**3.1** (December 2026)
- Slower opening animation with the slogan "Small drops. Sweet savings." and new music
- The logo and opening follow your theme colours

**3.0** (December 2026)
- New name, Mauri, with a new logo and opening animation
- Records, App lock and older backup files keep working

**2.14** (December 2026)
- New Settings screen, and the number style follows the currency

**2.13** (December 2026)
- Festival themes for English New Year, Naya Barsa, Dashain and Tihar

**2.12** (December 2026)
- Bikram Sambat dates and budget months, and lakh number style

**2.11** (December 2026)
- Each account has its own page, and loans can be linked to an account
- Calmer colours
- 2.11.1: full loan names in the recent list
- 2.11.2: Home shows the 8 most recent items, and Activity opens on everything
- 2.11.3: the receipt scanner reads crumpled receipts better
- 2.11.4: records with a future date are marked Upcoming and wait for their day
- 2.11.5: card rewards and bonuses

**2.10** (December 2026)
- Savings accounts that hold your goals
- Easier goal buttons and a fix for All activity
- 2.10.1: simpler PDF statement
- 2.10.2: more readable theme colours and new category icons

**2.9** (December 2026)
- Bank accounts and e-wallets
- "Repeat every month" for income and expenses
- New themes and a new monthly review
- PDF fix

**2.7** (December 2026)
- Money animation for income and spending

**2.6** (December 2026)
- The monthly recap plays by itself, with 3D money animations

**2.5** (December 2026)
- The receipt scanner reads real phone photos better
- 2.5.1: Faretale links open the Faretale app

**2.4** (December 2026)
- More accurate receipt scanner

**2.3** (December 2026)
- Metal finish on every credit card, and three new Khutruke metal cards

**2.2** (December 2026)
- Install button

**2.1** (December 2026)
- 3D cards
- A message when a new version is ready

**2.0.0** (December 2026)
- App lock with PIN and Face ID
- Receipt scanner works fully offline and is better at recognising store names
- Japanese Yen and Qatari Riyal added, then more than 150 currencies in all
- Monthly Wrapped, a review of your month
- A list of repeating payments
- The opening animation plays without a tap

**1.0.0**
- First release

## Contact

Found a bug or have an idea? Email me at [madanpaudel.bis@gmail.com](mailto:madanpaudel.bis@gmail.com).

---

© 2026 Madan Paudel. All rights reserved.
