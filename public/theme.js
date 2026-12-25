/* global document, localStorage */
// Sets the colours before the first drawing. A file of its own, because the security rules allow no script inside the page.
try {
  document.documentElement.dataset.theme = localStorage.getItem('theme') === 'dark' ? 'dark' : 'light';
} catch {
  document.documentElement.dataset.theme = 'light';
}
