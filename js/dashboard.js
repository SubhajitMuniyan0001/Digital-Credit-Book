// Dashboard Page Controller (Global Script Version)

function init(container, signal) {
  // 1. Fetch data
  const customers = db.getCustomers();
  const allTransactions = db.getAllTransactions();

  // Compute stat card metrics
  const totalCustomers = customers.length;
  
  let totalCreditGiven = 0;
  let totalPaymentsReceived = 0;
  allTransactions.forEach(t => {
    if (t.type === 'credit') {
      totalCreditGiven += t.amount;
    } else if (t.type === 'payment') {
      totalPaymentsReceived += t.amount;
    }
  });

  let totalOutstandingDue = 0;
  const customerListWithBalances = customers.map(c => {
    const balance = db.getCustomerBalance(c.id);
    totalOutstandingDue += balance.due;
    return {
      id: c.id,
      name: c.name,
      phone: c.phone,
      due: balance.due
    };
  });

  // Compile top 5 debtors (due > 0, sorted descending)
  const topDebtors = customerListWithBalances
    .filter(d => d.due > 0)
    .sort((a, b) => b.due - a.due)
    .slice(0, 5);

  // Compile last 10 transactions globally
  const recentTransactions = allTransactions.slice(0, 10);
  
  // Create customer map for fast name lookup
  const customerMap = {};
  customers.forEach(c => {
    customerMap[c.id] = c.name;
  });

  // 2. Build HTML
  let html = `
    <div class="dashboard-header">
      <h2>Business Dashboard</h2>
      <p>Overview of your shop's transactions and outstanding accounts.</p>
    </div>

    <!-- Stat Cards Grid -->
    <div class="stat-cards-grid">
      <div class="stat-card">
        <span class="stat-card-label">Total Customers</span>
        <span class="stat-card-value">${totalCustomers}</span>
      </div>
      <div class="stat-card">
        <span class="stat-card-label">Total Credit Given</span>
        <span class="stat-card-value text-success">${formatCurrency(totalCreditGiven)}</span>
      </div>
      <div class="stat-card">
        <span class="stat-card-label">Total Payments Received</span>
        <span class="stat-card-value text-success">${formatCurrency(totalPaymentsReceived)}</span>
      </div>
      <div class="stat-card total-due-card ${totalOutstandingDue > 0 ? 'has-due' : ''}">
        <span class="stat-card-label">Total Outstanding Due</span>
        <span class="stat-card-value ${totalOutstandingDue > 0 ? 'text-danger' : 'text-success'}">${formatCurrency(totalOutstandingDue)}</span>
      </div>
    </div>

    <div class="dashboard-grid">
      <!-- Recent Transactions Table -->
      <section class="card recent-transactions-card">
        <div class="card-title">
          <h3>Recent Transactions</h3>
          <a href="#reports" class="btn btn-ghost btn-sm">View All Reports</a>
        </div>
        
        <div class="table-container">
          ${recentTransactions.length === 0 ? `
            <div class="empty-state">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="48" height="48" class="empty-state-icon">
                <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5A1.125 1.125 0 0 1 13.5 7.125v-1.5a3.375 3.375 0 0 0-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 0 0-9-9Z" />
              </svg>
              <p class="empty-state-title">No transactions recorded</p>
              <p class="empty-state-desc">Transactions will appear here once you log credit or record payments for your customers.</p>
              <a href="#customers" class="btn btn-primary btn-sm">Go to Customers</a>
            </div>
          ` : `
            <table>
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Customer</th>
                  <th>Type</th>
                  <th>Description</th>
                  <th style="text-align: right;">Amount</th>
                </tr>
              </thead>
              <tbody>
                ${recentTransactions.map(t => {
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
                      <td class="mono ${isCredit ? 'text-success' : 'text-danger'}" style="text-align: right; font-weight: 600;">
                        ${isCredit ? '+' : '-'}${formatCurrency(t.amount)}
                      </td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          `}
        </div>
      </section>

      <!-- Top Debtors Sidebar Card -->
      <section class="card top-debtors-card">
        <div class="card-title">
          <h3>Top 5 Debtors</h3>
        </div>
        
        <div class="debtors-list-container">
          ${topDebtors.length === 0 ? `
            <div class="empty-state" style="padding: 1.5rem 0;">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor" width="36" height="36" class="empty-state-icon" style="margin-bottom: 0.5rem;">
                <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
              </svg>
              <p class="empty-state-title" style="font-size: 0.9rem;">All clear!</p>
              <p class="empty-state-desc" style="font-size: 0.75rem; margin-bottom: 0;">No outstanding dues for any customer.</p>
            </div>
          ` : `
            <ol class="debtors-list">
              ${topDebtors.map((d, index) => `
                <li class="debtor-item">
                  <div class="debtor-rank">${index + 1}</div>
                  <div class="debtor-info">
                    <a href="#customer/${d.id}" class="debtor-name text-semibold">${d.name}</a>
                    <span class="debtor-phone text-secondary mono">${d.phone}</span>
                  </div>
                  <div class="debtor-due mono text-danger text-semibold">
                    ${formatCurrency(d.due)}
                  </div>
                </li>
              `).join('')}
            </ol>
          `}
        </div>
      </section>
    </div>
  `;

  container.innerHTML = html;
}

// Bind to window namespace
window.dashboard = { init };
