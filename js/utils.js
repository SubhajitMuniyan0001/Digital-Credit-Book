// General Utility Helpers (Global Script Version)

// Generate UUID
function generateId() {
  return crypto.randomUUID();
}

// Format Currency using Indian grouping (e.g. ₹ 1,500.00)
function formatCurrency(amount) {
  // Access getSettings via global db namespace
  const settings = db.getSettings();
  const formattedAmount = Number(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `${settings.currency} ${formattedAmount}`;
}

// Format Date timezone-safely to "15 Jan 2025"
function formatDate(isoString) {
  if (!isoString) return '';
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  
  // Extract just the YYYY-MM-DD part to avoid timezone shifts
  const datePart = isoString.split('T')[0];
  const parts = datePart.split('-');
  
  if (parts.length !== 3) return isoString;
  
  const year = parts[0];
  const monthIdx = parseInt(parts[1], 10) - 1;
  const day = parseInt(parts[2], 10);
  
  const monthName = months[monthIdx] || '';
  return `${day} ${monthName} ${year}`;
}

// Get today's local date as "YYYY-MM-DD"
function todayISO() {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

// Strip all non-digit characters from phone number
function stripPhone(phone) {
  if (!phone) return '';
  const digits = phone.replace(/\D/g, '');
  // If it starts with a country code like 91 and has 12 digits, return the last 10 digits
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(-10);
  }
  return digits;
}

// Build pre-filled WhatsApp API URL
function buildWhatsAppURL(phone, name, due, shopName) {
  // Access getSettings via global db namespace
  const settings = db.getSettings();
  const cleanPhone = stripPhone(phone);
  
  // Format due amount for the message
  const formattedDue = formatCurrency(due);
  
  const message = `Hello ${name}, your outstanding due amount is ${formattedDue}. Please contact us to settle your payment. Thank you - ${shopName}`;
  const encodedText = encodeURIComponent(message);
  
  // Standard India country code prefilled prefix (91)
  return `https://wa.me/91${cleanPhone}?text=${encodedText}`;
}
