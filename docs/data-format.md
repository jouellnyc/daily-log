# Data format

`daily-log/daily-log-data.json` is a JSON list of entries, one per saved day (a second save on the same day merges
into that day's entry). The page always POSTs the **whole list**, so edits and deletions are saved by replacement.

```json
{
  "id": "e_1765800000000_ab12c",
  "date": "2026-12-15",
  "createdAt": "2026-12-15T13:05:00.000Z",
  "tags": ["PPcrz", "steps:4k"],
  "workoutItems": ["3x12 lpd, Sand Bag 8@50 bench press"],
  "exercises": [
    { "tag": "CG: lpd", "sets": [{ "reps": 12, "weight": 0 }] }
  ],
  "mobility": { "asian_squat": true, "ring_hangs": false },
  "noteItems": ["felt strong"],
  "mobilityNoteItems": ["hips tight on the left"]
}
```

| Field               | Meaning                                                                                 | Shown as          |
| ------------------- | --------------------------------------------------------------------------------------- | ----------------- |
| `id`                | unique id                                                                               |                   |
| `date`              | `YYYY-MM-DD`, local time                                                                |                   |
| `createdAt`         | ISO timestamp of the latest save (orders entries within a day)                          |                   |
| `tags`              | plain chips; step chips are summed (`steps:2k` + `steps:4k` -> `steps:6k`)              | white             |
| `workoutItems`      | workout text, auto-generated from queued sets or typed by hand                          | white             |
| `exercises`         | the structured sets behind `workoutItems`; used to pre-fill "last time"                 | not shown         |
| `mobility`          | checklist state, keyed by `key` in `config/mobility.js`                                 | white (checked)   |
| `noteItems`         | workout notes                                                                           | green, last       |
| `mobilityNoteItems` | mobility notes                                                                          | green, last       |

Each item in the three `*Items` lists is one deletable chip in the history.

## Set shapes

The shape of a set decides how it prints (see `js/workout/formatting.js`):

| Shape                                                                   | Printed as                |
| ----------------------------------------------------------------------- | ------------------------- |
| `{ reps, weight }`                                                      | `8@30`                    |
| `{ kind: 'carry', reps, secs, weight, weight2? }`                       | `5x30s@10+14.4 (odd carry)` |
| `{ kind: 'distance', reps, secs, dist? }`                               | `5x30s (leaning back)`    |
| `{ kind: 'lift', mode, reps, secs, weight?, dist?, carryMin?, rest? }`  | `6x30s press to lap carry 12min@50 (living room) rest: 30-60 sec` |
| `{ kind: 'lift', mode, reps, weight, rest? }`                           | `8@50 bench press`        |

## Older entries

Entries from earlier versions may have a flat `notes` / `mobilityNotes` string instead of the `*Items` lists and no
`workoutItems`. The app still reads them (as one chip each); `tools/migrate_legacy.py` upgrades a whole file.

## Exports

`export (json)` writes a list in exactly this format, either every entry or only those whose `date` falls inside the
chosen **export range** (inclusive; an empty end is open). Import accepts any such file, so a range export can be
merged into another copy of the log.
