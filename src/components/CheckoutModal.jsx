import React, { useState, useEffect } from 'react';
import { 
  X, MapPin, Phone, User, Home, ShieldCheck, 
  Building2, Smartphone, CheckCircle2, 
  AlertCircle, Lock, ArrowLeft, ArrowRight, Loader2, Navigation, Check, Copy, Upload, AlertTriangle, FileText, Search
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatPhone, getDeliveryFeeByState, isInterstateDelivery } from '../utils/formatters';
import { NIGERIAN_STATES } from '../data/products';

export default function CheckoutModal({
  isOpen,
  onClose,
  cartItems,
  pricing,
  storeSettings,
  onOrderSuccess
}) {
  if (!isOpen) return null;

  const { user } = useAuth();

  // Step 1: Customer Contact & Delivery Details
  // Step 2: Instant Bank Transfer Pre-Payment
  const [step, setStep] = useState(1);

  // Form Fields
  const [formData, setFormData] = useState({
    fullName: user?.name || '',
    primaryPhone: user?.phone || '',
    whatsappPhone: user?.phone || '',
    email: user?.email || '',
    streetAddress: user?.address || '',
    state: user?.state || 'Lagos',
    city: user?.city || '',
    landmark: user?.landmark || '',
    deliveryInstructions: ''
  });

  useEffect(() => {
    if (user) {
      setFormData((prev) => ({
        ...prev,
        fullName: prev.fullName || user.name || '',
        email: prev.email || user.email || '',
        primaryPhone: prev.primaryPhone || user.phone || '',
        whatsappPhone: prev.whatsappPhone || user.phone || '',
        streetAddress: prev.streetAddress || user.address || '',
        city: prev.city || user.city || '',
        state: prev.state || user.state || 'Lagos',
        landmark: prev.landmark || user.landmark || ''
      }));
    }
  }, [user]);

  const [formErrors, setFormErrors] = useState({});

  // Payment Channel Selection (Bank Transfer or USSD)
  const [paymentMethod, setPaymentMethod] = useState('transfer'); // 'transfer' | 'ussd'
  const [selectedUssdBank, setSelectedUssdBank] = useState('OPay');
  const [ussdBankSearch, setUssdBankSearch] = useState('');
  
  // Store Owner Official Bank Account Details (live from Admin Portal settings)
  const storeAccount = {
    bankName: storeSettings?.bankName || 'Moniepoint Microfinance Bank',
    accountNumber: storeSettings?.accountNumber || '8129482103',
    accountName: storeSettings?.accountName || 'Victory Boutique Luxury Ltd'
  };

  const [copiedAccount, setCopiedAccount] = useState(false);
  const [copiedAmount, setCopiedAmount] = useState(false);
  const [transferTimer, setTransferTimer] = useState(600); // 10 minutes session

  // Transfer Proof & Security Fields
  const [senderAccountName, setSenderAccountName] = useState('');
  const [senderBank, setSenderBank] = useState('');
  const [transactionRef, setTransactionRef] = useState('');
  const [proofFile, setProofFile] = useState(null);
  const [proofDataUrl, setProofDataUrl] = useState('');

  // State-based dynamic delivery fee
  const dynamicShippingFee = getDeliveryFeeByState(formData.state, pricing.subtotal);
  const dynamicGrandTotal = Math.max(
    0,
    Number(pricing.subtotal || 0) - Number(pricing.discountAmount || 0) + dynamicShippingFee
  );

  const handleReceiptUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      alert('Please choose a receipt image smaller than 4MB.');
      return;
    }
    setProofFile(file.name);
    const reader = new FileReader();
    reader.onload = () => setProofDataUrl(String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  // Loading / Processing State
  const [isProcessing, setIsProcessing] = useState(false);
  const [transferWarningAck, setTransferWarningAck] = useState(false);

  useEffect(() => {
    let interval = null;
    if (step === 2 && transferTimer > 0) {
      interval = setInterval(() => {
        setTransferTimer((prev) => (prev > 0 ? prev - 1 : 0));
      }, 1000);
    }
    return () => clearInterval(interval);
  }, [step, transferTimer]);

  const formatTimer = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const validateStep1 = () => {
    const errors = {};
    if (!formData.fullName.trim()) errors.fullName = 'Please enter your full name';
    if (!formData.primaryPhone.trim() || formData.primaryPhone.trim().length < 10) {
      errors.primaryPhone = 'Valid primary phone number is required for the delivery driver to call';
    }
    if (!formData.streetAddress.trim()) {
      errors.streetAddress = 'House/Apartment number and street address are required';
    }
    if (!formData.city.trim()) {
      errors.city = 'Please enter your city/town';
    }
    if (!formData.landmark.trim()) {
      errors.landmark = 'Crucial: Please enter a nearby landmark, bus-stop, or building color to help driver locate you';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleNextToPayment = (e) => {
    e.preventDefault();
    if (validateStep1()) {
      setStep(2);
    }
  };

  // Complete Bank Transfer
  const handleBankTransferPaid = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      completeOrder(
        `Bank Transfer to ${storeAccount.bankName}`,
        'Awaiting Store Credit Confirmation'
      );
    }, 1600);
  };

  // Complete USSD
  const handleUssdPaid = () => {
    setIsProcessing(true);
    setTimeout(() => {
      setIsProcessing(false);
      completeOrder(`USSD Transfer (${selectedUssdBank})`, 'Awaiting Store Credit Confirmation');
    }, 1400);
  };

  const completeOrder = (verifiedPaymentMethod, paymentStatus) => {
    const orderId = 'VB-' + Math.floor(100000 + Math.random() * 900000);
    const newOrder = {
      id: orderId,
      userId: user?.id || null,
      date: new Date().toISOString(),
      customer: {
        ...formData,
        primaryPhone: formatPhone(formData.primaryPhone),
        whatsappPhone: formatPhone(formData.whatsappPhone || formData.primaryPhone)
      },
      items: cartItems,
      pricing: {
        ...pricing,
        shippingFee: dynamicShippingFee,
        grandTotal: dynamicGrandTotal
      },
      payment: {
        method: verifiedPaymentMethod,
        status: paymentStatus || 'Awaiting Store Credit Confirmation',
        senderName: senderAccountName || formData.fullName,
        senderBank: senderBank || 'Bank Transfer',
        transactionRef: transactionRef || 'TX-' + Date.now().toString().slice(-6),
        hasProofUploaded: !!proofDataUrl,
        proofImage: proofDataUrl || null,
        paidAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        reference: 'REF-' + Math.random().toString(36).substring(2, 10).toUpperCase()
      },
      deliveryStatus: 'Payment Verification Pending', // Initial state until merchant confirms bank alert!
      riderNote: 'HOLD DISPATCH until bank credit alert is confirmed by store manager. Landmark: ' + formData.landmark
    };

    onOrderSuccess(newOrder);
  };

  const copyToClipboard = (text, type = 'account') => {
    navigator.clipboard.writeText(text);
    if (type === 'account') {
      setCopiedAccount(true);
      setTimeout(() => setCopiedAccount(false), 2000);
    } else {
      setCopiedAmount(true);
      setTimeout(() => setCopiedAmount(false), 2000);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-stone-950/70 backdrop-blur-sm overflow-y-auto animate-fadeIn">
      <div 
        className="relative bg-white rounded-3xl max-w-2xl w-full overflow-hidden shadow-2xl border border-stone-100 my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-stone-900 text-white p-5 sm:p-6 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-semibold text-amber-300 uppercase tracking-wider">
              <ShieldCheck className="w-4 h-4" />
              <span>Step {step} of 2 • Victory Boutique Checkout</span>
            </div>
            <h2 className="font-serif text-xl sm:text-2xl font-bold mt-1">
              {step === 1 ? 'Delivery Location & Contact Details' : 'Bank Transfer Pre-Payment'}
            </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-full hover:bg-stone-800 text-stone-300 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Mandatory Pre-Payment Alert Bar */}
        <div className="bg-amber-50 border-b border-amber-200/80 px-5 py-2.5 text-xs text-amber-950 flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <div>
            <strong className="font-semibold text-amber-900">Pre-Payment Required Before Dispatch:</strong>
            <span className="text-stone-700 ml-1">
              Store managers confirm incoming bank credit before handing packages to dispatch riders.
            </span>
          </div>
        </div>

        <div className="p-5 sm:p-7 max-h-[75vh] overflow-y-auto">
          {/* STEP 1: CONTACT & DELIVERY ADDRESS */}
          {step === 1 && (
            <form onSubmit={handleNextToPayment} className="space-y-4">
              {user && (
                <div className="mb-3 px-3.5 py-2 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-semibold flex items-center justify-between">
                  <span>✓ Delivery details pre-filled from your account (<strong>{user.email}</strong>)</span>
                  <span className="text-[10px] text-emerald-700 font-bold uppercase bg-white px-2 py-0.5 rounded shadow-xs">Logged In</span>
                </div>
              )}

              <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200/80 mb-4">
                <h3 className="text-xs font-extrabold uppercase text-stone-700 tracking-wider flex items-center gap-2 mb-3">
                  <User className="w-4 h-4 text-boutique-600" />
                  Receiver Contact Information
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {/* Full Name */}
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Receiver Full Name *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Victoria Adebayo"
                      value={formData.fullName}
                      onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                      className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-boutique-500 ${
                        formErrors.fullName ? 'border-rose-500 bg-rose-50/30' : 'border-stone-200'
                      }`}
                    />
                    {formErrors.fullName && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.fullName}</p>
                    )}
                  </div>

                  {/* Primary Phone */}
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                      <Phone className="w-3.5 h-3.5 text-emerald-600" />
                      Primary Phone Number *
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. 0803 123 4567"
                      value={formData.primaryPhone}
                      onChange={(e) => setFormData({ ...formData, primaryPhone: e.target.value })}
                      className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-boutique-500 ${
                        formErrors.primaryPhone ? 'border-rose-500 bg-rose-50/30' : 'border-stone-200'
                      }`}
                    />
                    <span className="text-[10px] text-emerald-700 font-medium block mt-0.5">
                      ✓ Driver will call this number when arriving
                    </span>
                    {formErrors.primaryPhone && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.primaryPhone}</p>
                    )}
                  </div>

                  {/* WhatsApp / Alt Phone */}
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                      WhatsApp / Backup Phone (Optional)
                    </label>
                    <input
                      type="tel"
                      placeholder="e.g. 0812 987 6543"
                      value={formData.whatsappPhone}
                      onChange={(e) => setFormData({ ...formData, whatsappPhone: e.target.value })}
                      className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-boutique-500"
                    />
                    <span className="text-[10px] text-stone-500 block mt-0.5">
                      For dispatch status updates on WhatsApp
                    </span>
                  </div>
                </div>
              </div>

              {/* Delivery Address Box */}
              <div className="bg-stone-50 p-4 rounded-2xl border border-stone-200/80">
                <h3 className="text-xs font-extrabold uppercase text-stone-700 tracking-wider flex items-center gap-2 mb-3">
                  <MapPin className="w-4 h-4 text-boutique-600" />
                  Exact Delivery Location & Address
                </h3>

                <div className="space-y-3">
                  {/* Street Address */}
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1 flex items-center gap-1">
                      <Home className="w-3.5 h-3.5 text-stone-500" />
                      Street Address & House / Flat No. *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Flat 4B, Plot 12, Admiralty Way, Lekki Phase 1"
                      value={formData.streetAddress}
                      onChange={(e) => setFormData({ ...formData, streetAddress: e.target.value })}
                      className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-boutique-500 ${
                        formErrors.streetAddress ? 'border-rose-500 bg-rose-50/30' : 'border-stone-200'
                      }`}
                    />
                    {formErrors.streetAddress && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.streetAddress}</p>
                    )}
                  </div>

                  {/* State & City */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        State / Region *
                      </label>
                      <select
                        value={formData.state}
                        onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                        className="w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-boutique-500"
                      >
                        {NIGERIAN_STATES.map((st) => (
                          <option key={st} value={st}>{st}</option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-xs font-bold text-stone-700 mb-1">
                        City / Area / Town *
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Lekki / Ikeja / Garki"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border bg-white focus:outline-none focus:ring-2 focus:ring-boutique-500 ${
                          formErrors.city ? 'border-rose-500 bg-rose-50/30' : 'border-stone-200'
                        }`}
                      />
                      {formErrors.city && (
                        <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.city}</p>
                      )}
                    </div>
                  </div>

                  {/* Landmark / Directions (CRITICAL) */}
                  <div>
                    <label className="block text-xs font-bold text-amber-900 mb-1 flex items-center gap-1.5">
                      <Navigation className="w-3.5 h-3.5 text-amber-600" />
                      Nearest Landmark or Delivery Guide (Crucial for Rider) *
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Directly opposite Total Energies filling station, black gate with gold numbers"
                      value={formData.landmark}
                      onChange={(e) => setFormData({ ...formData, landmark: e.target.value })}
                      className={`w-full text-xs sm:text-sm px-3.5 py-2.5 rounded-xl border bg-amber-50/40 focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                        formErrors.landmark ? 'border-rose-500 bg-rose-50/30' : 'border-amber-300'
                      }`}
                    />
                    <span className="text-[11px] text-amber-800 block mt-1">
                      💡 Tip: Mentioning a bus-stop, supermarket, church, or building color helps dispatch riders locate you in minutes without getting lost!
                    </span>
                    {formErrors.landmark && (
                      <p className="text-[11px] text-rose-600 mt-1 font-medium">{formErrors.landmark}</p>
                    )}
                  </div>

                  {/* Special Notes */}
                  <div>
                    <label className="block text-xs font-bold text-stone-700 mb-1">
                      Delivery Note for Driver (Optional)
                    </label>
                    <input
                      type="text"
                      placeholder="e.g. Ring the doorbell or call me 10 mins before reaching"
                      value={formData.deliveryInstructions}
                      onChange={(e) => setFormData({ ...formData, deliveryInstructions: e.target.value })}
                      className="w-full text-xs sm:text-sm px-3.5 py-2 rounded-xl border border-stone-200 bg-white focus:outline-none focus:ring-2 focus:ring-boutique-500"
                    />
                  </div>
                </div>
              </div>

              {/* Order Amount Preview */}
              <div className="bg-boutique-50/60 p-4 rounded-2xl border border-boutique-200 flex items-center justify-between">
                <div>
                  <span className="text-xs text-stone-600 block">Total Amount to Pay:</span>
                  <span className="text-xl font-extrabold text-boutique-900">{formatCurrency(pricing.grandTotal)}</span>
                </div>
                <div className="text-right text-xs text-stone-500">
                  <span>{cartItems.length} Boutique Items</span>
                  <span className="block text-emerald-700 font-semibold">Ready for Packing</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-4 bg-stone-900 hover:bg-boutique-700 text-white rounded-2xl font-bold text-sm tracking-wide shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 group"
              >
                <span>Continue to Bank Transfer ({formatCurrency(pricing.grandTotal)})</span>
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </button>
            </form>
          )}

          {/* STEP 2: INSTANT BANK TRANSFER PAYMENT */}
          {step === 2 && (
            <div className="space-y-5">
              {/* Receiver Summary Card */}
              <div className="bg-stone-50 p-3.5 rounded-2xl border border-stone-200 text-xs flex items-center justify-between">
                <div>
                  <span className="font-bold text-stone-900 block">{formData.fullName}</span>
                  <span className="text-stone-500 flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3 text-emerald-600" />
                    {formData.primaryPhone} • {formData.city}, {formData.state}
                  </span>
                </div>
                <button
                  onClick={() => setStep(1)}
                  className="text-boutique-600 hover:underline font-semibold flex items-center gap-1"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  Edit Address
                </button>
              </div>

              {/* Payment Method Tabs */}
              <div>
                <label className="block text-xs font-extrabold text-stone-800 uppercase tracking-wider mb-2">
                  Select Pre-Payment Channel:
                </label>
                <div className="grid grid-cols-2 gap-2.5 sm:gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentMethod('transfer')}
                    className={`py-3 px-2.5 sm:px-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center text-center gap-1 transition-all ${
                      paymentMethod === 'transfer'
                        ? 'border-boutique-600 bg-boutique-50/80 text-boutique-900 ring-2 ring-boutique-500/20 shadow-sm'
                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                    }`}
                  >
                    <Building2 className="w-5 h-5 sm:w-6 sm:h-6 text-boutique-600 shrink-0" />
                    <span className="text-xs sm:text-sm leading-tight">Direct Bank Transfer</span>
                    <span className="text-[10px] text-stone-400 font-normal leading-tight">To store bank account</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentMethod('ussd')}
                    className={`py-3 px-2.5 sm:px-3 rounded-2xl border text-xs font-bold flex flex-col items-center justify-center text-center gap-1 transition-all ${
                      paymentMethod === 'ussd'
                        ? 'border-boutique-600 bg-boutique-50/80 text-boutique-900 ring-2 ring-boutique-500/20 shadow-sm'
                        : 'border-stone-200 bg-white text-stone-600 hover:border-stone-300'
                    }`}
                  >
                    <Smartphone className="w-5 h-5 sm:w-6 sm:h-6 text-boutique-600 shrink-0" />
                    <span className="text-xs sm:text-sm leading-tight">USSD Bank Code</span>
                    <span className="text-[10px] text-stone-400 font-normal leading-tight">Quick dial on phone</span>
                  </button>
                </div>
              </div>

              {/* OPTION 1: DIRECT BANK TRANSFER */}
              {paymentMethod === 'transfer' && (
                <div className="bg-stone-50 p-5 rounded-2xl border border-stone-200 space-y-4">
                  {/* Amount to transfer card */}
                  <div className="bg-gradient-to-r from-stone-900 via-boutique-950 to-stone-900 text-white p-5 rounded-2xl text-center shadow-md relative overflow-hidden">
                    <span className="text-amber-300 uppercase tracking-widest text-[10px] font-bold block">
                      Transfer Exact Total:
                    </span>
                    <div className="flex items-center justify-center gap-2 mt-1">
                      <h3 className="text-3xl font-extrabold font-sans text-white">
                        {formatCurrency(dynamicGrandTotal)}
                      </h3>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(dynamicGrandTotal.toString(), 'amount')}
                        className="p-1.5 bg-stone-800 hover:bg-stone-700 text-amber-300 rounded-lg text-xs"
                        title="Copy Amount"
                      >
                        {copiedAmount ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    <p className="text-[11px] text-stone-300 mt-1">
                      {isInterstateDelivery(formData.state) ? (
                        <>
                          Includes interstate bus waybill to <strong>{formData.state}</strong>:{' '}
                          <strong className="text-amber-300">{formatCurrency(dynamicShippingFee)}</strong>
                        </>
                      ) : (
                        <>
                          Includes delivery within <strong>{formData.state}</strong>:{' '}
                          {dynamicShippingFee === 0 ? 'FREE' : formatCurrency(dynamicShippingFee)}
                        </>
                      )}
                    </p>
                    {isInterstateDelivery(formData.state) && (
                      <p className="text-[10px] text-amber-200/90 mt-1.5 max-w-md mx-auto leading-relaxed">
                        Interstate Waybill Notice: Your package is sent via transport bus to {formData.state}. Once the bus arrives in your state, we will call your phone so you can pick up your items at the park.
                      </p>
                    )}

                    <div className="inline-flex items-center gap-1.5 bg-amber-400/20 text-amber-200 text-[11px] font-semibold px-3 py-0.5 rounded-full mt-2">
                      <span>Session timer:</span>
                      <strong className="font-mono text-amber-300">{formatTimer(transferTimer)}</strong>
                    </div>
                  </div>

                  {/* Bank Account Details Card */}
                  <div className="bg-white p-4 sm:p-5 rounded-2xl border border-stone-200 space-y-3.5 shadow-sm overflow-hidden">
                    <div className="flex justify-between items-center gap-3 text-xs">
                      <span className="text-stone-500 font-medium shrink-0">Bank Name:</span>
                      <span className="font-extrabold text-stone-900 text-sm text-right">{storeAccount.bankName}</span>
                    </div>

                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-2 text-xs pt-2.5 border-t border-stone-100">
                      <span className="text-stone-500 font-medium">Account Number:</span>
                      <div className="flex items-center justify-between sm:justify-end gap-2 bg-stone-50 sm:bg-transparent px-3 py-2 sm:p-0 rounded-xl border border-stone-200/80 sm:border-0">
                        <span className="font-mono font-extrabold text-sm sm:text-xl text-stone-950 tracking-wider whitespace-nowrap">
                          {storeAccount.accountNumber}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyToClipboard(storeAccount.accountNumber, 'account')}
                          className="px-2.5 py-1.5 bg-white sm:bg-boutique-50 hover:bg-boutique-100 text-boutique-800 font-bold text-xs rounded-lg transition-colors border border-boutique-200 flex items-center gap-1 shadow-xs shrink-0 whitespace-nowrap"
                        >
                          {copiedAccount ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                              Copied!
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              Copy
                            </>
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex justify-between items-start gap-3 text-xs pt-2.5 border-t border-stone-100">
                      <span className="text-stone-500 font-medium shrink-0">Account Name:</span>
                      <span className="font-bold text-stone-800 text-right">{storeAccount.accountName}</span>
                    </div>
                  </div>

                  {/* Transfer Verification Details (Sender Bank & Name) */}
                  <div className="bg-white p-4 rounded-xl border border-stone-200 space-y-3">
                    <h4 className="text-xs font-bold text-stone-800 flex items-center gap-1.5 uppercase tracking-wider">
                      <FileText className="w-3.5 h-3.5 text-boutique-600" />
                      Your Transfer Details (For Bank Reconciliation)
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-[11px] font-bold text-stone-600 mb-1">
                          Sender Name on Your Bank App:
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Victoria Adebayo"
                          value={senderAccountName}
                          onChange={(e) => setSenderAccountName(e.target.value)}
                          className="w-full text-xs px-3 py-2 rounded-lg border border-stone-200 bg-stone-50 focus:outline-none focus:bg-white focus:ring-1 focus:ring-boutique-500"
                        />
                      </div>

                      <div>
                        <label className="block text-[11px] font-bold text-stone-600 mb-1">
                          Bank Used:
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. GTBank / OPay / Kuda / Zenith"
                          value={senderBank}
                          onChange={(e) => setSenderBank(e.target.value)}
                          className="w-full text-xs px-3 py-2 rounded-lg border border-stone-200 bg-stone-50 focus:outline-none focus:bg-white focus:ring-1 focus:ring-boutique-500"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-stone-600 mb-1">
                        Bank Transaction Ref / Session ID (Optional):
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. 00001324082910..."
                        value={transactionRef}
                        onChange={(e) => setTransactionRef(e.target.value)}
                        className="w-full text-xs font-mono px-3 py-2 rounded-lg border border-stone-200 bg-stone-50 focus:outline-none focus:bg-white focus:ring-1 focus:ring-boutique-500"
                      />
                    </div>

                    {/* Transfer Receipt Screenshot Upload */}
                    <div>
                      <label className="block text-[11px] font-bold text-stone-600 mb-1">
                        Upload Transfer Receipt Screenshot (Optional — speeds up verification):
                      </label>
                      <div className="flex items-center gap-3">
                        <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-stone-300 bg-stone-50 hover:bg-stone-100 text-xs font-semibold text-stone-700 transition-colors">
                          <Upload className="w-3.5 h-3.5 text-boutique-600" />
                          <span>{proofFile ? 'Change Screenshot' : 'Choose Receipt Image'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleReceiptUpload}
                            className="hidden"
                          />
                        </label>
                        {proofFile && (
                          <span className="text-[11px] text-emerald-700 font-medium truncate max-w-[180px]">
                            ✓ {proofFile}
                          </span>
                        )}
                      </div>
                      {proofDataUrl && (
                        <div className="mt-2 flex items-center gap-3 bg-stone-50 p-2 rounded-lg border border-stone-200">
                          <img
                            src={proofDataUrl}
                            alt="Transfer receipt preview"
                            className="w-12 h-12 rounded object-cover border border-stone-300"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setProofFile(null);
                              setProofDataUrl('');
                            }}
                            className="text-[11px] text-rose-600 hover:underline font-medium"
                          >
                            Remove receipt
                          </button>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Anti-Fraud / Verification Warning Box */}
                  <div className="p-3.5 bg-rose-50/80 rounded-xl border border-rose-200 text-xs text-rose-950 space-y-1.5">
                    <p className="font-bold text-rose-900 flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                      Important Store Policy Before Tapping:
                    </p>
                    <p className="text-[11px] text-stone-700 leading-relaxed">
                      Packages are dispatched <strong>strictly after our store manager confirms your incoming bank credit alert</strong>. Tapping without sending the money will result in the order being placed on hold and flagged.
                    </p>
                  </div>

                  {/* Confirm Transfer CTA */}
                  <button
                    onClick={handleBankTransferPaid}
                    disabled={isProcessing}
                    className="w-full px-4 py-3.5 bg-emerald-700 hover:bg-emerald-800 active:scale-[0.99] text-white rounded-xl font-bold text-xs sm:text-sm tracking-wide shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 text-center"
                  >
                    {isProcessing ? (
                      <>
                        <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin text-white shrink-0" />
                        <span>Submitting Transfer...</span>
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
                        <span>I Have Sent The Transfer • {formatCurrency(dynamicGrandTotal)}</span>
                      </>
                    )}
                  </button>
                </div>
              )}

              {/* OPTION 2: USSD WITH SEARCHABLE NIGERIAN BANKS */}
              {paymentMethod === 'ussd' && (() => {
                const isStoreOpay = String(storeAccount.bankName || '').toLowerCase().includes('opay');
                const amt = dynamicGrandTotal;
                const acc = storeAccount.accountNumber;
                const ussdBanks = [
                  { name: 'OPay', code: isStoreOpay ? `*955*1*${amt}*${acc}#` : `*955*2*${amt}*${acc}#` },
                  { name: 'PalmPay', code: `*861#` },
                  { name: 'Moniepoint MFB', code: `*5573#` },
                  { name: 'GTBank (Guaranty Trust)', code: `*737*2*${amt}*${acc}#` },
                  { name: 'Access Bank', code: `*901*2*${amt}*${acc}#` },
                  { name: 'Zenith Bank', code: `*966*${amt}*${acc}#` },
                  { name: 'UBA (United Bank for Africa)', code: `*919*4*${acc}*${amt}#` },
                  { name: 'First Bank of Nigeria', code: `*894*${amt}*${acc}#` },
                  { name: 'Fidelity Bank', code: `*770*${acc}*${amt}#` },
                  { name: 'Union Bank', code: `*826*2*${amt}*${acc}#` },
                  { name: 'FCMB (First City Monument Bank)', code: `*329*${amt}*${acc}#` },
                  { name: 'Wema Bank / ALAT', code: `*945*${acc}*${amt}#` },
                  { name: 'Sterling Bank', code: `*822*5*${amt}*${acc}#` },
                  { name: 'Polaris Bank', code: `*833*${amt}*${acc}#` },
                  { name: 'Stanbic IBTC Bank', code: `*909*22*${amt}*${acc}#` },
                  { name: 'Ecobank Nigeria', code: `*326#` },
                  { name: 'Keystone Bank', code: `*7111*${amt}*${acc}#` },
                  { name: 'Unity Bank', code: `*7799*2*${acc}*${amt}#` },
                  { name: 'Jaiz Bank', code: `*773*${amt}*${acc}#` },
                  { name: 'Heritage Bank', code: `*745*2*${amt}*${acc}#` },
                  { name: 'Globus Bank', code: `*989*1*${amt}*${acc}#` },
                  { name: 'TAJBank', code: `*898#` },
                  { name: 'Lotus Bank', code: `*5045#` },
                  { name: 'Parallex Bank', code: `*1242#` },
                  { name: 'Kuda Microfinance Bank', code: `*5573#` },
                  { name: 'Standard Chartered Bank', code: `*977#` }
                ];

                const filteredBanks = ussdBanks.filter((b) =>
                  b.name.toLowerCase().includes(ussdBankSearch.trim().toLowerCase())
                );
                const activeBankObj =
                  ussdBanks.find((b) => b.name === selectedUssdBank) || ussdBanks[0];
                const activeUssdCode = activeBankObj.code;

                return (
                  <div className="bg-stone-50 p-4 sm:p-5 rounded-2xl border border-stone-200 space-y-4 text-center">
                    <div className="w-11 h-11 rounded-full bg-boutique-100 text-boutique-700 mx-auto flex items-center justify-center">
                      <Smartphone className="w-5 h-5" />
                    </div>

                    {/* Searchable Bank Selector */}
                    <div className="text-left space-y-2">
                      <label className="block text-[11px] font-bold text-stone-700">
                        Search & Select Your Bank:
                      </label>
                      <div className="relative">
                        <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                          type="text"
                          placeholder="Search bank (e.g. OPay, PalmPay, Zenith, UBA...)"
                          value={ussdBankSearch}
                          onChange={(e) => setUssdBankSearch(e.target.value)}
                          className="w-full text-xs pl-8 pr-3 py-2 rounded-xl border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900"
                        />
                      </div>

                      <div className="max-h-36 overflow-y-auto rounded-xl border border-stone-200 bg-white divide-y divide-stone-100">
                        {filteredBanks.length === 0 ? (
                          <p className="text-xs text-stone-400 p-3 text-center">
                            No bank found matching "{ussdBankSearch}"
                          </p>
                        ) : (
                          filteredBanks.map((bank) => {
                            const isSelected = bank.name === activeBankObj.name;
                            return (
                              <button
                                key={bank.name}
                                type="button"
                                onClick={() => setSelectedUssdBank(bank.name)}
                                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between transition-colors ${
                                  isSelected
                                    ? 'bg-stone-900 text-white font-bold'
                                    : 'text-stone-700 hover:bg-stone-50 font-medium'
                                }`}
                              >
                                <span>{bank.name}</span>
                                {isSelected && <Check className="w-3.5 h-3.5 text-amber-300 shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <p className="text-xs text-stone-500">
                        Dial this <strong>{activeBankObj.name}</strong> code from your bank-registered SIM (select <strong>{storeAccount.bankName}</strong> as destination bank):
                      </p>
                      <div className="w-full font-mono text-sm sm:text-lg font-extrabold text-boutique-900 bg-white py-3 px-3 rounded-xl border border-boutique-200 break-all">
                        {activeUssdCode}
                      </div>
                      <button
                        type="button"
                        onClick={() => copyToClipboard(activeUssdCode, 'account')}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-boutique-50 border border-stone-300 text-xs font-semibold text-stone-800"
                      >
                        {copiedAccount ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-emerald-600" />
                            USSD Code Copied!
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            Copy USSD Code
                          </>
                        )}
                      </button>
                    </div>

                    <button
                      onClick={handleUssdPaid}
                      disabled={isProcessing}
                      className="w-full px-4 py-3.5 bg-stone-900 hover:bg-boutique-700 text-white rounded-xl font-bold text-xs sm:text-sm tracking-wide shadow-md transition-all flex items-center justify-center gap-2"
                    >
                      {isProcessing ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                          <span>Confirming USSD Payment...</span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 shrink-0" />
                          <span>Confirm USSD Payment • {formatCurrency(dynamicGrandTotal)}</span>
                        </>
                      )}
                    </button>
                  </div>
                );
              })()}

              {/* Trust Badges */}
              <div className="pt-2 flex items-center justify-center gap-6 text-[11px] text-stone-500 font-medium">
                <span className="flex items-center gap-1">
                  <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                  Verified Business Account
                </span>
                <span className="flex items-center gap-1">
                  <Lock className="w-3.5 h-3.5 text-boutique-600" />
                  Pre-Payment Required Before Dispatch
                </span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
