/**
 * Element lookups. Ids are defined in index.html. `els.<name>` looks the element up when
 * accessed, so modules can be imported (and unit-tested) without a document.
 */
export const $ = (id) => document.getElementById(id);

const IDS = {
  dateBtn: 'wl-date-btn',
  cal: 'wl-cal',
  chips: 'wl-chips',
  qlPanel: 'wl-qlpanel',
  pendingList: 'wl-pending-list',
  notes: 'wl-notes',
  mtChecklist: 'mt-checklist',
  mtNotes: 'mt-notes',
  list: 'wl-list',
  streak: 'wl-streak',
  toast: 'wl-toast',
  logStats: 'wl-log-stats',
};

export const els = {};
for (const [name, id] of Object.entries(IDS)) {
  Object.defineProperty(els, name, { get: () => $(id), enumerable: true });
}
