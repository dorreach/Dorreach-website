import React, { useState, useEffect } from 'react';
import { X, Send, CheckCircle2, MessageCircle, AlertCircle, Sparkles, Building2, UserCheck, ShieldCheck } from 'lucide-react';
import { EnquiryType, LeadType, RequirementSize, UnitType, SmartFormParams } from '../types';
import { submitEnquiry } from '../services/sheetService';
import { getWhatsAppUrl, DORREACH_DISPLAY_PHONE } from '../utils/whatsapp';

interface UniversalEnquiryModalProps {
  isOpen: boolean;
  onClose: () => void;
  smartParams?: SmartFormParams | null;
  onEnquirySubmitted?: () => void;
}

export const UniversalEnquiryModal: React.FC<UniversalEnquiryModalProps> = ({
  isOpen,
  onClose,
  smartParams,
  onEnquirySubmitted,
}) => {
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
  const [isSuccess, setIsSuccess] = useState(false);
  const [submissionResult, setSubmissionResult] = useState<{ id: string; sheetSynced: boolean } | null>(null);
  const [errors, setErrors] = useState<{ name?: string; mobile?: string }>({});

  // Smart Form: pre-fill depending on where the customer clicked!
  useEffect(() => {
    if (isOpen) {
      setIsSuccess(false);
      setSubmissionResult(null);
      setErrors({});

      if (smartParams) {
        setFormData((prev) => ({
          ...prev,
          product: smartParams.product || prev.product || '',
          enquiryType: smartParams.enquiryType || (smartParams.product ? 'Agricultural Products' : prev.enquiryType),
          requirementSize: smartParams.requirementSize || (smartParams.enquiryType === 'Bulk Supply' ? 'Bulk Quantity' : prev.requirementSize),
          unit: smartParams.unit || prev.unit,
        }));
      }
    }
  }, [isOpen, smartParams]);

  if (!isOpen) return null;

  const validate = () => {
    const errs: { name?: string; mobile?: string } = {};
    if (!formData.name.trim()) {
      errs.name = 'Please provide your name';
    }
    const cleanPhone = formData.mobile.replace(/[^0-9+]/g, '');
    if (!cleanPhone || cleanPhone.length < 8) {
      errs.mobile = 'Please enter a valid mobile or WhatsApp number';
    }
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;

    setIsSubmitting(true);
    try {
      const result = await submitEnquiry({
        name: formData.name.trim(),
        mobile: formData.mobile.trim(),
        whatsapp: formData.whatsapp.trim() || formData.mobile.trim(),
        email: formData.email.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        pincode: formData.pincode.trim(),
        leadType: formData.leadType,
        enquiryType: formData.enquiryType,
        product: formData.product.trim() || 'General Enquiry',
        quantity: formData.quantity.trim() || '1',
        unit: formData.unit,
        requirementSize: formData.requirementSize,
        message: formData.message.trim(),
        source: smartParams?.source || 'Universal Website Enquiry Form',
      });

      setSubmissionResult({ id: result.id, sheetSynced: result.sheetSynced });
      setIsSuccess(true);
      if (onEnquirySubmitted) onEnquirySubmitted();
    } catch (err) {
      console.error('Enquiry submission error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const leadTypeOptions: LeadType[] = ['Customer', 'Company', 'Trader', 'Other'];
  const enquiryTypeOptions: EnquiryType[] = [
    'Agricultural Products',
    'Bulk Supply',
    'Export / Trade',
    'Agribusiness Consultancy',
    'Other',
  ];
  const unitOptions: UnitType[] = ['Gram', 'Kg', 'Quintal', 'Metric Ton', 'Litre', 'Other'];
  const requirementSizes: RequirementSize[] = ['Small Quantity', 'Bulk Quantity'];

  return (
    <div
      id="enquiry-modal-backdrop"
      className="fixed inset-0 z-50 overflow-y-auto bg-stone-950/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4 md:p-6 animate-in fade-in"
      onClick={onClose}
    >
      <div
        id="universal-enquiry-modal-container"
        className="relative bg-white rounded-xl max-w-xl w-full overflow-hidden shadow-2xl border border-stone-200 my-3 text-stone-900"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Modal Header */}
        <div className="bg-stone-900 text-white p-4 sm:p-5 flex items-start justify-between border-b border-stone-800">
          <div>
            <div className="flex items-center space-x-2">
              <span className="text-[11px] font-bold uppercase tracking-widest text-amber-300 bg-stone-800 px-2.5 py-0.5 rounded">
                Official Enquiry
              </span>
              {smartParams?.source && (
                <span className="text-[11px] text-stone-400">
                  via {smartParams.source}
                </span>
              )}
            </div>
            <h3 className="font-serif-display text-xl sm:text-2xl font-bold mt-2 text-white">
              Send Your Requirement
            </h3>
            <p className="text-xs text-stone-300 mt-1 max-w-md">
              From Farm to Family. Direct verification with transparent communication. No automatic charges.
            </p>
          </div>

          <button
            id="close-enquiry-modal-btn"
            onClick={onClose}
            className="p-1.5 rounded-md text-stone-400 hover:text-white hover:bg-stone-800 transition-colors"
            aria-label="Close Enquiry Form"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-5 max-h-[70vh] overflow-y-auto">
          {isSuccess ? (
            /* Success State */
            <div className="py-8 text-center space-y-5">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                <CheckCircle2 className="w-10 h-10" />
              </div>
              <div className="space-y-2">
                <h4 className="font-serif-display text-2xl font-bold text-stone-900">
                  Enquiry Recorded Successfully!
                </h4>
                <p className="text-sm text-stone-600 max-w-md mx-auto">
                  Thank you, <span className="font-semibold text-stone-800">{formData.name}</span>. Your requirement has been saved and logged to our central enquiry sheet.
                </p>
                <div className="inline-block px-3 py-1 bg-stone-100 rounded text-xs font-mono text-stone-600">
                  Reference ID: {submissionResult?.id}
                </div>
              </div>

              {/* Order Process Notice */}
              <div className="bg-amber-50 border border-amber-200/80 rounded-xl p-4 text-xs text-amber-900 text-left max-w-lg mx-auto space-y-1.5">
                <div className="font-bold flex items-center space-x-1.5 text-amber-950">
                  <ShieldCheck className="w-4 h-4 text-amber-700" />
                  <span>What happens next:</span>
                </div>
                <p>
                  1. Our team checks fresh batch availability, exact quantity, and delivery parameters.
                </p>
                <p>
                  2. We will contact you at <span className="font-semibold">{formData.mobile}</span> (or via WhatsApp).
                </p>
                <p>
                  3. Only after you confirm the quote, we will share the final payment link/details.
                </p>
              </div>

              {/* Instant WhatsApp Action */}
              <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                <a
                  id="success-whatsapp-btn"
                  href={getWhatsAppUrl(`Hello DorReach, I just submitted an enquiry (#${submissionResult?.id}) for ${formData.product || formData.enquiryType}. My mobile number is ${formData.mobile}.`)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-full sm:w-auto inline-flex items-center justify-center space-x-2 px-5 py-2.5 bg-emerald-900 text-white rounded-md text-xs font-bold uppercase tracking-wider shadow-sm hover:bg-emerald-800 transition-colors"
                >
                  <MessageCircle className="w-4 h-4 text-emerald-400" />
                  <span>Chat with Team on WhatsApp</span>
                </a>

                <button
                  id="success-close-btn"
                  onClick={onClose}
                  className="w-full sm:w-auto px-5 py-2.5 bg-stone-100 hover:bg-stone-200 text-stone-800 rounded-md text-xs font-semibold transition-colors"
                >
                  Close Window
                </button>
              </div>
            </div>
          ) : (
            /* Universal Form */
            <form onSubmit={handleSubmit} className="space-y-4">
              
              {/* Pre-fill Notice if smart parameters detected */}
              {smartParams?.product && (
                <div className="flex items-center space-x-2 p-2.5 bg-amber-50 border border-amber-200/70 rounded-lg text-xs text-amber-900">
                  <Sparkles className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    Requirement pre-filled for: <strong className="font-semibold">{smartParams.product}</strong>
                  </span>
                </div>
              )}

              {/* Row 1: Name & Mobile */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="enquiry-name" className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                    Name <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="enquiry-name"
                    type="text"
                    required
                    placeholder="Your Full Name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    className={`w-full px-3.5 py-2 text-xs rounded-md border bg-stone-50 focus:bg-white focus:outline-none transition-colors ${
                      errors.name ? 'border-rose-500 bg-rose-50/30' : 'border-stone-300 focus:border-stone-800'
                    }`}
                  />
                  {errors.name && <p className="text-[11px] text-rose-600 mt-1">{errors.name}</p>}
                </div>

                <div>
                  <label htmlFor="enquiry-mobile" className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                    Mobile / WhatsApp Number <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="enquiry-mobile"
                    type="tel"
                    required
                    placeholder="+91 79954 39421"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    className={`w-full px-3.5 py-2 text-xs rounded-md border bg-stone-50 focus:bg-white focus:outline-none transition-colors ${
                      errors.mobile ? 'border-rose-500 bg-rose-50/30' : 'border-stone-300 focus:border-stone-800'
                    }`}
                  />
                  {errors.mobile && <p className="text-[11px] text-rose-600 mt-1">{errors.mobile}</p>}
                </div>
              </div>

              {/* Row 2: Email & City & State */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="enquiry-email" className="block text-xs font-semibold text-stone-600 mb-1">
                    Email
                  </label>
                  <input
                    id="enquiry-email"
                    type="email"
                    placeholder="email@domain.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-md border border-stone-300 bg-stone-50 focus:bg-white focus:outline-none focus:border-stone-800"
                  />
                </div>

                <div>
                  <label htmlFor="enquiry-city" className="block text-xs font-semibold text-stone-600 mb-1">
                    City
                  </label>
                  <input
                    id="enquiry-city"
                    type="text"
                    placeholder="Your City"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-md border border-stone-300 bg-stone-50 focus:bg-white focus:outline-none focus:border-stone-800"
                  />
                </div>

                <div>
                  <label htmlFor="enquiry-state" className="block text-xs font-semibold text-stone-600 mb-1">
                    State
                  </label>
                  <input
                    id="enquiry-state"
                    type="text"
                    placeholder="State / Region"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-md border border-stone-300 bg-stone-50 focus:bg-white focus:outline-none focus:border-stone-800"
                  />
                </div>
              </div>

              {/* Lead Type: "I am a:" */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                  I am a:
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {leadTypeOptions.map((type) => (
                    <button
                      key={type}
                      type="button"
                      id={`lead-type-${type.toLowerCase()}`}
                      onClick={() => setFormData({ ...formData, leadType: type })}
                      className={`py-2 px-3 text-xs font-semibold rounded-md border transition-all text-center ${
                        formData.leadType === type
                          ? 'bg-stone-900 text-white border-stone-900 shadow-xs'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {type}
                    </button>
                  ))}
                </div>
              </div>

              {/* Enquiry Type: "I'm interested in:" */}
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1.5">
                  I&apos;m interested in:
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
                  {enquiryTypeOptions.map((item) => (
                    <button
                      key={item}
                      type="button"
                      id={`enquiry-type-${item.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}
                      onClick={() => setFormData({ ...formData, enquiryType: item })}
                      className={`py-2 px-2.5 text-xs font-medium rounded-md border transition-all text-left truncate ${
                        formData.enquiryType === item
                          ? 'bg-amber-400 text-stone-950 font-bold border-amber-400 shadow-xs'
                          : 'bg-stone-50 text-stone-700 border-stone-200 hover:bg-stone-100'
                      }`}
                    >
                      {item}
                    </button>
                  ))}
                </div>
              </div>

              {/* Requirement: Product / Service */}
              <div>
                <label htmlFor="enquiry-product" className="block text-xs font-bold uppercase tracking-wider text-stone-700 mb-1">
                  Requirement (Product / Service)
                </label>
                <input
                  id="enquiry-product"
                  type="text"
                  placeholder="e.g. Turmeric Powder, Honey, Bulk Sunflower Oil, Trade Consultation"
                  value={formData.product}
                  onChange={(e) => setFormData({ ...formData, product: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-md border border-stone-300 bg-stone-50 focus:bg-white focus:outline-none focus:border-stone-800"
                />
              </div>

              {/* Quantity, Unit & Requirement Size */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Quantity */}
                <div>
                  <label htmlFor="enquiry-qty" className="block text-xs font-semibold text-stone-600 mb-1">
                    Quantity
                  </label>
                  <input
                    id="enquiry-qty"
                    type="text"
                    placeholder="e.g. 5, 50, 500"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-md border border-stone-300 bg-stone-50 focus:bg-white focus:outline-none focus:border-stone-800"
                  />
                </div>

                {/* Unit */}
                <div>
                  <label htmlFor="enquiry-unit" className="block text-xs font-semibold text-stone-600 mb-1">
                    Unit
                  </label>
                  <select
                    id="enquiry-unit"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value as UnitType })}
                    className="w-full px-3 py-2 text-xs rounded-md border border-stone-300 bg-stone-50 focus:bg-white focus:outline-none focus:border-stone-800"
                  >
                    {unitOptions.map((unit) => (
                      <option key={unit} value={unit}>
                        {unit}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Requirement Size */}
                <div>
                  <label className="block text-xs font-semibold text-stone-600 mb-1">
                    Requirement Size
                  </label>
                  <div className="grid grid-cols-2 gap-1">
                    {requirementSizes.map((size) => (
                      <button
                        key={size}
                        type="button"
                        id={`size-${size.toLowerCase().replace(/\s+/g, '-')}`}
                        onClick={() => setFormData({ ...formData, requirementSize: size })}
                        className={`py-2 px-1 text-[11px] font-medium rounded border transition-colors ${
                          formData.requirementSize === size
                            ? 'bg-stone-900 text-white border-stone-900'
                            : 'bg-stone-50 text-stone-700 border-stone-200'
                        }`}
                      >
                        {size === 'Small Quantity' ? 'Small' : 'Bulk'}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Message */}
              <div>
                <label htmlFor="enquiry-message" className="block text-xs font-semibold text-stone-600 mb-1">
                  Message / Specific Requirements
                </label>
                <textarea
                  id="enquiry-message"
                  rows={3}
                  placeholder="Share delivery city, preferred packing, timeline, or specific questions..."
                  value={formData.message}
                  onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs rounded-md border border-stone-300 bg-stone-50 focus:bg-white focus:outline-none focus:border-stone-800"
                ></textarea>
              </div>

              {/* Process Reminder Banner */}
              <div className="bg-stone-100 rounded-lg p-3 text-[11px] text-stone-600 border border-stone-200/80">
                <span className="font-semibold text-stone-800">Important:</span> Submitting an enquiry does not confirm an order. Orders are confirmed only after our team verifies availability and shares the final payment details.
              </div>

              {/* Submit Button */}
              <button
                id="send-enquiry-submit-btn"
                type="submit"
                disabled={isSubmitting}
                className="w-full flex items-center justify-center space-x-2 py-3.5 bg-amber-400 hover:bg-amber-300 disabled:opacity-70 text-stone-950 font-bold uppercase tracking-wider text-xs rounded-md shadow-sm transition-all active:scale-[0.99]"
              >
                <Send className="w-4 h-4" />
                <span>{isSubmitting ? 'Recording Enquiry...' : 'Send Enquiry'}</span>
              </button>

            </form>
          )}
        </div>
      </div>
    </div>
  );
};
