// Data Abstraction Layer for localStorage (Global Script Version)

const KEYS = {
  SETTINGS: 'cb_settings',
  CUSTOMERS: 'cb_customers',
  TRANSACTIONS: 'cb_transactions'
};

const DEFAULT_SETTINGS = {
  shopName: 'Digital Credit Book',
  upiId: '',
  ownerPhone: '',
  currency: '₹'
};

// Helper: load from localStorage
function load(key, defaultValue) {
  try {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : defaultValue;
  } catch (e) {
    console.error(`Error loading key ${key} from localStorage`, e);
    return defaultValue;
  }
}

// Helper: save to localStorage
function save(key, data) {
  try {
    localStorage.setItem(key, JSON.stringify(data));
  } catch (e) {
    console.error(`Error saving key ${key} to localStorage`, e);
  }
}

// --- Settings ---
function getSettings() {
  return load(KEYS.SETTINGS, DEFAULT_SETTINGS);
}

function saveSettings(data) {
  const settings = { ...DEFAULT_SETTINGS, ...data };
  save(KEYS.SETTINGS, settings);
  return settings;
}

// --- Customers ---
function getCustomers() {
  const customers = load(KEYS.CUSTOMERS, []);
  // Sorted by name case-insensitively
  return customers.sort((a, b) => a.name.localeCompare(b.name, undefined, { sensitivity: 'base' }));
}

function addCustomer(data) {
  const customers = getCustomers();
  const newCustomer = {
    id: crypto.randomUUID(),
    name: data.name.trim(),
    phone: data.phone.trim(),
    address: (data.address || '').trim(),
    createdAt: new Date().toISOString()
  };
  customers.push(newCustomer);
  save(KEYS.CUSTOMERS, customers);
  return newCustomer;
}

// Update Customer
function updateCustomer(id, data) {
  const customers = getCustomers();
  const index = customers.findIndex(c => c.id === id);
  if (index === -1) return null;

  const updatedCustomer = {
    ...customers[index],
    name: data.name.trim(),
    phone: data.phone.trim(),
    address: (data.address || '').trim()
  };

  customers[index] = updatedCustomer;
  save(KEYS.CUSTOMERS, customers);
  return updatedCustomer;
}

// Delete Customer
function deleteCustomer(id) {
  // Delete customer
  let customers = load(KEYS.CUSTOMERS, []);
  customers = customers.filter(c => c.id !== id);
  save(KEYS.CUSTOMERS, customers);

  // Cascade delete transactions
  let transactions = load(KEYS.TRANSACTIONS, []);
  transactions = transactions.filter(t => t.customerId !== id);
  save(KEYS.TRANSACTIONS, transactions);
}

// --- Transactions ---
function getTransactions(customerId) {
  const transactions = load(KEYS.TRANSACTIONS, []);
  const filtered = transactions.filter(t => t.customerId === customerId);
  
  // Sorted by date descending, then by createdAt descending
  return filtered.sort((a, b) => {
    const dateCompare = b.date.localeCompare(a.date);
    if (dateCompare !== 0) return dateCompare;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

function addTransaction(data) {
  const transactions = load(KEYS.TRANSACTIONS, []);
  const newTransaction = {
    id: crypto.randomUUID(),
    customerId: data.customerId,
    type: data.type, // "credit" | "payment"
    amount: parseFloat(data.amount),
    description: (data.description || '').trim(),
    date: data.date, // "YYYY-MM-DD"
    createdAt: new Date().toISOString()
  };
  transactions.push(newTransaction);
  save(KEYS.TRANSACTIONS, transactions);
  return newTransaction;
}

function deleteTransaction(id) {
  let transactions = load(KEYS.TRANSACTIONS, []);
  transactions = transactions.filter(t => t.id !== id);
  save(KEYS.TRANSACTIONS, transactions);
}

function getAllTransactions() {
  const transactions = load(KEYS.TRANSACTIONS, []);
  // Sorted by createdAt descending
  return transactions.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

// --- Balances ---
function getCustomerBalance(customerId) {
  const transactions = load(KEYS.TRANSACTIONS, []);
  const customerTx = transactions.filter(t => t.customerId === customerId);

  let totalCredit = 0;
  let totalPaid = 0;

  customerTx.forEach(t => {
    if (t.type === 'credit') {
      totalCredit += t.amount;
    } else if (t.type === 'payment') {
      totalPaid += t.amount;
    }
  });

  const due = Math.max(0, totalCredit - totalPaid);

  return { totalCredit, totalPaid, due };
}

// --- Monthly Report ---
function getMonthlyReport(month, year) {
  const transactions = load(KEYS.TRANSACTIONS, []);
  const filtered = transactions.filter(t => {
    if (!t.date) return false;
    const parts = t.date.split('-');
    if (parts.length < 2) return false;
    const tYear = parseInt(parts[0], 10);
    const tMonth = parseInt(parts[1], 10);
    return tYear === year && tMonth === month;
  });

  let credits = 0;
  let payments = 0;

  filtered.forEach(t => {
    if (t.type === 'credit') {
      credits += t.amount;
    } else if (t.type === 'payment') {
      payments += t.amount;
    }
  });

  // Sort report transactions by date ascending
  const sortedTransactions = filtered.sort((a, b) => {
    const dateCompare = a.date.localeCompare(b.date);
    if (dateCompare !== 0) return dateCompare;
    return a.createdAt.localeCompare(b.createdAt);
  });

  return {
    credits,
    payments,
    transactions: sortedTransactions
  };
}

// --- Data Export & Import ---
function exportAllData() {
  const data = {
    settings: getSettings(),
    customers: load(KEYS.CUSTOMERS, []),
    transactions: load(KEYS.TRANSACTIONS, [])
  };
  return JSON.stringify(data, null, 2);
}

function importAllData(jsonString) {
  try {
    const parsed = JSON.parse(jsonString);
    if (parsed && parsed.settings && Array.isArray(parsed.customers) && Array.isArray(parsed.transactions)) {
      save(KEYS.SETTINGS, parsed.settings);
      save(KEYS.CUSTOMERS, parsed.customers);
      save(KEYS.TRANSACTIONS, parsed.transactions);
      return true;
    }
    return false;
  } catch (e) {
    console.error('Failed to import data:', e);
    return false;
  }
}

// Export database functions to global namespace
window.db = {
  getSettings,
  saveSettings,
  getCustomers,
  addCustomer,
  updateCustomer,
  deleteCustomer,
  getTransactions,
  addTransaction,
  deleteTransaction,
  getAllTransactions,
  getCustomerBalance,
  getMonthlyReport,
  exportAllData,
  importAllData
};
