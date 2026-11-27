import React from 'react';
import { X, Heart, ShoppingBag, Trash2 } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function WishlistDrawer({
  isOpen,
  onClose,
  items = [],
  onRemoveItem,
  onSelectProduct,
  onQuickAdd
}) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-hidden bg-stone-950/60 backdrop-blur-sm animate-fadeIn">
      <div className="absolute inset-0" onClick={onClose} />

      <div className="absolute inset-y-0 right-0 max-w-full flex pl-10">
        <div className="w-screen max-w-md bg-white shadow-2xl flex flex-col justify-between">
          <div className="p-5 border-b border-stone-200 flex items-center justify-between bg-stone-50">
            <div className="flex items-center gap-2">
              <Heart className="w-5 h-5 text-rose-600 fill-rose-600" />
              <h2 className="font-serif text-lg font-bold text-stone-900">
                Saved Items ({items.length})
              </h2>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-full hover:bg-stone-200 text-stone-500 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 divide-y divide-stone-100">
            {items.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-6 text-stone-500">
                <div className="w-16 h-16 rounded-full bg-stone-100 flex items-center justify-center text-stone-400 mb-4">
                  <Heart className="w-7 h-7" />
                </div>
                <p className="font-serif text-lg font-semibold text-stone-800">No saved items yet</p>
                <p className="text-xs text-stone-400 mt-1 max-w-xs">
                  Tap the heart icon on any dress, shoe, or bag to save it here for later.
                </p>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-6 px-6 py-2.5 rounded-full bg-stone-900 text-white text-xs font-bold hover:bg-boutique-700 transition-colors"
                >
                  Explore Boutique
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div key={item.id} className="py-4 flex gap-4">
                  <img
                    src={item.image}
                    alt={item.name}
                    onClick={() => {
                      onClose();
                      onSelectProduct(item);
                    }}
                    className="w-20 h-24 object-cover rounded-xl bg-stone-100 shrink-0 border border-stone-200 cursor-pointer"
                  />
                  <div className="flex-1 flex flex-col justify-between min-w-0">
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h4
                          onClick={() => {
                            onClose();
                            onSelectProduct(item);
                          }}
                          className="font-serif text-sm font-bold text-stone-900 line-clamp-1 cursor-pointer hover:text-boutique-700"
                        >
                          {item.name}
                        </h4>
                        <button
                          type="button"
                          onClick={() => onRemoveItem(item.id)}
                          className="text-stone-400 hover:text-rose-600 p-1"
                          title="Remove from saved"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                      <span className="text-[11px] uppercase tracking-wider text-stone-400 font-semibold">
                        {item.category}
                      </span>
                    </div>

                    <div className="flex items-center justify-between mt-3">
                      <span className="font-extrabold text-stone-900 text-sm">
                        {formatCurrency(item.price)}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          onQuickAdd(item);
                        }}
                        className="px-3 py-1.5 rounded-full bg-stone-900 hover:bg-boutique-700 text-white text-[11px] font-semibold flex items-center gap-1.5 transition-colors"
                      >
                        <ShoppingBag className="w-3.5 h-3.5" />
                        Add to Bag
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
