# Hydrate 💧

A daily water intake tracker with customizable time-based alerts and background push notifications.

## Local dev

```bash
npm install
npm run dev
```

---

## Setup: Push Notifications (VAPID keys)

Push notifications require a pair of VAPID keys. Generate them once:

```bash
npm install
npm run gen-vapid
```

You'll get output like:
```
VAPID_PUBLIC_KEY=Bxxxxxxx...
VAPID_PRIVATE_KEY=xxxxxxx...
```

Create a `.env` file in the project root:
```
VITE_VAPID_PUBLIC_KEY=<your public key>
VAPID_PRIVATE_KEY=<your private key>
```

> `.env` is gitignored — never commit it. The public key is safe to expose (it ends up in the frontend bundle). The private key must only ever live in environment variables.

Also update the email in `api/send-push.js`:
```js
webpush.setVapidDetails(
  'mailto:you@example.com',   // change this to your email
  ...
```

---

## Deploy to Vercel via GitHub (recommended)

1. Push this repo to GitHub
2. Go to [vercel.com](https://vercel.com) → **Add New → Project** → import your repo
3. Before hitting deploy, go to **Settings → Environment Variables** and add:
   - `VITE_VAPID_PUBLIC_KEY`
   - `VAPID_PRIVATE_KEY`
4. Hit **Deploy**

Every `git push` to `main` auto-redeploys.

---

## Deploy via Vercel CLI (no GitHub)

```bash
npm install -g vercel
npm run build
vercel deploy --prod
```

Add env vars:
```bash
vercel env add VITE_VAPID_PUBLIC_KEY
vercel env add VAPID_PRIVATE_KEY
```

---

## How background push notifications work

1. User taps **Enable** in the Alerts tab → browser prompts for permission → device registers a push subscription
2. When an alert fires (time window + oz threshold both met), the app posts to `/api/send-push`
3. The Vercel serverless function delivers the push via Web Push Protocol
4. The service worker (`public/sw.js`) receives it and shows a system notification — even when the tab is closed
5. Tapping the notification opens the app

### Browser support
- Chrome (Android + desktop) ✅
- Edge (desktop) ✅
- Safari 16.4+ (iOS 16.4+, macOS) ✅
- Firefox on iOS ❌ (Apple platform restriction)

---

## Project structure

```
hydrate-app/
├── api/
│   └── send-push.js       # Vercel serverless function — sends the push
├── public/
│   └── sw.js              # Service worker — receives push, shows notification
├── src/
│   ├── main.jsx           # React entry point
│   ├── App.jsx            # Main app component
│   └── usePush.js         # SW registration + push subscription helpers
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vercel.json
└── vite.config.js
```

## Stack

- React 18
- Vite
- web-push (serverless only)
- No UI library dependencies
