import React from 'react';
import { Link } from 'react-router-dom';
import {
  BUSINESS_ADDRESS,
  BUSINESS_EMAIL,
  BUSINESS_LEGAL_NAME,
  BUSINESS_PHONES,
  BUSINESS_SUPPORT_HOURS,
  LegalPageLayout,
} from '../components/legal/LegalPageLayout';
import { useTranslatedList } from '../i18n';

export const PrivacyPolicyPage: React.FC = () => {
  const tr = useTranslatedList([
    'Privacy Policy',
    'What data DorReach Farms actually collects, why we use it, who receives it, and how you can manage your rights.',
    '1. Who We Are',
    'This Privacy Policy applies to',
    'operating from',
    'and governs personal information collected through our website, customer accounts, order checkout, contact forms, and agricultural enquiry forms.',
    '2. Information We Actually Collect',
    'Account information: Name, email address and/or mobile number, password (stored as a bcrypt hash, never in plain text), role, and saved language preference.',
    'Saved delivery addresses: Label, recipient name, phone number, optional email, street address lines, city, district, state, PIN code, and optional landmark.',
    'Shopping cart & orders: Cart items, order item snapshots, server-calculated prices, GST breakdown, invoice details, order status history, shipment/AWB tracking details, and customer notes.',
    'Payment metadata: Razorpay order ID, Razorpay payment ID, payment method detail, payment status, refund records, and webhook event logs. We never collect or store card numbers, CVV, or banking passwords/OTP.',
    'Contact & agricultural forms: Name, phone/WhatsApp number, optional email, city/district/state/PIN details, business/supplier type, crop details, enquiry messages, and sample photos uploaded on the List Your Produce form.',
    'Session & technical logs: Rotating HTTP-only refresh token hash, browser user-agent, and IP address recorded on sign-in sessions and rate-limiting checks.',
    '3. Why We Collect This Information',
    'To create and secure your customer account and authenticate sessions.',
    'To calculate prices, GST, and shipping, accept payments, issue GST invoices, dispatch orders, and provide tracking updates.',
    'To respond to contact messages, bulk buyer enquiries, and farmer produce-listing submissions.',
    'To protect forms and login endpoints against spam, double submission, and abuse.',
    'To remember your selected language and keep your guest cart intact until sign-in.',
    '4. Third-Party Services That Receive Data',
    'We share only the data needed to run the features you use. No advertising networks or third-party analytics trackers are active on our site.',
    'Razorpay: Receives payment order details (amount, order reference, and customer name/email/phone prefill) to process online payments and refunds.',
    'Shiprocket (and serviceable courier partners): Receives shipping/pickup PIN codes, parcel dimensions/weight, recipient name, phone number, delivery address, order items, and payment mode to check serviceability, generate AWBs/labels, and provide tracking.',
    'MongoDB: Hosts our application database containing accounts, orders, invoices, enquiries, and cached translations.',
    'Google Fonts: Your browser fetches font stylesheets from Google Fonts to render English and Indian-language scripts cleanly.',
    'WhatsApp / Social Links: We only link out via plain URLs (for example, wa.me); we share data with those services only if you choose to click and message us.',
    'Language Translation: Our backend uses an offline translation engine (NLLB-200) on our own server; text is not sent to paid third-party translation APIs.',
    '5. Data Retention',
    'Login refresh tokens expire automatically after 7 days (enforced via database TTL index) or immediately upon logout.',
    'Orders, invoices, payment transactions, refund records, and webhook audit logs are retained as long as needed for order support, dispute resolution, and Indian tax/accounting compliance.',
    'Account profiles, saved addresses, and submitted enquiries are retained while your account remains active or as needed to fulfill your request.',
    '6. Your Rights',
    'You can view and update your profile, preferred language, saved addresses, and password directly inside your Account section. You may also request access, correction, or deletion of personal data (subject to mandatory tax/invoice record retention) by contacting us using the grievance details below.',
    '7. Grievance Officer & Privacy Contact',
    'For privacy questions, data requests, or grievances, please reach out to:',
    'Entity:',
    'Email:',
    'Phone:',
    'Address:',
    'Hours:',
    'Cookie Policy',
    'For details on cookies and browser storage keys, see our',
  ]);

  return (
    <LegalPageLayout
      title="Privacy Policy"
      subtitle="What data DorReach Farms actually collects, why we use it, who receives it, and how you can manage your rights."
      currentPath="/privacy-policy"
    >
      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('1. Who We Are')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr('This Privacy Policy applies to')}{' '}
          <strong className="text-[#123F27]">{BUSINESS_LEGAL_NAME}</strong>{' '}
          {tr('operating from')} {BUSINESS_ADDRESS}{' '}
          {tr(
            'and governs personal information collected through our website, customer accounts, order checkout, contact forms, and agricultural enquiry forms.'
          )}
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('2. Information We Actually Collect')}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>
            {tr(
              'Account information: Name, email address and/or mobile number, password (stored as a bcrypt hash, never in plain text), role, and saved language preference.'
            )}
          </li>
          <li>
            {tr(
              'Saved delivery addresses: Label, recipient name, phone number, optional email, street address lines, city, district, state, PIN code, and optional landmark.'
            )}
          </li>
          <li>
            {tr(
              'Shopping cart & orders: Cart items, order item snapshots, server-calculated prices, GST breakdown, invoice details, order status history, shipment/AWB tracking details, and customer notes.'
            )}
          </li>
          <li>
            {tr(
              'Payment metadata: Razorpay order ID, Razorpay payment ID, payment method detail, payment status, refund records, and webhook event logs. We never collect or store card numbers, CVV, or banking passwords/OTP.'
            )}
          </li>
          <li>
            {tr(
              'Contact & agricultural forms: Name, phone/WhatsApp number, optional email, city/district/state/PIN details, business/supplier type, crop details, enquiry messages, and sample photos uploaded on the List Your Produce form.'
            )}
          </li>
          <li>
            {tr(
              'Session & technical logs: Rotating HTTP-only refresh token hash, browser user-agent, and IP address recorded on sign-in sessions and rate-limiting checks.'
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('3. Why We Collect This Information')}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>{tr('To create and secure your customer account and authenticate sessions.')}</li>
          <li>
            {tr(
              'To calculate prices, GST, and shipping, accept payments, issue GST invoices, dispatch orders, and provide tracking updates.'
            )}
          </li>
          <li>
            {tr(
              'To respond to contact messages, bulk buyer enquiries, and farmer produce-listing submissions.'
            )}
          </li>
          <li>
            {tr(
              'To protect forms and login endpoints against spam, double submission, and abuse.'
            )}
          </li>
          <li>
            {tr('To remember your selected language and keep your guest cart intact until sign-in.')}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('4. Third-Party Services That Receive Data')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'We share only the data needed to run the features you use. No advertising networks or third-party analytics trackers are active on our site.'
          )}
        </p>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>
            {tr(
              'Razorpay: Receives payment order details (amount, order reference, and customer name/email/phone prefill) to process online payments and refunds.'
            )}
          </li>
          <li>
            {tr(
              'Shiprocket (and serviceable courier partners): Receives shipping/pickup PIN codes, parcel dimensions/weight, recipient name, phone number, delivery address, order items, and payment mode to check serviceability, generate AWBs/labels, and provide tracking.'
            )}
          </li>
          <li>
            {tr(
              'MongoDB: Hosts our application database containing accounts, orders, invoices, enquiries, and cached translations.'
            )}
          </li>
          <li>
            {tr(
              'Google Fonts: Your browser fetches font stylesheets from Google Fonts to render English and Indian-language scripts cleanly.'
            )}
          </li>
          <li>
            {tr(
              'WhatsApp / Social Links: We only link out via plain URLs (for example, wa.me); we share data with those services only if you choose to click and message us.'
            )}
          </li>
          <li>
            {tr(
              'Language Translation: Our backend uses an offline translation engine (NLLB-200) on our own server; text is not sent to paid third-party translation APIs.'
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('5. Data Retention')}
        </h2>
        <ul className="list-disc pl-5 space-y-1.5 text-[#4D5A4E]">
          <li>
            {tr(
              'Login refresh tokens expire automatically after 7 days (enforced via database TTL index) or immediately upon logout.'
            )}
          </li>
          <li>
            {tr(
              'Orders, invoices, payment transactions, refund records, and webhook audit logs are retained as long as needed for order support, dispute resolution, and Indian tax/accounting compliance.'
            )}
          </li>
          <li>
            {tr(
              'Account profiles, saved addresses, and submitted enquiries are retained while your account remains active or as needed to fulfill your request.'
            )}
          </li>
        </ul>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('6. Your Rights')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr(
            'You can view and update your profile, preferred language, saved addresses, and password directly inside your Account section. You may also request access, correction, or deletion of personal data (subject to mandatory tax/invoice record retention) by contacting us using the grievance details below.'
          )}
        </p>
        <p className="text-[#4D5A4E]">
          {tr('For details on cookies and browser storage keys, see our')}{' '}
          <Link to="/cookie-policy" className="text-[#4D8B38] font-semibold hover:underline">
            {tr('Cookie Policy')}
          </Link>
          .
        </p>
      </section>

      <section className="space-y-2.5">
        <h2 className="font-serif-display text-lg sm:text-xl font-bold text-[#123F27]">
          {tr('7. Grievance Officer & Privacy Contact')}
        </h2>
        <p className="text-[#4D5A4E]">
          {tr('For privacy questions, data requests, or grievances, please reach out to:')}
        </p>
        <div className="p-4 rounded-2xl bg-[#EAF3DF]/55 border border-[#4D8B38]/20 text-xs sm:text-[13px] space-y-1 text-[#202820]">
          <div>
            <strong>{tr('Entity:')}</strong> {BUSINESS_LEGAL_NAME}
          </div>
          <div>
            <strong>{tr('Email:')}</strong>{' '}
            <a href={`mailto:${BUSINESS_EMAIL}`} className="text-[#4D8B38] font-semibold hover:underline">
              {BUSINESS_EMAIL}
            </a>
          </div>
          <div>
            <strong>{tr('Phone:')}</strong>{' '}
            <a href={BUSINESS_PHONES[0].href} className="text-[#4D8B38] font-semibold hover:underline">
              {BUSINESS_PHONES[0].display}
            </a>{' '}
            /{' '}
            <a href={BUSINESS_PHONES[1].href} className="text-[#4D8B38] font-semibold hover:underline">
              {BUSINESS_PHONES[1].display}
            </a>
          </div>
          <div>
            <strong>{tr('Address:')}</strong> {BUSINESS_ADDRESS}
          </div>
          <div>
            <strong>{tr('Hours:')}</strong> {BUSINESS_SUPPORT_HOURS}
          </div>
        </div>
      </section>
    </LegalPageLayout>
  );
};
