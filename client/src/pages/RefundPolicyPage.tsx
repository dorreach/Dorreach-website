import React from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Clock, RotateCcw } from 'lucide-react';
import {
  BUSINESS_EMAIL,
  BUSINESS_LEGAL_NAME,
  BUSINESS_PHONES,
  LegalPageLayout,
} from '../components/legal/LegalPageLayout';
import { useTranslatedList } from '../i18n';

export const RefundPolicyPage: React.FC = () => {
  const tr = useTranslatedList([
    'Refund & Cancellation Policy',
    'Clear rules for cancelling orders, reporting damaged or wrong items, and receiving refunds at DorReach Farms.',
    '1. Order Cancellation',
    'Orders may be cancelled before the order is shipped.',
    'Self-service cancellation is available directly from your My Orders page while an order is in Payment Pending, Placed, or Confirmed status.',
    'If your order has moved to Processing, Packed, or Ready to Ship but has not yet been picked up or dispatched by the courier, please contact our support team immediately to request cancellation.',
    'Once an order has been picked up or shipped, it cannot be cancelled.',
    '2. Damaged or Wrong Items',
    'Please inspect your parcel upon delivery. If you receive a damaged, defective, leaking, or wrong item, report it to us within 48 hours of delivery with clear photographs of the outer box, shipping label, and affected product.',
    'Send your report along with your Order Number to',
    'or call our support team at',
    'Reports submitted after 48 hours of delivery may not be eligible for replacement or refund unless required by applicable law.',
    '3. Refund Timeline & Method',
    'Once a cancellation or damaged/wrong-item claim is approved, refunds are initiated and typically reflected within 5–7 business days to the original payment method (via Razorpay for online payments, or as agreed with you for manual bank/UPI payments).',
    'For Cash on Delivery (COD) orders that are cancelled before dispatch or approved for refund after payment, our support team will coordinate refund details directly with you.',
    'Actual bank credit timing after refund initiation depends on your issuing bank, card network, or UPI app.',
    '4. Non-Returnable Food Products',
    'Because DorReach Farms sells consumable natural food products (such as honey, ghee, red chilli, turmeric, spices, and cold-pressed oils), opened or consumed items cannot be returned simply for change of mind or taste preference. This does not affect your right to report damaged, spoiled, or wrong items within 48 hours.',
    '5. Refund Status & Help',
    'You can check order and payment statuses anytime in My Orders. If your refund has not appeared after 7 business days from approval, share your Order Number with our support desk.',
    'Need to report an issue?',
    'Include your Order Number, phone number, and clear photos within 48 hours of delivery for faster review.',
    'Go to My Orders',
  ]);

  return (
    <LegalPageLayout
      title="Refund & Cancellation Policy"
      subtitle="Clear rules for cancelling orders, reporting damaged or wrong items, and receiving refunds at DorReach Farms."
      currentPath="/refund-policy"
    >
      {/* Quick Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[#EAF3DF]/65 border border-[#4D8B38]/20 space-y-1">
          <RotateCcw className="w-4 h-4 text-[#4D8B38]" />
          <div className="text-xs font-bold text-[#123F27]">Cancellation</div>
          <p className="text-xs text-[#4D5A4E]">Allowed before the order is shipped.</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#EAF3DF]/65 border border-[#4D8B38]/20 space-y-1">
          <AlertCircle className="w-4 h-4 text-[#4D8B38]" />
          <div className="text-xs font-bold text-[#123F27]">Damaged / Wrong Items</div>
          <p className="text-xs text-[#4D5A4E]">Report within 48 hours with photos.</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#EAF3DF]/65 border border-[#4D8B38]/20 space-y-1">
          <Clock className="w-4 h-4 text-[#4D8B38]" />
          <div className="text-xs font-bold text-[#123F27]">Refund Timeline</div>
          <p className="text-xs text-[#4D5A4E]">5–7 business days to original method.</p>
        </div>
      </div>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('1. Order Cancellation')}
        </h2>
        <p className="text-[#4D5A4E]">{tr('Orders may be cancelled before the order is shipped.')}</p>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>
            {tr(
              'Self-service cancellation is available directly from your My Orders page while an order is in Payment Pending, Placed, or Confirmed status.'
            )}
          </li>
          <li>
            {tr(
              'If your order has moved to Processing, Packed, or Ready to Ship but has not yet been picked up or dispatched by the courier, please contact our support team immediately to request cancellation.'
            )}
          </li>
          <li>{tr('Once an order has been picked up or shipped, it cannot be cancelled.')}</li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('2. Damaged or Wrong Items')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'Please inspect your parcel upon delivery. If you receive a damaged, defective, leaking, or wrong item, report it to us within 48 hours of delivery with clear photographs of the outer box, shipping label, and affected product.'
          )}
        </p>
        <p className="text-[#4D5A4E]">
          {tr('Send your report along with your Order Number to')}{' '}
          <a href={`mailto:${BUSINESS_EMAIL}`} className="text-[#4D8B38] font-semibold hover:underline break-all">
            {BUSINESS_EMAIL}
          </a>{' '}
          {tr('or call our support team at')}{' '}
          <a href={BUSINESS_PHONES[0].href} className="text-[#4D8B38] font-semibold hover:underline">
            {BUSINESS_PHONES[0].display}
          </a>{' '}
          /{' '}
          <a href={BUSINESS_PHONES[1].href} className="text-[#4D8B38] font-semibold hover:underline">
            {BUSINESS_PHONES[1].display}
          </a>
          .
        </p>
        <p className="text-[#4D5A4E]">
          {tr(
            'Reports submitted after 48 hours of delivery may not be eligible for replacement or refund unless required by applicable law.'
          )}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('3. Refund Timeline & Method')}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>
            {tr(
              'Once a cancellation or damaged/wrong-item claim is approved, refunds are initiated and typically reflected within 5–7 business days to the original payment method (via Razorpay for online payments, or as agreed with you for manual bank/UPI payments).'
            )}
          </li>
          <li>
            {tr(
              'For Cash on Delivery (COD) orders that are cancelled before dispatch or approved for refund after payment, our support team will coordinate refund details directly with you.'
            )}
          </li>
          <li>
            {tr(
              'Actual bank credit timing after refund initiation depends on your issuing bank, card network, or UPI app.'
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('4. Non-Returnable Food Products')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'Because DorReach Farms sells consumable natural food products (such as honey, ghee, red chilli, turmeric, spices, and cold-pressed oils), opened or consumed items cannot be returned simply for change of mind or taste preference. This does not affect your right to report damaged, spoiled, or wrong items within 48 hours.'
          )}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('5. Refund Status & Help')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'You can check order and payment statuses anytime in My Orders. If your refund has not appeared after 7 business days from approval, share your Order Number with our support desk.'
          )}
        </p>
        <div className="p-4 rounded-2xl bg-[#EAF3DF]/60 border border-[#4D8B38]/25 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-[#123F27]">
            <CheckCircle2 className="w-4 h-4 text-[#4D8B38] shrink-0 mt-0.5" />
            <div>
              <strong>{tr('Need to report an issue?')}</strong>{' '}
              <span className="text-[#4D5A4E]">
                {tr(
                  'Include your Order Number, phone number, and clear photos within 48 hours of delivery for faster review.'
                )}
              </span>
            </div>
          </div>
          <Link
            to="/account/orders"
            className="self-start sm:self-auto px-4 py-2 rounded-full bg-[#123F27] text-white text-xs font-bold whitespace-nowrap hover:bg-[#0B301D] transition-colors"
          >
            {tr('Go to My Orders')}
          </Link>
        </div>
      </section>

      <p className="text-[11px] text-[#687269]">
        {BUSINESS_LEGAL_NAME} handles all cancellations and refunds in accordance with applicable Indian consumer protection laws.
      </p>
    </LegalPageLayout>
  );
};
