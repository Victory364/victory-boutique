import React, { useState, useEffect } from 'react';
import { 
  Crown, ShieldCheck, PhoneCall, MapPin, Truck, ArrowRight, 
  Heart, ShoppingBag, CheckCircle2, ChevronRight, Lock, Award, MessageCircle
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import Navbar from './components/Navbar';
import ProductCard from './components/ProductCard';
import ProductModal from './components/ProductModal';
import CartDrawer from './components/CartDrawer';
import CheckoutModal from './components/CheckoutModal';
import OrderSuccessModal from './components/OrderSuccessModal';
import AdminPortal from './components/AdminPortal';
import AuthModal from './components/AuthModal';
import MyOrdersModal from './components/MyOrdersModal';
import TrackOrderModal from './components/TrackOrderModal';
import WishlistDrawer from './components/WishlistDrawer';
import VictoryLogo from './components/VictoryLogo';
import { INITIAL_PRODUCTS } from './data/products';
import { formatCurrency, buildWhatsAppUrl } from './utils/formatters';
import { API_BASE } from './utils/api';

function BoutiqueMain() {
  const { user, logout } = useAuth();

  // LocalStorage + Backend Synchronized Inventory
  const [products, setProducts] = useState(() => {
    const saved = localStorage.getItem('vb_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  // LocalStorage Persisted Cart
  const [cartItems, setCartItems] = useState(() => {
    const saved = localStorage.getItem('vb_cart');
    return saved ? JSON.parse(saved) : [];
  });

  // LocalStorage + Backend Synchronized Orders
  const [orders, setOrders] = useState(() => {
    const saved = localStorage.getItem('vb_orders');
    return saved ? JSON.parse(saved) : [];
  });

  // Backend Sync
  useEffect(() => {
    fetch(`${API_BASE}/products`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data) && data.length > 0) {
          setProducts(data);
          localStorage.setItem('vb_products', JSON.stringify(data));
        }
      })
      .catch(() => console.log('Using local products cache'));

    fetch(`${API_BASE}/orders`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setOrders(data);
          localStorage.setItem('vb_orders', JSON.stringify(data));
        }
      })
      .catch(() => console.log('Using local orders cache'));

    fetch(`${API_BASE}/settings`)
      .then((res) => res.json())
      .then((data) => {
        if (data && data.bankName) {
          setStoreSettings(data);
          localStorage.setItem('vb_settings', JSON.stringify(data));
        }
      })
      .catch(() => console.log('Using local settings cache'));
  }, []);

  // Save to local storage on changes
  useEffect(() => {
    localStorage.setItem('vb_products', JSON.stringify(products));
  }, [products]);

  useEffect(() => {
    localStorage.setItem('vb_cart', JSON.stringify(cartItems));
  }, [cartItems]);

  useEffect(() => {
    localStorage.setItem('vb_orders', JSON.stringify(orders));
  }, [orders]);

  // Detect standalone Admin Portal route (/admin or #admin)
  const [isAdminRoute, setIsAdminRoute] = useState(() => {
    return window.location.pathname === '/admin' || window.location.hash === '#admin';
  });

  useEffect(() => {
    const syncRoute = () => {
      if (window.location.hash === '#admin' && window.location.pathname !== '/admin') {
        window.history.replaceState(null, '', '/admin');
      }
      setIsAdminRoute(window.location.pathname === '/admin' || window.location.hash === '#admin');
    };
    syncRoute();
    window.addEventListener('popstate', syncRoute);
    window.addEventListener('hashchange', syncRoute);
    return () => {
      window.removeEventListener('popstate', syncRoute);
      window.removeEventListener('hashchange', syncRoute);
    };
  }, []);

  const refreshOrdersFromServer = async (silent = false) => {
    try {
      const res = await fetch(`${API_BASE}/orders`);
      const data = await res.json();
      if (Array.isArray(data)) {
        setOrders(data);
        localStorage.setItem('vb_orders', JSON.stringify(data));
        if (!silent) showToast('Orders synced from Neon PostgreSQL');
      }
    } catch (err) {
      if (!silent) showToast('Could not refresh orders right now');
    }
  };

  // UI States
  const [activeCategory, setActiveCategory] = useState('all');
  const [sortBy, setSortBy] = useState('featured'); // 'featured' | 'price-asc' | 'price-desc' | 'newest'
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isWishlistOpen, setIsWishlistOpen] = useState(false);
  const [isTrackOrderOpen, setIsTrackOrderOpen] = useState(false);
  const [isCheckoutOpen, setIsCheckoutOpen] = useState(false);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authInitialMode, setAuthInitialMode] = useState('login');
  const [pendingCheckoutAfterAuth, setPendingCheckoutAfterAuth] = useState(false);
  const [isMyOrdersOpen, setIsMyOrdersOpen] = useState(false);
  const [completedOrder, setCompletedOrder] = useState(null);
  const [wishlist, setWishlist] = useState(() => {
    const saved = localStorage.getItem('vb_wishlist');
    return saved ? JSON.parse(saved) : [];
  });
  const [storeSettings, setStoreSettings] = useState(() => {
    const saved = localStorage.getItem('vb_settings');
    return saved
      ? JSON.parse(saved)
      : {
          bankName: 'Moniepoint Microfinance Bank',
          accountNumber: '8129482103',
          accountName: 'Victory Boutique Luxury Ltd',
          announcementText:
            '100% PRE-PAID SECURE STORE: Online payment required before dispatch. Our riders will call you on arrival at your location!'
        };
  });

  const handleSaveSettings = async (nextSettings) => {
    try {
      const res = await fetch(`${API_BASE}/settings`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextSettings)
      });
      const saved = await res.json();
      if (res.ok && saved.bankName) {
        setStoreSettings(saved);
        localStorage.setItem('vb_settings', JSON.stringify(saved));
        showToast('Store bank account & banner saved to Neon PostgreSQL!');
        return;
      }
    } catch (e) {}
    setStoreSettings(nextSettings);
    localStorage.setItem('vb_settings', JSON.stringify(nextSettings));
    showToast('Store settings saved!');
  };

  const handleUpdateProduct = async (productId, updates) => {
    try {
      await fetch(`${API_BASE}/products/${productId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
    } catch (e) {}
    setProducts((prev) =>
      prev.map((p) => (p.id === productId ? { ...p, ...updates } : p))
    );
    showToast('Product price & stock updated!');
  };

  useEffect(() => {
    localStorage.setItem('vb_wishlist', JSON.stringify(wishlist));
  }, [wishlist]);

  const handleToggleWishlist = (product) => {
    setWishlist((prev) => {
      const exists = prev.some((item) => item.id === product.id);
      if (exists) {
        showToast(`Removed "${product.name}" from Saved Items`);
        return prev.filter((item) => item.id !== product.id);
      }
      showToast(`Saved "${product.name}" to your Wishlist`);
      return [product, ...prev];
    });
  };
  const [checkoutPricing, setCheckoutPricing] = useState({
    subtotal: 0,
    discountAmount: 0,
    shippingFee: 3500,
    grandTotal: 0
  });

  // Toast Notification state
  const [toastMessage, setToastMessage] = useState('');

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(''), 3500);
  };

  // Add to cart handler
  const handleAddToCart = (itemToAdd) => {
    setCartItems((prev) => {
      const existingIndex = prev.findIndex(
        (i) =>
          i.id === itemToAdd.id &&
          i.selectedSize === itemToAdd.selectedSize &&
          i.selectedColor === itemToAdd.selectedColor
      );

      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex].quantity += itemToAdd.quantity;
        return updated;
      } else {
        return [...prev, itemToAdd];
      }
    });
    showToast(`Added "${itemToAdd.name}" to your shopping bag!`);
  };

  // Quick add (default size/color)
  const handleQuickAdd = (product) => {
    handleAddToCart({
      ...product,
      selectedSize: product.sizes?.[0] || 'Standard',
      selectedColor: product.colors?.[0] || 'Standard',
      quantity: 1
    });
  };

  const handleUpdateCartQuantity = (id, size, color, newQty) => {
    if (newQty <= 0) {
      handleRemoveCartItem(id, size, color);
      return;
    }
    setCartItems((prev) =>
      prev.map((item) =>
        item.id === id && item.selectedSize === size && item.selectedColor === color
          ? { ...item, quantity: newQty }
          : item
      )
    );
  };

  const handleRemoveCartItem = (id, size, color) => {
    setCartItems((prev) =>
      prev.filter(
        (item) => !(item.id === id && item.selectedSize === size && item.selectedColor === color)
      )
    );
  };

  const handleProceedToCheckout = (pricing) => {
    setCheckoutPricing(pricing);
    setIsCartOpen(false);
    if (!user) {
      setPendingCheckoutAfterAuth(true);
      setAuthInitialMode('register');
      setIsAuthModalOpen(true);
      showToast('Please create an account or sign in to buy items.');
      return;
    }
    setIsCheckoutOpen(true);
  };

  const handleOrderSuccess = async (newOrder) => {
    // Send to backend
    try {
      await fetch(`${API_BASE}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newOrder)
      });
    } catch (err) {
      console.log('Order saved to local storage');
    }

    setOrders((prev) => [newOrder, ...prev]);
    setCartItems([]); // Empty shopping bag
    setIsCheckoutOpen(false);
    setCompletedOrder(newOrder);
  };

  const handleUpdateOrderStatus = async (orderId, newStatus) => {
    const targetOrder = orders.find((o) => o.id === orderId);
    const isNewlyDelivered = targetOrder && targetOrder.deliveryStatus !== 'Delivered' && newStatus === 'Delivered';

    try {
      await fetch(`${API_BASE}/orders/${orderId}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deliveryStatus: newStatus })
      });
    } catch (err) {
      console.log('Order status updated in local storage');
    }

    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, deliveryStatus: newStatus } : o))
    );

    // If marked Delivered, immediately update available stock and sync products from Neon
    if (isNewlyDelivered && targetOrder?.items) {
      setProducts((prev) =>
        prev.map((p) => {
          const soldItem = targetOrder.items.find((it) => it.id === p.id);
          if (!soldItem) return p;
          const nextStock = Math.max(0, Number(p.stock || 0) - Number(soldItem.quantity || 1));
          return {
            ...p,
            stock: nextStock,
            updatedAt: new Date().toISOString()
          };
        })
      );
      try {
        const prodRes = await fetch(`${API_BASE}/products`);
        const prodData = await prodRes.json();
        if (Array.isArray(prodData)) {
          setProducts(prodData);
          localStorage.setItem('vb_products', JSON.stringify(prodData));
        }
      } catch (e) {}
      showToast(`Order #${orderId} delivered — moved to Sold Items & stock updated!`);
    } else {
      showToast(`Order #${orderId} status updated to: ${newStatus}`);
    }
  };

  const handleClearAllOrders = async () => {
    if (!window.confirm('Are you sure you want to delete all customer orders from the database? This cannot be undone.')) {
      return;
    }
    try {
      await fetch(`${API_BASE}/orders`, { method: 'DELETE' });
    } catch (err) {
      console.log('Orders cleared locally');
    }
    setOrders([]);
    localStorage.removeItem('vb_orders');
    showToast('All paid customer orders have been deleted');
  };

  const handleAddNewProduct = async (product) => {
    try {
      await fetch(`${API_BASE}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(product)
      });
    } catch (err) {
      console.log('Product saved to local storage');
    }

    setProducts((prev) => [product, ...prev]);
    showToast(`Product "${product.name}" added to catalog!`);
  };

  const handleDeleteProduct = async (productId) => {
    try {
      await fetch(`${API_BASE}/products/${productId}`, { method: 'DELETE' });
    } catch (err) {
      console.log('Product removed locally');
    }

    setProducts((prev) => prev.filter((p) => p.id !== productId));
    showToast('Product removed from inventory');
  };

  // Filter & sort products for customer storefront: ONLY show items with available stock (> 0)
  const filteredProducts = products
    .filter((p) => {
      const isAvailable = Number(p.stock || 0) > 0;
      const matchesCategory = activeCategory === 'all' || p.category === activeCategory;
      const matchesSearch =
        p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
        p.category.toLowerCase().includes(searchTerm.toLowerCase());
      return isAvailable && matchesCategory && matchesSearch;
    })
    .sort((a, b) => {
      if (sortBy === 'price-asc') return Number(a.price) - Number(b.price);
      if (sortBy === 'price-desc') return Number(b.price) - Number(a.price);
      if (sortBy === 'newest') return new Date(b.createdAt || 0) - new Date(a.createdAt || 0);
      return 0;
    });

  const cartTotalCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Standalone Admin Portal — completely separate from the customer storefront
  if (isAdminRoute) {
    return (
      <>
        <AdminPortal
          orders={orders}
          products={products}
          storeSettings={storeSettings}
          onSaveSettings={handleSaveSettings}
          onUpdateOrderStatus={handleUpdateOrderStatus}
          onClearAllOrders={handleClearAllOrders}
          onAddNewProduct={handleAddNewProduct}
          onUpdateProduct={handleUpdateProduct}
          onDeleteProduct={handleDeleteProduct}
          onRefreshOrders={refreshOrdersFromServer}
        />
        {toastMessage && (
          <div className="fixed bottom-6 right-6 z-50 bg-stone-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-stone-700 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            <span>{toastMessage}</span>
          </div>
        )}
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8F5]">
      {/* Navigation Bar */}
      <Navbar
        cartCount={cartTotalCount}
        onOpenCart={() => setIsCartOpen(true)}
        wishlistCount={wishlist.length}
        onOpenWishlist={() => setIsWishlistOpen(true)}
        onOpenTrackOrder={() => setIsTrackOrderOpen(true)}
        announcementText={storeSettings?.announcementText}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        searchTerm={searchTerm}
        setSearchTerm={setSearchTerm}
        user={user}
        onOpenAuth={() => {
          setPendingCheckoutAfterAuth(false);
          setAuthInitialMode('login');
          setIsAuthModalOpen(true);
        }}
        onOpenMyOrders={() => setIsMyOrdersOpen(true)}
        onLogout={() => {
          logout();
          showToast('Signed out of Victory Boutique');
        }}
      />

      {/* Hero Banner Section */}
      <section className="relative overflow-hidden bg-gradient-to-b from-stone-900 via-boutique-900 to-stone-950 text-white py-12 sm:py-20 px-4 sm:px-6 lg:px-8">
        {/* Subtle Luxury Pattern Background */}
        <div className="absolute inset-0 opacity-10 bg-[radial-gradient(#cda250_1px,transparent_1px)] [background-size:20px_20px]" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="max-w-3xl space-y-5">
            <div className="inline-flex items-center gap-2 bg-amber-400/10 border border-amber-400/30 text-amber-300 px-3.5 py-1.5 rounded-full text-xs font-semibold backdrop-blur-sm">
              <Crown className="w-3.5 h-3.5 text-amber-400" />
              <span>Premium Boutique • New Season Arrivals</span>
            </div>

            <h1 className="font-serif text-3xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-tight text-stone-50">
              Curated Luxury <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-amber-200 via-amber-400 to-amber-100">
                Clothes, Shoes & Bags
              </span>
            </h1>

            <p className="text-stone-300 text-sm sm:text-base leading-relaxed max-w-xl">
              Step into unparalleled boutique elegance. Secure instant online payment, pinpoint doorstep delivery with landmark guidance, and dedicated rider phone dispatch.
            </p>

            {/* Quick Action Category Pills */}
            <div className="flex flex-wrap gap-3 pt-3">
              <button
                onClick={() => setActiveCategory('clothes')}
                className="px-5 py-2.5 rounded-full bg-white text-stone-900 font-bold text-xs sm:text-sm hover:bg-amber-300 hover:text-stone-950 transition-all shadow-md flex items-center gap-2"
              >
                <span>Shop Clothes</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveCategory('shoes')}
                className="px-5 py-2.5 rounded-full bg-stone-800/80 border border-stone-600 text-stone-100 font-bold text-xs sm:text-sm hover:bg-stone-700 transition-all flex items-center gap-2"
              >
                <span>Luxury Shoes</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                onClick={() => setActiveCategory('bags')}
                className="px-5 py-2.5 rounded-full bg-stone-800/80 border border-stone-600 text-stone-100 font-bold text-xs sm:text-sm hover:bg-stone-700 transition-all flex items-center gap-2"
              >
                <span>Designer Bags</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Trust & Delivery Assurance Bar */}
      <section className="bg-white border-y border-stone-200 py-6 px-4">
        <div className="max-w-7xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center shrink-0 border border-amber-200">
              <Lock className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-xs text-stone-900 uppercase tracking-wider">Pre-Payment Required</h4>
              <p className="text-xs text-stone-500 mt-0.5">Packages packed & sent strictly upon verified payment</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0 border border-emerald-200">
              <PhoneCall className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-xs text-stone-900 uppercase tracking-wider">Driver Direct Call</h4>
              <p className="text-xs text-stone-500 mt-0.5">Rider calls your phone on arrival at your gate</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-stone-100 text-boutique-700 flex items-center justify-center shrink-0 border border-stone-200">
              <MapPin className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-xs text-stone-900 uppercase tracking-wider">Landmark Guidance</h4>
              <p className="text-xs text-stone-500 mt-0.5">Input your nearest landmark for easy navigation</p>
            </div>
          </div>

          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center shrink-0 border border-purple-200">
              <Award className="w-6 h-6" />
            </div>
            <div>
              <h4 className="font-bold text-xs text-stone-900 uppercase tracking-wider">Luxury Guarantee</h4>
              <p className="text-xs text-stone-500 mt-0.5">100% authentic fabrics, leathers & hardware</p>
            </div>
          </div>
        </div>
      </section>

      {/* Main Catalog Section */}
      <main className="flex-1 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 w-full">
        {/* Category Header */}
        <div className="flex flex-col sm:flex-row items-baseline justify-between gap-2 mb-8 border-b border-stone-200 pb-4">
          <div>
            <h2 className="font-serif text-2xl sm:text-3xl font-extrabold text-stone-900 capitalize">
              {activeCategory === 'all' ? 'All Collections' : `${activeCategory} Collection`}
            </h2>
            <p className="text-stone-500 text-xs sm:text-sm mt-1">
              Showing {filteredProducts.length} luxury items ready for immediate dispatch
            </p>
          </div>

          {/* Quick Filters & Sort Dropdown */}
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'clothes', 'shoes', 'bags'].map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`text-xs capitalize font-semibold px-3 py-1 rounded-full transition-all ${
                  activeCategory === cat
                    ? 'bg-boutique-700 text-white'
                    : 'bg-white border border-stone-200 text-stone-600 hover:bg-stone-100'
                }`}
              >
                {cat}
              </button>
            ))}

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort products"
              className="text-xs font-semibold px-3 py-1.5 rounded-full bg-white border border-stone-200 text-stone-700 focus:outline-none focus:border-stone-900 ml-1"
            >
              <option value="featured">Sort: Featured</option>
              <option value="price-asc">Price: Low to High</option>
              <option value="price-desc">Price: High to Low</option>
              <option value="newest">Newest Arrivals</option>
            </select>
          </div>
        </div>

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-3xl border border-stone-200 p-8">
            <ShoppingBag className="w-12 h-12 mx-auto text-stone-300 mb-3" />
            <h3 className="font-serif text-xl font-bold text-stone-800">No boutique products found</h3>
            <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
              We couldn't find items matching "{searchTerm}". Try clearing your search or switching categories.
            </p>
            <button
              onClick={() => {
                setSearchTerm('');
                setActiveCategory('all');
              }}
              className="mt-5 px-5 py-2.5 rounded-full bg-stone-900 text-white text-xs font-bold hover:bg-boutique-700 transition-colors"
            >
              Reset Search & Filters
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product.id}
                product={product}
                onSelectProduct={setSelectedProduct}
                onQuickAdd={handleQuickAdd}
                isWishlisted={wishlist.some((item) => item.id === product.id)}
                onToggleWishlist={handleToggleWishlist}
              />
            ))}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-stone-900 text-white border-t border-stone-800 pt-12 pb-8 px-4 sm:px-6 lg:px-8 mt-16">
        <div className="max-w-7xl mx-auto grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-stone-800 text-xs">
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              <VictoryLogo size="sm" />
              <span className="font-serif text-lg font-bold tracking-tight">VICTORY BOUTIQUE</span>
            </div>
            <p className="text-stone-400 leading-relaxed">
              Your premier luxury destination for bespoke clothes, designer footwear, and Italian leather bags.
            </p>
          </div>

          <div>
            <h4 className="font-bold text-stone-200 uppercase tracking-wider mb-3">Customer Service</h4>
            <ul className="space-y-2 text-stone-400">
              <li>Upfront Payment Policy</li>
              <li>Delivery & Landmark Protocol</li>
              <li>Size & Fit Guide</li>
              <li>Order Tracking</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-stone-200 uppercase tracking-wider mb-3">Accepted Payments</h4>
            <ul className="space-y-2 text-stone-400">
              <li>Instant Direct Bank Transfer</li>
              <li>Bank Mobile Apps & Internet Banking</li>
              <li>Direct Bank USSD Code</li>
              <li className="text-amber-300 font-semibold">100% Pre-Paid Verification</li>
            </ul>
          </div>

          <div>
            <h4 className="font-bold text-stone-200 uppercase tracking-wider mb-3">Delivery Concierge</h4>
            <p className="text-stone-400 mb-3">
              Every pre-paid order is verified and dispatched directly to your doorstep. Keep your phone on so our rider can call on arrival.
            </p>
            <div className="text-amber-300 font-semibold text-xs">
              Mon – Sat • 8:00 AM – 8:00 PM
            </div>
          </div>
        </div>

        <div className="max-w-7xl mx-auto pt-6 flex flex-col sm:flex-row items-center justify-between text-stone-500 text-[11px] gap-2">
          <span>© {new Date().getFullYear()} Victory Boutique. All rights reserved.</span>
          <span className="text-stone-400">Secure Online Pre-Payment & Fast Doorstep Dispatch</span>
        </div>
      </footer>

      {/* Modals & Drawers */}
      <ProductModal
        product={selectedProduct}
        onClose={() => setSelectedProduct(null)}
        onAddToCart={handleAddToCart}
      />

      <CartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        isLoggedIn={!!user}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onProceedToCheckout={handleProceedToCheckout}
      />

      <CheckoutModal
        isOpen={isCheckoutOpen}
        onClose={() => setIsCheckoutOpen(false)}
        cartItems={cartItems}
        pricing={checkoutPricing}
        storeSettings={storeSettings}
        onOrderSuccess={handleOrderSuccess}
      />

      <OrderSuccessModal
        order={completedOrder}
        onClose={() => setCompletedOrder(null)}
      />

      {/* Auth Modal (Sign In & Sign Up) */}
      <AuthModal
        key={authInitialMode + (isAuthModalOpen ? '-open' : '-closed')}
        isOpen={isAuthModalOpen}
        initialMode={authInitialMode}
        onClose={() => {
          setIsAuthModalOpen(false);
          setPendingCheckoutAfterAuth(false);
        }}
        onSuccess={(u) => {
          showToast(`Signed in as ${u.name}`);
          if (pendingCheckoutAfterAuth) {
            setPendingCheckoutAfterAuth(false);
            setIsCheckoutOpen(true);
          }
        }}
      />

      {/* My Orders Modal */}
      <MyOrdersModal
        isOpen={isMyOrdersOpen}
        onClose={() => setIsMyOrdersOpen(false)}
        orders={orders}
        user={user}
      />

      {/* Public Track Order Modal */}
      <TrackOrderModal
        isOpen={isTrackOrderOpen}
        onClose={() => setIsTrackOrderOpen(false)}
        orders={orders}
      />

      {/* Saved Wishlist Drawer */}
      <WishlistDrawer
        isOpen={isWishlistOpen}
        onClose={() => setIsWishlistOpen(false)}
        items={wishlist}
        onRemoveItem={(id) => setWishlist((prev) => prev.filter((item) => item.id !== id))}
        onSelectProduct={setSelectedProduct}
        onQuickAdd={handleQuickAdd}
      />

      {/* Floating WhatsApp Store Concierge Button */}
      <a
        href={buildWhatsAppUrl(
          '07050420962',
          'Hello Victory Boutique, I have a question about an item on your website.'
        )}
        target="_blank"
        rel="noreferrer"
        className="fixed bottom-5 right-5 z-40 flex items-center gap-2 px-4 py-2.5 rounded-full bg-stone-950 hover:bg-stone-800 text-white shadow-lg border border-stone-700 text-xs font-semibold transition-all hover:scale-105"
        title="Chat with Victory Boutique on WhatsApp"
      >
        <MessageCircle className="w-4 h-4 text-emerald-400" />
        <span className="hidden sm:inline">WhatsApp Concierge</span>
      </a>

      {/* Floating Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-20 right-5 z-50 bg-stone-900 text-white px-5 py-3 rounded-2xl shadow-2xl border border-stone-700 text-xs font-semibold flex items-center gap-2 animate-fadeIn">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BoutiqueMain />
    </AuthProvider>
  );
}
