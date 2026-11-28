import React, { useState, useMemo, useEffect } from 'react';
import {
  PhoneCall, MapPin, Package, CheckCircle2, Clock, Truck, Search, Plus,
  MessageCircle, AlertCircle, Trash2, RefreshCw, LogOut, Eye, EyeOff,
  LayoutGrid, ShoppingBag, Users, Settings, ExternalLink, Menu, X,
  ArrowUpRight, Building2, Check, Copy, Pencil
} from 'lucide-react';
import { formatCurrency, buildWhatsAppUrl } from '../utils/formatters';
import { useAuth } from '../context/AuthContext';
import { API_BASE } from '../utils/api';

export default function AdminPortal({
  orders = [],
  products = [],
  storeSettings,
  onSaveSettings,
  onUpdateOrderStatus,
  onClearAllOrders,
  onAddNewProduct,
  onUpdateProduct,
  onDeleteProduct,
  onRefreshOrders
}) {
  const { user, login, logout } = useAuth();
  const isAdmin = user?.role === 'admin';

  // Inline Product Edit State (Price & Restock)
  const [editingProductId, setEditingProductId] = useState(null);
  const [editPrice, setEditPrice] = useState('');
  const [editStock, setEditStock] = useState('');

  // Editable Store Bank & Announcement Settings State
  const [settingsForm, setSettingsForm] = useState({
    bankName: storeSettings?.bankName || 'Moniepoint Microfinance Bank',
    accountNumber: storeSettings?.accountNumber || '8129482103',
    accountName: storeSettings?.accountName || 'Victory Boutique Luxury Ltd',
    announcementText:
      storeSettings?.announcementText ||
      '100% PRE-PAID SECURE STORE: Online payment required before dispatch. Our riders will call you on arrival at your location!'
  });

  useEffect(() => {
    if (storeSettings) {
      setSettingsForm({
        bankName: storeSettings.bankName || '',
        accountNumber: storeSettings.accountNumber || '',
        accountName: storeSettings.accountName || '',
        announcementText: storeSettings.announcementText || ''
      });
    }
  }, [storeSettings]);

  // Login state
  const [adminEmail, setAdminEmail] = useState('');
  const [adminPassword, setAdminPassword] = useState('');
  const [showAdminPassword, setShowAdminPassword] = useState(false);
  const [authError, setAuthError] = useState('');

  // Navigation state
  const [activeSection, setActiveSection] = useState('overview'); // 'overview' | 'orders' | 'products' | 'customers' | 'settings'
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showAddProductForm, setShowAddProductForm] = useState(false);

  // Filters
  const [statusFilter, setStatusFilter] = useState('all');
  const [orderSearch, setOrderSearch] = useState('');
  const [productSearch, setProductSearch] = useState('');
  const [inventoryTab, setInventoryTab] = useState('available'); // 'available' | 'soldout'

  // One-Time Self-Destructing Coupons State
  const [coupons, setCoupons] = useState([]);
  const [newCouponDiscount, setNewCouponDiscount] = useState(10);
  const [newCouponBuyer, setNewCouponBuyer] = useState('');
  const [generatingCoupon, setGeneratingCoupon] = useState(false);
  const [copiedCode, setCopiedCode] = useState('');

  const fetchCoupons = async () => {
    try {
      const res = await fetch(`${API_BASE}/coupons`);
      const data = await res.json();
      if (Array.isArray(data)) setCoupons(data);
    } catch (e) {}
  };

  useEffect(() => {
    if (isAdmin) {
      fetchCoupons();
      onRefreshOrders && onRefreshOrders(true);
      const interval = setInterval(() => {
        onRefreshOrders && onRefreshOrders(true);
      }, 15000);
      return () => clearInterval(interval);
    }
  }, [isAdmin]);

  const handleGenerateCoupon = async (discountPercent = newCouponDiscount, assignedTo = newCouponBuyer) => {
    setGeneratingCoupon(true);
    try {
      const res = await fetch(`${API_BASE}/coupons/generate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ discountPercent, assignedTo })
      });
      const created = await res.json();
      if (res.ok && created.code) {
        setCoupons((prev) => [created, ...prev]);
        setNewCouponBuyer('');
        return created;
      }
    } catch (e) {
      alert('Could not generate coupon. Please make sure the backend server is running.');
    } finally {
      setGeneratingCoupon(false);
    }
    return null;
  };

  const handleDeleteCoupon = async (code) => {
    try {
      await fetch(`${API_BASE}/coupons/${encodeURIComponent(code)}`, { method: 'DELETE' });
      setCoupons((prev) => prev.filter((c) => c.code !== code));
    } catch (e) {}
  };

  const handleSendLuckyCouponToCustomer = async (customer) => {
    const created = await handleGenerateCoupon(10, customer.name);
    if (!created) return;
    const msg = `Congratulations ${customer.name}! As one of our lucky top buyers at Victory Boutique, you have been selected for a private one-time 10% discount code: ${created.code}\n\nNote: This code works once and expires automatically after your order.`;
    window.open(buildWhatsAppUrl(customer.whatsapp, msg), '_blank', 'noopener,noreferrer');
  };

  // Add Product Form State
  const [newProduct, setNewProduct] = useState({
    name: '',
    category: 'clothes',
    price: '',
    originalPrice: '',
    image: '',
    description: '',
    tag: 'New Arrival',
    stock: 10
  });

  // Build permanent list of all delivered / sold items from Delivered orders
  const soldItemsList = useMemo(() => {
    const list = [];
    orders
      .filter((o) => o.deliveryStatus === 'Delivered')
      .forEach((order) => {
        (order.items || []).forEach((item, idx) => {
          list.push({
            key: `${order.id}-${item.id || idx}`,
            orderId: order.id,
            deliveredDate: order.updatedAt || order.date,
            customerName: order.customer?.fullName || 'Customer',
            customerCity: `${order.customer?.city || ''}, ${order.customer?.state || ''}`,
            productId: item.id,
            name: item.name,
            category: item.category || 'clothes',
            image: item.image,
            quantity: Number(item.quantity || 1),
            unitPrice: Number(item.price || 0),
            lineTotal: Number(item.price || 0) * Number(item.quantity || 1),
            selectedSize: item.selectedSize,
            selectedColor: item.selectedColor
          });
        });
      });
    return list;
  }, [orders]);

  const availableProducts = useMemo(
    () => products.filter((p) => Number(p.stock || 0) > 0),
    [products]
  );

  const soldOutProducts = useMemo(
    () => products.filter((p) => Number(p.stock || 0) <= 0),
    [products]
  );

  // Compute live KPI metrics
  const metrics = useMemo(() => {
    const totalRevenue = orders
      .filter((o) => o.deliveryStatus !== 'On Hold / Payment Issue')
      .reduce((sum, o) => sum + Number(o.pricing?.grandTotal || 0), 0);
    const deliveredRevenue = orders
      .filter((o) => o.deliveryStatus === 'Delivered')
      .reduce((sum, o) => sum + Number(o.pricing?.grandTotal || 0), 0);
    const pendingVerification = orders.filter(
      (o) => o.deliveryStatus === 'Payment Verification Pending'
    ).length;
    const dispatchedCount = orders.filter(
      (o) => o.deliveryStatus === 'Dispatched to Rider' || o.deliveryStatus === 'Delivered'
    ).length;
    const lowStockProducts = availableProducts.filter((p) => Number(p.stock || 0) <= 5);
    const totalAvailablePieces = availableProducts.reduce((sum, p) => sum + Number(p.stock || 0), 0);
    const totalSoldPieces = soldItemsList.reduce((sum, item) => sum + item.quantity, 0);
    const clothesSold = soldItemsList
      .filter((i) => i.category === 'clothes')
      .reduce((sum, i) => sum + i.quantity, 0);
    const shoesSold = soldItemsList
      .filter((i) => i.category === 'shoes')
      .reduce((sum, i) => sum + i.quantity, 0);
    const bagsSold = soldItemsList
      .filter((i) => i.category === 'bags')
      .reduce((sum, i) => sum + i.quantity, 0);

    return {
      totalRevenue,
      deliveredRevenue,
      pendingVerification,
      dispatchedCount,
      lowStockProducts,
      totalAvailablePieces,
      totalSoldPieces,
      clothesSold,
      shoesSold,
      bagsSold
    };
  }, [orders, availableProducts, soldItemsList]);

  // Build unique customer directory from orders
  const customersList = useMemo(() => {
    const map = new Map();
    orders.forEach((order) => {
      const key = (order.customer?.primaryPhone || order.customer?.email || order.customer?.fullName || '').toLowerCase();
      if (!key) return;
      const existing = map.get(key);
      const orderAmount = Number(order.pricing?.grandTotal || 0);
      if (existing) {
        existing.orderCount += 1;
        existing.totalSpent += orderAmount;
        existing.lastOrderDate = order.date;
      } else {
        map.set(key, {
          name: order.customer?.fullName || 'Customer',
          phone: order.customer?.primaryPhone || '',
          whatsapp: order.customer?.whatsappPhone || order.customer?.primaryPhone || '',
          email: order.customer?.email || '',
          city: order.customer?.city || '',
          state: order.customer?.state || '',
          landmark: order.customer?.landmark || '',
          orderCount: 1,
          totalSpent: orderAmount,
          lastOrderDate: order.date
        });
      }
    });
    return Array.from(map.values()).sort((a, b) => b.totalSpent - a.totalSpent);
  }, [orders]);

  const filteredOrders = orders.filter((order) => {
    const matchesStatus = statusFilter === 'all' || order.deliveryStatus === statusFilter;
    const q = orderSearch.toLowerCase();
    const matchesSearch =
      !q ||
      order.id.toLowerCase().includes(q) ||
      (order.customer?.fullName || '').toLowerCase().includes(q) ||
      (order.customer?.primaryPhone || '').includes(orderSearch) ||
      (order.customer?.city || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const filteredProducts = products.filter((p) => {
    const q = productSearch.toLowerCase();
    return (
      !q ||
      (p.name || '').toLowerCase().includes(q) ||
      (p.category || '').toLowerCase().includes(q)
    );
  });

  const handleAdminLogin = async (e) => {
    e.preventDefault();
    setAuthError('');
    const res = await login(adminEmail.trim(), adminPassword.trim());
    if (!res.success) {
      setAuthError(res.error || 'Invalid manager email or password.');
    } else if (res.user?.role !== 'admin') {
      setAuthError('Access denied: This is a customer account. Please sign in with a Store Manager account.');
    }
  };

  const handleProductSubmit = (e) => {
    e.preventDefault();
    if (!newProduct.name || !newProduct.price || !newProduct.image) {
      alert('Please fill in product name, price, and image URL.');
      return;
    }

    onAddNewProduct({
      id: `${newProduct.category.substring(0, 2)}-${Date.now()}`,
      name: newProduct.name,
      category: newProduct.category,
      price: Number(newProduct.price),
      originalPrice: Number(newProduct.originalPrice || newProduct.price),
      image: newProduct.image,
      description: newProduct.description || 'Victory Boutique collection piece.',
      tag: newProduct.tag,
      stock: Number(newProduct.stock) || 10,
      rating: 5.0,
      reviewsCount: 1,
      sizes: newProduct.category === 'shoes' ? ['38', '39', '40', '41', '42'] : ['S', 'M', 'L', 'XL'],
      colors: ['Classic']
    });

    setShowAddProductForm(false);
    setNewProduct({
      name: '',
      category: 'clothes',
      price: '',
      originalPrice: '',
      image: '',
      description: '',
      tag: 'New Arrival',
      stock: 10
    });
  };

  const getStatusBadge = (status) => {
    switch (status) {
      case 'Payment Verification Pending':
        return 'bg-amber-50 text-amber-800 border-amber-200';
      case 'On Hold / Payment Issue':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'Processing & Packing':
        return 'bg-sky-50 text-sky-800 border-sky-200';
      case 'Dispatched to Rider':
        return 'bg-indigo-50 text-indigo-800 border-indigo-200';
      case 'Delivered':
        return 'bg-emerald-50 text-emerald-800 border-emerald-200';
      default:
        return 'bg-zinc-100 text-zinc-700 border-zinc-200';
    }
  };

  // ==================== UNAUTHENTICATED LOGIN VIEW ====================
  if (!isAdmin) {
    return (
      <div className="min-h-screen bg-[#F4F4F5] flex flex-col items-center justify-center p-4 font-sans text-zinc-900">
        <div className="w-full max-w-[380px]">
          <div className="mb-6 text-center">
            <div className="inline-flex items-center justify-center w-10 h-10 rounded-lg bg-zinc-900 text-white font-serif font-bold text-lg mb-3">
              V
            </div>
            <h1 className="text-lg font-semibold text-zinc-900 tracking-tight">
              Victory Boutique Admin
            </h1>
            <p className="text-xs text-zinc-500 mt-1">
              Sign in with your store manager credentials
            </p>
          </div>

          <div className="bg-white rounded-lg border border-zinc-200 shadow-xs p-6">
            {authError && (
              <div className="mb-4 px-3 py-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs">
                {authError}
              </div>
            )}

            <form onSubmit={handleAdminLogin} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Email
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="admin@victoryboutique.com"
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full text-sm px-3 py-2 rounded-md border border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-700 mb-1.5">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showAdminPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter password"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                    className="w-full text-sm pl-3 pr-9 py-2 rounded-md border border-zinc-300 bg-white text-zinc-900 placeholder:text-zinc-400 focus:outline-none focus:border-zinc-900 transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowAdminPassword(!showAdminPassword)}
                    aria-label={showAdminPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-zinc-400 hover:text-zinc-700"
                  >
                    {showAdminPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-zinc-900 hover:bg-zinc-800 text-white rounded-md font-medium text-sm transition-colors"
              >
                Sign in
              </button>
            </form>
          </div>

          <p className="text-center text-[11px] text-zinc-400 mt-5">
            Victory Boutique Store Operations
          </p>
        </div>
      </div>
    );
  }

  // ==================== SIDEBAR NAVIGATION ITEMS ====================
  const navItems = [
    { id: 'overview', label: 'Overview', icon: LayoutGrid },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: orders.length },
    { id: 'products', label: 'Available Stock', icon: Package, badge: availableProducts.length },
    { id: 'sold', label: 'Sold / Delivered', icon: CheckCircle2, badge: metrics.totalSoldPieces },
    { id: 'customers', label: 'Customers', icon: Users, badge: customersList.length },
    { id: 'settings', label: 'Store & Bank', icon: Settings }
  ];

  const sectionTitle = navItems.find((n) => n.id === activeSection)?.label || 'Admin';

  return (
    <div className="min-h-screen bg-[#F6F6F7] text-zinc-900 flex font-sans">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-40 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Left Sidebar (Shopify / Stripe Style) */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-50 h-screen w-60 bg-white border-r border-zinc-200 flex flex-col transition-transform duration-200 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Sidebar Brand */}
        <div className="h-14 px-4 border-b border-zinc-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-md bg-zinc-900 text-white font-serif font-bold text-sm flex items-center justify-center">
              V
            </div>
            <div className="leading-tight">
              <span className="font-semibold text-sm text-zinc-900 block">Victory Boutique</span>
              <span className="text-[10px] text-zinc-500 block">Store Admin</span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1 text-zinc-500 hover:text-zinc-900"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setShowAddProductForm(false);
                  setMobileMenuOpen(false);
                }}
                className={`w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium transition-colors ${
                  active
                    ? 'bg-zinc-900 text-white'
                    : 'text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-zinc-400'}`} />
                  {item.label}
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`text-[11px] px-1.5 py-0.5 rounded font-medium ${
                      active ? 'bg-zinc-700 text-zinc-100' : 'bg-zinc-100 text-zinc-600'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Bottom Store Links & Manager Profile */}
        <div className="p-3 border-t border-zinc-200 space-y-2">
          <a
            href="/"
            target="_blank"
            rel="noreferrer"
            className="w-full flex items-center justify-between px-3 py-2 rounded-md text-xs font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 transition-colors"
          >
            <span>Open Storefront</span>
            <ExternalLink className="w-3.5 h-3.5 text-zinc-400" />
          </a>

          <div className="px-3 py-2 bg-zinc-50 rounded-md border border-zinc-200/80 flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium text-zinc-900 truncate">{user?.name}</p>
              <p className="text-[10px] text-zinc-500 truncate">{user?.email}</p>
            </div>
            <button
              type="button"
              onClick={logout}
              title="Sign out"
              className="p-1.5 text-zinc-400 hover:text-rose-600 transition-colors"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Utility Header */}
        <header className="h-14 bg-white border-b border-zinc-200 px-4 sm:px-6 flex items-center justify-between sticky top-0 z-30">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-1.5 rounded-md text-zinc-600 hover:bg-zinc-100"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm sm:text-base font-semibold text-zinc-900">{sectionTitle}</h1>
          </div>

          <div className="flex items-center gap-2">
            {onRefreshOrders && (
              <button
                type="button"
                onClick={onRefreshOrders}
                className="px-3 py-1.5 rounded-md bg-white hover:bg-zinc-50 text-zinc-700 border border-zinc-300 text-xs font-medium flex items-center gap-1.5 transition-colors"
              >
                <RefreshCw className="w-3.5 h-3.5 text-zinc-500" />
                <span className="hidden sm:inline">Sync Orders</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setActiveSection('products');
                setShowAddProductForm(true);
              }}
              className="px-3 py-1.5 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium flex items-center gap-1.5 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Product</span>
            </button>
          </div>
        </header>

        {/* Main Workspace Body */}
        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto space-y-6">
          {/* ==================== 1. OVERVIEW SECTION ==================== */}
          {activeSection === 'overview' && (
            <>
              {/* KPI Metrics Row */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="bg-white rounded-lg border border-zinc-200 p-4">
                  <span className="text-xs font-medium text-zinc-500">Available Stock</span>
                  <p className="text-2xl font-semibold text-zinc-900 mt-1">
                    {metrics.totalAvailablePieces} <span className="text-sm font-normal text-zinc-500">pcs</span>
                  </p>
                  <span className="text-[11px] text-zinc-500 mt-1 block">
                    {availableProducts.length} active item{availableProducts.length === 1 ? '' : 's'}
                    {soldOutProducts.length > 0 ? ` • ${soldOutProducts.length} sold out` : ''}
                  </span>
                </div>

                <div className="bg-white rounded-lg border border-zinc-200 p-4">
                  <span className="text-xs font-medium text-zinc-500">Sold / Delivered Items</span>
                  <p className="text-2xl font-semibold text-emerald-700 mt-1">
                    {metrics.totalSoldPieces} <span className="text-sm font-normal text-zinc-500">pcs</span>
                  </p>
                  <span className="text-[11px] text-zinc-500 mt-1 block">
                    Delivered value: {formatCurrency(metrics.deliveredRevenue)}
                  </span>
                </div>

                <div className="bg-white rounded-lg border border-zinc-200 p-4">
                  <span className="text-xs font-medium text-zinc-500">Pending Bank Alerts</span>
                  <p className="text-2xl font-semibold text-zinc-900 mt-1">
                    {metrics.pendingVerification}
                  </p>
                  <span className="text-[11px] text-amber-700 mt-1 block">
                    {metrics.pendingVerification > 0 ? 'Needs bank statement check' : 'All caught up'}
                  </span>
                </div>

                <div className="bg-white rounded-lg border border-zinc-200 p-4">
                  <span className="text-xs font-medium text-zinc-500">Total Order Value</span>
                  <p className="text-2xl font-semibold text-zinc-900 mt-1">
                    {formatCurrency(metrics.totalRevenue)}
                  </p>
                  <span className="text-[11px] text-zinc-400 mt-1 block">
                    Across {orders.length} total order{orders.length === 1 ? '' : 's'}
                  </span>
                </div>
              </div>

              {/* Recent Orders + Low Stock Grid */}
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="lg:col-span-2 bg-white rounded-lg border border-zinc-200 overflow-hidden">
                  <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-zinc-900">Recent Orders</h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('orders')}
                      className="text-xs font-medium text-zinc-600 hover:text-zinc-900 flex items-center gap-1"
                    >
                      View all
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {orders.length === 0 ? (
                    <div className="p-10 text-center">
                      <ShoppingBag className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                      <p className="text-sm font-medium text-zinc-700">No orders yet</p>
                      <p className="text-xs text-zinc-500 mt-1">
                        Incoming customer bank transfer orders will appear here.
                      </p>
                    </div>
                  ) : (
                    <div className="divide-y divide-zinc-100">
                      {orders.slice(0, 5).map((order) => (
                        <div
                          key={order.id}
                          onClick={() => setActiveSection('orders')}
                          className="px-4 py-3 hover:bg-zinc-50 cursor-pointer flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-xs font-semibold text-zinc-900">
                                #{order.id}
                              </span>
                              <span className="text-xs text-zinc-600 truncate">
                                {order.customer?.fullName}
                              </span>
                            </div>
                            <p className="text-[11px] text-zinc-400 mt-0.5 truncate">
                              {order.customer?.city}, {order.customer?.state} • {order.customer?.primaryPhone}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="text-xs font-semibold text-zinc-900">
                              {formatCurrency(order.pricing?.grandTotal || 0)}
                            </p>
                            <span
                              className={`inline-block mt-1 text-[10px] font-medium px-2 py-0.5 rounded border ${getStatusBadge(
                                order.deliveryStatus
                              )}`}
                            >
                              {order.deliveryStatus}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Low Stock Watchlist */}
                <div className="bg-white rounded-lg border border-zinc-200 overflow-hidden">
                  <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-zinc-900">Low Stock Watchlist</h2>
                    <button
                      type="button"
                      onClick={() => setActiveSection('products')}
                      className="text-xs font-medium text-zinc-600 hover:text-zinc-900"
                    >
                      Manage
                    </button>
                  </div>
                  <div className="divide-y divide-zinc-100">
                    {metrics.lowStockProducts.length === 0 ? (
                      <div className="p-6 text-center text-xs text-zinc-500">
                        All items have healthy stock levels.
                      </div>
                    ) : (
                      metrics.lowStockProducts.slice(0, 6).map((item) => (
                        <div key={item.id} className="px-4 py-2.5 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <img
                              src={item.image}
                              alt={item.name}
                              className="w-8 h-8 rounded object-cover border border-zinc-200 shrink-0"
                            />
                            <div className="min-w-0">
                              <p className="text-xs font-medium text-zinc-900 truncate">{item.name}</p>
                              <p className="text-[11px] text-zinc-400 capitalize">{item.category}</p>
                            </div>
                          </div>
                          <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 shrink-0">
                            {item.stock} left
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </>
          )}

          {/* ==================== 2. ORDERS SECTION ==================== */}
          {activeSection === 'orders' && (
            <div className="space-y-4">
              {/* Filter & Search Toolbar */}
              <div className="bg-white rounded-lg border border-zinc-200 p-3 flex flex-col md:flex-row gap-3 items-stretch md:items-center justify-between">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search order ID, customer, phone, city..."
                    value={orderSearch}
                    onChange={(e) => setOrderSearch(e.target.value)}
                    className="w-full text-xs py-2 pl-9 pr-3 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                  />
                </div>

                <div className="flex items-center gap-2 flex-wrap">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="text-xs px-3 py-2 rounded-md border border-zinc-300 bg-white text-zinc-700 font-medium focus:outline-none focus:border-zinc-900"
                  >
                    <option value="all">All statuses ({orders.length})</option>
                    <option value="Payment Verification Pending">Payment Verification Pending</option>
                    <option value="Processing & Packing">Processing & Packing</option>
                    <option value="Dispatched to Rider">Dispatched to Rider</option>
                    <option value="Delivered">Delivered</option>
                    <option value="On Hold / Payment Issue">On Hold / Payment Issue</option>
                  </select>

                  {orders.length > 0 && onClearAllOrders && (
                    <button
                      type="button"
                      onClick={onClearAllOrders}
                      className="px-3 py-2 rounded-md bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 text-xs font-medium flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Clear all
                    </button>
                  )}
                </div>
              </div>

              {/* Orders List */}
              {filteredOrders.length === 0 ? (
                <div className="bg-white rounded-lg border border-zinc-200 p-12 text-center">
                  <ShoppingBag className="w-9 h-9 text-zinc-300 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-zinc-800">No orders found</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Paid customer orders will appear here with delivery locations and bank verification controls.
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredOrders.map((order) => (
                    <div
                      key={order.id}
                      className="bg-white rounded-lg border border-zinc-200 overflow-hidden"
                    >
                      {/* Order Card Header */}
                      <div className="px-4 py-3 bg-zinc-50/70 border-b border-zinc-200 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-xs font-semibold text-zinc-900">
                            #{order.id}
                          </span>
                          <span className="text-xs text-zinc-500">
                            {new Date(order.date).toLocaleString()}
                          </span>
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded border ${getStatusBadge(
                              order.deliveryStatus
                            )}`}
                          >
                            {order.deliveryStatus}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={order.deliveryStatus}
                            onChange={(e) => onUpdateOrderStatus(order.id, e.target.value)}
                            className="text-xs font-medium px-2.5 py-1.5 rounded-md border border-zinc-300 bg-white text-zinc-800 focus:outline-none focus:border-zinc-900"
                          >
                            <option value="Payment Verification Pending">Payment Verification Pending</option>
                            <option value="Processing & Packing">Processing & Packing</option>
                            <option value="Dispatched to Rider">Dispatched to Rider</option>
                            <option value="Delivered">Delivered</option>
                            <option value="On Hold / Payment Issue">On Hold / Payment Issue</option>
                          </select>
                        </div>
                      </div>

                      <div className="p-4 space-y-4">
                        {/* Bank Transfer Reconciliation Box */}
                        {(order.deliveryStatus === 'Payment Verification Pending' ||
                          order.deliveryStatus === 'On Hold / Payment Issue') && (
                          <div className="bg-amber-50/60 border border-amber-200 rounded-md p-3.5 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-amber-950 flex items-center gap-1.5">
                                <AlertCircle className="w-4 h-4 text-amber-600" />
                                Verify bank transfer before dispatch
                              </span>
                              <span className="text-xs font-semibold text-zinc-900">
                                Expected: {formatCurrency(order.pricing?.grandTotal || 0)}
                              </span>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs bg-white p-2.5 rounded border border-amber-200/80">
                              <div>
                                <span className="text-zinc-500 text-[11px] block">Sender Name</span>
                                <span className="font-medium text-zinc-900">
                                  {order.payment?.senderName || order.customer?.fullName}
                                </span>
                              </div>
                              <div>
                                <span className="text-zinc-500 text-[11px] block">Sender Bank</span>
                                <span className="font-medium text-zinc-900">
                                  {order.payment?.senderBank || 'Bank Transfer'}
                                </span>
                              </div>
                              <div>
                                <span className="text-zinc-500 text-[11px] block">Reference</span>
                                <span className="font-mono text-zinc-900">
                                  {order.payment?.transactionRef || order.payment?.reference || 'N/A'}
                                </span>
                              </div>
                            </div>

                            {order.payment?.proofImage && (
                              <div className="bg-white p-2.5 rounded border border-amber-200/80 flex items-center justify-between gap-3">
                                <div className="flex items-center gap-3">
                                  <img
                                    src={order.payment.proofImage}
                                    alt="Customer transfer receipt"
                                    className="w-12 h-12 rounded object-cover border border-zinc-200"
                                  />
                                  <div className="text-xs">
                                    <span className="font-semibold text-zinc-900 block">
                                      Transfer Receipt Attached
                                    </span>
                                    <span className="text-[11px] text-zinc-500">
                                      Uploaded by customer at checkout
                                    </span>
                                  </div>
                                </div>
                                <a
                                  href={order.payment.proofImage}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="px-2.5 py-1 rounded border border-zinc-300 bg-zinc-50 hover:bg-zinc-100 text-zinc-800 text-xs font-medium"
                                >
                                  View Full Receipt
                                </a>
                              </div>
                            )}

                            <div className="flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => onUpdateOrderStatus(order.id, 'Processing & Packing')}
                                className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors"
                              >
                                <Check className="w-3.5 h-3.5" />
                                Confirm Credit & Pack
                              </button>
                              <button
                                type="button"
                                onClick={() => onUpdateOrderStatus(order.id, 'On Hold / Payment Issue')}
                                className="px-3 py-1.5 bg-white hover:bg-rose-50 text-rose-700 border border-rose-300 text-xs font-medium rounded-md transition-colors"
                              >
                                Put On Hold
                              </button>
                              <a
                                href={buildWhatsAppUrl(
                                  order.customer?.whatsappPhone || order.customer?.primaryPhone,
                                  `Hello ${order.customer?.fullName}, this is Victory Boutique regarding your order #${order.id}. We are checking your bank transfer of ${formatCurrency(
                                    order.pricing?.grandTotal || 0
                                  )}, and we haven't seen the credit alert yet. Could you kindly share your transfer receipt or session ID? Thank you.`
                                )}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium rounded-md flex items-center gap-1.5 transition-colors"
                              >
                                <MessageCircle className="w-3.5 h-3.5 text-emerald-400" />
                                Request Receipt via WhatsApp
                              </a>
                            </div>
                          </div>
                        )}

                        {/* Customer Contact & Delivery Address */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                          <div className="space-y-2">
                            <p className="font-semibold text-zinc-900 text-sm">
                              {order.customer?.fullName}
                            </p>
                            <p className="text-zinc-600 font-mono">
                              {order.customer?.primaryPhone}
                              {order.customer?.whatsappPhone &&
                                order.customer.whatsappPhone !== order.customer.primaryPhone && (
                                  <span className="text-zinc-400 ml-2">
                                    (WA: {order.customer.whatsappPhone})
                                  </span>
                                )}
                            </p>
                            <div className="flex flex-wrap gap-2 pt-1">
                              <a
                                href={`tel:${order.customer?.primaryPhone}`}
                                className="px-3 py-1.5 rounded-md bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-300 font-medium flex items-center gap-1.5"
                              >
                                <PhoneCall className="w-3.5 h-3.5 text-emerald-600" />
                                Call Customer
                              </a>
                              <a
                                href={buildWhatsAppUrl(
                                  order.customer?.whatsappPhone || order.customer?.primaryPhone,
                                  order.deliveryStatus === 'Dispatched to Rider'
                                    ? `Hello ${order.customer?.fullName}, this is Victory Boutique. Your order #${order.id} has been dispatched to our rider. They will call ${order.customer?.primaryPhone} when approaching ${order.customer?.landmark}.`
                                    : order.deliveryStatus === 'Processing & Packing'
                                    ? `Hello ${order.customer?.fullName}, your payment of ${formatCurrency(
                                        order.pricing?.grandTotal || 0
                                      )} for Victory Boutique order #${order.id} has been confirmed. Your package is now being prepared for dispatch.`
                                    : `Hello ${order.customer?.fullName}, this is Victory Boutique regarding your order #${order.id}.`
                                )}
                                target="_blank"
                                rel="noreferrer"
                                className="px-3 py-1.5 rounded-md bg-white hover:bg-zinc-50 text-zinc-800 border border-zinc-300 font-medium flex items-center gap-1.5"
                              >
                                <MessageCircle className="w-3.5 h-3.5 text-emerald-600" />
                                WhatsApp Update
                              </a>
                            </div>
                          </div>

                          <div className="md:border-l md:border-zinc-200 md:pl-4 space-y-1.5">
                            <p className="text-zinc-500 text-[11px] font-medium uppercase tracking-wider">
                              Delivery Destination
                            </p>
                            <p className="text-zinc-800">
                              {order.customer?.streetAddress}, {order.customer?.city},{' '}
                              {order.customer?.state}
                            </p>
                            <p className="text-zinc-600">
                              <span className="font-medium text-zinc-800">Landmark:</span>{' '}
                              {order.customer?.landmark}
                            </p>
                            {order.customer?.deliveryInstructions && (
                              <p className="text-zinc-500 italic">
                                Note: "{order.customer.deliveryInstructions}"
                              </p>
                            )}
                          </div>
                        </div>

                        {/* Items & Total */}
                        <div className="pt-3 border-t border-zinc-100 flex flex-wrap items-center justify-between gap-3">
                          <div className="flex items-center gap-2 flex-wrap">
                            {(order.items || []).map((it, idx) => (
                              <div
                                key={idx}
                                className="flex items-center gap-2 bg-zinc-50 border border-zinc-200 px-2.5 py-1 rounded text-xs"
                              >
                                <img
                                  src={it.image}
                                  alt={it.name}
                                  className="w-6 h-6 rounded object-cover"
                                />
                                <span className="text-zinc-800 font-medium max-w-[160px] truncate">
                                  {it.name}
                                </span>
                                <span className="text-zinc-500">×{it.quantity}</span>
                              </div>
                            ))}
                          </div>
                          <div className="text-right">
                            <span className="text-[11px] text-zinc-500 block">Total</span>
                            <span className="text-sm font-semibold text-zinc-900">
                              {formatCurrency(order.pricing?.grandTotal || 0)}
                            </span>
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* ==================== 3. PRODUCTS / INVENTORY SECTION ==================== */}
          {activeSection === 'products' && (
            <div className="space-y-4">
              {showAddProductForm ? (
                <div className="bg-white rounded-lg border border-zinc-200 max-w-2xl">
                  <div className="px-5 py-4 border-b border-zinc-200 flex items-center justify-between">
                    <h2 className="text-sm font-semibold text-zinc-900">Add New Product</h2>
                    <button
                      type="button"
                      onClick={() => setShowAddProductForm(false)}
                      className="text-xs text-zinc-500 hover:text-zinc-900"
                    >
                      Cancel
                    </button>
                  </div>

                  <form onSubmit={handleProductSubmit} className="p-5 space-y-4">
                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Product Title *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Royal Diamond Velvet Pumps"
                        value={newProduct.name}
                        onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                        className="w-full text-sm px-3 py-2 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                        required
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          Category *
                        </label>
                        <select
                          value={newProduct.category}
                          onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
                          className="w-full text-sm px-3 py-2 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                        >
                          <option value="clothes">Clothes & Dresses</option>
                          <option value="shoes">Shoes & Footwear</option>
                          <option value="bags">Designer Bags</option>
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          Badge Tag
                        </label>
                        <select
                          value={newProduct.tag}
                          onChange={(e) => setNewProduct({ ...newProduct, tag: e.target.value })}
                          className="w-full text-sm px-3 py-2 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                        >
                          <option value="New Arrival">New Arrival</option>
                          <option value="Best Seller">Best Seller</option>
                          <option value="Trending">Trending</option>
                          <option value="Exclusive">Exclusive</option>
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          Price (₦) *
                        </label>
                        <input
                          type="number"
                          placeholder="45000"
                          value={newProduct.price}
                          onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
                          className="w-full text-sm px-3 py-2 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          Original Price (₦)
                        </label>
                        <input
                          type="number"
                          placeholder="55000"
                          value={newProduct.originalPrice}
                          onChange={(e) =>
                            setNewProduct({ ...newProduct, originalPrice: e.target.value })
                          }
                          className="w-full text-sm px-3 py-2 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-zinc-700 mb-1">
                          Stock Count
                        </label>
                        <input
                          type="number"
                          value={newProduct.stock}
                          onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                          className="w-full text-sm px-3 py-2 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Image URL *
                      </label>
                      <input
                        type="url"
                        placeholder="https://images.unsplash.com/photo-..."
                        value={newProduct.image}
                        onChange={(e) => setNewProduct({ ...newProduct, image: e.target.value })}
                        className="w-full text-sm px-3 py-2 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-zinc-700 mb-1">
                        Description
                      </label>
                      <textarea
                        rows="3"
                        placeholder="Describe fabric, fit, and design details..."
                        value={newProduct.description}
                        onChange={(e) =>
                          setNewProduct({ ...newProduct, description: e.target.value })
                        }
                        className="w-full text-sm p-3 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                      ></textarea>
                    </div>

                    <div className="flex justify-end gap-2 pt-2">
                      <button
                        type="button"
                        onClick={() => setShowAddProductForm(false)}
                        className="px-4 py-2 rounded-md border border-zinc-300 text-xs font-medium text-zinc-700 hover:bg-zinc-50"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        className="px-4 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium"
                      >
                        Publish Product
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                <>
                  {/* Inventory Sub-Tabs (Available Stock vs Sold Out / Auto-Delete) */}
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="inline-flex bg-white border border-zinc-200 rounded-md p-1">
                      <button
                        type="button"
                        onClick={() => setInventoryTab('available')}
                        className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                          inventoryTab === 'available'
                            ? 'bg-zinc-900 text-white'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        Available Stock ({availableProducts.length} items • {metrics.totalAvailablePieces} pcs)
                      </button>
                      <button
                        type="button"
                        onClick={() => setInventoryTab('soldout')}
                        className={`px-3 py-1.5 rounded text-xs font-medium transition-colors ${
                          inventoryTab === 'soldout'
                            ? 'bg-zinc-900 text-white'
                            : 'text-zinc-600 hover:text-zinc-900'
                        }`}
                      >
                        Sold Out / Auto-Delete ({soldOutProducts.length})
                      </button>
                    </div>
                  </div>

                  {inventoryTab === 'soldout' && (
                    <div className="bg-amber-50 border border-amber-200 rounded-md px-4 py-2.5 text-xs text-amber-900">
                      Out-of-stock items are <strong>automatically hidden from customers</strong> and <strong>automatically deleted the next day (after 24 hours)</strong>. You can also delete them manually now — all delivered sales stay recorded under <strong>Sold / Delivered</strong>.
                    </div>
                  )}

                  {/* Inventory Toolbar */}
                  <div className="bg-white rounded-lg border border-zinc-200 p-3 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                    <div className="relative flex-1 max-w-sm">
                      <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-2.5" />
                      <input
                        type="text"
                        placeholder="Search products by name or category..."
                        value={productSearch}
                        onChange={(e) => setProductSearch(e.target.value)}
                        className="w-full text-xs py-2 pl-9 pr-3 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAddProductForm(true)}
                      className="px-3.5 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      Add New Product
                    </button>
                  </div>

                  {/* Inventory Table */}
                  {(() => {
                    const sourceList = inventoryTab === 'available' ? availableProducts : soldOutProducts;
                    const visibleList = sourceList.filter((p) => {
                      const q = productSearch.toLowerCase();
                      return (
                        !q ||
                        (p.name || '').toLowerCase().includes(q) ||
                        (p.category || '').toLowerCase().includes(q)
                      );
                    });

                    if (visibleList.length === 0) {
                      return (
                        <div className="bg-white rounded-lg border border-zinc-200 p-10 text-center text-xs text-zinc-500">
                          {inventoryTab === 'available'
                            ? 'No available products match your search.'
                            : 'No sold-out items waiting for removal.'}
                        </div>
                      );
                    }

                    return (
                      <div className="bg-white rounded-lg border border-zinc-200 overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                              <th className="py-3 px-4">Product</th>
                              <th className="py-3 px-4">Category</th>
                              <th className="py-3 px-4">Price</th>
                              <th className="py-3 px-4">Status</th>
                              <th className="py-3 px-4 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-100 text-xs">
                            {visibleList.map((product) => (
                              <tr key={product.id} className="hover:bg-zinc-50/70">
                                <td className="py-3 px-4">
                                  <div className="flex items-center gap-3">
                                    <img
                                      src={product.image}
                                      alt={product.name}
                                      className="w-10 h-10 rounded object-cover border border-zinc-200 shrink-0"
                                    />
                                    <div>
                                      <p className="font-medium text-zinc-900">{product.name}</p>
                                      {product.tag && (
                                        <span className="text-[10px] text-zinc-500">{product.tag}</span>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td className="py-3 px-4 capitalize text-zinc-600">{product.category}</td>
                                <td className="py-3 px-4 font-medium text-zinc-900">
                                  {editingProductId === product.id ? (
                                    <input
                                      type="number"
                                      value={editPrice}
                                      onChange={(e) => setEditPrice(e.target.value)}
                                      className="w-24 text-xs px-2 py-1 rounded border border-zinc-400 bg-white focus:outline-none focus:border-zinc-900"
                                    />
                                  ) : (
                                    formatCurrency(product.price)
                                  )}
                                </td>
                                <td className="py-3 px-4">
                                  {editingProductId === product.id ? (
                                    <div className="flex items-center gap-1.5">
                                      <input
                                        type="number"
                                        min="0"
                                        value={editStock}
                                        onChange={(e) => setEditStock(e.target.value)}
                                        className="w-16 text-xs px-2 py-1 rounded border border-zinc-400 bg-white focus:outline-none focus:border-zinc-900"
                                      />
                                      <span className="text-[11px] text-zinc-500">pcs</span>
                                    </div>
                                  ) : Number(product.stock || 0) <= 0 ? (
                                    <span className="inline-block text-[11px] font-medium px-2 py-0.5 rounded border bg-rose-50 text-rose-700 border-rose-200">
                                      Sold out • Auto-deletes in 24h
                                    </span>
                                  ) : (
                                    <span
                                      className={`inline-block text-[11px] font-medium px-2 py-0.5 rounded border ${
                                        Number(product.stock || 0) <= 5
                                          ? 'bg-amber-50 text-amber-800 border-amber-200'
                                          : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                                      }`}
                                    >
                                      {product.stock} available
                                    </span>
                                  )}
                                </td>
                                <td className="py-3 px-4 text-right">
                                  <div className="inline-flex items-center gap-1.5">
                                    {editingProductId === product.id ? (
                                      <>
                                        <button
                                          type="button"
                                          onClick={() => {
                                            if (onUpdateProduct) {
                                              onUpdateProduct(product.id, {
                                                price: Number(editPrice) || product.price,
                                                originalPrice: Math.max(
                                                  Number(product.originalPrice || 0),
                                                  Number(editPrice) || product.price
                                                ),
                                                stock: Math.max(0, Number(editStock))
                                              });
                                            }
                                            setEditingProductId(null);
                                          }}
                                          className="px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-medium"
                                        >
                                          Save
                                        </button>
                                        <button
                                          type="button"
                                          onClick={() => setEditingProductId(null)}
                                          className="px-2 py-1 rounded border border-zinc-300 bg-white text-zinc-600 text-xs"
                                        >
                                          Cancel
                                        </button>
                                      </>
                                    ) : (
                                      <>
                                        {onUpdateProduct && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setEditingProductId(product.id);
                                              setEditPrice(String(product.price));
                                              setEditStock(String(product.stock || 0));
                                            }}
                                            className="px-2 py-1 rounded border border-zinc-200 bg-white hover:bg-zinc-100 text-zinc-700 text-xs font-medium inline-flex items-center gap-1"
                                            title="Edit price or restock"
                                          >
                                            <Pencil className="w-3 h-3" />
                                            <span>Edit / Restock</span>
                                          </button>
                                        )}
                                        {onDeleteProduct && (
                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (window.confirm(`Remove "${product.name}" from inventory?`)) {
                                                onDeleteProduct(product.id);
                                              }
                                            }}
                                            className={`px-2.5 py-1 rounded text-xs font-medium transition-colors inline-flex items-center gap-1 ${
                                              Number(product.stock || 0) <= 0
                                                ? 'bg-rose-600 hover:bg-rose-700 text-white'
                                                : 'text-zinc-500 hover:text-rose-600 hover:bg-rose-50'
                                            }`}
                                            title="Delete product"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                            {Number(product.stock || 0) <= 0 && <span>Delete Now</span>}
                                          </button>
                                        )}
                                      </>
                                    )}
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    );
                  })()}
                </>
              )}
            </div>
          )}

          {/* ==================== 3B. SOLD / DELIVERED ITEMS SECTION ==================== */}
          {activeSection === 'sold' && (
            <div className="space-y-4">
              {/* Sold Accounting Summary */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
                <div className="bg-white rounded-lg border border-zinc-200 p-3.5">
                  <span className="text-[11px] font-medium text-zinc-500">Total Sold</span>
                  <p className="text-xl font-semibold text-zinc-900 mt-0.5">
                    {metrics.totalSoldPieces} pcs
                  </p>
                </div>
                <div className="bg-white rounded-lg border border-zinc-200 p-3.5">
                  <span className="text-[11px] font-medium text-zinc-500">Clothes Sold</span>
                  <p className="text-xl font-semibold text-zinc-900 mt-0.5">{metrics.clothesSold}</p>
                </div>
                <div className="bg-white rounded-lg border border-zinc-200 p-3.5">
                  <span className="text-[11px] font-medium text-zinc-500">Shoes Sold</span>
                  <p className="text-xl font-semibold text-zinc-900 mt-0.5">{metrics.shoesSold}</p>
                </div>
                <div className="bg-white rounded-lg border border-zinc-200 p-3.5">
                  <span className="text-[11px] font-medium text-zinc-500">Bags Sold</span>
                  <p className="text-xl font-semibold text-zinc-900 mt-0.5">{metrics.bagsSold}</p>
                </div>
                <div className="bg-white rounded-lg border border-zinc-200 p-3.5 col-span-2 sm:col-span-1">
                  <span className="text-[11px] font-medium text-zinc-500">Delivered Revenue</span>
                  <p className="text-lg font-semibold text-emerald-700 mt-0.5">
                    {formatCurrency(metrics.deliveredRevenue)}
                  </p>
                </div>
              </div>

              {/* Delivered / Sold Items Table */}
              <div className="bg-white rounded-lg border border-zinc-200 overflow-x-auto">
                <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-zinc-900">
                    Delivered & Sold Items Log ({soldItemsList.length})
                  </h2>
                  <span className="text-xs text-zinc-500">
                    Available right now: <strong className="text-zinc-900">{metrics.totalAvailablePieces} pcs</strong>
                  </span>
                </div>

                {soldItemsList.length === 0 ? (
                  <div className="p-12 text-center">
                    <CheckCircle2 className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                    <p className="text-sm font-medium text-zinc-700">No delivered items yet</p>
                    <p className="text-xs text-zinc-500 mt-1 max-w-md mx-auto">
                      When an order reaches the customer and you mark it as <strong>Delivered</strong> in Orders, the item automatically deducts from Available Stock and appears here permanently.
                    </p>
                  </div>
                ) : (
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                        <th className="py-3 px-4">Item Sold</th>
                        <th className="py-3 px-4">Category</th>
                        <th className="py-3 px-4">Qty</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Order / Date</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 text-xs">
                      {soldItemsList.map((item) => (
                        <tr key={item.key} className="hover:bg-zinc-50/70">
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={item.image}
                                alt={item.name}
                                className="w-9 h-9 rounded object-cover border border-zinc-200 shrink-0"
                              />
                              <div>
                                <p className="font-medium text-zinc-900">{item.name}</p>
                                {(item.selectedSize || item.selectedColor) && (
                                  <span className="text-[10px] text-zinc-500">
                                    {[item.selectedSize, item.selectedColor].filter(Boolean).join(' • ')}
                                  </span>
                                )}
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 capitalize text-zinc-600">{item.category}</td>
                          <td className="py-3 px-4 font-semibold text-zinc-900">{item.quantity}</td>
                          <td className="py-3 px-4">
                            <p className="font-medium text-zinc-800">{item.customerName}</p>
                            <p className="text-[11px] text-zinc-400">{item.customerCity}</p>
                          </td>
                          <td className="py-3 px-4">
                            <span className="font-mono text-zinc-800 block">#{item.orderId}</span>
                            <span className="text-[11px] text-zinc-400">
                              {new Date(item.deliveredDate).toLocaleDateString()}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-semibold text-emerald-700">
                            {formatCurrency(item.lineTotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>
            </div>
          )}

          {/* ==================== 4. CUSTOMERS SECTION ==================== */}
          {activeSection === 'customers' && (
            <div className="bg-white rounded-lg border border-zinc-200 overflow-x-auto">
              <div className="px-4 py-3 border-b border-zinc-200 flex items-center justify-between">
                <h2 className="text-sm font-semibold text-zinc-900">
                  Customer Directory ({customersList.length})
                </h2>
              </div>

              {customersList.length === 0 ? (
                <div className="p-12 text-center">
                  <Users className="w-8 h-8 text-zinc-300 mx-auto mb-2" />
                  <p className="text-sm font-medium text-zinc-700">No customers yet</p>
                  <p className="text-xs text-zinc-500 mt-1">
                    Customers who place orders will automatically be organized here.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="border-b border-zinc-200 bg-zinc-50 text-[11px] font-semibold text-zinc-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Customer</th>
                      <th className="py-3 px-4">Location</th>
                      <th className="py-3 px-4">Orders</th>
                      <th className="py-3 px-4">Total Spent</th>
                      <th className="py-3 px-4 text-right">Contact</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100 text-xs">
                    {customersList.map((c, idx) => (
                      <tr key={idx} className="hover:bg-zinc-50/70">
                        <td className="py-3 px-4">
                          <p className="font-medium text-zinc-900">{c.name}</p>
                          <p className="text-[11px] text-zinc-500 font-mono">{c.phone}</p>
                        </td>
                        <td className="py-3 px-4 text-zinc-600">
                          {c.city}, {c.state}
                          {c.landmark && (
                            <span className="block text-[11px] text-zinc-400 truncate max-w-[200px]">
                              {c.landmark}
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-4 font-medium text-zinc-800">{c.orderCount}</td>
                        <td className="py-3 px-4 font-semibold text-zinc-900">
                          {formatCurrency(c.totalSpent)}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                            <a
                              href={`tel:${c.phone}`}
                              className="px-2.5 py-1 rounded border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 font-medium"
                            >
                              Call
                            </a>
                            <a
                              href={buildWhatsAppUrl(
                                c.whatsapp,
                                `Hello ${c.name}, this is Victory Boutique checking in regarding your order.`
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="px-2.5 py-1 rounded bg-zinc-900 hover:bg-zinc-800 text-white font-medium"
                            >
                              WhatsApp
                            </a>
                            <button
                              type="button"
                              disabled={generatingCoupon}
                              onClick={() => handleSendLuckyCouponToCustomer(c)}
                              className="px-2.5 py-1 rounded border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-900 font-medium"
                              title="Generate a unique one-time 10% code and send via WhatsApp"
                            >
                              Send Lucky Code
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {/* ==================== 5. STORE & BANK SETTINGS ==================== */}
          {activeSection === 'settings' && (
            <div className="max-w-2xl space-y-4">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveSettings && onSaveSettings(settingsForm);
                }}
                className="bg-white rounded-lg border border-zinc-200 p-5 space-y-4"
              >
                <div className="flex items-center justify-between border-b border-zinc-200 pb-3">
                  <div className="flex items-center gap-2.5">
                    <Building2 className="w-4 h-4 text-zinc-600" />
                    <h2 className="text-sm font-semibold text-zinc-900">
                      Receiving Bank Account & Storefront Banner
                    </h2>
                  </div>
                  <span className="inline-flex items-center gap-1.5 text-emerald-700 text-[11px] font-medium">
                    <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                    Neon Connected
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={settingsForm.bankName}
                      onChange={(e) => setSettingsForm({ ...settingsForm, bankName: e.target.value })}
                      className="w-full px-3 py-2 rounded-md border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:border-zinc-900"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-zinc-600 font-medium block mb-1">Account Number</label>
                    <input
                      type="text"
                      value={settingsForm.accountNumber}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, accountNumber: e.target.value })
                      }
                      className="w-full font-mono px-3 py-2 rounded-md border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:border-zinc-900"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-zinc-600 font-medium block mb-1">Account Name</label>
                    <input
                      type="text"
                      value={settingsForm.accountName}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, accountName: e.target.value })
                      }
                      className="w-full px-3 py-2 rounded-md border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:border-zinc-900"
                      required
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-zinc-600 font-medium block mb-1">
                      Storefront Top Announcement Banner
                    </label>
                    <input
                      type="text"
                      value={settingsForm.announcementText}
                      onChange={(e) =>
                        setSettingsForm({ ...settingsForm, announcementText: e.target.value })
                      }
                      placeholder="e.g. Free delivery on orders above ₦70,000!"
                      className="w-full px-3 py-2 rounded-md border border-zinc-300 bg-white text-zinc-900 focus:outline-none focus:border-zinc-900"
                      required
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 text-white text-xs font-medium"
                  >
                    Save Store Settings
                  </button>
                </div>
              </form>

              {/* One-Time Self-Destructing Coupon Generator (Visible ONLY to Admin) */}
              <div className="bg-white rounded-lg border border-zinc-200 p-5 space-y-4">
                <div className="border-b border-zinc-200 pb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-zinc-900">
                      One-Time Top-Buyer Coupon Generator (Self-Destructing)
                    </h2>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Each code works strictly ONCE and expires permanently after checkout — cannot be reused or shared.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={fetchCoupons}
                    className="text-xs text-zinc-500 hover:text-zinc-900 flex items-center gap-1"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    Refresh
                  </button>
                </div>

                {/* Generator Controls */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <select
                    value={newCouponDiscount}
                    onChange={(e) => setNewCouponDiscount(Number(e.target.value))}
                    className="text-xs px-3 py-2 rounded-md border border-zinc-300 bg-white font-medium text-zinc-800 focus:outline-none focus:border-zinc-900"
                  >
                    <option value={10}>10% OFF (Lucky Buyer)</option>
                    <option value={20}>20% OFF (VIP Reward)</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Lucky buyer name (optional, e.g. Chioma)"
                    value={newCouponBuyer}
                    onChange={(e) => setNewCouponBuyer(e.target.value)}
                    className="flex-1 text-xs px-3 py-2 rounded-md border border-zinc-300 bg-white focus:outline-none focus:border-zinc-900"
                  />
                  <button
                    type="button"
                    disabled={generatingCoupon}
                    onClick={() => handleGenerateCoupon(newCouponDiscount, newCouponBuyer)}
                    className="px-4 py-2 rounded-md bg-zinc-900 hover:bg-zinc-800 disabled:bg-zinc-400 text-white text-xs font-medium whitespace-nowrap"
                  >
                    {generatingCoupon ? 'Generating...' : 'Generate 1-Time Code'}
                  </button>
                </div>

                {/* Generated Coupons List */}
                {coupons.length === 0 ? (
                  <p className="text-xs text-zinc-500 bg-zinc-50 border border-zinc-200 rounded-md p-4 text-center">
                    No one-time codes generated yet. Click <strong>Generate 1-Time Code</strong> above (or click <strong>Send Lucky Code</strong> in Customers).
                  </p>
                ) : (
                  <div className="divide-y divide-zinc-100 border border-zinc-200 rounded-md overflow-hidden">
                    {coupons.map((cp) => (
                      <div
                        key={cp.code}
                        className="px-3.5 py-2.5 bg-white flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`font-mono font-bold ${
                              cp.isUsed ? 'line-through text-zinc-400' : 'text-zinc-900'
                            }`}
                          >
                            {cp.code}
                          </span>
                          <span className="px-2 py-0.5 rounded bg-zinc-100 text-zinc-700 font-semibold text-[11px]">
                            {cp.discountPercent}% OFF
                          </span>
                          {cp.assignedTo && (
                            <span className="text-[11px] text-zinc-500">For: {cp.assignedTo}</span>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {cp.isUsed ? (
                            <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200">
                              Used {cp.usedByOrderId ? `(#${cp.usedByOrderId})` : ''} • Expired
                            </span>
                          ) : (
                            <>
                              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                                Active (1 use left)
                              </span>
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(cp.code);
                                  setCopiedCode(cp.code);
                                  setTimeout(() => setCopiedCode(''), 2000);
                                }}
                                className="px-2 py-1 rounded border border-zinc-300 bg-white hover:bg-zinc-50 text-zinc-700 text-[11px] font-medium inline-flex items-center gap-1"
                              >
                                {copiedCode === cp.code ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    Copied
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    Copy
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteCoupon(cp.code)}
                                className="p-1 text-zinc-400 hover:text-rose-600"
                                title="Revoke code"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
