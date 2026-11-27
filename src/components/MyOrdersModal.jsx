import React from 'react';
import { X, Package, PhoneCall, MapPin, CheckCircle2, Clock, Truck, MessageCircle } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function MyOrdersModal({ isOpen, onClose, orders, user }) {
  if (!isOpen) return null;

  // Filter orders belonging to this user
  const userOrders = orders.filter(
    (o) => o.userId === user?.id || o.customer?.email?.toLowerCase() === user?.email?.toLowerCase()
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div 
        className="relative bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-stone-100 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-stone-900 text-white p-5 sm:p-6 flex items-center justify-between">
          <div>
            <span className="text-amber-400 font-bold text-xs uppercase tracking-widest block">
              Customer Account
            </span>
            <h2 className="font-serif text-xl sm:text-2xl font-bold mt-0.5">
              My Orders & Live Deliveries
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-stone-800 text-stone-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Orders list */}
        <div className="p-5 sm:p-6 max-h-[75vh] overflow-y-auto space-y-4">
          {userOrders.length === 0 ? (
            <div className="text-center py-12 text-stone-500 bg-stone-50 rounded-2xl border border-stone-200">
              <Package className="w-12 h-12 mx-auto text-stone-400 mb-2" />
              <p className="font-serif font-bold text-stone-800 text-lg">No Orders Yet</p>
              <p className="text-xs text-stone-500 mt-1 max-w-sm mx-auto">
                Any clothes, shoes, or bags you purchase online will appear here with live dispatch updates and your delivery phone confirmation.
              </p>
            </div>
          ) : (
            userOrders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl border border-stone-200 p-4 sm:p-5 shadow-sm space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-extrabold text-sm text-boutique-900 bg-boutique-50 px-2.5 py-0.5 rounded-lg border border-boutique-200">
                      #{order.id}
                    </span>
                    <span className="text-xs text-stone-400">
                      {new Date(order.date).toLocaleDateString()}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className={`text-xs font-bold px-3 py-1 rounded-full border flex items-center gap-1.5 ${
                      order.deliveryStatus === 'Payment Verification Pending'
                        ? 'bg-amber-50 text-amber-900 border-amber-300'
                        : order.deliveryStatus === 'On Hold / Payment Issue'
                        ? 'bg-rose-50 text-rose-800 border-rose-200'
                        : order.deliveryStatus === 'Dispatched to Rider'
                        ? 'bg-blue-50 text-blue-900 border-blue-200'
                        : order.deliveryStatus === 'Delivered'
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300'
                        : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                    }`}>
                      {order.deliveryStatus === 'Payment Verification Pending' && (
                        <>
                          <Clock className="w-3.5 h-3.5 text-amber-600 animate-spin" />
                          Verifying Bank Transfer Alert
                        </>
                      )}
                      {order.deliveryStatus === 'Processing & Packing' && (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Payment Confirmed • Packing Order
                        </>
                      )}
                      {order.deliveryStatus === 'Dispatched to Rider' && (
                        <>
                          <Truck className="w-3.5 h-3.5 text-blue-600" />
                          Dispatched to Rider
                        </>
                      )}
                      {order.deliveryStatus === 'Delivered' && (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Delivered Successfully
                        </>
                      )}
                      {order.deliveryStatus === 'On Hold / Payment Issue' && (
                        <>
                          <Clock className="w-3.5 h-3.5 text-rose-600" />
                          Payment On Hold • Receipt Required
                        </>
                      )}
                      {!['Payment Verification Pending', 'Processing & Packing', 'Dispatched to Rider', 'Delivered', 'On Hold / Payment Issue'].includes(order.deliveryStatus) && (
                        <>
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          {order.deliveryStatus || 'Processing'}
                        </>
                      )}
                    </span>
                  </div>
                </div>

                {/* Visual Delivery Stepper */}
                <div className="bg-stone-50 p-3 rounded-xl border border-stone-200">
                  <div className="grid grid-cols-4 gap-1.5 text-center text-[10px]">
                    <div className={`p-1.5 rounded-lg border font-bold ${
                      order.deliveryStatus === 'Payment Verification Pending'
                        ? 'bg-amber-100 border-amber-300 text-amber-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full mx-auto mb-1 ${
                        order.deliveryStatus === 'Payment Verification Pending' ? 'bg-amber-600 animate-ping' : 'bg-emerald-600'
                      }`}></div>
                      1. {order.deliveryStatus === 'Payment Verification Pending' ? 'Verifying' : 'Paid'}
                    </div>

                    <div className={`p-1.5 rounded-lg border font-bold ${
                      order.deliveryStatus === 'Processing & Packing'
                        ? 'bg-amber-100 border-amber-300 text-amber-900'
                        : ['Dispatched to Rider', 'Delivered'].includes(order.deliveryStatus)
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-white border-stone-200 text-stone-400'
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full mx-auto mb-1 ${
                        order.deliveryStatus === 'Processing & Packing' ? 'bg-amber-600 animate-ping' : ['Dispatched to Rider', 'Delivered'].includes(order.deliveryStatus) ? 'bg-emerald-600' : 'bg-stone-300'
                      }`}></div>
                      2. Packing
                    </div>

                    <div className={`p-1.5 rounded-lg border font-bold ${
                      order.deliveryStatus === 'Dispatched to Rider'
                        ? 'bg-blue-100 border-blue-300 text-blue-900'
                        : order.deliveryStatus === 'Delivered'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-white border-stone-200 text-stone-400'
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full mx-auto mb-1 ${
                        order.deliveryStatus === 'Dispatched to Rider' ? 'bg-blue-600 animate-ping' : order.deliveryStatus === 'Delivered' ? 'bg-emerald-600' : 'bg-stone-300'
                      }`}></div>
                      3. Rider
                    </div>

                    <div className={`p-1.5 rounded-lg border font-bold ${
                      order.deliveryStatus === 'Delivered'
                        ? 'bg-emerald-100 border-emerald-300 text-emerald-900'
                        : 'bg-white border-stone-200 text-stone-400'
                    }`}>
                      <div className={`w-1.5 h-1.5 rounded-full mx-auto mb-1 ${
                        order.deliveryStatus === 'Delivered' ? 'bg-emerald-600' : 'bg-stone-300'
                      }`}></div>
                      4. Delivered
                    </div>
                  </div>
                </div>

                {/* Destination & Phone */}
                <div className="bg-stone-50 p-3 rounded-xl border border-stone-200 text-xs space-y-1.5">
                  <div className="flex items-center gap-2 text-stone-800">
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Driver calling on arrival: <strong>{order.customer.primaryPhone}</strong></span>
                  </div>
                  <div className="flex items-start gap-2 text-stone-700">
                    <MapPin className="w-3.5 h-3.5 text-boutique-600 shrink-0 mt-0.5" />
                    <span>
                      {order.customer.streetAddress}, {order.customer.city}, {order.customer.state}
                    </span>
                  </div>
                  <div className="bg-amber-50 p-2 rounded-lg border border-amber-200 text-[11px] text-amber-950 font-medium">
                    Landmark Guide: {order.customer.landmark}
                  </div>
                </div>

                {/* Items preview */}
                <div className="divide-y divide-stone-100 text-xs">
                  {order.items.map((it, idx) => (
                    <div key={idx} className="py-1.5 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <img src={it.image} alt={it.name} className="w-8 h-8 object-cover rounded" />
                        <div>
                          <span className="font-semibold text-stone-900 line-clamp-1">{it.name}</span>
                          <span className="text-stone-500 text-[11px]">
                            Qty: {it.quantity} • {it.selectedSize} • {it.selectedColor}
                          </span>
                        </div>
                      </div>
                      <span className="font-bold text-stone-900">
                        {formatCurrency(it.price * it.quantity)}
                      </span>
                    </div>
                  ))}
                </div>

                {/* Total */}
                <div className="border-t border-stone-100 pt-2 flex justify-between items-center text-xs">
                  <span className="text-stone-500">
                    Payment: <strong className="text-emerald-700">{order.payment?.method}</strong>
                  </span>
                  <div className="text-right">
                    <span className="text-stone-400 text-[11px] mr-1">Paid:</span>
                    <span className="font-extrabold text-stone-950 text-sm">
                      {formatCurrency(order.pricing?.grandTotal)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
