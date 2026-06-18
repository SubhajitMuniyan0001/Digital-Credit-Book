// Theme Manager (Global Script Version)
function initTheme() {
  const saved = localStorage.getItem('cb_theme') || 'dark';
  applyTheme(saved);
}

function applyTheme(theme) {
  if (theme === 'light') {
    document.documentElement.setAttribute('data-theme', 'light');
    const iconEl = document.getElementById('theme-icon');
    if (iconEl) iconEl.textContent = '🌙';
  } else {
    document.documentElement.removeAttribute('data-theme');
    const iconEl = document.getElementById('theme-icon');
    if (iconEl) iconEl.textContent = '☀️';
  }
  localStorage.setItem('cb_theme', theme);
}

function toggleTheme() {
  const current = localStorage.getItem('cb_theme') || 'dark';
  applyTheme(current === 'dark' ? 'light' : 'dark');
}

// Initialize theme immediately to prevent flashing
initTheme();

// Bind event listener once DOM content is loaded
document.addEventListener('DOMContentLoaded', () => {
  const toggleBtn = document.getElementById('theme-toggle');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', toggleTheme);
  }
  // Run applyTheme again to ensure the button label icon is updated correctly once DOM elements exist
  const saved = localStorage.getItem('cb_theme') || 'dark';
  applyTheme(saved);
});
