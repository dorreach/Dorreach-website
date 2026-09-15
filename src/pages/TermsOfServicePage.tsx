import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, ArrowLeft, ShieldCheck, AlertTriangle } from 'lucide-react';
import { DORREACH_DISPLAY_PHONE, DORREACH_EMAIL, DORREACH_ADDRESS } from '../utils/whatsapp';

export const TermsOfServicePage: React.FC = () => {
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
              Terms of Service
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
              1. Acceptance of Terms
            </h2>
            <p>
              By accessing or using the DorReach website, catalogue, or enquiry communication systems, you agree to be bound by these Terms of Service. If you do not agree with any portion of these terms, please do not use our services.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              2. Nature of Platform & Direct Verification Model
            </h2>
            <div className="p-4 rounded-xl bg-amber-50/80 border border-amber-200 flex items-start space-x-3 text-amber-950 text-xs sm:text-sm">
              <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <strong>Important Notice on Order Confirmation:</strong>
                <p className="mt-1 leading-relaxed">
                  DorReach operates as an agricultural catalogue and trade enquiry platform. Submitting a website enquiry or WhatsApp message does <strong>not</strong> constitute a finalized purchase or binding order. Orders are finalized only after our team confirms product availability, pack size, delivery feasibility, and issues verified payment details.
                </p>
              </div>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              3. Agricultural Pricing & Dynamic Sheet Updates
            </h2>
            <p>
              Agricultural commodities, cold-pressed oils, single-origin spices, and dairy derivatives are subject to seasonal harvesting cycles and market commodity index movements.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
              <li>Prices displayed on the website are maintained dynamically and synchronized with our centralized Google Sheet inventory database.</li>
              <li>While we make reasonable efforts to reflect accurate real-time pricing, the final quoted price provided during direct confirmation shall govern any transaction.</li>
              <li>For institutional contracts and export shipments, customized pro-forma invoices reflecting volume benchmarks will be issued.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              4. Payment & Order Processing
            </h2>
            <p>
              Once availability and delivery parameters are confirmed with the customer:
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
              <li>DorReach will share an official payment link, UPI handle, or corporate banking details for bank transfer.</li>
              <li>Dispatches are scheduled only upon receipt of verified payment confirmation.</li>
              <li>We do not accept automated third-party card deductions on our public web server.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              5. Delivery & Doorstep Dispatch (&ldquo;We Reach Your Doorstep&rdquo;)
            </h2>
            <p>
              Deliveries are coordinated through certified courier and logistics providers across domestic regions, and through reputable freight forwarding agents for bulk export consignments.
            </p>
            <ul className="list-disc pl-5 space-y-1.5 text-stone-600">
              <li>Delivery timeframes provided are estimates based on regional carrier timelines.</li>
              <li>Customers must ensure accurate recipient addresses and telephone numbers during enquiry submission.</li>
              <li>In the rare event of transit damage, customers must notify DorReach within 24 hours of delivery along with photographic evidence for prompt resolution.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              6. Commercial Confidentiality
            </h2>
            <p>
              DorReach maintains strict confidentiality over supplier identity, farm-gate contracts, commercial buyer relationships, and business model mechanics. Users agree not to seek unauthorized disclosure of proprietary trade information.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-bold text-stone-900 border-b border-stone-100 pb-2">
              7. Limitation of Liability
            </h2>
            <p>
              To the maximum extent permitted by applicable law, DorReach shall not be liable for any indirect, incidental, or consequential damages resulting from courier delays, crop failure beyond reasonable control, or force majeure events.
            </p>
          </section>

          <section className="space-y-3 border-t border-stone-100 pt-4">
            <h2 className="text-lg font-bold text-stone-900">
              8. Contact & Legal Inquiries
            </h2>
            <p>For questions or formal correspondence concerning these terms:</p>
            <div className="bg-stone-50 p-4 rounded-xl border border-stone-200 space-y-1 text-xs text-stone-700">
              <div><strong>DorReach Agribusiness</strong></div>
              <div><strong>Email:</strong> {DORREACH_EMAIL}</div>
              <div><strong>Phone:</strong> {DORREACH_DISPLAY_PHONE}</div>
              <div><strong>Registered Desk:</strong> {DORREACH_ADDRESS}</div>
            </div>
          </section>

        </div>
      </div>
    </div>
  );
};
