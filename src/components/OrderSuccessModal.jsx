import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { 
  CheckCircle2, PhoneCall, MapPin, Package, Download, 
  Share2, ArrowRight, Clock, ShieldCheck, Printer, MessageCircle
} from 'lucide-react';
import { formatCurrency, buildWhatsAppUrl } from '../utils/formatters';

export default function OrderSuccessModal({ order, onClose }) {
  if (!order) return null;

  useEffect(() => {
    // Launch celebratory confetti
    confetti({
      particleCount: 120,
      spread: 70,
      origin: { y: 0.6 }
    });
  }, []);

  const handlePrint = () => {
    window.print();
  };

  const handleWhatsAppShare = () => {
    const message =
      `Hello Victory Boutique, I just completed online payment for Order #${order.id}!\n` +
      `Customer: ${order.customer.fullName}\n` +
      `Phone: ${order.customer.primaryPhone}\n` +
      `Delivery Address: ${order.customer.streetAddress}, ${order.customer.city}, ${order.customer.state}\n` +
      `Landmark: ${order.customer.landmark}\n` +
      `Amount Paid: ${formatCurrency(order.pricing.grandTotal)}\n` +
      `Please confirm and dispatch to my location!`;
    window.open(buildWhatsAppUrl('07050420962', message), '_blank');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div 
        className="relative bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-stone-100 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Success Header */}
        <div className="bg-gradient-to-r from-stone-900 via-boutique-950 to-stone-900 text-white p-6 sm:p-8 text-center relative overflow-hidden">
          <div className="w-16 h-16 rounded-full bg-amber-500/20 text-amber-400 mx-auto flex items-center justify-center mb-3 border border-amber-400/30">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <span className="text-amber-300 font-bold text-xs uppercase tracking-widest block">
            {order.deliveryStatus === 'Payment Verification Pending'
              ? 'Transfer Submitted • Bank Statement Reconciliation'
              : 'Payment Verified & Confirmed'}
          </span>
          <h2 className="font-serif text-2xl sm:text-3xl font-bold mt-1 text-white">
            Thank You, {order.customer.fullName.split(' ')[0]}!
          </h2>
          <p className="text-xs sm:text-sm text-stone-300 mt-1">
            Order <strong className="text-amber-300 font-mono">#{order.id}</strong> has been logged.
            {order.deliveryStatus === 'Payment Verification Pending'
              ? ' Our finance team confirms incoming bank alerts before dispatching to riders.'
              : ' Your items are queued for priority packaging.'}
          </p>
        </div>

        {/* Content Body */}
        <div className="p-6 sm:p-8 space-y-6 max-h-[75vh] overflow-y-auto">
          {/* Dispatch Notice Card */}
          <div className="bg-amber-50 rounded-2xl p-4 border border-amber-200/90 text-amber-950 flex items-start gap-3">
            <PhoneCall className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 animate-bounce" />
            <div>
              <h4 className="font-bold text-sm text-amber-900">
                Driver Arrival Protocol: Keep Your Phone On!
              </h4>
              <p className="text-xs text-stone-700 mt-1 leading-relaxed">
                Our delivery partner will call your primary phone <strong className="text-stone-900 font-mono">({order.customer.primaryPhone})</strong> directly when arriving at your specified landmark.
              </p>
            </div>
          </div>

          {/* Realtime Delivery Timeline Tracker */}
          <div>
            <h4 className="text-xs font-extrabold uppercase text-stone-800 tracking-wider mb-3">
              Live Order Status
            </h4>
            <div className="grid grid-cols-4 gap-2 text-center text-xs">
              <div className="bg-emerald-50 border border-emerald-200 p-2.5 rounded-xl text-emerald-900 font-bold">
                <div className="w-2 h-2 rounded-full bg-emerald-600 mx-auto mb-1"></div>
                <span>1. Paid</span>
              </div>
              <div className="bg-amber-50 border border-amber-300 p-2.5 rounded-xl text-amber-900 font-bold">
                <div className="w-2 h-2 rounded-full bg-amber-500 mx-auto mb-1 animate-ping"></div>
                <span>2. Packing</span>
              </div>
              <div className="bg-stone-50 border border-stone-200 p-2.5 rounded-xl text-stone-400 font-medium">
                <div className="w-2 h-2 rounded-full bg-stone-300 mx-auto mb-1"></div>
                <span>3. Rider Dispatched</span>
              </div>
              <div className="bg-stone-50 border border-stone-200 p-2.5 rounded-xl text-stone-400 font-medium">
                <div className="w-2 h-2 rounded-full bg-stone-300 mx-auto mb-1"></div>
                <span>4. Delivered</span>
              </div>
            </div>
          </div>

          {/* Delivery & Location Summary Box */}
          <div className="bg-stone-50 rounded-2xl p-4 border border-stone-200 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-boutique-700">
              <MapPin className="w-4 h-4" />
              <span>Delivery Destination & Contact Details</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <span className="text-stone-400 block text-[10px] uppercase font-bold">Customer Name</span>
                <span className="font-bold text-stone-900">{order.customer.fullName}</span>
              </div>

              <div>
                <span className="text-stone-400 block text-[10px] uppercase font-bold">Primary Phone (To Call)</span>
                <span className="font-bold text-stone-900 font-mono flex items-center gap-1">
                  <PhoneCall className="w-3 h-3 text-emerald-600" />
                  {order.customer.primaryPhone}
                </span>
              </div>

              <div className="sm:col-span-2">
                <span className="text-stone-400 block text-[10px] uppercase font-bold">Street Address</span>
                <span className="font-semibold text-stone-800">{order.customer.streetAddress}, {order.customer.city}, {order.customer.state}</span>
              </div>

              <div className="sm:col-span-2 bg-white p-2.5 rounded-xl border border-amber-200">
                <span className="text-amber-800 block text-[10px] uppercase font-bold">Landmark / Directions Given:</span>
                <span className="font-semibold text-stone-900">{order.customer.landmark}</span>
              </div>

              {order.customer.deliveryInstructions && (
                <div className="sm:col-span-2 text-stone-500 italic">
                  Note: "{order.customer.deliveryInstructions}"
                </div>
              )}
            </div>
          </div>

          {/* Items Breakdown */}
          <div className="border border-stone-200 rounded-2xl p-4">
            <h4 className="text-xs font-extrabold uppercase text-stone-800 tracking-wider mb-2 flex items-center justify-between">
              <span>Items in Package ({order.items.length})</span>
              <span className="text-emerald-700 text-[10px] font-bold bg-emerald-50 px-2 py-0.5 rounded-full">
                {order.payment.status}
              </span>
            </h4>
            <div className="divide-y divide-stone-100 max-h-40 overflow-y-auto">
              {order.items.map((item, idx) => (
                <div key={idx} className="py-2 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <img src={item.image} alt={item.name} className="w-9 h-11 object-cover rounded-md" />
                    <div>
                      <span className="font-bold text-stone-900 line-clamp-1">{item.name}</span>
                      <span className="text-stone-500 text-[11px]">
                        Qty: {item.quantity} • {item.selectedSize} • {item.selectedColor}
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-stone-900">
                    {formatCurrency(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            <div className="border-t border-stone-200 mt-3 pt-2 text-xs space-y-1">
              <div className="flex justify-between text-stone-600">
                <span>Payment Reference:</span>
                <span className="font-mono font-bold text-stone-800">{order.payment.reference}</span>
              </div>
              <div className="flex justify-between text-stone-600">
                <span>Payment Method:</span>
                <span className="font-semibold text-stone-800">{order.payment.method}</span>
              </div>
              <div className="flex justify-between font-extrabold text-sm text-stone-950 pt-1 border-t border-stone-100">
                <span>Total Paid:</span>
                <span className="text-boutique-800">{formatCurrency(order.pricing.grandTotal)}</span>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
            <button
              onClick={handleWhatsAppShare}
              className="py-3 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-center gap-2 transition-colors shadow-sm"
            >
              <MessageCircle className="w-4 h-4" />
              Notify Store via WhatsApp
            </button>

            <button
              onClick={handlePrint}
              className="py-3 px-4 rounded-xl bg-stone-100 hover:bg-stone-200 text-stone-800 font-bold text-xs flex items-center justify-center gap-2 transition-colors border border-stone-200"
            >
              <Printer className="w-4 h-4" />
              Print Receipt / Waybill
            </button>
          </div>

          <button
            onClick={onClose}
            className="w-full py-3.5 bg-stone-900 hover:bg-boutique-700 text-white rounded-2xl font-bold text-sm tracking-wide shadow-lg transition-all"
          >
            Continue Shopping Victory Boutique
          </button>
        </div>
      </div>
    </div>
  );
}
