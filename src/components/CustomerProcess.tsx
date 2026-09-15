import React from 'react';
import { Send, MessageCircle, CheckCircle, CreditCard, PackageCheck, AlertTriangle, ArrowRight } from 'lucide-react';
import { getWhatsAppUrl } from '../utils/whatsapp';

interface CustomerProcessProps {
  onOpenEnquiry: () => void;
}

export const CustomerProcess: React.FC<CustomerProcessProps> = ({ onOpenEnquiry }) => {
  const steps = [
    {
      step: '1',
      title: 'Enquire or Chat on WhatsApp',
      description: 'Start by submitting an enquiry form or messaging us directly on WhatsApp.',
      icon: Send,
    },
    {
      step: '2',
      title: 'We Confirm',
      description: 'Our team will contact you to confirm availability, quantity, price and delivery details.',
      icon: CheckCircle,
    },
    {
      step: '3',
      title: 'Payment Details',
      description: 'Once everything is confirmed, we will share the payment details/payment link.',
      icon: CreditCard,
    },
    {
      step: '4',
      title: 'Order Processed',
      description: 'After payment confirmation, your order will be processed and delivered.',
      icon: PackageCheck,
    },
  ];

  return (
    <section id="how-it-works" className="py-20 bg-stone-900 text-white border-b border-stone-800">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        
        {/* Header */}
        <div className="text-center max-w-3xl mx-auto mb-16">
          <span className="text-xs font-bold uppercase tracking-widest text-amber-300 bg-stone-800 px-3 py-1 rounded">
            Transparent & Reliable
          </span>
          <h2 className="font-serif-display text-3xl sm:text-4xl font-bold text-white mt-3 tracking-tight">
            How It Works
          </h2>
          <p className="text-stone-300 mt-2 text-sm sm:text-base">
            Every batch of agricultural produce is verified for stock freshness and logistical accuracy before payment.
          </p>
        </div>

        {/* Four-step order journey: either enquiry channel begins step one */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 relative">
          {steps.map((item, index) => {
            const Icon = item.icon;
            return (
              <div
                key={item.step}
                id={`process-step-${item.step}`}
                className="bg-stone-800/80 rounded-xl p-5 border border-stone-700/70 flex flex-col justify-between hover:border-amber-400/60 transition-colors relative group"
              >
                <div>
                  <div className="flex items-center justify-between mb-4">
                    <span className="text-xs font-bold text-amber-300 bg-stone-900 w-7 h-7 rounded-full flex items-center justify-center border border-stone-700">
                      {item.step}
                    </span>
                    <Icon className="w-5 h-5 text-stone-400 group-hover:text-amber-300 transition-colors" />
                  </div>
                  <h3 className="text-base font-bold text-white mb-2">
                    {item.title}
                  </h3>
                  <p className="text-xs text-stone-300 leading-relaxed">
                    {item.description}
                  </p>
                  {item.step === '1' && (
                    <div className="mt-3 flex items-center gap-2 text-[11px] font-semibold text-emerald-300">
                      <Send className="w-3.5 h-3.5 text-amber-300" />
                      <span>Enquiry</span>
                      <MessageCircle className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </div>
                  )}
                </div>

                {index < steps.length - 1 && (
                  <div className="hidden lg:block absolute -right-3 top-1/2 -translate-y-1/2 z-10 text-stone-600">
                    <ArrowRight className="w-5 h-5" />
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Important Order Confirmation Disclaimer */}
        <div className="mt-12 max-w-3xl mx-auto bg-stone-800/90 border border-amber-500/40 rounded-xl p-5 flex items-start space-x-3.5 text-left">
          <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-stone-200 leading-relaxed space-y-1">
            <div className="font-bold text-amber-300 uppercase tracking-wider text-xs">
              Important Notice
            </div>
            <p>
              Submitting an enquiry does not confirm an order. Orders are confirmed only after our team verifies availability and shares the final payment details.
            </p>
          </div>
        </div>

        {/* Options Overview (Option 1 Enquiry Form vs Option 2 WhatsApp) */}
        <div className="mt-12 grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {/* Option 1 */}
          <div className="bg-stone-800/50 rounded-xl p-6 border border-stone-700/80 flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-amber-400 mb-2">
                Option 1 — Form Enquiry
              </div>
              <h4 className="text-lg font-bold text-white mb-2">Submit Website Enquiry</h4>
              <p className="text-xs text-stone-300 leading-relaxed mb-4">
                Fill our universal smart form with custom pack requirements. Our team checks inventory, confirms pricing, and follows up promptly.
              </p>
            </div>
            <button
              id="process-enquire-btn"
              onClick={onOpenEnquiry}
              className="w-full flex items-center justify-center space-x-2 py-2.5 bg-amber-400 hover:bg-amber-300 text-stone-950 text-xs font-bold uppercase tracking-wider rounded transition-colors"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Enquire Now</span>
            </button>
          </div>

          {/* Option 2 */}
          <div className="bg-stone-800/50 rounded-xl p-6 border border-stone-700/80 flex flex-col justify-between">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
                Option 2 — Direct WhatsApp
              </div>
              <h4 className="text-lg font-bold text-white mb-2">Chat with DorReach Desk</h4>
              <p className="text-xs text-stone-300 leading-relaxed mb-4">
                Message our official WhatsApp directly for quick quantity checks, bulk quotes, and rapid coordination with our product specialists.
              </p>
            </div>
            <a
              id="process-whatsapp-btn"
              href={getWhatsAppUrl('Hello DorReach, I would like to confirm product availability and pricing through WhatsApp.')}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full flex items-center justify-center space-x-2 py-2.5 bg-emerald-950 hover:bg-emerald-900 border border-emerald-700 text-emerald-300 text-xs font-semibold rounded transition-colors"
            >
              <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
              <span>Chat on WhatsApp</span>
            </a>
          </div>
        </div>

      </div>
    </section>
  );
};
