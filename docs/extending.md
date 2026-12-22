# Extending Daily Log

Three levels, from a one-line edit to a new page section.

## 1. Add a chip (one line)

Edit `daily-log/js/config/workout-items.js`. The chip, its quick-log panel and its legend entry all come from that list.

| `log:`   | What the chip opens                                   | Good for              |
| -------- | ----------------------------------------------------- | --------------------- |
| *(none)* | nothing: a plain on/off chip                          | "Cardio", "Yoga"      |
| `sets`   | reps + weight                                         | gym lifts             |
| `hold`   | timed holds, as a carry or a distance hold            | grip work, carries    |
| `lift`   | a dropdown of named variants, then reps / time / ...  | one tool, many drills |

Per-type options are documented at the top of `workout-items.js`. Don't rename the `tag` of a chip you have
already logged with; if you must, migrate your data with `tools/migrate_legacy.py --rename-tag "Old=New"`.

## 2. Add a mobility item (one line)

Edit `daily-log/js/config/mobility.js` and add `{ key: 'wrist_voodoo', label: 'Wrist Voodoo' }`. The `key` is how
history is stored, so keep it stable; the `label` can change any time.

## 3. Add a new kind of quick-log panel

A panel type is a **logger**: one module in `daily-log/js/workout/loggers/` with this shape:

```js
export const myLogger = {
  id: 'duration',      // the value used in `log:`
  timed: true,         // do its sets carry `secs`? (decides which past sets count as "last time")
  seedOnOpen: true,    // pre-fill the panel from last time when it opens
  seed(ql, sets, inSession, item) { /* set ql fields from `sets` (or item defaults) */ },
  render(ql, item)               { /* return the HTML of the input fields */ },
  bind(ctx)                      { /* ctx = { ql, item, rerender }; wire the fields */ },
  makeSet(ql, item)              { /* return the set object "add set" appends */ },
};
```

`ql` is the quick-log state (`core/state.js`). The building blocks in `loggers/ui.js` (`stepperHtml`,
`bindStepper`, `bindText`, `bindPresets`, ...) cover the usual fields.

A complete, tested example is in [`docs/examples/duration-logger.js`](examples/duration-logger.js). To install a logger:

1. put the module in `js/workout/loggers/`
2. add it to the list in `js/workout/loggers/index.js`
3. use `log: '<id>'` on a chip

How a set prints in the log is decided by `workout/formatting.js` from the **shape** of the set (any set with `secs` is
a timed set; `kind: 'lift'` sets show their `mode`). If your sets need their own wording, extend `setText` there.
The unit tests in `tests/js/formatting.test.mjs` show the expected output.

## 4. Add a new section to the page (a new "panel")

Say you want a **Sleep** section next to Mobility. The touch points are few and each has one job:

| File                      | Change                                                                    |
| ------------------------- | ------------------------------------------------------------------------- |
| `index.html`              | add the markup (give elements ids)                                        |
| `css/sleep.css`           | styles, and a `<link>` in `index.html`                                    |
| `js/sleep/panel.js`       | new module: `renderSleep(date)` fills the section, `collectSleep()` reads it |
| `js/model/entry.js`       | carry the new field in `createEntry` and `mergeIntoEntry`                 |
| `js/log-day.js`           | add `sleep: collectSleep()` to the `draft`                                |
| `js/history/list.js`      | show it in `entryBodyHtml` (decide where it sits in the line)             |
| `js/main.js`              | `on(EVENTS.DATE_CHANGED, ...)` to reload it, and call it once at start-up |

`js/mobility/checklist.js` is the smallest complete example: it renders from config, reloads on
`DATE_CHANGED`/`MOBILITY_REFRESH`, and exposes a `collect...` function that `log-day.js` calls on save.

Modules talk through `core/events.js`: emit an event when something changed, subscribe in `main.js`. Avoid importing
another feature's render function directly; that is what keeps the dependency graph one-way.

## Tests

`npm test` runs everything. When you add a logger or a section, a good pattern is the one in
`tests/js/app.smoke.test.mjs`: load the page in jsdom with `loadApp()`, drive it with `driver()`, and assert on the
entry that was saved.
