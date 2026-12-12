// Which layout a screen gets, and how big its text is drawn. Shared by the pages, the preview shell and the checks.
//
// - A sideways iPad gets the painted 1180 x 820 stage, scaled to fit.
// - Upright phones and iPads, and sideways phones, get the flowing notebook layout, which scrolls and keeps
//   every word at 18pt or more. Sideways phones lay the notebook's two pages side by side.
export const UPRIGHT = '(max-width: 1100px) and (orientation: portrait)';
export const SIDEWAYS_PHONE = '(max-height: 600px) and (orientation: landscape)';
export const FLOW = `${UPRIGHT}, ${SIDEWAYS_PHONE}`;
export const matches = (query: string) => typeof matchMedia !== 'undefined' && matchMedia(query).matches;

/** Larger Text on iPhone and iPad. Safari exposes the size he has chosen in Settings through the system font
 *  keyword -apple-system-body, which is 17pt at the standard size. The notebook pages grow by the same amount,
 *  up to 1.5 times, so the layout still fits. Browsers that don't expose it read as the standard size.
 *  For checking, ?text=standard|large|larger in the address sets 1, 1.25 or 1.5. */
export function textScale(): number {
  const asked = new URLSearchParams(location.hash.split('?')[1] ?? '').get('text');
  if (asked === 'standard') return 1;
  if (asked === 'large') return 1.25;
  if (asked === 'larger') return 1.5;
  if (typeof CSS === 'undefined' || !(CSS.supports('font', '-apple-system-body') || CSS.supports('font: -apple-system-body'))) return 1;
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;font:-apple-system-body';
  probe.textContent = 'x';
  document.body.appendChild(probe);
  const px = parseFloat(getComputedStyle(probe).fontSize);
  probe.remove();
  return Number.isFinite(px) ? Math.min(1.5, Math.max(1, Math.round((px / 17) * 100) / 100)) : 1;
}

/** Sets --tk (the text scale) on the page; the notebook CSS uses it in the flowing layout. */
export function applyTextScale() {
  const tk = textScale();
  document.documentElement.style.setProperty('--tk', String(tk));
  // A sideways phone has room for the notebook's two pages side by side only at the smaller text sizes.
  if (tk > 1.15) document.documentElement.dataset.tk = 'big';
  else delete document.documentElement.dataset.tk;
}
