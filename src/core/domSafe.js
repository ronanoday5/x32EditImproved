/* ==========================================================================
   DOM / HTML SAFETY HELPERS
   ========================================================================== */

/**
 * Escape text for safe interpolation into HTML markup.
 */
export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Set an input's value via DOM property (never attribute interpolation).
 */
export function setInputValue(inputEl, value) {
  if (!inputEl) return;
  inputEl.value = value == null ? '' : String(value);
}

/**
 * Set element text safely (no HTML parsing).
 */
export function setText(el, value) {
  if (!el) return;
  el.textContent = value == null ? '' : String(value);
}
