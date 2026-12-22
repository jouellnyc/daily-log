import copy
import os
import sys
import unittest

sys.path.insert(0, os.path.join(os.path.dirname(__file__), '..', 'tools'))
import migrate_legacy as m  # noqa: E402


class ClassifyTests(unittest.TestCase):
    def test_shorthand_then_note(self):
        self.assertEqual(m.classify('3x12 lpd, rr 30/40/40 -- felt strong'),
                         ('3x12 lpd, rr 30/40/40', 'felt strong'))

    def test_label_then_sets_is_all_workout(self):
        self.assertEqual(m.classify('PPcrz -- 3x12 lpd'), ('PPcrz, 3x12 lpd', None))

    def test_lone_strings(self):
        self.assertEqual(m.classify('8@50 bench'), ('8@50 bench', None))
        self.assertEqual(m.classify('just tired'), (None, 'just tired'))
        self.assertEqual(m.classify('   '), (None, None))


class MigrateTests(unittest.TestCase):
    def test_legacy_flat_fields_become_lists(self):
        e = {'date': 'd', 'tags': [], 'notes': '3x5 pu -- ok', 'mobilityNotes': 'tight'}
        m.migrate_entry(e, {})
        self.assertEqual(e['workoutItems'], ['3x5 pu'])
        self.assertEqual(e['noteItems'], ['ok'])
        self.assertEqual(e['mobilityNoteItems'], ['tight'])
        self.assertNotIn('notes', e)
        self.assertNotIn('mobilityNotes', e)

    def test_current_entries_are_left_alone_and_idempotent(self):
        e = {'date': 'd', 'tags': ['x'], 'workoutItems': ['a'], 'noteItems': ['b'], 'mobilityNoteItems': []}
        before = copy.deepcopy(e)
        self.assertIsNone(m.migrate_entry(e, {}))
        self.assertEqual(e, before)

    def test_tag_rename_applies_everywhere_even_to_current_entries(self):
        e = {'date': 'd', 'tags': ['Old'], 'workoutItems': [], 'exercises': [{'tag': 'Old', 'sets': []}]}
        m.migrate_entry(e, {'Old': 'New'})
        self.assertEqual(e['tags'], ['New'])
        self.assertEqual(e['exercises'][0]['tag'], 'New')


if __name__ == '__main__':
    unittest.main()
