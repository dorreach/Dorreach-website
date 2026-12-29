import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck } from 'lucide-react';
import { BUSINESS_LEGAL_NAME, LegalPageLayout } from '../components/legal/LegalPageLayout';
import { useTranslatedList } from '../i18n';

export const TermsOfServicePage: React.FC = () => {
  const tr = useTranslatedList([
    'Terms of Service',
    'Terms governing your use of the DorReach Farms website, customer accounts, orders, and payments.',
    '1. About DorReach Farms',
    'This website is operated by',
    'DorReach Farms offers both its own retail natural food products (such as honey, ghee, red chilli, natural oils, turmeric, and spices) and farmer-support facilitation services (Live Catalog, List Your Produce, Buyer Inquiry). Mandi commission agents are not accepted on supplier onboarding.',
    '2. User Accounts & Responsibilities',
    'You must provide accurate name, phone/email, and delivery address details when creating an account or placing an order.',
    'You are responsible for keeping your password confidential and for activity carried out under your account.',
    'We may suspend or block accounts involved in fraud, spam, unauthorized access attempts, or misuse of the platform.',
    '3. Pricing, Taxes & Availability',
    'All product prices, applicable GST (CGST/SGST or IGST), shipping charges, and any applicable payment charges are calculated and verified on our server before you confirm an order.',
    'Product images are representative of natural food batches. Minor variations in color, aroma, or texture can occur naturally.',
    'If a genuine pricing or inventory error is identified on an order before dispatch, we reserve the right to cancel the affected order and issue a full refund if prepaid.',
    '4. Payments',
    'Online payments are processed through Razorpay Standard Checkout (UPI, cards, netbanking, and supported wallets). Orders using online payment are confirmed only after server-side signature verification or verified Razorpay webhook confirmation.',
    'Where enabled, Cash on Delivery (COD) and manual UPI/bank transfer options are also available. DorReach Farms does not store card numbers, CVV, or banking OTPs.',
    '5. Orders, Shipping & Cancellations',
    'Orders are typically processed in 1–2 business days and delivered in 3–7 business days within India. Shipping charges are displayed at checkout. Orders may be cancelled before shipping, and damaged or wrong items must be reported within 48 hours with photos.',
    'Please review our',
    'Shipping Policy',
    'and',
    'Refund & Cancellation Policy',
    'for complete timelines and instructions.',
    '6. Limitation of Liability',
    'To the maximum extent permitted by applicable Indian law, DorReach Farms is not liable for indirect, incidental, or consequential damages arising from use of the website, carrier delays, or events beyond reasonable control (force majeure). For any direct claim relating to an order, our liability is limited to the amount paid for that specific order.',
    '7. Governing Law & Jurisdiction',
    'These Terms are governed by and construed in accordance with the laws of India. Any dispute arising out of or relating to these Terms or orders placed on DorReach Farms shall be subject to the exclusive jurisdiction of the competent courts in Hyderabad, Telangana, India.',
  ]);

  return (
    <LegalPageLayout
      title="Terms of Service"
      subtitle="Terms governing your use of the DorReach Farms website, customer accounts, orders, and payments."
      currentPath="/terms"
    >
      <div className="p-4 rounded-2xl bg-[#EAF3DF]/70 border border-[#4D8B38]/25 flex items-start gap-3 text-xs sm:text-sm text-[#123F27]">
        <ShieldCheck className="w-5 h-5 text-[#4D8B38] shrink-0 mt-0.5" />
        <p className="leading-relaxed">
          {tr('This website is operated by')} <strong>{BUSINESS_LEGAL_NAME}</strong>.{' '}
          {tr(
            'DorReach Farms offers both its own retail natural food products (such as honey, ghee, red chilli, natural oils, turmeric, and spices) and farmer-support facilitation services (Live Catalog, List Your Produce, Buyer Inquiry). Mandi commission agents are not accepted on supplier onboarding.'
          )}
        </p>
      </div>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('1. About DorReach Farms')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'DorReach Farms offers both its own retail natural food products (such as honey, ghee, red chilli, natural oils, turmeric, and spices) and farmer-support facilitation services (Live Catalog, List Your Produce, Buyer Inquiry). Mandi commission agents are not accepted on supplier onboarding.'
          )}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('2. User Accounts & Responsibilities')}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>
            {tr(
              'You must provide accurate name, phone/email, and delivery address details when creating an account or placing an order.'
            )}
          </li>
          <li>
            {tr(
              'You are responsible for keeping your password confidential and for activity carried out under your account.'
            )}
          </li>
          <li>
            {tr(
              'We may suspend or block accounts involved in fraud, spam, unauthorized access attempts, or misuse of the platform.'
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('3. Pricing, Taxes & Availability')}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>
            {tr(
              'All product prices, applicable GST (CGST/SGST or IGST), shipping charges, and any applicable payment charges are calculated and verified on our server before you confirm an order.'
            )}
          </li>
          <li>
            {tr(
              'Product images are representative of natural food batches. Minor variations in color, aroma, or texture can occur naturally.'
            )}
          </li>
          <li>
            {tr(
              'If a genuine pricing or inventory error is identified on an order before dispatch, we reserve the right to cancel the affected order and issue a full refund if prepaid.'
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('4. Payments')}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>
            {tr(
              'Online payments are processed through Razorpay Standard Checkout (UPI, cards, netbanking, and supported wallets). Orders using online payment are confirmed only after server-side signature verification or verified Razorpay webhook confirmation.'
            )}
          </li>
          <li>
            {tr(
              'Where enabled, Cash on Delivery (COD) and manual UPI/bank transfer options are also available. DorReach Farms does not store card numbers, CVV, or banking OTPs.'
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('5. Orders, Shipping & Cancellations')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'Orders are typically processed in 1–2 business days and delivered in 3–7 business days within India. Shipping charges are displayed at checkout. Orders may be cancelled before shipping, and damaged or wrong items must be reported within 48 hours with photos.'
          )}
        </p>
        <p className="text-[#4D5A4E]">
          {tr('Please review our')}{' '}
          <Link to="/shipping-policy" className="text-[#4D8B38] font-semibold hover:underline">
            {tr('Shipping Policy')}
          </Link>{' '}
          {tr('and')}{' '}
          <Link to="/refund-policy" className="text-[#4D8B38] font-semibold hover:underline">
            {tr('Refund & Cancellation Policy')}
          </Link>{' '}
          {tr('for complete timelines and instructions.')}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('6. Limitation of Liability')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'To the maximum extent permitted by applicable Indian law, DorReach Farms is not liable for indirect, incidental, or consequential damages arising from use of the website, carrier delays, or events beyond reasonable control (force majeure). For any direct claim relating to an order, our liability is limited to the amount paid for that specific order.'
          )}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('7. Governing Law & Jurisdiction')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'These Terms are governed by and construed in accordance with the laws of India. Any dispute arising out of or relating to these Terms or orders placed on DorReach Farms shall be subject to the exclusive jurisdiction of the competent courts in Hyderabad, Telangana, India.'
          )}
        </p>
      </section>
    </LegalPageLayout>
  );
};
