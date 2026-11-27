import React, { useState } from 'react';
import { X, Search, Package, PhoneCall, MapPin, CheckCircle2, Clock, Truck } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function TrackOrderModal({ isOpen, onClose, orders = [] }) {
  if (!isOpen) return null;

  const [query, setQuery] = useState('');
  const [searched, setSearched] = useState(false);
  const [matchedOrders, setMatchedOrders] = useState([]);

  const handleTrack = (e) => {
    e.preventDefault();
    const raw = query.trim().toLowerCase();
    const cleanDigits = raw.replace(/[^0-9]/g, '').slice(-10);
    if (!raw) return;

    const results = orders.filter((o) => {
      const idMatch = (o.id || '').toLowerCase() === raw || (o.id || '').toLowerCase().includes(raw);
      const phoneDigits = String(o.customer?.primaryPhone || '').replace(/[^0-9]/g, '').slice(-10);
      const phoneMatch = cleanDigits.length >= 8 && phoneDigits === cleanDigits;
      return idMatch || phoneMatch;
    });

    setMatchedOrders(results);
    setSearched(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] overflow-y-auto animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative bg-white w-full max-w-lg rounded-xl shadow-2xl border border-stone-200 my-auto overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 p-1.5 text-stone-400 hover:text-stone-900 rounded-md hover:bg-stone-100"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="px-6 pt-7 pb-5 border-b border-stone-200">
          <p className="text-[11px] uppercase tracking-[0.2em] text-stone-500 font-semibold">
            Victory Boutique
          </p>
          <h2 className="font-serif text-2xl font-semibold text-stone-950 mt-1">
            Track your order
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            Enter your Order ID (e.g. VB-892144) or the phone number you used at checkout.
          </p>

          <form onSubmit={handleTrack} className="mt-4 flex gap-2">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2.5" />
              <input
                type="text"
                placeholder="Order ID or Phone Number"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                className="w-full text-sm pl-9 pr-3 py-2 rounded-md border border-stone-300 bg-white text-stone-900 focus:outline-none focus:border-stone-900"
                required
              />
            </div>
            <button
              type="submit"
              className="px-4 py-2 bg-stone-950 hover:bg-stone-800 text-white rounded-md text-xs font-semibold uppercase tracking-wider transition-colors"
            >
              Track
            </button>
          </form>
        </div>

        <div className="p-6 max-h-[60vh] overflow-y-auto space-y-4">
          {!searched ? (
            <div className="text-center py-6 text-xs text-stone-400">
              <Package className="w-8 h-8 mx-auto text-stone-300 mb-2" />
              Live delivery updates will appear here once you search.
            </div>
          ) : matchedOrders.length === 0 ? (
            <div className="text-center py-8 bg-stone-50 rounded-lg border border-stone-200 px-4">
              <p className="text-sm font-semibold text-stone-800">No matching order found</p>
              <p className="text-xs text-stone-500 mt-1">
                Double-check your Order ID (e.g. VB-123456) or phone number and try again.
              </p>
            </div>
          ) : (
            matchedOrders.map((order) => (
              <div
                key={order.id}
                className="rounded-lg border border-stone-200 bg-white p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-2.5">
                  <div>
                    <span className="font-mono font-bold text-sm text-stone-950">#{order.id}</span>
                    <span className="text-[11px] text-stone-400 ml-2">
                      {new Date(order.date).toLocaleDateString()}
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-stone-100 text-stone-800 border border-stone-200">
                    {order.deliveryStatus}
                  </span>
                </div>

                {/* Live 4-step progress */}
                <div className="grid grid-cols-4 gap-1.5 text-center text-[10px]">
                  <div
                    className={`p-1.5 rounded border font-semibold ${
                      order.deliveryStatus === 'Payment Verification Pending'
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    }`}
                  >
                    1. {order.deliveryStatus === 'Payment Verification Pending' ? 'Verifying' : 'Verified'}
                  </div>
                  <div
                    className={`p-1.5 rounded border font-semibold ${
                      order.deliveryStatus === 'Processing & Packing'
                        ? 'bg-amber-50 border-amber-300 text-amber-900'
                        : ['Dispatched to Rider', 'Delivered'].includes(order.deliveryStatus)
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-stone-50 border-stone-200 text-stone-400'
                    }`}
                  >
                    2. Packing
                  </div>
                  <div
                    className={`p-1.5 rounded border font-semibold ${
                      order.deliveryStatus === 'Dispatched to Rider'
                        ? 'bg-sky-50 border-sky-300 text-sky-900'
                        : order.deliveryStatus === 'Delivered'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : 'bg-stone-50 border-stone-200 text-stone-400'
                    }`}
                  >
                    3. Rider
                  </div>
                  <div
                    className={`p-1.5 rounded border font-semibold ${
                      order.deliveryStatus === 'Delivered'
                        ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                        : 'bg-stone-50 border-stone-200 text-stone-400'
                    }`}
                  >
                    4. Delivered
                  </div>
                </div>

                <div className="text-xs text-stone-600 bg-stone-50 p-3 rounded-md border border-stone-200 space-y-1">
                  <p className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                    <span>
                      {order.customer?.streetAddress}, {order.customer?.city}, {order.customer?.state}
                    </span>
                  </p>
                  <p className="flex items-center gap-1.5">
                    <PhoneCall className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    <span>Rider contact number: <strong>{order.customer?.primaryPhone}</strong></span>
                  </p>
                </div>

                <div className="flex items-center justify-between text-xs pt-1">
                  <span className="text-stone-500">
                    {(order.items || []).reduce((s, i) => s + Number(i.quantity || 1), 0)} item(s)
                  </span>
                  <span className="font-bold text-stone-950">
                    {formatCurrency(order.pricing?.grandTotal || 0)}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
