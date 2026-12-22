#!/usr/bin/env python3
"""
Upgrade an older daily-log data file to the current schema (see docs/data-format.md).

What it does
  * flat `notes` / `mobilityNotes` strings become `noteItems` / `mobilityNoteItems` lists
  * text written as "<workout shorthand> -- <note>" is split: the shorthand goes to
    `workoutItems` (white in the log), the note stays in `noteItems` (green)
  * text that is only sets ("3x12 lpd", "rr 30/40/40", "8@50") counts as workout text
  * optionally renames tags you changed in config/workout-items.js

It never edits the input file; review the dry run, then write a new file.

Usage
  python3 tools/migrate_legacy.py OLD.json                          # dry run, prints every change
  python3 tools/migrate_legacy.py OLD.json --out NEW.json
  python3 tools/migrate_legacy.py OLD.json --out NEW.json --rename-tag "50 lb sand bag=Sand Bag"

Entries that already have a `workoutItems` key are treated as current and copied through.
"""
import argparse
import json
import re
import sys

SEPARATOR = re.compile(r'\s+(?:--|\u2014|\u2013)\s+')
# 3x12 | 1x30s | 8@50 | 30/40/40
SETS = re.compile(r'\b\d+\s*x\s*\d+|\b\d+@\d+|\b\d+(?:/\d+){2,}\b', re.I)


def looks_like_sets(text):
    return bool(SETS.search(text))


def classify(text):
    """Split one old note string into (workout_text or None, note_text or None)."""
    text = text.strip()
    if not text:
        return None, None
    parts = SEPARATOR.split(text)
    if len(parts) == 1:
        return (text, None) if looks_like_sets(text) else (None, text)
    left, right = parts[0].strip(), ' - '.join(p.strip() for p in parts[1:])
    # "PPcrz -- 3x12 lpd": a label, then sets -> all of it is workout text
    if looks_like_sets(right) and not looks_like_sets(left):
        return f'{left}, {right}', None
    return (left or None), (right or None)


def migrate_entry(entry, renames):
    entry['tags'] = [renames.get(t, t) for t in entry.get('tags') or []]
    for ex in entry.get('exercises') or []:
        if isinstance(ex, dict) and ex.get('tag') in renames:
            ex['tag'] = renames[ex['tag']]
    if 'workoutItems' in entry:
        return None

    old = entry.get('noteItems')
    if old is None:
        old = [entry['notes']] if entry.get('notes') else []
    workout, notes = [], []
    for text in old:
        w, n = classify(text if isinstance(text, str) else '')
        if w:
            workout.append(w)
        if n:
            notes.append(n)
    entry['workoutItems'] = workout
    entry['noteItems'] = notes
    entry.pop('notes', None)
    if 'mobilityNoteItems' not in entry:
        entry['mobilityNoteItems'] = [entry['mobilityNotes']] if entry.get('mobilityNotes') else []
    entry.pop('mobilityNotes', None)
    return old, workout, notes


def main(argv=None):
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument('input')
    ap.add_argument('--out', help='write the migrated data here (omit for a dry run)')
    ap.add_argument('--rename-tag', action='append', default=[], metavar='OLD=NEW')
    args = ap.parse_args(argv)

    renames = dict(pair.split('=', 1) for pair in args.rename_tag)
    with open(args.input, encoding='utf-8') as f:
        data = json.load(f)

    changed = 0
    for entry in data:
        if not isinstance(entry, dict):
            continue
        result = migrate_entry(entry, renames)
        if result is None:
            continue
        changed += 1
        old, workout, notes = result
        if old:
            print(f"{entry.get('date')}\n  was:     {old}\n  workout: {workout}\n  notes:   {notes}")
    print(f'\n{changed} of {len(data)} entries migrated')

    if args.out:
        with open(args.out, 'w', encoding='utf-8') as f:
            json.dump(data, f, indent=2)
        print(f'wrote {args.out}')
    else:
        print('dry run -- add --out NEW.json to write')


if __name__ == '__main__':
    sys.exit(main())
