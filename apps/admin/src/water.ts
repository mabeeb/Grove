/** The app's water buttons: two rings spread from where a button is pressed. Calm mode: none. */
export function startWater() {
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  document.addEventListener('pointerdown', (e) => {
    const button = e.target instanceof Element ? e.target.closest<HTMLElement>('.btn, .chip') : null;
    if (!button || calm.matches || (button as HTMLButtonElement).disabled) return;
    const box = button.getBoundingClientRect();
    const ring = document.createElement('i');
    ring.className = 'ripple';
    ring.style.left = `${e.clientX - box.left}px`;
    ring.style.top = `${e.clientY - box.top}px`;
    button.append(ring);
    window.setTimeout(() => ring.remove(), 800);
  }, { passive: true });
}
