// input.js — mouse and keyboard, translated into game actions.
// main.js supplies the handlers; this file only listens. Clicks use event
// delegation on data-action attributes that render.js stamps into the HTML.

export function bindInput(root, handlers) {
  root.addEventListener('click', (event) => {
    const el = event.target.closest('[data-action]');
    if (!el) return;
    handlers.onAction(el.dataset.action, el.dataset.value, event);
  });

  window.addEventListener('keydown', (event) => {
    if (event.target.tagName === 'INPUT') {
      if (event.key === 'Enter') handlers.onAction('new-run');
      return;
    }
    const key = event.key.toLowerCase();
    if (key >= '1' && key <= '9') handlers.onAction('click-card', String(Number(key) - 1), event);
    else if (key === 'e' || key === ' ') { event.preventDefault(); handlers.onAction('end-turn', null, event); }
    else if (key === 'm') handlers.onAction('overlay', 'map', event);
    else if (key === 'd') handlers.onAction('overlay', 'deck', event);
    else if (key === 'escape') handlers.onAction('escape', null, event);
    else if (key === 'enter') handlers.onAction('confirm', null, event);
  });
}
