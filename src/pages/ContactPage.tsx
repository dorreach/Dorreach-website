import React, { useState } from 'react';
import { MessageCircle, Send, Phone, Mail, MapPin, Clock, CheckCircle2, ShieldAlert, Sparkles, Building2 } from 'lucide-react';
import { SmartFormParams, LeadType, EnquiryType, UnitType, RequirementSize } from '../types';
import { submitEnquiry } from '../services/sheetService';
import { getWhatsAppUrl, DORREACH_DISPLAY_PHONE, DORREACH_EMAIL, DORREACH_ADDRESS, DORREACH_WHATSAPP_NUMBER } from '../utils/whatsapp';

interface ContactPageProps {
  onOpenEnquiry: (params?: SmartFormParams) => void;
  onEnquirySubmitted?: () => void;
}

export const ContactPage: React.FC<ContactPageProps> = ({ onOpenEnquiry, onEnquirySubmitted }) => {
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    whatsapp: '',
    email: '',
    city: '',
    state: '',
    pincode: '',
    leadType: 'Customer' as LeadType,
    enquiryType: 'Agricultural Products' as EnquiryType,
    product: '',
    quantity: '1',
    unit: 'Kg' as UnitType,
    requirementSize: 'Small Quantity' as RequirementSize,
    message: '',
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.mobile.trim()) {
      alert('Please provide your name and mobile number.');
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await submitEnquiry({
        ...formData,
        source: 'Contact Page Inline Form',
      });
      setSubmittedId(res.id);
      if (onEnquirySubmitted) onEnquirySubmitted();
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setSubmittedId(null);
    setFormData({
      name: '',
      mobile: '',
      whatsapp: '',
      email: '',
      city: '',
      state: '',
      pincode: '',
      leadType: 'Customer',
      enquiryType: 'Agricultural Products',
      product: '',
      quantity: '1',
      unit: 'Kg',
      requirementSize: 'Small Quantity',
      message: '',
    });
  };

  return (
    <div className="pt-24 pb-20 bg-stone-50 min-h-screen">
      {/* Page Banner Header */}
      <div className="bg-stone-900 text-white py-14 border-b border-stone-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-amber-300 bg-stone-800 px-3 py-1 rounded">
              <span>Official Business Desk</span>
            </div>
            <h1 className="font-serif-display text-3xl sm:text-5xl font-bold tracking-tight text-white">
              Contact DorReach
            </h1>
            <p className="text-stone-300 text-base sm:text-lg leading-relaxed">
              Reach out for agricultural product availability, institutional B2B supply contracts, agribusiness consultancy, or export trade inquiries.
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Direct Channels + Inline Enquiry Form */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 space-y-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          
          {/* Left Column: Direct Contact Info (5 Cols) */}
          <div className="lg:col-span-5 space-y-6">
            
            {/* WhatsApp Priority Box */}
            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-emerald-200 shadow-sm space-y-4">
              <div className="flex items-center space-x-3">
                <div className="w-12 h-12 rounded-xl bg-emerald-100 text-emerald-800 flex items-center justify-center shrink-0">
                  <MessageCircle className="w-6 h-6" />
                </div>
                <div>
                  <div className="text-xs font-bold uppercase tracking-wider text-emerald-800">Fastest Response</div>
                  <h3 className="text-lg font-bold text-stone-900">WhatsApp Business Desk</h3>
                </div>
              </div>
              <p className="text-xs sm:text-sm text-stone-600 leading-relaxed">
                Connect directly with our agribusiness desk for instant stock checks, price confirmations, and dispatch coordination.
              </p>
              <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 space-y-1.5 text-xs text-stone-700">
                <div className="flex items-center space-x-2">
                  <Phone className="w-4 h-4 text-emerald-700 shrink-0" />
                  <a href={`tel:${DORREACH_WHATSAPP_NUMBER}`} className="font-bold text-stone-900 text-sm hover:text-emerald-800 transition-colors">{DORREACH_DISPLAY_PHONE}</a>
                </div>
                <div className="flex items-center space-x-2 text-stone-500 text-[11px]">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>Monday – Saturday: 9:00 AM – 7:00 PM IST</span>
                </div>
              </div>
              <a
                href={getWhatsAppUrl('Hello DorReach Desk, I am reaching out from your contact page.')}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full inline-flex items-center justify-center space-x-2 py-3 bg-emerald-900 hover:bg-emerald-800 text-white rounded-md text-xs font-bold uppercase tracking-wider transition-colors shadow-sm"
              >
                <MessageCircle className="w-4 h-4 text-emerald-400" />
                <span>Chat on WhatsApp Now</span>
              </a>
            </div>

            {/* Email & Headquarters Box */}
            <div className="bg-white rounded-2xl p-6 sm:p-7 border border-stone-200 shadow-sm space-y-5">
              <h3 className="text-base font-bold text-stone-900">Official Correspondence</h3>
              
              <div className="space-y-4 text-xs sm:text-sm text-stone-600">
                <div className="flex items-start space-x-3">
                  <Mail className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-stone-900">Email Desk</div>
                    <a href={`mailto:${DORREACH_EMAIL}`} className="text-emerald-800 hover:underline">
                      {DORREACH_EMAIL}
                    </a>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <MapPin className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-stone-900">Registered Hub</div>
                    <a
                      href="https://maps.google.com/?q=Madhapur,Hyderabad,Telangana"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs text-stone-600 leading-relaxed mt-0.5 hover:text-emerald-800 hover:underline transition-colors"
                    >
                      {DORREACH_ADDRESS}
                    </a>
                  </div>
                </div>

                <div className="flex items-start space-x-3">
                  <Building2 className="w-4 h-4 text-stone-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-semibold text-stone-900">Business Scope</div>
                    <div className="text-xs text-stone-500 mt-0.5">
                      Export & Trade • Agribusiness Advisory • Institutional Supply • Agricultural Products
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Commercial Confidentiality Notice */}
            <div className="p-4 rounded-xl bg-stone-100 border border-stone-200 text-xs text-stone-600 leading-relaxed space-y-1">
              <div className="font-bold text-stone-900 text-xs uppercase tracking-wider">
                Confidentiality Notice
              </div>
              <p>
                DorReach keeps client pricing structures, trade agreements, and supply partner networks confidential. Commercial quotations are shared directly with verified parties.
              </p>
            </div>

          </div>

          {/* Right Column: Interactive Inline Form (7 Cols) */}
          <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-8 border border-stone-200 shadow-sm">
            {submittedId ? (
              <div className="py-12 text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-stone-900">Enquiry Received!</h3>
                <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto leading-relaxed">
                  Thank you for contacting DorReach. Your enquiry reference is <span className="font-mono font-bold text-stone-900">{submittedId}</span>. Our agribusiness coordinator will verify product availability and contact you shortly.
                </p>
                <div className="pt-4 flex flex-wrap justify-center gap-3">
                  <a
                    href={getWhatsAppUrl(`Hello DorReach, I just submitted an enquiry on your website (Ref: ${submittedId}).`)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center space-x-2 px-5 py-2.5 bg-emerald-900 hover:bg-emerald-800 text-white text-xs font-semibold rounded-md transition-colors"
                  >
                    <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Follow Up on WhatsApp</span>
                  </a>
                  <button
                    onClick={resetForm}
                    className="px-4 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-md transition-colors"
                  >
                    Submit Another Enquiry
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="border-b border-stone-100 pb-3">
                  <span className="text-xs font-bold uppercase tracking-widest text-emerald-800 bg-emerald-100/70 px-2.5 py-1 rounded">
                    Direct Inquiry Form
                  </span>
                  <h2 className="text-2xl font-bold text-stone-900 mt-2">
                    Send Us Your Requirement
                  </h2>
                  <p className="text-xs text-stone-500 mt-1">
                    No payment is collected at this stage. We verify stock availability and logistical feasibility first.
                  </p>
                </div>

                {/* Form Inputs */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Your Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g. Ramesh Patel"
                      className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Mobile Number *
                    </label>
                    <input
                      type="tel"
                      required
                      value={formData.mobile}
                      onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                      placeholder="e.g. +91 79954 39421"
                      className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      WhatsApp Number (Optional)
                    </label>
                    <input
                      type="tel"
                      value={formData.whatsapp}
                      onChange={(e) => setFormData({ ...formData, whatsapp: e.target.value })}
                      placeholder="Same as mobile if empty"
                      className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="name@example.com"
                      className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">City</label>
                    <input
                      type="text"
                      value={formData.city}
                      onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                      placeholder="e.g. Hyderabad"
                      className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">State</label>
                    <input
                      type="text"
                      value={formData.state}
                      onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                      placeholder="e.g. Telangana"
                      className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">Pincode</label>
                    <input
                      type="text"
                      value={formData.pincode}
                      onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                      placeholder="e.g. 500001"
                      className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                    />
                  </div>
                </div>

                {/* Lead Type & Enquiry Type */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      You are Enquiring as:
                    </label>
                    <select
                      value={formData.leadType}
                      onChange={(e) => setFormData({ ...formData, leadType: e.target.value as LeadType })}
                      className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                    >
                      <option value="Customer">Individual Consumer / Household</option>
                      <option value="Company">Business / Corporate / HoReCa</option>
                      <option value="Trader">Trader / Distributor</option>
                      <option value="Other">Other Category</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Enquiry Category:
                    </label>
                    <select
                      value={formData.enquiryType}
                      onChange={(e) => setFormData({ ...formData, enquiryType: e.target.value as EnquiryType })}
                      className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                    >
                      <option value="Agricultural Products">Agricultural Products (Pantry)</option>
                      <option value="Bulk Supply">Bulk Institutional Supply (B2B)</option>
                      <option value="Export / Trade">Export & International Trade</option>
                      <option value="Agribusiness Consultancy">Agribusiness Consultancy</option>
                      <option value="Other">Other Query</option>
                    </select>
                  </div>
                </div>

                {/* Product / Commodity & Quantity */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Product / Commodity of Interest
                    </label>
                    <input
                      type="text"
                      value={formData.product}
                      onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                      placeholder="e.g. Cold-Pressed Mustard Oil, Desi Ghee, Turmeric"
                      className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-stone-700 mb-1">
                      Approx. Quantity
                    </label>
                    <div className="flex space-x-1">
                      <input
                        type="text"
                        value={formData.quantity}
                        onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                        placeholder="Qty"
                        className="w-20 px-2 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                      />
                      <select
                        value={formData.unit}
                        onChange={(e) => setFormData({ ...formData, unit: e.target.value as UnitType })}
                        className="flex-1 px-2 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                      >
                        <option value="Kg">Kg</option>
                        <option value="Gram">Gram</option>
                        <option value="Litre">Litre</option>
                        <option value="Quintal">Quintal</option>
                        <option value="Metric Ton">Ton</option>
                      </select>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-stone-700 mb-1">
                    Specific Requirements / Message
                  </label>
                  <textarea
                    rows={3}
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Mention any pack size preference, regular delivery frequency, or delivery location details..."
                    className="w-full px-3 py-2 text-xs rounded-md bg-stone-50 border border-stone-300 focus:outline-none focus:border-stone-500 focus:bg-white"
                  ></textarea>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="w-full py-3 bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-stone-950 text-xs font-bold uppercase tracking-wider rounded-md transition-colors shadow-sm flex items-center justify-center space-x-2"
                  >
                    <Send className="w-4 h-4" />
                    <span>{isSubmitting ? 'Submitting Enquiry...' : 'Submit Enquiry to DorReach'}</span>
                  </button>
                  <p className="text-[11px] text-stone-400 text-center mt-2">
                    Orders are confirmed only after our team verifies availability and shares the final payment details.
                  </p>
                </div>
              </form>
            )}
          </div>

        </div>
      </div>
    </div>
  );
};
