/** The date button and its pop-up calendar. Picking a day emits DATE_CHANGED. */
import { els } from '../core/dom.js';
import { emit, EVENTS } from '../core/events.js';
import { state } from '../core/state.js';
import { fmtDate, todayISO } from '../core/utils.js';

const MONTH_NAMES = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

export function updateDateBtnLabel() {
  els.dateBtn.textContent = fmtDate(state.selectedDate) + (state.selectedDate === todayISO() ? ' · today' : ' · past day') + '  ▾';
}

export function selectDate(iso) {
  state.selectedDate = iso;
  emit(EVENTS.DATE_CHANGED);
}

function initCalView() {
  const d = new Date(state.selectedDate + 'T00:00:00');
  state.calendar.year = d.getFullYear();
  state.calendar.month = d.getMonth();
}

function toggleCalendar() {
  const isHidden = els.cal.style.display === 'none' || !els.cal.style.display;
  if (isHidden) {
    initCalView();
    renderCalendar();
    els.cal.style.display = 'block';
  } else {
    els.cal.style.display = 'none';
  }
}

function renderCalendar() {
  const cal = state.calendar;
  const entryDates = new Set(state.entries.map(e => e.date));
  const startWeekday = new Date(cal.year, cal.month, 1).getDay();
  const daysInMonth = new Date(cal.year, cal.month + 1, 0).getDate();

  let html = `
      <div class="wl-cal-head">
        <button type="button" id="wl-cal-prev">&larr;</button>
        <div class="wl-cal-title">${MONTH_NAMES[cal.month]} ${cal.year}</div>
        <button type="button" id="wl-cal-next">&rarr;</button>
      </div>
      <div class="wl-cal-grid">
        ${['S','M','T','W','T','F','S'].map((d, i) => `<div class="wl-cal-dow${i === 0 ? ' sun' : ''}">${d}</div>`).join('')}
    `;
  for (let i = 0; i < startWeekday; i++) html += `<div class="wl-cal-day empty"></div>`;
  for (let day = 1; day <= daysInMonth; day++) {
    const iso = `${cal.year}-${String(cal.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const classes = ['wl-cal-day'];
    if (new Date(cal.year, cal.month, day).getDay() === 0) classes.push('sun');
    if (iso === todayISO()) classes.push('today');
    if (iso === state.selectedDate) classes.push('selected');
    if (entryDates.has(iso)) classes.push('has-entry');
    html += `<div class="${classes.join(' ')}" data-date="${iso}">${day}</div>`;
  }
  html += `
      </div>
      <div class="wl-cal-footer">
        <button type="button" class="wl-btn" id="wl-cal-today">today</button>
      </div>
    `;
  els.cal.innerHTML = html;

  els.cal.querySelectorAll('.wl-cal-day:not(.empty)').forEach(el => {
    el.onclick = () => {
      selectDate(el.dataset.date);
      els.cal.style.display = 'none';
    };
  });
  document.getElementById('wl-cal-prev').onclick = (e) => {
    e.stopPropagation();
    cal.month--;
    if (cal.month < 0) { cal.month = 11; cal.year--; }
    renderCalendar();
  };
  document.getElementById('wl-cal-next').onclick = (e) => {
    e.stopPropagation();
    cal.month++;
    if (cal.month > 11) { cal.month = 0; cal.year++; }
    renderCalendar();
  };
  document.getElementById('wl-cal-today').onclick = (e) => {
    e.stopPropagation();
    selectDate(todayISO());
    initCalView();
    renderCalendar();
  };
}

export function initCalendar() {
  els.dateBtn.onclick = toggleCalendar;
  document.addEventListener('click', (e) => {
    if (els.cal.style.display === 'block' && !els.cal.contains(e.target) && e.target !== els.dateBtn) {
      els.cal.style.display = 'none';
    }
  });
}
