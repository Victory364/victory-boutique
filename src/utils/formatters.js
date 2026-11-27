export const formatCurrency = (amount, currency = 'NGN') => {
  if (currency === 'USD') {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0
    }).format(amount);
  }
  return '₦' + Number(amount).toLocaleString('en-NG');
};

export const formatPhone = (phone) => {
  if (!phone) return '';
  return phone.replace(/\s+/g, '');
};

export const formatWhatsAppNumber = (phone) => {
  if (!phone) return '';
  let digits = String(phone).replace(/[^0-9]/g, '');

  // Strip international '00' prefix (e.g., 0044... or 00234...)
  if (digits.startsWith('00')) {
    digits = digits.slice(2);
  }

  // Fix common mistake where someone types +234 080... (14 digits starting with 2340)
  if (digits.length === 14 && digits.startsWith('2340')) {
    digits = '234' + digits.slice(4);
  }
  // Convert any Nigerian local number (e.g. 080..., 081..., 070..., 090..., 091...) to 234...
  else if (digits.length === 11 && digits.startsWith('0')) {
    digits = '234' + digits.slice(1);
  }
  // Handle 10-digit Nigerian numbers entered without leading 0
  else if (digits.length === 10 && /^[789]/.test(digits)) {
    digits = '234' + digits;
  }

  return digits;
};

export const buildWhatsAppUrl = (phone, message) => {
  const cleanNumber = formatWhatsAppNumber(phone);
  if (!cleanNumber) {
    return `https://api.whatsapp.com/send?text=${encodeURIComponent(message)}`;
  }
  return `https://api.whatsapp.com/send?phone=${cleanNumber}&text=${encodeURIComponent(message)}`;
};

export const getDeliveryFeeByState = (state, subtotal = 0) => {
  if (Number(subtotal) === 0) return 0;
  const normalized = String(state || '').toLowerCase();
  // Local delivery within Rivers (Port Harcourt)
  if (normalized.includes('rivers')) {
    return Number(subtotal) > 70000 ? 0 : 2500;
  }
  // Interstate bus waybill to any other state: ₦10,500 (customer picks up at the park when the bus arrives)
  return 10500;
};

export const isInterstateDelivery = (state) => {
  const normalized = String(state || '').toLowerCase();
  return Boolean(normalized) && !normalized.includes('rivers');
};
