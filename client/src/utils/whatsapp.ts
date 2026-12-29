import type { CartItem } from '../types/frontend';

export const DORREACH_WHATSAPP_NUMBER = '917995439421';
export const DORREACH_DISPLAY_PHONE = '+91 79954 39421';
export const DORREACH_EMAIL = 'contact@dorreachfarms.com';
export const DORREACH_ADDRESS = 'Madhapur, Hyderabad, Telangana 500081, India';

function cleanDigits(num?: string): string {
  const digits = (num || '').replace(/\D+/g, '');
  return digits.length >= 10 ? digits : DORREACH_WHATSAPP_NUMBER;
}

export function getWhatsAppUrl(customMessage?: string, whatsappNumber?: string): string {
  const defaultMsg =
    'Hello DorReach team! I found you through your website and would like assistance with your agricultural products and services. How can you help me today?';
  const message = customMessage || defaultMsg;
  return `https://wa.me/${cleanDigits(whatsappNumber)}?text=${encodeURIComponent(message)}`;
}

export function getProductWhatsAppUrl(productName: string, packSize?: string, price?: string): string {
  const packInfo = packSize && packSize !== '—' ? ` (${packSize})` : '';
  const priceInfo = price ? ` [Ref Price: ${price}]` : '';
  const message = `Hello DorReach team, I would like to enquire about ${productName}${packInfo}${priceInfo}. Please confirm availability and delivery details.`;
  return `https://wa.me/${DORREACH_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function getServiceWhatsAppUrl(serviceName: string): string {
  const message = `Hello DorReach team, I am interested in your ${serviceName} services. Please share more details on how we can collaborate.`;
  return `https://wa.me/${DORREACH_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
}

export function getCartWhatsAppMessage(items: CartItem[], subtotal: number): string {
  const totalPacks = items.reduce((sum, item) => sum + item.quantity, 0);
  const itemLines = items.map((item, idx) => {
    const lineTotal = item.unitPrice * item.quantity;
    const qtyDetail =
      item.quantity > 1
        ? `${item.quantity} (₹${item.unitPrice.toLocaleString('en-IN')} each)`
        : '1';
    return `${idx + 1}. ${item.name} - ${item.packLabel} × ${qtyDetail} = ₹${lineTotal.toLocaleString('en-IN')}`;
  });

  return [
    'Hello DorReach team! I would like to order the following items from my cart:',
    '',
    ...itemLines,
    '',
    `Total Packs: ${totalPacks}`,
    `Order Total: ₹${subtotal.toLocaleString('en-IN')}`,
    '',
    'Please confirm availability, delivery charges, and payment details.',
  ].join('\n');
}

export function getCartWhatsAppUrl(
  items: CartItem[],
  subtotal: number,
  whatsappNumber?: string
): string {
  const message = getCartWhatsAppMessage(items, subtotal);
  return `https://wa.me/${cleanDigits(whatsappNumber)}?text=${encodeURIComponent(message)}`;
}

export function getSavedOrderWhatsAppUrl(
  order: {
    order_number: string;
    payment_method: string;
    subtotal: number;
    delivery_charge: number | null;
    total: number;
    items: { product_name: string; label: string; quantity: number; line_total: number }[];
    address_snapshot: {
      recipient_name: string;
      phone: string;
      line1: string;
      city: string;
      state: string;
      pincode: string;
    };
  },
  whatsappNumber?: string
): string {
  const lines = order.items.map(
    (item, idx) =>
      `${idx + 1}. ${item.product_name} (${item.label}) × ${item.quantity} = ₹${item.line_total.toLocaleString('en-IN')}`
  );
  const deliveryLine =
    order.delivery_charge === null
      ? 'Delivery Charge: To be confirmed'
      : `Delivery Charge: ₹${order.delivery_charge.toLocaleString('en-IN')}`;

  const message = [
    `Hello DorReach team! I just placed order *${order.order_number}*.`,
    '',
    ...lines,
    '',
    `Subtotal: ₹${order.subtotal.toLocaleString('en-IN')}`,
    deliveryLine,
    `Total: ₹${order.total.toLocaleString('en-IN')}`,
    `Payment Method: ${order.payment_method}`,
    `Deliver To: ${order.address_snapshot.recipient_name}, ${order.address_snapshot.line1}, ${order.address_snapshot.city}, ${order.address_snapshot.state} - ${order.address_snapshot.pincode} (${order.address_snapshot.phone})`,
    '',
    'Please confirm my order and dispatch timeline.',
  ].join('\n');

  return `https://wa.me/${cleanDigits(whatsappNumber)}?text=${encodeURIComponent(message)}`;
}
