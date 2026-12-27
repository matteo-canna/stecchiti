// Una sola azione in attesa, valida solo sullo stesso elemento e sullo stesso dato.
let attesa;
export function annullaConferma() {
  if (!attesa) return;
  const { button, label, timer } = attesa;
  clearTimeout(timer);
  button.textContent = label;
  attesa.fine?.();
  attesa = null;
}
export function conferma(button, dato, testo = 'Sicuro?', fine) {
  const ok = attesa?.button === button && attesa.dato === dato && performance.now() < attesa.fino;
  annullaConferma();
  if (ok) return true;
  attesa = { button, dato, fine, label: button.textContent, fino: performance.now() + 3000, timer: setTimeout(annullaConferma, 3000) };
  button.textContent = testo;
  return false;
}

export function dialoghi() {
  const panels = [...document.querySelectorAll('[role=dialog]')];
  let current = null, opener, clicked;
  const controls = (el) => [...el.querySelectorAll('button, input, select, textarea, a[href], [tabindex]')]
    .filter((e) => !e.disabled && e.tabIndex >= 0 && e.getClientRects().length);
  document.addEventListener('click', (e) => {
    clicked = e.target.closest('button, a');
    if (attesa && clicked !== attesa.button) annullaConferma();
    setTimeout(() => { clicked = null; });
  }, true);
  document.addEventListener('change', annullaConferma, true);
  document.addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]')) return;
    if (e.key === 'Escape') annullaConferma();
    if (!current || e.key !== 'Tab') return;
    const all = controls(current), i = all.indexOf(document.activeElement);
    e.preventDefault();
    const step = e.shiftKey ? -1 : 1;
    const pos = i < 0 ? (e.shiftKey ? all.length - 1 : 0) : (i + step + all.length) % all.length;
    (all[pos] || current).focus();
  }, true);
  const observer = new MutationObserver(() => {
    const next = panels.filter((el) => !el.hidden).at(-1);
    if (current === next) return;
    annullaConferma();
    if (next) {
      if (!current) opener = clicked || document.activeElement;
      (controls(next)[0] || next).focus();
    } else if (current) {
      if (opener?.getClientRects().length) opener.focus();
      else if (opener?.closest('#altro')) document.getElementById('b-altro').focus();
      opener = null;
    }
    current = next;
  });
  for (const panel of panels) {
    panel.tabIndex = -1;
    panel.setAttribute('aria-modal', 'true');
    observer.observe(panel, { attributes: true, attributeFilter: ['hidden'] });
  }
}
