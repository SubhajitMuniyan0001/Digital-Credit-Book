// Settings Page Controller (Global Script Version)

function init(container, signal) {
  const settings = db.getSettings();

  let html = `
    <div class="settings-header">
      <h2>Application Settings</h2>
      <p>Configure your shop profile details and manage database exports/imports.</p>
    </div>

    <div class="settings-grid">
      <!-- Settings Form Card -->
      <section class="card settings-form-card">
        <div class="card-title">
          <h3>Shop Profile Settings</h3>
        </div>
        
        <form id="settings-form" class="settings-form" novalidate>
          <div class="form-group">
            <label for="set-shop-name">Shop Name <span class="required" style="color: var(--color-danger);">*</span></label>
            <input type="text" id="set-shop-name" value="${settings.shopName || ''}" placeholder="Enter shop or business name" required autocomplete="off">
            <span class="error-msg" id="err-set-shop-name"></span>
          </div>
          
          <div class="form-group">
            <label for="set-upi-id">UPI ID (VPA) <span class="text-secondary">(For QR payments)</span></label>
            <input type="text" id="set-upi-id" value="${settings.upiId || ''}" placeholder="e.g. shopname@upi" autocomplete="off">
            <span class="error-msg" id="err-set-upi-id"></span>
          </div>

          <div class="form-group">
            <label for="set-phone">Owner Phone Number</label>
            <input type="text" id="set-phone" value="${settings.ownerPhone || ''}" placeholder="e.g. 9876543210" maxlength="15" autocomplete="off">
            <span class="error-msg" id="err-set-phone"></span>
          </div>

          <div class="form-group">
            <label for="set-currency">Currency Symbol</label>
            <input type="text" id="set-currency" value="${settings.currency || '₹'}" placeholder="e.g. ₹ or $" required autocomplete="off">
            <span class="error-msg" id="err-set-currency"></span>
          </div>

          <button type="submit" class="btn btn-primary" id="btn-save-settings">Save Settings</button>
        </form>
      </section>

      <!-- Data Management Card -->
      <section class="card data-mgmt-card">
        <div class="card-title">
          <h3>Backup & Data Management</h3>
        </div>
        <p class="text-secondary" style="font-size: 0.875rem; margin-bottom: 1.5rem;">
          Your data is stored locally in this browser. To prevent data loss, export regular backups of your customers and transaction logs.
        </p>

        <div class="data-action-buttons">
          <button class="btn btn-ghost" id="btn-export-data" style="width: 100%; justify-content: flex-start; margin-bottom: 0.75rem;" title="Download database as a JSON backup file">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" width="18" height="18">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
            </svg>
            Export All Data (JSON)
          </button>

          <button class="btn btn-ghost" id="btn-import-data" style="width: 100%; justify-content: flex-start;" title="Restore database from a JSON backup file">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" width="18" height="18">
              <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5m-13.5-9L12 3m0 0 4.5 4.5M12 3v13.5" />
            </svg>
            Import Data (JSON)
          </button>
          <input type="file" id="import-file-input" accept=".json" style="display: none;">
        </div>
      </section>
    </div>
  `;

  container.innerHTML = html;

  // --- Bind Event Listeners ---
  const form = document.getElementById('settings-form');
  if (form) {
    form.addEventListener('submit', (e) => {
      e.preventDefault();

      // Reset errors
      document.getElementById('err-set-shop-name').textContent = '';
      document.getElementById('err-set-upi-id').textContent = '';
      document.getElementById('err-set-currency').textContent = '';

      const shopName = document.getElementById('set-shop-name').value.trim();
      const upiId = document.getElementById('set-upi-id').value.trim();
      const ownerPhone = document.getElementById('set-phone').value.trim();
      const currency = document.getElementById('set-currency').value.trim();

      let isValid = true;

      // Validate Shop Name
      if (!shopName) {
        document.getElementById('err-set-shop-name').textContent = 'Shop Name is required.';
        isValid = false;
      }

      // Validate UPI ID
      if (upiId && !/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/.test(upiId)) {
        document.getElementById('err-set-upi-id').textContent = 'Please enter a valid UPI ID (e.g. name@bank, name@upi).';
        isValid = false;
      }

      // Validate Currency
      if (!currency) {
        document.getElementById('err-set-currency').textContent = 'Currency Symbol is required.';
        isValid = false;
      }

      if (!isValid) return;

      // Save
      db.saveSettings({ shopName, upiId, ownerPhone, currency });
      
      // Update global sidebar
      updateSidebarShopName();

      showToast('Settings saved successfully', 'success');
    }, { signal });
  }

  // Handle Export Data
  const exportBtn = document.getElementById('btn-export-data');
  if (exportBtn) {
    exportBtn.addEventListener('click', () => {
      try {
        const jsonContent = db.exportAllData();
        const blob = new Blob([jsonContent], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        const todayStr = todayISO();
        
        link.setAttribute('href', url);
        link.setAttribute('download', `credit_book_backup_${todayStr}.json`);
        link.style.visibility = 'hidden';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        showToast('Backup JSON exported successfully', 'success');
      } catch (err) {
        console.error(err);
        showToast('Failed to export backup data.', 'error');
      }
    }, { signal });
  }

  // Handle Import Data
  const importBtn = document.getElementById('btn-import-data');
  const fileInput = document.getElementById('import-file-input');
  
  if (importBtn && fileInput) {
    importBtn.addEventListener('click', () => {
      fileInput.click();
    }, { signal });

    fileInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (!file) return;

      const reader = new FileReader();
      reader.onload = async (event) => {
        const jsonString = event.target.result;
        
        const confirmed = await confirmDialog(
          'WARNING: Importing a backup file will completely overwrite all your current customers, settings, and transaction ledger. Are you sure you want to proceed?'
        );

        if (confirmed) {
          const success = db.importAllData(jsonString);
          if (success) {
            showToast('Database restored successfully! Reloading application...', 'success');
            setTimeout(() => {
              window.location.reload();
            }, 1500);
          } else {
            showToast('Import failed: The selected file is invalid or corrupted.', 'error');
          }
        }
        
        // Reset file input value so same file can be imported again if needed
        fileInput.value = '';
      };

      reader.readAsText(file);
    }, { signal });
  }
}

// Bind to window namespace
window.settings = { init };
