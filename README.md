# Khutruke

Khutruke (खुत्रुके) is the Nepali word for a piggy bank, the little clay pot many of us dropped coins into as kids. I built this app to be that pot for everyday money: a simple, private place to keep track of what comes in, what goes out, and what's still owed.

It runs entirely on your phone. There's no account, no server and no ads, and your records never leave the device.

**Use it:** [madanp4.github.io](https://madanp4.github.io)

---

## What it does

- **Income and expenses**: add a transaction in a few taps, with categories, notes and dates
- **Credit cards**: spending lowers the available limit, and paying the bill brings it back
- **Loans**: keep track of money you borrowed or lent, including partial repayments
- **Budgets and savings goals**: set monthly limits per category and save toward goals
- **Receipt scanner**: take a photo of a receipt and the amount, date, store and category are filled in for you. It reads the receipt on the phone, even offline.
- **Reports and statements**: monthly summaries, PDF reports and CSV export for Excel
- **App lock**: protect the app with a 4-digit PIN or Face ID
- **Backups**: export everything to one file and import it again on another phone
- **Currencies**: USD, NPR, INR, EUR, GBP, CAD, AUD, JPY and QAR
- **Themes**: light and dark, with a few colour styles

## Install on iPhone

1. Open **madanp4.github.io** in Safari.
2. Tap **Share**, then **Add to Home Screen**.
3. Open Khutruke from the home screen once with internet and give it about 30 seconds. After that, it works offline.

Updates arrive on their own the next time you open the app with internet. Your data stays where it is.

> Tip: removing the home-screen icon also deletes the app's data. Use **Settings → Backup and data → Export backup** first if you want to keep it.

## Privacy

Nothing you enter is sent anywhere. Everything is stored on your phone and only you can see it. The full policy is here: [Privacy Policy and Terms of Use](https://madanp4.github.io/privacy.html).

## What's in this repo

| File | Purpose |
| --- | --- |
| `index.html` | The app |
| `khutruke-extra.js` | App lock, receipt store-name matching and status bar colour |
| `sw.js` | Service worker that saves the app for offline use |
| `ocr/` | Offline text-recognition engine used by the receipt scanner |
| `manifest.webmanifest`, icons | Home-screen install details |
| `privacy.html` | Privacy Policy and Terms of Use |

## Releases

**2.0.0** (December 2026)
- App lock with PIN and Face ID
- Receipt scanner works fully offline and is better at recognising store names
- Japanese Yen and Qatari Riyal added
- The opening animation plays without a tap

**1.0.0**
- First release

## Contact

Found a bug or have an idea? Email me at [madanpaudel.bis@gmail.com](mailto:madanpaudel.bis@gmail.com).

---

© 2026 Madan Paudel. All rights reserved.
