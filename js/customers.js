// Customers Page and Detail Controller (Global Script Version)

// --- Page Initialization ---
function init(container, signal, customerId = null) {
  if (customerId) {
    renderDetail(container, signal, customerId);
  } else {
    renderList(container, signal);
  }
}

// ==========================================
// CUSTOMER LIST VIEW
// ==========================================
function renderList(container, signal) {
  const customers = db.getCustomers();

  let html = `
    <div class="customers-header-row">
      <h2>Customers Directory</h2>
      <button class="btn btn-primary" id="add-customer-btn">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="16" height="16">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
        </svg>
        Add Customer
      </button>
    </div>

    <!-- Search Bar -->
    <div class="search-bar-container card">
      <div class="search-input-wrapper">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" class="search-icon" width="20" height="20">
          <path stroke-linecap="round" stroke-linejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.604 10.604Z" />
        </svg>
        <input type="text" id="customer-search" placeholder="Search by name or phone number..." autocomplete="off">
      </div>
    </div>

    <!-- Customers Table -->
    <div class="card table-card">
      <div class="table-container" id="customers-table-container">
        <!-- Renders table or empty state dynamically -->
      </div>
    </div>
  `;

  container.innerHTML = html;

  // Render active customers list
  updateCustomerTableList(customers);

  // --- Bind Event Listeners ---
  const addBtn = document.getElementById('add-customer-btn');
  if (addBtn) {
    addBtn.addEventListener('click', () => {
      openAddEditCustomerModal(null, () => renderList(container, signal));
    }, { signal });
  }

  const searchInput = document.getElementById('customer-search');
  if (searchInput) {
    searchInput.addEventListener('input', (e) => {
      const query = e.target.value.toLowerCase().trim();
      const filtered = db.getCustomers().filter(c => 
        c.name.toLowerCase().includes(query) || 
        c.phone.includes(query)
      );
      updateCustomerTableList(filtered);
    }, { signal });
  }

  // Event delegation on table operations
  const tableContainer = document.getElementById('customers-table-container');
  if (tableContainer) {
    tableContainer.addEventListener('click', async (e) => {
      const button = e.target.closest('[data-action]');
      if (!button) return;

      const action = button.getAttribute('data-action');
      const id = button.getAttribute('data-id');

      if (action === 'view') {
        window.location.hash = `#customer/${id}`;
      } else if (action === 'edit') {
        openAddEditCustomerModal(id, () => renderList(container, signal));
      } else if (action === 'delete') {
        const name = button.getAttribute('data-name');
        const confirmed = await confirmDialog(`Are you sure you want to delete "${name}"? This will also permanently remove all their transaction logs and credit statements.`);
        if (confirmed) {
          db.deleteCustomer(id);
          showToast('Customer profile and logs successfully deleted', 'success');
          renderList(container, signal);
        }
      }
    }, { signal });
  }
}

// Render the customer list table markup
function updateCustomerTableList(customersList) {
  const container = document.getElementById('customers-table-container');
  if (!container) return;

  if (customersList.length === 0) {
    container.innerHTML = `
      <div class="empty-state">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="48" height="48" class="empty-state-icon">
          <path stroke-linecap="round" stroke-linejoin="round" d="M18 18.72a9.094 9.094 0 0 0 3.741-.479 3 3 0 0 0-4.682-2.72m.94 3.198.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0 1 12 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 0 1 6 18.719m12 0a5.971 5.971 0 0 0-.941-3.197m0 0A5.995 5.995 0 0 0 12 12.75a5.995 5.995 0 0 0-5.058 2.772m0 0a3 3 0 0 0-4.681 2.72 8.986 8.986 0 0 0 3.74.477m.94-3.197a5.971 5.971 0 0 0-.94 3.197M15 6.75a3 3 0 1 1-6 0 3 3 0 0 1 6 0Zm6 3a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Zm-13.5 0a2.25 2.25 0 1 1-4.5 0 2.25 2.25 0 0 1 4.5 0Z" />
        </svg>
        <p class="empty-state-title">No customers found</p>
        <p class="empty-state-desc">Start tracking accounts by adding your first customer to the ledger database.</p>
        <button class="btn btn-primary btn-sm" onclick="document.getElementById('add-customer-btn').click()">+ Add Customer</button>
      </div>
    `;
    return;
  }

  container.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Name</th>
          <th>Phone</th>
          <th>Address</th>
          <th style="text-align: right;">Outstanding Due</th>
          <th>Status</th>
          <th style="text-align: center;">Actions</th>
        </tr>
      </thead>
      <tbody>
        ${customersList.map(c => {
          const balance = db.getCustomerBalance(c.id);
          const isPending = balance.due > 0;
          return `
            <tr>
              <td class="text-semibold">${c.name}</td>
              <td class="mono text-secondary">${c.phone}</td>
              <td class="text-secondary">${c.address || '—'}</td>
              <td class="mono ${isPending ? 'text-danger' : 'text-success'} text-semibold" style="text-align: right;">
                ${formatCurrency(balance.due)}
              </td>
              <td>
                <span class="badge ${isPending ? 'badge-pending' : 'badge-clear'}">
                  ${isPending ? 'Pending' : 'Clear'}
                </span>
              </td>
              <td style="text-align: center;">
                <div class="actions-btn-group">
                  <button class="btn btn-ghost btn-sm" data-action="view" data-id="${c.id}" title="View Ledger statement">View</button>
                  <button class="btn btn-ghost btn-sm" data-action="edit" data-id="${c.id}" title="Edit customer details">Edit</button>
                  <button class="btn btn-danger btn-sm btn-ghost" data-action="delete" data-id="${c.id}" data-name="${c.name}" title="Delete customer account">Delete</button>
                </div>
              </td>
            </tr>
          `;
        }).join('')}
      </tbody>
    </table>
  `;
}


// ==========================================
// CUSTOMER DETAIL VIEW
// ==========================================
function renderDetail(container, signal, id) {
  const customers = db.getCustomers();
  const customer = customers.find(c => c.id === id);

  if (!customer) {
    container.innerHTML = `
      <div class="card" style="text-align: center; padding: 4rem 1.5rem;">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="48" height="48" style="color: var(--color-danger); margin-bottom: 1rem; margin-left: auto; margin-right: auto;">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 1 1-18 0 9 9 0 0 1 18 0Zm-9 3.75h.008v.008H12v-.008Z" />
        </svg>
        <h3>Customer Not Found</h3>
        <p style="margin-top: 0.5rem; margin-bottom: 1.5rem;">The customer account details you are trying to view do not exist or have been deleted.</p>
        <a href="#customers" class="btn btn-primary">Back to Customers</a>
      </div>
    `;
    return;
  }

  const balance = db.getCustomerBalance(id);
  const transactions = db.getTransactions(id);
  const settings = db.getSettings();

  // Calculate Running Balances chronologically (oldest -> newest)
  const sortedChronological = [...transactions].sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;
    return a.createdAt.localeCompare(b.createdAt);
  });

  let accum = 0;
  sortedChronological.forEach(tx => {
    if (tx.type === 'credit') {
      accum += tx.amount;
    } else {
      accum -= tx.amount;
    }
    tx.runningBalance = accum;
  });

  // Re-sort to newest first for table rendering
  const transactionsWithRunning = sortedChronological.reverse();

  // Get Avatar Initials
  const initials = customer.name.trim().charAt(0).toUpperCase();

  let html = `
    <!-- Detail Back Button & Page Header -->
    <div class="detail-header-nav">
      <a href="#customers" class="btn btn-ghost btn-sm" id="btn-back-to-cust">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="14" height="14">
          <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5 3 12m0 0 7.5-7.5M3 12h18" />
        </svg>
        Back to Customers
      </a>
    </div>

    <!-- Customer Card Panel -->
    <div class="card customer-info-card">
      <div class="customer-profile-block">
        <div class="customer-avatar">${initials}</div>
        <div class="customer-meta">
          <h2>${customer.name}</h2>
          <div class="meta-row">
            <span class="meta-item mono">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" width="16" height="16">
                <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 0 0 2.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-2.824-1.502-5.185-3.863-6.69-6.69l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 0 0-1.091-.852H4.5A2.25 2.25 0 0 0 2.25 4.5v2.25Z" />
              </svg>
              ${customer.phone}
            </span>
            ${customer.address ? `
              <span class="meta-item">
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" width="16" height="16">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15 10.5a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1 1 15 0Z" />
                </svg>
                ${customer.address}
              </span>
            ` : ''}
            <span class="meta-item">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" width="16" height="16">
                <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
              </svg>
              Added on ${formatDate(customer.createdAt)}
            </span>
          </div>
        </div>
      </div>
      <div class="header-action-row button-row">
        <button class="btn btn-ghost" id="btn-share-whatsapp" title="Send ledger reminder text via WhatsApp">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" width="16" height="16">
            <path stroke-linecap="round" stroke-linejoin="round" d="M8.625 12a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H8.25m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0H12m4.125 0a.375.375 0 1 1-.75 0 .375.375 0 0 1 .75 0Zm0 0h-.375M21 12c0 4.556-4.03 8.25-9 8.25a9.764 9.764 0 0 1-2.555-.337A5.972 5.972 0 0 1 5.41 20.97a5.969 5.969 0 0 1-.474-.065 4.48 4.48 0 0 0 .978-2.025c.09-.457-.133-.901-.467-1.226C3.93 16.178 3 14.189 3 12c0-4.556 4.03-8.25 9-8.25s9 3.694 9 8.25Z" />
          </svg>
          Send WhatsApp Reminder
        </button>
        <button class="btn btn-ghost" id="btn-show-upi-qr" ${balance.due === 0 ? 'disabled title="No pending due for this customer."' : 'title="Show payment QR code"'}>
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" width="16" height="16">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 3.75 9.375v-4.5ZM3.75 14.625c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5a1.125 1.125 0 0 1-1.125-1.125v-4.5ZM13.5 4.875c0-.621.504-1.125 1.125-1.125h4.5c.621 0 1.125.504 1.125 1.125v4.5c0 .621-.504 1.125-1.125 1.125h-4.5A1.125 1.125 0 0 1 13.5 9.375v-4.5Z" />
            <path stroke-linecap="round" stroke-linejoin="round" d="M17.25 12v1.5m0 0v1.5m0-1.5h1.5m-1.5 0h-1.5M13.5 17.25h.75m0 0a.75.75 0 0 1 .75.75v.75m-.75-.75h-.75m.75 0v-.75m-3 6h.75m0 0a.75.75 0 0 1 .75.75v.75m-.75-.75h-.75m.75 0v-.75m3 0h.75m0 0a.75.75 0 0 1 .75.75v.75m-.75-.75h-.75m.75 0v-.75" />
          </svg>
          Show UPI QR
        </button>
      </div>
    </div>

    <!-- Summary Balance Cards Grid -->
    <div class="stat-cards-grid">
      <div class="stat-card">
        <span class="stat-card-label">Total Credit Given</span>
        <span class="stat-card-value text-success">${formatCurrency(balance.totalCredit)}</span>
      </div>
      <div class="stat-card">
        <span class="stat-card-label">Total Paid</span>
        <span class="stat-card-value text-success">${formatCurrency(balance.totalPaid)}</span>
      </div>
      <div class="stat-card total-due-card ${balance.due > 0 ? 'has-due' : ''}">
        <span class="stat-card-label">Outstanding Due</span>
        <span class="stat-card-value ${balance.due > 0 ? 'text-danger' : 'text-success'}">${formatCurrency(balance.due)}</span>
      </div>
    </div>

    <!-- Transaction History Card -->
    <div class="card transaction-history-card">
      <div class="card-title-row">
        <h3>Statement & Transaction Ledger</h3>
        <div class="button-row">
          <button class="btn btn-danger" id="btn-add-credit">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="16" height="16">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Add Credit
          </button>
          <button class="btn btn-primary" id="btn-record-payment">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="16" height="16">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
            </svg>
            Record Payment
          </button>
        </div>
      </div>

      <div class="table-container" style="margin-top: 1.25rem;">
        ${transactionsWithRunning.length === 0 ? `
          <div class="empty-state">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="48" height="48" class="empty-state-icon">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
            </svg>
            <p class="empty-state-title">No transactions logged</p>
            <p class="empty-state-desc">You haven't logged any credit or payments under this customer's account statement yet.</p>
          </div>
        ` : `
          <table>
            <thead>
              <tr>
                <th>Date</th>
                <th>Type</th>
                <th>Description / Note</th>
                <th style="text-align: right;">Amount</th>
                <th style="text-align: right;">Running Balance</th>
                <th style="text-align: center;">Actions</th>
              </tr>
            </thead>
            <tbody>
              ${transactionsWithRunning.map(t => {
                const isCredit = t.type === 'credit';
                return `
                  <tr>
                    <td class="mono">${formatDate(t.date)}</td>
                    <td>
                      <span class="badge ${isCredit ? 'badge-credit' : 'badge-payment'}">
                        ${isCredit ? 'Credit' : 'Payment'}
                      </span>
                    </td>
                    <td class="text-secondary">${t.description || '—'}</td>
                    <td class="mono ${isCredit ? 'text-success' : 'text-danger'} text-semibold" style="text-align: right;">
                      ${isCredit ? '+' : '-'}${formatCurrency(t.amount)}
                    </td>
                    <td class="mono text-semibold running-balance" style="text-align: right;">
                      ${formatCurrency(t.runningBalance)}
                    </td>
                    <td style="text-align: center;">
                      <button class="btn btn-ghost btn-sm btn-danger-icon" data-action="delete-tx" data-id="${t.id}" title="Delete this entry">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" width="14" height="14">
                          <path stroke-linecap="round" stroke-linejoin="round" d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0" />
                        </svg>
                      </button>
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        `}
      </div>
    </div>
  `;

  container.innerHTML = html;

  // --- Bind Event Listeners ---

  // Share WhatsApp Link
  const waBtn = document.getElementById('btn-share-whatsapp');
  if (waBtn) {
    waBtn.addEventListener('click', () => {
      const formattedPhone = stripPhone(customer.phone);
      if (formattedPhone.length !== 10) {
        showToast('Cannot send WhatsApp reminder: Customer phone number must be exactly 10 digits.', 'error');
        return;
      }
      const waUrl = buildWhatsAppURL(customer.phone, customer.name, balance.due, settings.shopName);
      window.open(waUrl, '_blank');
    }, { signal });
  }

  // Show UPI QR Code
  const upiBtn = document.getElementById('btn-show-upi-qr');
  if (upiBtn && balance.due > 0) {
    upiBtn.addEventListener('click', () => {
      openUPIModal(customer, balance.due, () => renderDetail(container, signal, id));
    }, { signal });
  }

  // Add Credit Transaction
  const addCreditBtn = document.getElementById('btn-add-credit');
  if (addCreditBtn) {
    addCreditBtn.addEventListener('click', () => {
      openAddTransactionModal('credit', id, () => renderDetail(container, signal, id));
    }, { signal });
  }

  // Record Payment Transaction
  const recordPaymentBtn = document.getElementById('btn-record-payment');
  if (recordPaymentBtn) {
    recordPaymentBtn.addEventListener('click', () => {
      openAddTransactionModal('payment', id, () => renderDetail(container, signal, id), balance.due);
    }, { signal });
  }

  // Delete Transaction Entry
  const txTable = container.querySelector('.transaction-history-card table');
  if (txTable) {
    txTable.addEventListener('click', async (e) => {
      const button = e.target.closest('[data-action="delete-tx"]');
      if (!button) return;

      const txId = button.getAttribute('data-id');
      const confirmed = await confirmDialog('Are you sure you want to delete this transaction record? This will adjust the running balance.');
      if (confirmed) {
        db.deleteTransaction(txId);
        showToast('Transaction entry deleted successfully', 'success');
        renderDetail(container, signal, id);
      }
    }, { signal });
  }
}


// ==========================================
// MODALS AND DIALOG IMPLEMENTATIONS
// ==========================================

// 1. ADD / EDIT CUSTOMER MODAL
function openAddEditCustomerModal(customerId = null, onSaveSuccess) {
  const isEdit = customerId !== null;
  let customerData = { name: '', phone: '', address: '' };

  if (isEdit) {
    const customers = db.getCustomers();
    const found = customers.find(c => c.id === customerId);
    if (found) customerData = found;
  }

  const modalHtml = `
    <div class="modal-box">
      <div class="modal-header">
        <h3>${isEdit ? 'Edit Customer' : 'Add New Customer'}</h3>
        <button class="modal-close-icon-btn" data-modal-close aria-label="Close">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="18" height="18">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <form id="customer-form" class="modal-form" novalidate>
        <div class="form-group">
          <label for="cust-name">Full Name <span class="required" style="color: var(--color-danger);">*</span></label>
          <input type="text" id="cust-name" value="${customerData.name}" placeholder="Enter customer name" required autocomplete="off">
          <span class="error-msg" id="err-cust-name"></span>
        </div>
        <div class="form-group">
          <label for="cust-phone">Phone Number (10 digits) <span class="required" style="color: var(--color-danger);">*</span></label>
          <input type="text" id="cust-phone" value="${customerData.phone}" placeholder="e.g. 9876543210" required maxlength="10" autocomplete="off">
          <span class="error-msg" id="err-cust-phone"></span>
        </div>
        <div class="form-group">
          <label for="cust-address">Address</label>
          <textarea id="cust-address" rows="3" placeholder="Enter customer address (optional)">${customerData.address}</textarea>
          <span class="error-msg" id="err-cust-address"></span>
        </div>
        <div class="modal-footer button-row">
          <button type="button" class="btn btn-ghost" data-modal-close>Cancel</button>
          <button type="submit" class="btn btn-primary">Save Customer</button>
        </div>
      </form>
    </div>
  `;

  openModal(modalHtml);

  // Focus the first input
  const nameInput = document.getElementById('cust-name');
  if (nameInput) nameInput.focus();

  // Bind key filters to prevent entering non-digits in phone number
  const phoneInput = document.getElementById('cust-phone');
  if (phoneInput) {
    phoneInput.addEventListener('keypress', (e) => {
      if (!/\d/.test(e.key)) {
        e.preventDefault();
      }
    });
  }

  // Handle Form Submission
  const form = document.getElementById('customer-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // Reset errors
    document.getElementById('err-cust-name').textContent = '';
    document.getElementById('err-cust-phone').textContent = '';

    const name = nameInput.value.trim();
    const phone = phoneInput.value.trim();
    const address = document.getElementById('cust-address').value.trim();

    let isValid = true;

    // Validate Name
    if (!name) {
      document.getElementById('err-cust-name').textContent = 'Full name is required.';
      isValid = false;
    }

    // Validate Phone
    const digits = stripPhone(phone);
    if (!phone) {
      document.getElementById('err-cust-phone').textContent = 'Phone number is required.';
      isValid = false;
    } else if (digits.length !== 10) {
      document.getElementById('err-cust-phone').textContent = 'Phone number must be exactly 10 digits.';
      isValid = false;
    }

    if (!isValid) return;

    // Save to Database
    const payload = { name, phone: digits, address };

    if (isEdit) {
      db.updateCustomer(customerId, payload);
      showToast('Customer profile updated successfully', 'success');
    } else {
      db.addCustomer(payload);
      showToast('Customer created successfully', 'success');
    }

    closeModal();
    onSaveSuccess();
  });
}


// 2. ADD CREDIT / RECORD PAYMENT TRANSACTION MODAL
function openAddTransactionModal(type, customerId, onSaveSuccess, maxAmount = null) {
  const isCredit = type === 'credit';
  const todayVal = todayISO();

  const modalHtml = `
    <div class="modal-box">
      <div class="modal-header">
        <h3>${isCredit ? 'Add Credit Entry' : 'Record Payment Entry'}</h3>
        <button class="modal-close-icon-btn" data-modal-close aria-label="Close">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="18" height="18">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <form id="transaction-form" class="modal-form" novalidate>
        <div class="form-group">
          <label for="tx-amount">Amount (₹) <span class="required" style="color: var(--color-danger);">*</span></label>
          <input type="number" id="tx-amount" step="0.01" min="0.01" placeholder="0.00" required autocomplete="off">
          <span class="error-msg" id="err-tx-amount"></span>
        </div>
        <div class="form-group">
          <label for="tx-date">Transaction Date <span class="required" style="color: var(--color-danger);">*</span></label>
          <input type="date" id="tx-date" value="${todayVal}" required>
          <span class="error-msg" id="err-tx-date"></span>
        </div>
        <div class="form-group">
          <label for="tx-desc">Description / Description Details</label>
          <input type="text" id="tx-desc" placeholder="${isCredit ? 'e.g. Rice 5kg, Sugar 2kg' : 'e.g. UPI payment, Cash, Part settlement'}" autocomplete="off">
          <span class="error-msg" id="err-tx-desc"></span>
        </div>
        <div class="modal-footer button-row">
          <button type="button" class="btn btn-ghost" data-modal-close>Cancel</button>
          <button type="submit" class="btn btn-primary">${isCredit ? 'Log Credit' : 'Save Payment'}</button>
        </div>
      </form>
    </div>
  `;

  openModal(modalHtml);

  const amountInput = document.getElementById('tx-amount');
  if (amountInput) amountInput.focus();

  const form = document.getElementById('transaction-form');
  form.addEventListener('submit', (e) => {
    e.preventDefault();

    // Reset errors
    document.getElementById('err-tx-amount').textContent = '';
    document.getElementById('err-tx-date').textContent = '';

    const amountVal = parseFloat(amountInput.value);
    const dateVal = document.getElementById('tx-date').value.trim();
    const descVal = document.getElementById('tx-desc').value.trim();

    let isValid = true;

    // Validate Amount
    if (isNaN(amountVal) || amountVal <= 0) {
      document.getElementById('err-tx-amount').textContent = 'Please enter a valid amount greater than 0.';
      isValid = false;
    } else if (!isCredit && maxAmount !== null && amountVal > maxAmount) {
      document.getElementById('err-tx-amount').textContent = `Payment amount cannot exceed the customer's current outstanding due of ${formatCurrency(maxAmount)}.`;
      isValid = false;
    }

    // Validate Date
    if (!dateVal) {
      document.getElementById('err-tx-date').textContent = 'Please select a valid transaction date.';
      isValid = false;
    }

    if (!isValid) return;

    // Save transaction
    db.addTransaction({
      customerId,
      type,
      amount: amountVal,
      date: dateVal,
      description: descVal
    });

    showToast(
      isCredit 
        ? `Credit of ${formatCurrency(amountVal)} successfully logged` 
        : `Payment of ${formatCurrency(amountVal)} successfully recorded`, 
      'success'
    );

    closeModal();
    onSaveSuccess();
  });
}


// 3. UPI QR PAYMENT MODAL
function openUPIModal(customer, dueAmount, onSaveSuccess) {
  const settings = db.getSettings();

  // Guard: Check if UPI ID exists in settings
  if (!settings.upiId) {
    showToast('Please set your UPI ID in Settings before showing payment QR codes.', 'warning');
    return;
  }

  // QR URL generation helper
  const getQRUrl = (amount) => {
    const upiLink = `upi://pay?pa=${settings.upiId}&pn=${settings.shopName}&am=${amount}&cu=INR`;
    return `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiLink)}`;
  };

  const modalHtml = `
    <div class="modal-box upi-modal-box">
      <div class="modal-header">
        <h3>UPI Payment QR</h3>
        <button class="modal-close-icon-btn" data-modal-close aria-label="Close">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="18" height="18">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18 18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      <div class="modal-body upi-modal-body">
        <div class="upi-amount-field-container">
          <label for="upi-payment-amount">Amount to Pay (₹)</label>
          <input type="number" id="upi-payment-amount" value="${dueAmount.toFixed(2)}" min="0.01" step="0.01" max="${dueAmount.toFixed(2)}" class="mono text-semibold">
          <span class="error-msg" id="err-upi-amount"></span>
        </div>

        <div class="qr-code-wrapper">
          <img id="upi-qr-image" src="${getQRUrl(dueAmount)}" alt="Scan to Pay QR Code">
        </div>

        <div class="upi-payment-details">
          <span class="upi-vpa-label">UPI ID: <strong class="mono">${settings.upiId}</strong></span>
        </div>

        <div class="warning-alert-box">
          <div class="warning-alert-icon">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="18" height="18">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
            </svg>
          </div>
          <div class="warning-alert-text">
            <strong>IMPORTANT:</strong> Please call the shop before making payment to confirm the amount.
          </div>
        </div>
      </div>
      <div class="modal-footer button-row">
        <button type="button" class="btn btn-ghost" data-modal-close>Close</button>
        <button type="button" class="btn btn-primary" id="btn-mark-as-paid">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2.5" stroke="currentColor" width="16" height="16">
            <path stroke-linecap="round" stroke-linejoin="round" d="m4.5 12.75 6 6 9-13.5" />
          </svg>
          Mark as Paid
        </button>
      </div>
    </div>
  `;

  openModal(modalHtml);

  const amountInput = document.getElementById('upi-payment-amount');
  const markAsPaidBtn = document.getElementById('btn-mark-as-paid');

  // Debounced QR Update listener
  let debounceTimer = null;
  amountInput.addEventListener('input', (e) => {
    const errSpan = document.getElementById('err-upi-amount');
    errSpan.textContent = '';
    markAsPaidBtn.disabled = false;

    const val = parseFloat(e.target.value);
    if (isNaN(val) || val <= 0) {
      errSpan.textContent = 'Please enter a valid amount.';
      markAsPaidBtn.disabled = true;
      return;
    }
    if (val > dueAmount) {
      errSpan.textContent = `Amount cannot exceed total outstanding due of ${formatCurrency(dueAmount)}.`;
      markAsPaidBtn.disabled = true;
      return;
    }

    if (debounceTimer) clearTimeout(debounceTimer);
    debounceTimer = setTimeout(() => {
      const qrImg = document.getElementById('upi-qr-image');
      if (qrImg) {
        qrImg.src = getQRUrl(val);
      }
    }, 500); // 500ms debounce
  });

  // Handle Mark as Paid
  markAsPaidBtn.addEventListener('click', () => {
    const val = parseFloat(amountInput.value);
    if (isNaN(val) || val <= 0 || val > dueAmount) return;

    // Record the payment
    db.addTransaction({
      customerId: customer.id,
      type: 'payment',
      amount: val,
      date: todayISO(),
      description: 'UPI QR Payment'
    });

    showToast(`Payment of ${formatCurrency(val)} successfully logged via UPI QR`, 'success');
    closeModal();
    onSaveSuccess();
  });
}

// Bind to window namespace
window.customers = { init };
