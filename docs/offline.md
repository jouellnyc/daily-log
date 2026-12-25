# Using Daily Log on a phone, offline

The app is a progressive web app (PWA): once installed it opens without a connection and keeps your log on
the phone. Two things make that work:

- a **service worker** (`daily-log/sw.js`) keeps a copy of the app's files;
- when the home server can't be reached, entries are saved in the browser's **localStorage** instead
  (a banner says "offline copy"). Back at home, the same page talks to the server again by itself.

Service workers only run over **HTTPS** (or `localhost`). The home server is plain `http://192.168...`, so the phone
can't install the offline app from it. You need the app on an HTTPS address.

## Option A: GitHub Pages (free, recommended)

1. Push the repo to GitHub. In **Settings -> Pages**, set **Source** to **GitHub Actions**.
2. The `Publish offline app` workflow deploys `daily-log/` to `https://<you>.github.io/<repo>/`.
   The site holds only the app. Your data stays on your devices.
3. On the phone, open that address **once while online**, then install it:
   - **iPhone (Safari):** Share -> **Add to Home Screen**.
   - **Android (Chrome):** menu -> **Install app** / **Add to Home screen**.
4. Open it from the home screen icon. Turn on airplane mode to check it still opens.

Any HTTPS static host works the same way (Netlify, Cloudflare Pages, your own server); publish the contents of
`daily-log/`.

## Moving your data

The phone's copy and the home server's copy are separate; you move days between them with the export / import
buttons at the bottom of the page. Import skips days that look identical to ones already there.
To move only part of the log, set the **export range** dates first: the export button then says
**export range (json)** and sends just those days.

**Before the trip:** at home, open the server page -> **export all (json)** -> send the file to the phone.
On the phone's installed app -> **import all (json)** and pick it. Now "last time" values and history are there.

**After the trip:** in the phone app -> **export all (json)**, move the file to your computer, then on the
home server page -> **import all (json)**. A day you edited on both sides can show up as two rows for that date.

## Things to know

- **Install it to the home screen.** iPhone Safari can delete a website's stored data after about a week of not
  using it; an installed home-screen app is exempt. Clearing browser data also deletes the offline copy.
- **Export every few days** while away. It is the only backup of the phone's copy.
- Wildman badges need the home server, so they don't show offline.
- When you ship a change to the app, run `npm run build:sw` (the tests remind you). Phones pick up the new
  version the next time they open it online.

## The other way: keep using the home server

If the home machine stays on, a VPN such as Tailscale lets your phone reach `http://<machine>:8080/daily-log/`
from anywhere, with one copy of the data and nothing to sync. It needs a connection, so it is no use on a plane
or with no signal. You can combine both: the offline app as a fallback, the VPN when you have signal.
