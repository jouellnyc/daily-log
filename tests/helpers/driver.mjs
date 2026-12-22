/** Small DOM driver: click / type / choose like a person would. */
export function driver(app) {
  const { window, document, flush } = app;
  const q = (sel) => document.querySelector(sel);
  const byText = (sel, text) => [...document.querySelectorAll(sel)].find(el => el.textContent.trim() === text);
  const fire = (el, type) => el.dispatchEvent(new window.Event(type, { bubbles: true }));
  return {
    q,
    async click(target) {
      const el = typeof target === 'string' ? (q(target) || byText('*', target)) : target;
      if (!el) throw new Error(`nothing to click: ${target}`);
      el.dispatchEvent(new window.MouseEvent('click', { bubbles: true }));
      await flush();
    },
    async chip(tag) {
      const el = byText('.wl-chip', tag);
      if (!el) throw new Error(`no chip ${tag}`);
      await this.click(el);
    },
    async type(selector, value) {
      const el = q(selector);
      if (!el) throw new Error(`no field ${selector}`);
      el.value = value;
      fire(el, 'input');
      await flush();
    },
    async choose(selector, value) {
      const el = q(selector);
      if (!el) throw new Error(`no select ${selector}`);
      el.value = value;
      fire(el, 'change');
      await flush();
    },
    async blur(selector) { fire(q(selector), 'blur'); await flush(); },
    text: (sel) => (q(sel) ? q(sel).textContent.trim() : null),
  };
}
