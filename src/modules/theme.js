/**
 * Dark / light theme persistence via localStorage.
 */

const STORAGE_KEY = 'pdf-analyzer-theme';

/**
 * @returns {'light' | 'dark'}
 */
export function getPreferredTheme() {
  const stored = localStorage.getItem(STORAGE_KEY);
  if (stored === 'light' || stored === 'dark') return stored;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * @param {'light' | 'dark'} theme
 */
export function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem(STORAGE_KEY, theme);
}

/**
 * @returns {'light' | 'dark'}
 */
export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  return next;
}

/**
 * @param {HTMLButtonElement} button
 */
export function initTheme(button) {
  applyTheme(getPreferredTheme());
  button.addEventListener('click', () => toggleTheme());
}
