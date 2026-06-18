// Reports Page Controller (Global Script Version)

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

function init(container, signal) {
  const today = new Date();
  const currentMonth = today.getMonth() + 1; // 1-12
  const currentYear = today.getFullYear();
  const settings = db.getSettings();

  // 1. Build initial layout
  let html = `
    <!-- Print Header -->
    <div class="print-only" style="display: none;">
      <h1>${settings.shopName}</h1>
      <h3>Monthly Statement Ledger</h3>
      <p>Report Date: ${formatDate(todayISO())}</p>
    </div>

    <div class="reports-header-row">
      <h2>Transaction Reports</h2>
      <div class="button-row">
        <button class="btn btn-ghost" id="btn-export-csv" title="Download statement for this month as CSV">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" width="16" height="16">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
          </svg>
          Export CSV
        </button>
        <button class="btn btn-ghost" id="btn-print-report" title="Print this monthly statement report">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor" width="16" height="16">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6.72 13.829c-.24.03-.48.062-.72.096m.72-.096a42.415 42.415 0 0 1 10.56 0m-10.56 0L6.34 18m10.94-4.171c.24.03.48.062.72.096m-.72-.096L17.66 18m0 0 .229 1.258a1.791 1.791 0 0 1-1.747 2.107H8.082a1.79 1.79 0 0 1-1.747-2.107L6.564 18m11.096 0H6.564M16.5 9.75V4.875c0-.621-.504-1.125-1.125-1.125h-6.75a1.125 1.125 0 0 0-1.125 1.125V9.75M19.5 9.75V18a2.25 2.25 0 0 1-2.25 2.25H6.75A2.25 2.25 0 0 1 4.5 18V9.75m15 0a2.25 2.25 0 0 0-2.25-2.25H6.75A2.25 2.25 0 0 0 4.5 9.75m15 0A2.25 2.25 0 0 0 18 7.5H6A2.25 2.25 0 0 0 3.75 9.75m5.625-3h6.75" />
          </svg>
          Print Report
        </button>
      </div>
    </div>

    <!-- Filters Panel -->
    <div class="card reports-filters-card">
      <div class="filters-row">
        <div class="form-group-inline">
          <label for="report-month">Select Month</label>
          <select id="report-month">
            ${MONTH_NAMES.map((name, index) => `
              <option value="${index + 1}" ${index + 1 === currentMonth ? 'selected' : ''}>${name}</option>
            `).join('')}
          </select>
        </div>
        <div class="form-group-inline">
          <label for="report-year">Year</label>
          <input type="number" id="report-year" value="${currentYear}" min="2000" max="2100" step="1">
        </div>
        <button class="btn btn-primary" id="btn-apply-filters" style="margin-top: 1.25rem;">Apply Filter</button>
      </div>
    </div>

    <!-- Reports Summary grid -->
    <div id="reports-summary-container">
      <!-- Injected by JS -->
    </div>

    <!-- Monthly Ledger Table -->
    <div class="card reports-table-card">
      <div class="card-title">
        <h3>Statement Details</h3>
      </div>
      <div class="table-container" id="reports-table-container">
        <!-- Injected by JS -->
      </div>
    </div>
  `;

  container.innerHTML = html;

  // Render initial report data
  loadReportData(currentMonth, currentYear);

  // --- Bind Event Listeners ---
  const applyBtn = document.getElementById('btn-apply-filters');
  if (applyBtn) {
    applyBtn.addEventListener('click', () => {
      const month = parseInt(document.getElementById('report-month').value, 10);
      const year = parseInt(document.getElementById('report-year').value, 10);
      
      if (isNaN(year) || year < 2000 || year > 2100) {
        showToast('Please enter a valid year between 2000 and 2100.', 'error');
        return;
      }
      
      loadReportData(month, year);
    }, { signal });
  }

  // Export CSV
  const csvBtn = document.getElementById('btn-export-csv');
  if (csvBtn) {
    csvBtn.addEventListener('click', () => {
      const month = parseInt(document.getElementById('report-month').value, 10);
      const year = parseInt(document.getElementById('report-year').value, 10);
      handleCSVExport(month, year);
    }, { signal });
  }

  // Print Report
  const printBtn = document.getElementById('btn-print-report');
  if (printBtn) {
    printBtn.addEventListener('click', () => {
      window.print();
    }, { signal });
  }
}

// Fetch report data and update DOM
function loadReportData(month, year) {
  const report = db.getMonthlyReport(month, year);
  const customers = db.getCustomers();

  // Create customer map for name lookup
  const customerMap = {};
  customers.forEach(c => {
    customerMap[c.id] = c.name;
  });

  const netChange = report.credits - report.payments;

  // 1. Update Summary Cards
  const summaryContainer = document.getElementById('reports-summary-container');
  if (summaryContainer) {
    summaryContainer.innerHTML = `
      <div class="stat-cards-grid">
        <div class="stat-card">
          <span class="stat-card-label">Credits logged this Month</span>
          <span class="stat-card-value text-success">${formatCurrency(report.credits)}</span>
        </div>
        <div class="stat-card">
          <span class="stat-card-label">Payments received this Month</span>
          <span class="stat-card-value text-success">${formatCurrency(report.payments)}</span>
        </div>
        <div class="stat-card report-net-card ${netChange >= 0 ? 'has-due' : ''}">
          <span class="stat-card-label">Net Balance Change</span>
          <span class="stat-card-value ${netChange >= 0 ? 'text-danger' : 'text-success'}">
            ${netChange >= 0 ? '+' : ''}${formatCurrency(netChange)}
          </span>
        </div>
      </div>
    `;
  }

  // 2. Update Transactions Table
  const tableContainer = document.getElementById('reports-table-container');
  if (tableContainer) {
    if (report.transactions.length === 0) {
      tableContainer.innerHTML = `
        <div class="empty-state">
          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="48" height="48" class="empty-state-icon">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 0 1 2.25-2.25h13.5A2.25 2.25 0 0 1 21 7.5v11.25m-18 0A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75m-18 0v-7.5A2.25 2.25 0 0 1 5.25 9h13.5A2.25 2.25 0 0 1 21 11.25v7.5" />
          </svg>
          <p class="empty-state-title">No transactions recorded</p>
          <p class="empty-state-desc">There are no credit or payment activities logged for the month of ${MONTH_NAMES[month-1]} ${year}.</p>
        </div>
      `;
      return;
    }

    tableContainer.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Date</th>
            <th>Customer Name</th>
            <th>Type</th>
            <th>Description / Note</th>
            <th style="text-align: right;">Amount</th>
          </tr>
        </thead>
        <tbody>
          ${report.transactions.map(t => {
            const customerName = customerMap[t.customerId] || 'Deleted Customer';
            const isCredit = t.type === 'credit';
            return `
              <tr>
                <td class="mono">${formatDate(t.date)}</td>
                <td class="text-semibold">
                  ${t.customerId ? `<a href="#customer/${t.customerId}" class="customer-link">${customerName}</a>` : customerName}
                </td>
                <td>
                  <span class="badge ${isCredit ? 'badge-credit' : 'badge-payment'}">
                    ${isCredit ? 'Credit' : 'Payment'}
                  </span>
                </td>
                <td class="text-secondary">${t.description || '—'}</td>
                <td class="mono ${isCredit ? 'text-success' : 'text-danger'} text-semibold" style="text-align: right;">
                  ${isCredit ? '+' : '-'}${formatCurrency(t.amount)}
                </td>
              </tr>
            `;
          }).join('')}
        </tbody>
      </table>
    `;
  }
}

// Generate, parse, and download CSV report
function handleCSVExport(month, year) {
  const customers = db.getCustomers();
  const allTransactions = db.getAllTransactions();
  
  if (allTransactions.length === 0) {
    showToast('Cannot export CSV: There are no transactions logged in your database.', 'warning');
    return;
  }

  const customerMap = {};
  customers.forEach(c => {
    customerMap[c.id] = c;
  });

  // 1. Group transactions by customer and calculate running balances chronologically
  const txByCustomer = {};
  allTransactions.forEach(t => {
    if (!txByCustomer[t.customerId]) {
      txByCustomer[t.customerId] = [];
    }
    txByCustomer[t.customerId].push(t);
  });

  // Calculate chronological running balance for each customer
  Object.keys(txByCustomer).forEach(custID => {
    const custTx = txByCustomer[custID];
    const chronological = [...custTx].sort((a, b) => {
      const dateCompare = a.date.localeCompare(b.date);
      if (dateCompare !== 0) return dateCompare;
      return a.createdAt.localeCompare(b.createdAt);
    });

    let running = 0;
    chronological.forEach(tx => {
      if (tx.type === 'credit') {
        running += tx.amount;
      } else {
        running -= tx.amount;
      }
      tx.runningBalance = running; // Bind calculated running balance
    });
  });

  // 2. Filter transactions matching the requested month & year
  const filteredReportTx = allTransactions.filter(t => {
    if (!t.date) return false;
    const parts = t.date.split('-');
    if (parts.length < 2) return false;
    return parseInt(parts[0], 10) === year && parseInt(parts[1], 10) === month;
  });

  if (filteredReportTx.length === 0) {
    showToast(`No records found to export for ${MONTH_NAMES[month-1]} ${year}.`, 'warning');
    return;
  }

  // Sort chronological for CSV formatting (oldest to newest)
  filteredReportTx.sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;
    return a.createdAt.localeCompare(b.createdAt);
  });

  // 3. Construct CSV String
  const headers = ['Customer Name', 'Phone', 'Date', 'Type', 'Amount', 'Description', 'Running Balance'];
  
  const escapeCSV = (val) => {
    if (val === undefined || val === null) return '';
    let str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      str = '"' + str.replace(/"/g, '""') + '"';
    }
    return str;
  };

  const csvRows = [];
  filteredReportTx.forEach(t => {
    const customer = customerMap[t.customerId] || { name: 'Deleted Customer', phone: '—' };
    const row = [
      escapeCSV(customer.name),
      escapeCSV(customer.phone),
      escapeCSV(t.date),
      escapeCSV(t.type === 'credit' ? 'Credit' : 'Payment'),
      escapeCSV(t.amount.toFixed(2)),
      escapeCSV(t.description || ''),
      escapeCSV((t.runningBalance || 0).toFixed(2))
    ];
    csvRows.push(row.join(','));
  });

  const csvContent = '\uFEFF' + [headers.join(','), ...csvRows].join('\n'); // Add BOM for Excel UTF-8 support
  
  // 4. Download file
  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const monthName = MONTH_NAMES[month - 1].toLowerCase();
  
  link.setAttribute('href', url);
  link.setAttribute('download', `credit_book_${monthName}_${year}.csv`);
  link.style.visibility = 'hidden';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);

  showToast(`CSV report downloaded for ${MONTH_NAMES[month-1]} ${year}`, 'success');
}

// Bind to window namespace
window.reports = { init };
