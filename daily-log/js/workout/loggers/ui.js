/**
 * Building blocks shared by the quick-log panels (loggers): stepper markup and the
 * handlers that wire +/- buttons and typed numbers to the quick-log state.
 * All element ids are `wl-ql-<key>-dn|up|val`.
 */
import { $ } from '../../core/dom.js';
import { escapeAttr } from '../../core/utils.js';

export const stepperHtml = (label, key, valueHtml) => `
        <div class="wl-ql-field">
          <label>${label}</label>
          <div class="wl-stepper">
            <button type="button" id="wl-ql-${key}-dn">&minus;</button>
            ${valueHtml}
            <button type="button" id="wl-ql-${key}-up">+</button>
          </div>
        </div>`;

export const numInput = (key, v, mode) =>
  `<input class="wl-stepper-val" id="wl-ql-${key}-val" type="number" inputmode="${mode}" step="${mode === 'decimal' ? '0.5' : '1'}" value="${v}">`;

export const repsStepperHtml = (ql) =>
  stepperHtml('reps', 'reps', `<div class="wl-stepper-val" id="wl-ql-reps-val">${ql.reps}</div>`);

export const secsStepperHtml = (ql) =>
  stepperHtml('time (s)', 'secs', numInput('secs', ql.secs, 'numeric'));

export const weightStepperHtml = (ql, label = 'weight (lb)') =>
  stepperHtml(label, 'wt', numInput('wt', ql.weight, 'decimal'));

/** A labelled full-width input. `attrs` is extra raw attributes, e.g. ' step="0.5"'. */
export const textFieldHtml = (label, id, value, placeholder, type = 'text', attrs = '') => `
      <div class="wl-ql-field wl-ql-full">
        <label>${label}</label>
        <input class="wl-ql-text" id="${id}" type="${type}"${attrs} value="${escapeAttr(value)}" placeholder="${escapeAttr(placeholder)}">
      </div>`;

/**
 * Wires a stepper's - / + buttons and, if it has one, its typed-number input.
 *   prop   the quick-log field it edits (ql[prop])
 *   step   amount per tap;  min  lower bound;  round  cleans floating point after a tap
 *   parse  how typed text becomes a number (parseInt / parseFloat)
 * Typed input updates state without re-rendering (that would steal focus) and is
 * normalised on blur.
 */
export function bindStepper({ ql, rerender }, key, { prop, step, min = 0, round = v => v, parse }) {
  $(`wl-ql-${key}-dn`).onclick = () => { ql[prop] = Math.max(min, round(ql[prop] - step)); rerender(); };
  $(`wl-ql-${key}-up`).onclick = () => { ql[prop] = round(ql[prop] + step); rerender(); };
  const el = $(`wl-ql-${key}-val`);
  if (el && el.tagName === 'INPUT') {
    el.addEventListener('input', () => { const v = parse(el.value); ql[prop] = isNaN(v) ? 0 : v; });
    el.addEventListener('blur', () => { ql[prop] = Math.max(min, ql[prop]); el.value = ql[prop]; });
    el.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.blur(); });
  }
}

/** Wires a text input to ql[prop]; Enter commits (blur). */
export function bindText(id, ql, prop) {
  const el = $(id);
  el.addEventListener('input', () => { ql[prop] = el.value; });
  el.addEventListener('keydown', (e) => { if (e.key === 'Enter') el.blur(); });
}

/** One-tap presets for the distance field (the element with id wl-ql-presets). */
export function bindPresets({ ql, rerender }, presets) {
  const presetsEl = $('wl-ql-presets');
  presets.forEach(p => {
    const b = document.createElement('div');
    b.className = 'wl-ql-set-chip wl-ql-preset' + (ql.dist.trim() === p ? ' active' : '');
    b.textContent = p;
    b.onclick = () => { ql.dist = p; rerender(); };
    presetsEl.appendChild(b);
  });
  if (!presets.length) presetsEl.style.display = 'none';
}
