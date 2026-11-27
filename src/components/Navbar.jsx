import React, { useState } from 'react';
import { 
  ShoppingBag, Search, ShieldCheck, PhoneCall, 
  LayoutDashboard, Heart, User, LogOut, Package, ChevronDown 
} from 'lucide-react';
import { formatCurrency } from '../utils/formatters';
import VictoryLogo from './VictoryLogo';

export default function Navbar({
  cartCount,
  onOpenCart,
  wishlistCount = 0,
  onOpenWishlist,
  onOpenTrackOrder,
  announcementText,
  activeCategory,
  onSelectCategory,
  searchTerm,
  setSearchTerm,
  user,
  onOpenAuth,
  onOpenMyOrders,
  onLogout
}) {
  const [userMenuOpen, setUserMenuOpen] = useState(false);

  const categories = [
    { id: 'all', label: 'All Collections' },
    { id: 'clothes', label: 'Clothes & Gowns' },
    { id: 'shoes', label: 'Luxury Shoes' },
    { id: 'bags', label: 'Designer Bags' },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200 transition-all shadow-sm">
      {/* Top Pre-payment & Dispatch Announcement Bar */}
      <div className="bg-gradient-to-r from-stone-900 via-boutique-900 to-stone-900 text-amber-200 text-xs py-2 px-4 text-center font-medium tracking-wide flex items-center justify-center gap-2">
        <ShieldCheck className="w-4 h-4 text-amber-400 shrink-0" />
        <span>
          {announcementText ||
            '100% PRE-PAID SECURE STORE: Online payment required before dispatch. Our riders will call you on arrival at your location!'}
        </span>
      </div>

      <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16 sm:h-20 gap-2 sm:gap-4">
          {/* Brand Logo */}
          <div 
            onClick={() => onSelectCategory('all')} 
            className="cursor-pointer flex items-center gap-2 sm:gap-3.5 group shrink-0"
          >
            <VictoryLogo size="sm" className="sm:hidden group-hover:scale-105 transition-transform" />
            <VictoryLogo size="md" className="hidden sm:block group-hover:scale-105 transition-transform" />
            <div className="whitespace-nowrap">
              <span className="font-serif text-lg sm:text-3xl font-extrabold tracking-tight text-stone-900 group-hover:text-boutique-700 transition-colors block leading-none">
                VICTORY
              </span>
              <span className="block text-[8px] sm:text-[10px] uppercase tracking-[0.18em] sm:tracking-[0.25em] text-boutique-600 font-bold mt-0.5">
                Luxury Boutique
              </span>
            </div>
          </div>

          {/* Search bar */}
          <div className="hidden md:flex flex-1 max-w-md mx-4">
            <div className="relative w-full">
              <input
                type="text"
                placeholder="Search elegant dresses, heels, leather bags..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full bg-stone-100/80 border border-stone-200 rounded-full py-2.5 pl-11 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-boutique-500/50 focus:bg-white transition-all text-stone-800 placeholder-stone-400"
              />
              <Search className="w-4 h-4 text-stone-400 absolute left-4 top-3.5" />
            </div>
          </div>

          {/* Right Action Icons */}
          <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
            {/* User Account / Auth Dropdown */}
            {user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-stone-100 hover:bg-stone-200 text-stone-900 border border-stone-200 transition-colors"
                >
                  <div className="w-5 h-5 rounded-full bg-boutique-700 text-white flex items-center justify-center text-[10px]">
                    {user.name[0]}
                  </div>
                  <span className="max-w-[80px] sm:max-w-none truncate">{user.name.split(' ')[0]}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-500" />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-white rounded-2xl shadow-xl border border-stone-100 py-2 z-50 animate-fadeIn text-xs">
                    <div className="px-3 py-2 border-b border-stone-100">
                      <p className="font-bold text-stone-900 truncate">{user.name}</p>
                      <p className="text-[11px] text-stone-400 truncate">{user.email}</p>
                      <span className="inline-block mt-1 uppercase text-[9px] px-1.5 py-0.2 rounded font-bold bg-amber-50 text-amber-800 border border-amber-200">
                        {user.role === 'admin' ? 'Store Manager' : 'Verified Buyer'}
                      </span>
                    </div>

                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onOpenMyOrders();
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-stone-50 flex items-center gap-2 text-stone-700 font-semibold"
                    >
                      <Package className="w-4 h-4 text-boutique-600" />
                      <span>My Orders & Delivery</span>
                    </button>

                    <button
                      onClick={() => {
                        setUserMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full px-3 py-2 text-left hover:bg-rose-50 flex items-center gap-2 text-rose-600 font-semibold border-t border-stone-100 mt-1"
                    >
                      <LogOut className="w-4 h-4" />
                      <span>Sign Out</span>
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <button
                onClick={onOpenAuth}
                className="flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 rounded-full text-xs font-bold text-stone-800 bg-stone-100 hover:bg-boutique-100 hover:text-boutique-900 border border-stone-200 transition-all shadow-sm active:scale-95 whitespace-nowrap shrink-0"
              >
                <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-boutique-600 shrink-0" />
                <span className="sm:hidden">Sign In</span>
                <span className="hidden sm:inline">Sign In / Register</span>
              </button>
            )}

            {/* Public Track Order Button */}
            {onOpenTrackOrder && (
              <button
                type="button"
                onClick={onOpenTrackOrder}
                className="hidden sm:flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-semibold text-stone-700 hover:bg-stone-100 border border-stone-200 transition-colors"
                title="Track an order by Order ID or Phone"
              >
                <Package className="w-3.5 h-3.5 text-boutique-600" />
                <span>Track Order</span>
              </button>
            )}

            {/* Saved Wishlist Button */}
            {onOpenWishlist && (
              <button
                type="button"
                onClick={onOpenWishlist}
                className="relative p-2.5 rounded-full bg-stone-100 hover:bg-rose-50 text-stone-700 hover:text-rose-600 border border-stone-200 transition-all flex items-center justify-center"
                aria-label="Saved Items"
                title="Saved Items"
              >
                <Heart className={`w-4 h-4 ${wishlistCount > 0 ? 'fill-rose-600 text-rose-600' : ''}`} />
                {wishlistCount > 0 && (
                  <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center">
                    {wishlistCount}
                  </span>
                )}
              </button>
            )}

            {/* Shopping Bag Button */}
            <button
              onClick={onOpenCart}
              className="relative p-2.5 rounded-full bg-stone-900 hover:bg-boutique-800 text-white shadow-md hover:shadow-lg transition-all flex items-center justify-center"
              aria-label="View Shopping Bag"
            >
              <ShoppingBag className="w-5 h-5" />
              {cartCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 bg-boutique-500 text-white text-[11px] font-bold w-5 h-5 rounded-full flex items-center justify-center border-2 border-white animate-bounce">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>

        {/* Mobile Search Input */}
        <div className="md:hidden pb-3">
          <div className="relative w-full">
            <input
              type="text"
              placeholder="Search clothes, shoes, bags..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-stone-100 border border-stone-200 rounded-full py-2 pl-10 pr-4 text-xs focus:outline-none focus:ring-2 focus:ring-boutique-500 text-stone-800"
            />
            <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3.5 top-2.5" />
          </div>
        </div>

        {/* Category Tabs */}
        <nav className="flex items-center gap-2 sm:gap-4 overflow-x-auto py-2.5 border-t border-stone-100 no-scrollbar">
          {categories.map((cat) => {
            const isActive = activeCategory === cat.id;
            return (
              <button
                key={cat.id}
                onClick={() => onSelectCategory(cat.id)}
                className={`text-xs sm:text-sm font-medium px-4 py-1.5 rounded-full whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-stone-900 text-white font-semibold shadow-sm'
                    : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
