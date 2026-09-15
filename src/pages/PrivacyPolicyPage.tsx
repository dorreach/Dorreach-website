import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, Eye, FileText, ArrowLeft, Mail, Phone } from 'lucide-react';
import { DORREACH_DISPLAY_PHONE, DORREACH_EMAIL, DORREACH_ADDRESS } from '../utils/whatsapp';

export const PrivacyPolicyPage: React.FC = () => {
  return (
    <div className="pt-24 pb-20 bg-stone-50 min-h-screen">
      {/* Page Header */}
      <div className="bg-stone-900 text-white py-14 border-b border-stone-800">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="inline-flex items-center space-x-1.5 text-xs text-amber-300 hover:text-amber-200 mb-4 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </Link>
          <div className="space-y-2">
            <h1 className="font-serif-display text-3xl sm:text-4xl font-bold tracking-tight text-white">
              Privacy Policy
            </h1>
            <p className="text-stone-400 text-xs sm:text-sm">
              Last updated: September 2026 • DorReach Agribusiness
            </p>
          </div>
        </div>
      </div>

      {/* Main Content Article */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="bg-white rounded-2xl p-8 sm:p-12 border border-stone-200 shadow-sm space-y-8 text-stone-700 text-sm leading-relaxed">
          
          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              1. Overview & Brand Commitment
            </h2>
            <p>
              DorReach (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) operates the agribusiness and agricultural products brand guided by the principles <strong>&ldquo;From Farm to Family&rdquo;</strong> and <strong>&ldquo;We Reach Your Doorstep&rdquo;</strong>. We are committed to protecting the personal and commercial privacy of our individual customers, institutional partners, and corporate clients.
            </p>
            <p>
              This Privacy Policy explains how information is collected, utilized, and safeguarded when you interact with our website, submit product enquiries, or communicate with our team via WhatsApp or official channels.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              2. Commercial Confidentiality Protocol
            </h2>
            <p>
              DorReach strictly upholds commercial confidentiality. We do not disclose supplier networks, sourcing strategies, farm-gate agreements, corporate buyer details, trade margins, or internal operational methodologies. Any commercial briefs or non-public requirements shared with DorReach are handled with strict bilateral confidentiality.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              3. Information We Collect
            </h2>
            <p>We only collect information necessary to fulfill commercial enquiries and coordinate delivery logistics:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
              <li><strong>Contact Information:</strong> Full name, telephone/mobile number, WhatsApp contact handle, and email address.</li>
              <li><strong>Location & Dispatch Details:</strong> City, state, pincode, and delivery address.</li>
              <li><strong>Product & Trade Requirements:</strong> Commodity specifications, quantity requirements, preferred pack sizes, and intended frequency of supply (retail or bulk).</li>
              <li><strong>Entity Classification:</strong> Whether an enquiry originates from an individual household, commercial food processor, hospitality firm, or trading partner.</li>
            </ul>
            <p className="text-xs text-stone-500 bg-stone-50 p-3 rounded-md border border-stone-200">
              Note: Our website does not execute automated online credit card billing. Therefore, we do not store sensitive payment card details, CVVs, or internet banking credentials on this platform. Payment links and invoices are shared only after manual order verification.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              4. How We Use Collected Data
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
              <li>To evaluate inventory availability, harvest seasonality, and delivery feasibility.</li>
              <li>To calculate accurate delivery charges and share official quotation/payment details.</li>
              <li>To synchronize enquiry logs into our internal Google Sheet management systems for tracking and follow-up.</li>
              <li>To communicate order status updates, dispatch tracking numbers, and address customer questions.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              5. Data Protection & Sharing Restrictions
            </h2>
            <p>
              We do not sell, trade, or monetize your contact or enquiry information to third-party marketing brokers. Information is shared strictly on a need-to-know basis with:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
              <li>Certified domestic courier and freight logistics partners strictly for shipping fulfillment.</li>
              <li>Official communication platforms (such as WhatsApp Business) utilized to facilitate customer interactions.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              6. Data Retention & User Rights
            </h2>
            <p>
              Enquiry records are retained for commercial accounting and customer service reference. You may request the modification or deletion of your contact information from our active communication databases at any time by contacting our official desk.
            </p>
          </section>

          <section className="space-y-3 border-t border-stone-100 pt-4">
            <h2 className="text-lg font-bold text-stone-900">
              7. Contact Our Privacy & Commercial Desk
            </h2>
            <p>If you have any questions regarding this Privacy Policy or your data, please contact:</p>
            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-1 text-xs text-stone-700">
              <div><strong>Brand:</strong> DorReach Agribusiness</div>
              <div><strong>Email:</strong> {DORREACH_EMAIL}</div>
              <div><strong>Phone / WhatsApp:</strong> {DORREACH_DISPLAY_PHONE}</div>
              <div><strong>Address:</strong> {DORREACH_ADDRESS}</div>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
};
