export const DORREACH_WHATSAPP_NUMBER = '917995439421';
export const DORREACH_DISPLAY_PHONE = '+91 79954 39421';
export const DORREACH_EMAIL = 'dorreachguide@gmail.com';
export const DORREACH_ADDRESS = 'DorReach Agribusiness Hub, Agricultural Trade Center, India';

export function getWhatsAppUrl(customMessage?: string): string {
  const defaultMsg = 'Hello DorReach team! I found you through your website and would like assistance with your agricultural products and services. How can you help me today?';
  const message = customMessage || defaultMsg;
  return `https://wa.me/${DORREACH_WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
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
