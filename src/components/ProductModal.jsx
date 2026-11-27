import React, { useState, useEffect } from 'react';
import { X, Star, ShoppingBag, Truck, ShieldCheck, PhoneCall, Check, Ruler } from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import { API_BASE } from '../utils/api';

export default function ProductModal({ product, onClose, onAddToCart }) {
  if (!product) return null;

  const [selectedSize, setSelectedSize] = useState(product.sizes?.[0] || 'Standard');
  const [selectedColor, setSelectedColor] = useState(product.colors?.[0] || 'Default');
  const [quantity, setQuantity] = useState(1);
  const [addedAnimation, setAddedAnimation] = useState(false);
  const [showSizeGuide, setShowSizeGuide] = useState(false);

  // Customer Reviews State
  const [reviews, setReviews] = useState([]);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    if (!product?.id) return;
    fetch(`${API_BASE}/reviews?productId=${encodeURIComponent(product.id)}`)
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data)) setReviews(data);
      })
      .catch(() => {});
  }, [product?.id]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!reviewAuthor.trim() || !reviewComment.trim()) return;
    setSubmittingReview(true);
    try {
      const res = await fetch(`${API_BASE}/reviews`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          authorName: reviewAuthor.trim(),
          rating: reviewRating,
          comment: reviewComment.trim()
        })
      });
      const created = await res.json();
      if (res.ok && created.id) {
        setReviews((prev) => [created, ...prev]);
        setReviewAuthor('');
        setReviewComment('');
        setReviewRating(5);
        setShowReviewForm(false);
      }
    } catch (err) {}
    setSubmittingReview(false);
  };

  const handleAdd = () => {
    onAddToCart({
      ...product,
      selectedSize,
      selectedColor,
      quantity
    });
    setAddedAnimation(true);
    setTimeout(() => {
      setAddedAnimation(false);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-stone-950/60 backdrop-blur-sm animate-fadeIn">
      <div 
        className="relative bg-white rounded-3xl max-w-3xl w-full overflow-hidden shadow-2xl border border-stone-100 max-h-[92vh] flex flex-col md:flex-row"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          onClick={onClose}
          className="absolute top-4 right-4 z-10 p-2 rounded-full bg-white/80 hover:bg-stone-900 hover:text-white text-stone-700 backdrop-blur-sm transition-all shadow-md"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Image Section */}
        <div className="md:w-1/2 relative bg-stone-100 aspect-square md:aspect-auto">
          <img
            src={product.image}
            alt={product.name}
            className="w-full h-full object-cover object-center"
          />
          {product.tag && (
            <span className="absolute top-4 left-4 bg-stone-900 text-amber-300 text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              {product.tag}
            </span>
          )}
        </div>

        {/* Details Section */}
        <div className="md:w-1/2 p-6 md:p-8 overflow-y-auto flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold uppercase text-boutique-600 tracking-wider">
              <span>{product.category}</span>
              <span>•</span>
              <span className="text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full">In Stock ({product.stock} units)</span>
            </div>

            <h2 className="font-serif text-2xl font-bold text-stone-900 mt-2">
              {product.name}
            </h2>

            {/* Real Rating (only displayed when real customer reviews exist) */}
            {reviews.length > 0 && (() => {
              const avgRating = (
                reviews.reduce((sum, r) => sum + Number(r.rating || 0), 0) / reviews.length
              ).toFixed(1);
              return (
                <div className="flex items-center gap-2 mt-2">
                  <div className="flex items-center text-amber-500">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= Math.round(Number(avgRating))
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-stone-300'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs font-bold text-stone-700">{avgRating}</span>
                  <span className="text-xs text-stone-400">
                    ({reviews.length} customer {reviews.length === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              );
            })()}

            {/* Price */}
            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-extrabold text-stone-950 font-sans">
                {formatCurrency(product.price)}
              </span>
              {product.originalPrice > product.price && (
                <span className="text-stone-400 line-through text-sm">
                  {formatCurrency(product.originalPrice)}
                </span>
              )}
            </div>

            <p className="text-stone-600 text-xs sm:text-sm mt-3 leading-relaxed">
              {product.description}
            </p>

            {/* Color selection */}
            {product.colors && product.colors.length > 0 && (
              <div className="mt-5">
                <label className="block text-xs font-bold text-stone-800 uppercase tracking-wider mb-2">
                  Select Color: <span className="font-normal text-boutique-700">{selectedColor}</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  {product.colors.map((color) => (
                    <button
                      key={color}
                      onClick={() => setSelectedColor(color)}
                      className={`text-xs px-3 py-1.5 rounded-full border transition-all ${
                        selectedColor === color
                          ? 'border-stone-900 bg-stone-900 text-white font-semibold'
                          : 'border-stone-200 text-stone-700 hover:border-stone-400 bg-white'
                      }`}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Size selection + Size Guide */}
            {product.sizes && product.sizes.length > 0 && (
              <div className="mt-4">
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-bold text-stone-800 uppercase tracking-wider">
                    Select Size: <span className="font-normal text-boutique-700">{selectedSize}</span>
                  </label>
                  {product.category !== 'bags' && (
                    <button
                      type="button"
                      onClick={() => setShowSizeGuide(!showSizeGuide)}
                      className="text-[11px] font-semibold text-stone-600 hover:text-stone-950 underline underline-offset-2 flex items-center gap-1"
                    >
                      <Ruler className="w-3.5 h-3.5" />
                      {showSizeGuide ? 'Hide Size Guide' : 'Size Guide'}
                    </button>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {product.sizes.map((size) => (
                    <button
                      key={size}
                      onClick={() => setSelectedSize(size)}
                      className={`text-xs px-3.5 py-1.5 rounded-lg border font-semibold transition-all ${
                        selectedSize === size
                          ? 'border-boutique-600 bg-boutique-50 text-boutique-900 ring-2 ring-boutique-500/20'
                          : 'border-stone-200 text-stone-700 hover:border-stone-400 bg-white'
                      }`}
                    >
                      {size}
                    </button>
                  ))}
                </div>

                {/* Inline Size Guide Table */}
                {showSizeGuide && (
                  <div className="mt-3 p-3 rounded-xl bg-stone-50 border border-stone-200 text-[11px]">
                    <p className="font-bold text-stone-800 mb-2">
                      {product.category === 'shoes' ? 'Footwear Size Conversion' : 'Boutique Apparel Size Chart'}
                    </p>
                    {product.category === 'shoes' ? (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-stone-200 text-stone-500">
                            <th className="py-1">EU / NG</th>
                            <th className="py-1">UK</th>
                            <th className="py-1">US</th>
                            <th className="py-1">Foot (cm)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 text-stone-700">
                          <tr><td className="py-1 font-semibold">38</td><td>5</td><td>7.5</td><td>24.0</td></tr>
                          <tr><td className="py-1 font-semibold">39</td><td>6</td><td>8.5</td><td>24.7</td></tr>
                          <tr><td className="py-1 font-semibold">40</td><td>6.5</td><td>9</td><td>25.3</td></tr>
                          <tr><td className="py-1 font-semibold">41</td><td>7.5</td><td>10</td><td>26.0</td></tr>
                          <tr><td className="py-1 font-semibold">42</td><td>8</td><td>10.5</td><td>26.7</td></tr>
                        </tbody>
                      </table>
                    ) : (
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className="border-b border-stone-200 text-stone-500">
                            <th className="py-1">Size</th>
                            <th className="py-1">UK / NG</th>
                            <th className="py-1">Bust (in)</th>
                            <th className="py-1">Waist (in)</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-stone-100 text-stone-700">
                          <tr><td className="py-1 font-semibold">S</td><td>8 – 10</td><td>33 – 35</td><td>26 – 28</td></tr>
                          <tr><td className="py-1 font-semibold">M</td><td>10 – 12</td><td>35 – 37</td><td>28 – 30</td></tr>
                          <tr><td className="py-1 font-semibold">L</td><td>12 – 14</td><td>38 – 40</td><td>31 – 33</td></tr>
                          <tr><td className="py-1 font-semibold">XL</td><td>16 – 18</td><td>41 – 44</td><td>34 – 37</td></tr>
                        </tbody>
                      </table>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Quantity */}
            <div className="mt-4 flex items-center gap-3">
              <span className="text-xs font-bold text-stone-800 uppercase tracking-wider">Quantity:</span>
              <div className="flex items-center border border-stone-200 rounded-lg">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-1 text-stone-600 hover:bg-stone-100 text-sm font-bold"
                >
                  -
                </button>
                <span className="px-3 py-1 text-xs font-bold text-stone-900">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  className="px-3 py-1 text-stone-600 hover:bg-stone-100 text-sm font-bold"
                >
                  +
                </button>
              </div>
            </div>

            {/* Pre-payment and Delivery Assurance Box */}
            <div className="mt-5 p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 text-xs text-amber-950 space-y-1.5">
              <div className="flex items-center gap-2 font-bold text-amber-900">
                <ShieldCheck className="w-4 h-4 text-amber-600 shrink-0" />
                <span>Upfront Pre-payment Required Before Dispatch</span>
              </div>
              <div className="flex items-center gap-2 text-stone-600">
                <PhoneCall className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>Provide phone & exact location at checkout; rider calls on arrival.</span>
              </div>
            </div>
          </div>

            {/* Add to Cart CTA */}
          <div className="mt-6 pt-4 border-t border-stone-100 space-y-5">
            <button
              onClick={handleAdd}
              className={`w-full py-3.5 px-6 rounded-2xl font-bold text-sm tracking-wide flex items-center justify-center gap-2 transition-all shadow-lg ${
                addedAnimation
                  ? 'bg-emerald-600 text-white'
                  : 'bg-stone-900 hover:bg-boutique-700 text-white hover:shadow-xl'
              }`}
            >
              {addedAnimation ? (
                <>
                  <Check className="w-5 h-5 animate-scale" />
                  Added to Your Bag!
                </>
              ) : (
                <>
                  <ShoppingBag className="w-5 h-5" />
                  Add to Shopping Bag • {formatCurrency(product.price * quantity)}
                </>
              )}
            </button>

            {/* Customer Reviews Section */}
            <div className="pt-4 border-t border-stone-200 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-stone-800">
                  Customer Reviews ({reviews.length})
                </h4>
                <button
                  type="button"
                  onClick={() => setShowReviewForm(!showReviewForm)}
                  className="text-xs font-semibold text-stone-700 hover:text-stone-950 underline underline-offset-2"
                >
                  {showReviewForm ? 'Cancel' : 'Write a review'}
                </button>
              </div>

              {showReviewForm && (
                <form onSubmit={handleReviewSubmit} className="bg-stone-50 p-3 rounded-xl border border-stone-200 space-y-2.5">
                  <div className="flex items-center gap-1">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        className="p-0.5"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-stone-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                  <input
                    type="text"
                    placeholder="Your name"
                    value={reviewAuthor}
                    onChange={(e) => setReviewAuthor(e.target.value)}
                    className="w-full text-xs px-3 py-2 rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-stone-900"
                    required
                  />
                  <textarea
                    rows="2"
                    placeholder="Share your thoughts on quality, fit, and delivery..."
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full text-xs p-2.5 rounded-lg border border-stone-300 bg-white focus:outline-none focus:border-stone-900"
                    required
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="px-4 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-lg text-xs font-semibold"
                  >
                    {submittingReview ? 'Posting...' : 'Submit Review'}
                  </button>
                </form>
              )}

              {reviews.length === 0 ? (
                <p className="text-xs text-stone-400">No reviews yet. Be the first to review this item.</p>
              ) : (
                <div className="space-y-2.5 max-h-40 overflow-y-auto pr-1">
                  {reviews.map((rev) => (
                    <div key={rev.id} className="bg-stone-50 p-2.5 rounded-lg border border-stone-100 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-stone-900">{rev.authorName}</span>
                        <div className="flex items-center gap-0.5">
                          {[...Array(rev.rating)].map((_, i) => (
                            <Star key={i} className="w-3 h-3 fill-amber-400 text-amber-400" />
                          ))}
                        </div>
                      </div>
                      <p className="text-stone-600 mt-1 leading-relaxed">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
