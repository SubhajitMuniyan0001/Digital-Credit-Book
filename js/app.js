// SPA Router and Central App Controller (Global Script Version)

let activeAbortController = null;

// Update the shop name displayed in the sidebar
function updateSidebarShopName() {
  const currentSettings = db.getSettings();
  const shopNameEl = document.getElementById('sidebar-shop-name');
  if (shopNameEl) {
    shopNameEl.textContent = currentSettings.shopName || 'Credit Book';
  }
}

// Route Handler
function handleRoute() {
  const hash = window.location.hash || '#dashboard';
  const container = document.getElementById('main-content');
  if (!container) return;

  // 1. Clean up event listeners from the previous page
  if (activeAbortController) {
    activeAbortController.abort();
  }
  activeAbortController = new AbortController();
  const signal = activeAbortController.signal;

  // 2. Parse hash paths and parameters
  // Supported hashes: #dashboard, #customers, #customer/{id}, #reports, #settings
  let route = hash;
  let paramId = null;

  if (hash.startsWith('#customer/')) {
    route = '#customer/:id';
    paramId = hash.substring('#customer/'.length).trim();
  }

  // 3. Update active sidebar navigation links
  updateActiveNavLink(route);

  // 4. Render corresponding page
  try {
    switch (route) {
      case '#dashboard':
        dashboard.init(container, signal);
        break;
      case '#customers':
        customers.init(container, signal);
        break;
      case '#customer/:id':
        if (paramId) {
          customers.init(container, signal, paramId);
        } else {
          window.location.hash = '#customers';
        }
        break;
      case '#reports':
        reports.init(container, signal);
        break;
      case '#settings':
        settings.init(container, signal);
        break;
      default:
        // Redirect to dashboard if route is not matched
        window.location.hash = '#dashboard';
        break;
    }
  } catch (err) {
    console.error('Error rendering page:', err);
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 3rem 1.5rem;">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="48" height="48" style="color: var(--color-danger); margin-bottom: 1rem; margin-left: auto; margin-right: auto;">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
        </svg>
        <h3>Page Loading Error</h3>
        <p style="margin-top: 0.5rem; margin-bottom: 1.5rem;">We couldn't render this page. It might be due to a missing component or corrupted state.</p>
        <a href="#dashboard" class="btn btn-primary">Go to Dashboard</a>
      </div>
    `;
  }
}

// Highlight the currently active link in the sidebar
function updateActiveNavLink(route) {
  // Clear all active nav classes
  const navIds = ['nav-dashboard', 'nav-customers', 'nav-reports', 'nav-settings'];
  navIds.forEach(id => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
  });

  // Highlight based on route
  let targetId = '';
  if (route === '#dashboard') {
    targetId = 'nav-dashboard';
  } else if (route === '#customers' || route === '#customer/:id') {
    targetId = 'nav-customers';
  } else if (route === '#reports') {
    targetId = 'nav-reports';
  } else if (route === '#settings') {
    targetId = 'nav-settings';
  }

  if (targetId) {
    const el = document.getElementById(targetId);
    if (el) el.classList.add('active');
  }
}

// Global script load triggers
window.addEventListener('hashchange', handleRoute);
window.addEventListener('load', () => {
  updateSidebarShopName();
  handleRoute();
});
