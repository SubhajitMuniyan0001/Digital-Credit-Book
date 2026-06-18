// Reusable Modal and Dialog System (Global Script Version)

let currentOnClose = null;

/**
 * Open a modal overlay containing the specified HTML content
 * @param {string} htmlContent - The inner HTML markup for the modal
 * @param {function} onClose - Optional callback triggered when the modal closes
 */
function openModal(htmlContent, onClose = null) {
  const overlay = document.getElementById('modal-overlay');
  if (!overlay) return;

  currentOnClose = onClose;
  overlay.innerHTML = htmlContent;
  overlay.classList.add('show');
  document.body.style.overflow = 'hidden'; // Lock background scrolling

  // Setup click listeners for elements with close attributes
  const closeElements = overlay.querySelectorAll('.modal-close, [data-modal-close]');
  closeElements.forEach(elem => {
    elem.addEventListener('click', closeModal);
  });
}

/**
 * Close any active modal
 */
function closeModal() {
  const overlay = document.getElementById('modal-overlay');
  if (!overlay || !overlay.classList.contains('show')) return;

  overlay.classList.remove('show');
  document.body.style.overflow = ''; // Restore background scrolling

  const callback = currentOnClose;
  currentOnClose = null;

  if (callback && typeof callback === 'function') {
    callback();
  }
}

/**
 * Custom styled replacement for window.confirm()
 * @param {string} message - Message text to display in the prompt
 * @returns {Promise<boolean>} - Resolves to true if confirmed, false if cancelled
 */
function confirmDialog(message) {
  return new Promise((resolve) => {
    const html = `
      <div class="modal-box confirm-dialog-box">
        <div class="modal-header">
          <h3>Confirm Action</h3>
          <button class="modal-close-icon-btn" data-modal-close aria-label="Close">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="18" height="18">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        <div class="modal-body">
          <p>${message}</p>
        </div>
        <div class="modal-footer button-row">
          <button class="btn btn-ghost" id="confirm-btn-cancel">Cancel</button>
          <button class="btn btn-danger" id="confirm-btn-yes">Confirm</button>
        </div>
      </div>
    `;

    let resolved = false;

    // Open modal and bind close callback to resolve false if closed without clicking buttons
    openModal(html, () => {
      if (!resolved) {
        resolved = true;
        resolve(false);
      }
    });

    const yesBtn = document.getElementById('confirm-btn-yes');
    const cancelBtn = document.getElementById('confirm-btn-cancel');

    if (yesBtn) {
      yesBtn.addEventListener('click', () => {
        resolved = true;
        closeModal();
        resolve(true);
      });
    }

    if (cancelBtn) {
      cancelBtn.addEventListener('click', () => {
        resolved = true;
        closeModal();
        resolve(false);
      });
    }
  });
}

// Global click-outside listener
document.addEventListener('click', (e) => {
  const overlay = document.getElementById('modal-overlay');
  if (overlay && e.target === overlay) {
    closeModal();
  }
});

// Global Escape key listener
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeModal();
  }
});
