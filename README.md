# Daily Log

A small, self-hosted log for workouts and mobility work. Tap chips for the day's exercises, log sets
in a quick-entry panel, tick off a mobility checklist, add notes, and browse the history.

- **No build step, no framework.** Vanilla JavaScript (native ES modules) and a Python
  standard-library server. Nothing to install to run it.
- **Your data is one JSON file** you can read, back up and edit.
- **Config-driven.** Chips, panels and the mobility checklist are plain lists in `config/`;
  adding one is a one-line change.

<img width="1169" height="967" alt="image" src="https://github.com/user-attachments/assets/c9cc3df3-0bb3-4dc0-916c-52f7f105ef3d" />


## Quick start

```bash
git clone <this repo> && cd daily-log
python3 server.py            # http://localhost:8080/daily-log/
```

Needs Python 3.8+. The server binds all interfaces by default so you can log from your phone on the
same network (`--host 127.0.0.1` to keep it local). **There is no authentication**: run it on a network
you trust.

Want to see it with data first? `cp daily-log/daily-log-data.example.json daily-log/daily-log-data.json`
before starting. Your real data file is git-ignored.

## How the log reads

One line per day, always in this order, separated by `|`:

```
Tue 12/15   Sandbag, steps:4k | 3x12 lpd, Sand Bag 8@50 bench press | 10-Minute Asian Squat | felt strong, hips tight
            └ chips ┘         └ workout items (white) ┘            └ mobility (white) ┘     └ notes (green) ┘
```

Notes, whether from the workout or the mobility box, are green and always last.

## Make it yours

Everything you are likely to change lives in `daily-log/js/config/`:

| I want to...                         | Edit                      |
| ------------------------------------ | ------------------------- |
| add or remove a workout chip         | `config/workout-items.js` |
| add or remove a mobility checklist item | `config/mobility.js`   |
| change the step chips, weight step, history size, endpoints | `config/app.js` |

A chip is one object:

```js
{ tag: 'CG: ohp',  desc: 'Caton Gym — overhead press', log: 'sets' },          // reps + weight
{ tag: 'Cardio',   desc: 'General cardio session' },                          // plain on/off chip
{ tag: 'Sand Bag', desc: '...', log: 'lift', variants: ['press to lap', 'bench press'],
  weightVariants: ['bench press'] },                                          // pick a variant, then log
```

A mobility item is `{ key: 'wrist_voodoo', label: 'Wrist Voodoo' }`. Misconfigured items (duplicate tags,
unknown `log` types) are reported in the browser console.

New kinds of quick-log panel, or a whole new section of the page, take a small module each: see
[docs/extending.md](docs/extending.md).

## Project layout

```
server.py                 static files + JSON API (stdlib only); apps are declared in apps.json
apps.json                 which apps the server serves, and where their data lives
landing.html              optional index page at /
daily-log/
  index.html              page shell (markup only)
  css/                    layout, workout, components, history, calendar, mobility
  js/
    main.js               composition root: wires events to renders, starts the app
    config/               <- the files you edit
    core/                 state, event bus, api (server or on-device storage), small utilities
    model/entry.js        the entry data model (pure functions)
    workout/              chips, quick-log panel, set formatting
      loggers/            one module per panel type: sets, hold, lift
    mobility/             the checklist
    history/              list, calendar, toolbar, export / import
    integrations/         optional Wildman tracker link
    log-day.js            "log it" / "clear"
    pwa.js                registers the service worker
  sw.js                   service worker: offline copy of the app (file list is generated)
  manifest.webmanifest    makes it installable;  icons/ the app icons
  daily-log-data.json     your data (git-ignored; created on first save)
tools/migrate_legacy.py   upgrade data from older versions
tools/update_sw.py        regenerate sw.js's file list (npm run build:sw)
tools/make_icons.py       redraw the app icons
tests/                    node:test (JS) and unittest (Python)
docs/                     extending the app, data format, offline use
deploy/                   systemd unit
```

Feature modules never call each other's render functions. They announce what changed on a small event bus
(`core/events.js`) and `main.js` decides what redraws, so the import graph stays one-directional.

## Your data

Entries are stored as a JSON list in `daily-log/daily-log-data.json`; the format is described in
[docs/data-format.md](docs/data-format.md). Back it up by copying the file, or use **export all (json)** in the page. Set the **export range** dates
(or tap 7d / 30d / 90d / this month) to export, or copy as text, only those days.

Upgrading from an older version that stored notes as one flat string:

```bash
python3 tools/migrate_legacy.py daily-log/daily-log-data.json                        # dry run
python3 tools/migrate_legacy.py daily-log/daily-log-data.json --out migrated.json    # write a copy
```

It never edits the input. If you rename a chip's `tag`, add `--rename-tag "Old=New"` so history keeps matching.

## Use it on your phone, offline

The app installs to a phone's home screen and keeps working with no connection, saving to the phone and
exporting back to the home server later. It needs the app on an HTTPS address (GitHub Pages works and the repo
includes the workflow). Setup, moving data and caveats: [docs/offline.md](docs/offline.md).

## Run it on boot (systemd)

Edit the paths and user in [`deploy/daily-log.service`](deploy/daily-log.service), then:

```bash
sudo cp deploy/daily-log.service /etc/systemd/system/
sudo systemctl daemon-reload && sudo systemctl enable --now daily-log
```

Changing the page, CSS or JS needs no restart (files are read on every request): hard-refresh the browser.
Changing `server.py` or `apps.json` does: `sudo systemctl restart daily-log`.

## Optional: Wildman link

If you also run the <A HREF="https://github.com/jouellnyc/wildman_tracker">Wildman tracker</A>, days it has checked off appear as badges in the history. It is read-only.
Set `WILDMAN_ENDPOINT` to `null` in `config/app.js` to turn it off; if the endpoint doesn't exist the app simply
shows no badges.

## Development

```bash
npm install        # dev dependencies only (jsdom, esbuild) -- the app itself has none
npm test           # JS unit + browser-simulation tests, then Python tests
npm run build:sw   # after changing any app file: refresh the offline file list
```

The browser tests bundle the ES modules with esbuild and run the real page in jsdom against a fake server,
including a click-through of logging a day.

## License

MIT. See [LICENSE](LICENSE).
