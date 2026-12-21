import type { PointerEvent } from 'react';

// Tap feedback for the store's cards: a soft ripple spreading from the touch point (like
// the admin's, see admin/ripple.ts), styled by .fc-ripple in furniture-catalog.css. It's
// drawn in the pressed element, or in its child marked `data-ripple-host` (e.g. just the
// photo, when the card's shadow mustn't be clipped). That host needs `relative overflow-hidden`.
//
// On a touch screen a finger that lands on a card is often starting a scroll, so the
// ripple waits a moment: it shows once the finger stays put (or lifts, a quick tap) and
// is dropped if the page starts scrolling (the browser then cancels the pointer).

const TOUCH_DELAY_MS = 90;
const MOVE_SLOP_PX = 10;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

function spawn(host: HTMLElement, clientX: number, clientY: number) {
  const rect = host.getBoundingClientRect();
  const x = clientX - rect.left;
  const y = clientY - rect.top;
  // Big enough to reach the farthest corner from the tap point.
  const size = 2 * Math.hypot(Math.max(x, rect.width - x), Math.max(y, rect.height - y));
  const wave = document.createElement('span');
  wave.className = 'fc-ripple';
  wave.setAttribute('aria-hidden', 'true');
  wave.style.width = wave.style.height = `${size}px`;
  wave.style.left = `${x - size / 2}px`;
  wave.style.top = `${y - size / 2}px`;
  wave.addEventListener('animationend', () => wave.remove(), { once: true });
  host.appendChild(wave);
}

/** onPointerDown handler: a ripple from where the card was pressed. */
export function tapRipple(e: PointerEvent<HTMLElement>) {
  if (e.button !== 0 || reducedMotion()) return;
  const target = e.currentTarget;
  const host = target.querySelector<HTMLElement>('[data-ripple-host]') ?? target;
  const { clientX, clientY } = e;
  if (e.pointerType !== 'touch') {
    spawn(host, clientX, clientY);
    return;
  }

  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    timer = undefined;
    target.removeEventListener('pointermove', onMove);
    target.removeEventListener('pointerup', onUp);
    target.removeEventListener('pointercancel', stop);
  };
  const fire = () => {
    stop();
    spawn(host, clientX, clientY);
  };
  const onMove = (m: globalThis.PointerEvent) => {
    if (Math.hypot(m.clientX - clientX, m.clientY - clientY) > MOVE_SLOP_PX) stop();
  };
  // A quick tap lifts before the delay: show it now.
  const onUp = () => (timer ? fire() : stop());

  timer = setTimeout(fire, TOUCH_DELAY_MS);
  target.addEventListener('pointermove', onMove);
  target.addEventListener('pointerup', onUp);
  target.addEventListener('pointercancel', stop);
}
