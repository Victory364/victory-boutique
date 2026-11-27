import React from 'react';
import { Star, ShoppingBag, Eye, Heart } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';

export default function ProductCard({
  product,
  onSelectProduct,
  onQuickAdd,
  isWishlisted = false,
  onToggleWishlist
}) {
  const discountPercent = Math.round(
    ((product.originalPrice - product.price) / product.originalPrice) * 100
  );

  return (
    <div className="group relative bg-white rounded-2xl overflow-hidden border border-stone-100 hover:border-boutique-300 shadow-sm hover:shadow-xl transition-all duration-300 flex flex-col">
      {/* Product Image Box */}
      <div className="relative aspect-[4/5] overflow-hidden bg-stone-100 cursor-pointer" onClick={() => onSelectProduct(product)}>
        <img
          src={product.image}
          alt={product.name}
          className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500 ease-out"
          loading="lazy"
        />

        {/* Tag badge */}
        {product.tag && (
          <span className="absolute top-3 left-3 bg-stone-900/90 backdrop-blur-sm text-amber-300 text-[10px] font-bold tracking-wider uppercase px-2.5 py-1 rounded-full shadow-sm">
            {product.tag}
          </span>
        )}

        {/* Top-Right Wishlist & Discount */}
        <div className="absolute top-3 right-3 flex flex-col items-end gap-1.5 z-10">
          {onToggleWishlist && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(product);
              }}
              aria-label={isWishlisted ? 'Remove from saved items' : 'Save item'}
              className="w-8 h-8 rounded-full bg-white/90 hover:bg-white shadow-sm flex items-center justify-center transition-transform active:scale-90"
            >
              <Heart
                className={`w-4 h-4 transition-colors ${
                  isWishlisted ? 'fill-rose-600 text-rose-600' : 'text-stone-600 hover:text-rose-600'
                }`}
              />
            </button>
          )}
          {discountPercent > 0 && (
            <span className="bg-rose-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-sm">
              -{discountPercent}%
            </span>
          )}
        </div>

        {/* Quick View Overlay Button */}
        <div className="absolute inset-0 bg-stone-950/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center p-4">
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSelectProduct(product);
            }}
            className="bg-white text-stone-900 px-4 py-2 rounded-full text-xs font-bold tracking-wide shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-all flex items-center gap-1.5 hover:bg-stone-900 hover:text-white"
          >
            <Eye className="w-3.5 h-3.5" />
            View Details
          </button>
        </div>
      </div>

      {/* Product Info */}
      <div className="p-4 flex-1 flex flex-col justify-between">
        <div>
          {/* Category & Real Rating (only shown once real customer reviews exist) */}
          <div className="flex items-center justify-between text-xs text-stone-500 mb-1">
            <span className="uppercase tracking-wider font-semibold text-[10px] text-boutique-600">
              {product.category}
            </span>
            {Number(product.reviewsCount || 0) > 0 && Number(product.rating || 0) > 0 && (
              <div className="flex items-center gap-1 text-amber-500 font-semibold">
                <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                <span>{Number(product.rating).toFixed(1)}</span>
                <span className="text-stone-400 text-[10px]">({product.reviewsCount})</span>
              </div>
            )}
          </div>

          {/* Product Title */}
          <h3 
            onClick={() => onSelectProduct(product)}
            className="font-serif text-sm sm:text-base font-bold text-stone-900 group-hover:text-boutique-700 transition-colors line-clamp-1 cursor-pointer"
          >
            {product.name}
          </h3>

          {/* Short description */}
          <p className="text-stone-500 text-xs line-clamp-2 mt-1 leading-relaxed">
            {product.description}
          </p>
        </div>

        {/* Price & Quick Add Button */}
        <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
          <div>
            <div className="font-extrabold text-stone-950 text-base sm:text-lg">
              {formatCurrency(product.price)}
            </div>
            {product.originalPrice > product.price && (
              <span className="text-stone-400 line-through text-xs">
                {formatCurrency(product.originalPrice)}
              </span>
            )}
          </div>

          <button
            onClick={() => onQuickAdd(product)}
            className="bg-stone-100 hover:bg-boutique-600 hover:text-white text-stone-900 p-2.5 rounded-full transition-all duration-200 active:scale-95 shadow-sm"
            title="Quick Add to Bag"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
