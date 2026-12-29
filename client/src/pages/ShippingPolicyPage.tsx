import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, MapPin, PackageCheck, Truck } from 'lucide-react';
import { LegalPageLayout } from '../components/legal/LegalPageLayout';
import { useTranslatedList } from '../i18n';

export const ShippingPolicyPage: React.FC = () => {
  const tr = useTranslatedList([
    'Shipping Policy',
    'How DorReach Farms prepares, dispatches, and delivers orders across India.',
    '1. Service Area',
    'We currently ship orders within India only. Delivery availability to your specific PIN code is checked during checkout using our shipping partner serviceability check.',
    '2. Order Processing Time',
    'Orders are typically processed and packed within 1–2 business days after order confirmation (and after payment verification for online prepaid orders).',
    'Orders placed on weekends or public holidays are processed on the next working day.',
    '3. Estimated Delivery Timeline',
    'Standard delivery typically takes 3–7 business days within India after dispatch, depending on the destination city, state, PIN code, and assigned courier partner.',
    'Unexpected weather events, carrier delays, or regional restrictions may occasionally extend delivery timelines.',
    '4. Shipping Charges',
    'Shipping charges are calculated by our server based on the delivery PIN code, order weight/packaging, and courier selection, and are shown transparently at checkout before you place your order.',
    'If an applicable free-shipping threshold or promotional rate applies to your order, it is reflected directly in your checkout summary.',
    '5. Couriers & Order Tracking',
    'Shipments are dispatched through our shipping partner (Shiprocket and its serviceable courier network) where configured. Once dispatched, your courier name, AWB number, and tracking link are displayed in the My Orders section of your account.',
    '6. Delivery Attempts & Address Accuracy',
    'Please ensure your delivery address, landmark, PIN code, and reachable mobile number are accurate at checkout. If a shipment cannot be delivered due to an incorrect address, unreachable phone number, or repeated unsuccessful delivery attempts, the parcel may be returned to origin (RTO).',
    '7. Damaged or Wrong Parcels',
    'If your parcel arrives damaged, leaking, or containing incorrect items, please report it within 48 hours of delivery with clear photos. See our',
    'Refund & Cancellation Policy',
    'for full details.',
  ]);

  return (
    <LegalPageLayout
      title="Shipping Policy"
      subtitle="How DorReach Farms prepares, dispatches, and delivers orders across India."
      currentPath="/shipping-policy"
    >
      {/* Quick Highlights */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <div className="p-4 rounded-2xl bg-[#EAF3DF]/65 border border-[#4D8B38]/20 space-y-1">
          <PackageCheck className="w-4 h-4 text-[#4D8B38]" />
          <div className="text-xs font-bold text-[#123F27]">Processing</div>
          <p className="text-xs text-[#4D5A4E]">1–2 business days.</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#EAF3DF]/65 border border-[#4D8B38]/20 space-y-1">
          <Truck className="w-4 h-4 text-[#4D8B38]" />
          <div className="text-xs font-bold text-[#123F27]">Delivery</div>
          <p className="text-xs text-[#4D5A4E]">3–7 business days, within India.</p>
        </div>
        <div className="p-4 rounded-2xl bg-[#EAF3DF]/65 border border-[#4D8B38]/20 space-y-1">
          <MapPin className="w-4 h-4 text-[#4D8B38]" />
          <div className="text-xs font-bold text-[#123F27]">Shipping Charges</div>
          <p className="text-xs text-[#4D5A4E]">As shown at checkout.</p>
        </div>
      </div>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('1. Service Area')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'We currently ship orders within India only. Delivery availability to your specific PIN code is checked during checkout using our shipping partner serviceability check.'
          )}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('2. Order Processing Time')}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>
            {tr(
              'Orders are typically processed and packed within 1–2 business days after order confirmation (and after payment verification for online prepaid orders).'
            )}
          </li>
          <li>
            {tr(
              'Orders placed on weekends or public holidays are processed on the next working day.'
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('3. Estimated Delivery Timeline')}
        </h2>
        <div className="flex items-start gap-2.5 text-[#4D5A4E]">
          <Clock className="w-4 h-4 text-[#4D8B38] shrink-0 mt-1" />
          <div className="space-y-1.5">
            <p>
              {tr(
                'Standard delivery typically takes 3–7 business days within India after dispatch, depending on the destination city, state, PIN code, and assigned courier partner.'
              )}
            </p>
            <p>
              {tr(
                'Unexpected weather events, carrier delays, or regional restrictions may occasionally extend delivery timelines.'
              )}
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('4. Shipping Charges')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'Shipping charges are calculated by our server based on the delivery PIN code, order weight/packaging, and courier selection, and are shown transparently at checkout before you place your order.'
          )}
        </p>
        <p className="text-[#4D5A4E]">
          {tr(
            'If an applicable free-shipping threshold or promotional rate applies to your order, it is reflected directly in your checkout summary.'
          )}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('5. Couriers & Order Tracking')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'Shipments are dispatched through our shipping partner (Shiprocket and its serviceable courier network) where configured. Once dispatched, your courier name, AWB number, and tracking link are displayed in the My Orders section of your account.'
          )}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('6. Delivery Attempts & Address Accuracy')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'Please ensure your delivery address, landmark, PIN code, and reachable mobile number are accurate at checkout. If a shipment cannot be delivered due to an incorrect address, unreachable phone number, or repeated unsuccessful delivery attempts, the parcel may be returned to origin (RTO).'
          )}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('7. Damaged or Wrong Parcels')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'If your parcel arrives damaged, leaking, or containing incorrect items, please report it within 48 hours of delivery with clear photos. See our'
          )}{' '}
          <Link to="/refund-policy" className="text-[#4D8B38] font-semibold hover:underline">
            {tr('Refund & Cancellation Policy')}
          </Link>{' '}
          {tr('for full details.')}
        </p>
      </section>
    </LegalPageLayout>
  );
};
