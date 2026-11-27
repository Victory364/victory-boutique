import React, { useState } from 'react';
import { X, Eye, EyeOff, Loader2, ChevronDown, ChevronUp, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { NIGERIAN_STATES } from '../data/products';
import { API_BASE } from '../utils/api';

export default function AuthModal({ isOpen, onClose, initialMode = 'login', onSuccess }) {
  if (!isOpen) return null;

  const { login, register, loading } = useAuth();
  const [mode, setMode] = useState(initialMode); // 'login' | 'register' | 'forgot'
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [showAddressFields, setShowAddressFields] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const [loginData, setLoginData] = useState({
    email: '',
    password: ''
  });

  const [registerData, setRegisterData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    address: '',
    city: '',
    state: 'Lagos',
    landmark: ''
  });

  const [resetData, setResetData] = useState({
    email: '',
    phone: '',
    newPassword: '',
    confirmPassword: ''
  });

  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleLoginSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    const res = await login(loginData.email, loginData.password);
    if (res.success) {
      setSuccessMessage('Welcome back, ' + res.user.name.split(' ')[0] + '.');
      setTimeout(() => {
        onSuccess && onSuccess(res.user);
        onClose();
      }, 600);
    } else {
      setErrorMessage(res.error || 'The email or password you entered is incorrect.');
    }
  };

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');

    if (!registerData.name || !registerData.email || !registerData.phone || !registerData.password) {
      setErrorMessage('Please complete all required fields.');
      return;
    }

    if (registerData.password.length < 6) {
      setErrorMessage('Password must be at least 6 characters.');
      return;
    }

    const res = await register(registerData);
    if (res.success) {
      setSuccessMessage('Your account has been created.');
      setTimeout(() => {
        onSuccess && onSuccess(res.user);
        onClose();
      }, 700);
    } else {
      setErrorMessage(res.error || 'Could not create account. Please try again.');
    }
  };

  const handleResetSubmit = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (!resetData.email || !resetData.phone || !resetData.newPassword) {
      setErrorMessage('Please complete all fields.');
      return;
    }

    if (resetData.newPassword.length < 6) {
      setErrorMessage('New password must be at least 6 characters.');
      return;
    }

    if (resetData.newPassword !== resetData.confirmPassword) {
      setErrorMessage('Passwords do not match.');
      return;
    }

    setResetLoading(true);
    try {
      const res = await fetch(`${API_BASE}/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: resetData.email,
          phone: resetData.phone,
          newPassword: resetData.newPassword
        })
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Password reset failed.');
      }

      setLoginData({ email: resetData.email, password: '' });
      setResetData({ email: '', phone: '', newPassword: '', confirmPassword: '' });
      setMode('login');
      setShowPassword(false);
      setSuccessMessage(data.message || 'Password updated. Please sign in with your new password.');
    } catch (err) {
      setErrorMessage(err.message);
    } finally {
      setResetLoading(false);
    }
  };

  const switchMode = (newMode) => {
    if (newMode === 'forgot' && loginData.email) {
      setResetData((prev) => ({ ...prev, email: loginData.email }));
    }
    setMode(newMode);
    setErrorMessage('');
    setSuccessMessage('');
    setShowPassword(false);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-[2px] overflow-y-auto animate-fadeIn"
      onClick={onClose}
    >
      <div
        className="relative bg-white w-full max-w-[440px] rounded-xl shadow-2xl border border-stone-200 my-auto overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 p-1.5 text-stone-400 hover:text-stone-900 transition-colors rounded-md hover:bg-stone-100"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Minimalist Editorial Header */}
        <div className="px-7 pt-8 pb-5">
          <p className="text-[11px] uppercase tracking-[0.22em] text-stone-500 font-semibold">
            Victory Boutique
          </p>
          <h2 className="font-serif text-2xl font-semibold text-stone-950 mt-1">
            {mode === 'login'
              ? 'Sign in'
              : mode === 'register'
              ? 'Create an account'
              : 'Reset password'}
          </h2>
          <p className="text-xs text-stone-500 mt-1">
            {mode === 'login'
              ? 'Enter your email and password to manage your orders.'
              : mode === 'register'
              ? 'Save your delivery details for faster checkout.'
              : 'Verify your account email and registered phone number to set a new password.'}
          </p>

          {/* Clean Underline Tabs (shown on Sign In & Register) */}
          {mode !== 'forgot' && (
            <div className="flex border-b border-stone-200 mt-6">
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`flex-1 pb-2.5 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 -mb-px ${
                  mode === 'login'
                    ? 'border-stone-950 text-stone-950'
                    : 'border-transparent text-stone-400 hover:text-stone-700'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`flex-1 pb-2.5 text-xs font-semibold uppercase tracking-wider transition-colors border-b-2 -mb-px ${
                  mode === 'register'
                    ? 'border-stone-950 text-stone-950'
                    : 'border-transparent text-stone-400 hover:text-stone-700'
                }`}
              >
                Register
              </button>
            </div>
          )}
        </div>

        {/* Form Body */}
        <div className="px-7 pb-8 max-h-[72vh] overflow-y-auto">
          {errorMessage && (
            <div className="mb-4 px-3.5 py-2.5 rounded-md bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              {errorMessage}
            </div>
          )}

          {successMessage && (
            <div className="mb-4 px-3.5 py-2.5 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-medium">
              {successMessage}
            </div>
          )}

          {mode === 'login' && (
            <form onSubmit={handleLoginSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Email address
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={loginData.email}
                  onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-md border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-medium text-stone-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={() => switchMode('forgot')}
                    className="text-[11px] text-stone-500 hover:text-stone-900 underline underline-offset-2"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={loginData.password}
                    onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    className="w-full text-sm pl-3.5 pr-10 py-2.5 rounded-md border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <label className="flex items-center gap-2 cursor-pointer select-none pt-0.5">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-3.5 h-3.5 rounded border-stone-300 text-stone-900 focus:ring-stone-900"
                />
                <span className="text-xs text-stone-600">Keep me signed in</span>
              </label>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-stone-950 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-md font-semibold text-xs uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 mt-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Signing in...</span>
                  </>
                ) : (
                  'Sign In'
                )}
              </button>

              <p className="text-center text-xs text-stone-500 pt-3">
                New to Victory Boutique?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('register')}
                  className="text-stone-950 font-semibold underline underline-offset-2 hover:text-stone-700"
                >
                  Create an account
                </button>
              </p>
            </form>
          )}

          {mode === 'forgot' && (
            <form onSubmit={handleResetSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Account email address
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={resetData.email}
                  onChange={(e) => setResetData({ ...resetData, email: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-md border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Registered phone number
                </label>
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="Enter the phone number on your account"
                  value={resetData.phone}
                  onChange={(e) => setResetData({ ...resetData, phone: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-md border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  New password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    value={resetData.newPassword}
                    onChange={(e) => setResetData({ ...resetData, newPassword: e.target.value })}
                    className="w-full text-sm pl-3.5 pr-10 py-2.5 rounded-md border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1.5">
                  Confirm new password
                </label>
                <input
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="Re-enter your new password"
                  value={resetData.confirmPassword}
                  onChange={(e) => setResetData({ ...resetData, confirmPassword: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-md border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={resetLoading}
                className="w-full py-3 bg-stone-950 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-md font-semibold text-xs uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 mt-2"
              >
                {resetLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Updating password...</span>
                  </>
                ) : (
                  'Reset Password'
                )}
              </button>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="w-full flex items-center justify-center gap-1.5 text-xs text-stone-600 hover:text-stone-950 pt-2 font-medium"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to sign in</span>
              </button>
            </form>
          )}

          {mode === 'register' && (
            <form onSubmit={handleRegisterSubmit} className="space-y-3.5">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Full name
                </label>
                <input
                  type="text"
                  autoComplete="name"
                  placeholder="First and last name"
                  value={registerData.name}
                  onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-md border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Email address
                </label>
                <input
                  type="email"
                  autoComplete="email"
                  placeholder="name@example.com"
                  value={registerData.email}
                  onChange={(e) => setRegisterData({ ...registerData, email: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-md border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Phone number
                </label>
                <input
                  type="tel"
                  autoComplete="tel"
                  placeholder="0803 123 4567"
                  value={registerData.phone}
                  onChange={(e) => setRegisterData({ ...registerData, phone: e.target.value })}
                  className="w-full text-sm px-3.5 py-2.5 rounded-md border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Password
                </label>
                <div className="relative">
                  <input
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
                    value={registerData.password}
                    onChange={(e) => setRegisterData({ ...registerData, password: e.target.value })}
                    className="w-full text-sm pl-3.5 pr-10 py-2.5 rounded-md border border-stone-300 bg-white text-stone-900 placeholder:text-stone-400 focus:outline-none focus:border-stone-900 transition-colors"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Optional Collapsible Delivery Address */}
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setShowAddressFields(!showAddressFields)}
                  className="flex items-center justify-between w-full text-xs text-stone-600 hover:text-stone-950 py-2 border-t border-stone-200 font-medium"
                >
                  <span>Add delivery address now (optional)</span>
                  {showAddressFields ? (
                    <ChevronUp className="w-4 h-4 text-stone-400" />
                  ) : (
                    <ChevronDown className="w-4 h-4 text-stone-400" />
                  )}
                </button>

                {showAddressFields && (
                  <div className="space-y-3 pt-2 pb-1">
                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1">
                        Street address
                      </label>
                      <input
                        type="text"
                        placeholder="House / Flat number and street"
                        value={registerData.address}
                        onChange={(e) => setRegisterData({ ...registerData, address: e.target.value })}
                        className="w-full text-xs px-3 py-2 rounded-md border border-stone-300 bg-white focus:outline-none focus:border-stone-900"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2.5">
                      <div>
                        <label className="block text-xs font-medium text-stone-600 mb-1">
                          State
                        </label>
                        <select
                          value={registerData.state}
                          onChange={(e) => setRegisterData({ ...registerData, state: e.target.value })}
                          className="w-full text-xs px-2.5 py-2 rounded-md border border-stone-300 bg-white focus:outline-none focus:border-stone-900"
                        >
                          {NIGERIAN_STATES.map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="block text-xs font-medium text-stone-600 mb-1">
                          City / Area
                        </label>
                        <input
                          type="text"
                          placeholder="e.g. Lekki, Wuse, GRA"
                          value={registerData.city}
                          onChange={(e) => setRegisterData({ ...registerData, city: e.target.value })}
                          className="w-full text-xs px-3 py-2 rounded-md border border-stone-300 bg-white focus:outline-none focus:border-stone-900"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-stone-600 mb-1">
                        Nearest landmark
                      </label>
                      <input
                        type="text"
                        placeholder="e.g. Opposite First Bank, beside the pharmacy"
                        value={registerData.landmark}
                        onChange={(e) => setRegisterData({ ...registerData, landmark: e.target.value })}
                        className="w-full text-xs px-3 py-2 rounded-md border border-stone-300 bg-white focus:outline-none focus:border-stone-900"
                      />
                    </div>
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 bg-stone-950 hover:bg-stone-800 disabled:bg-stone-400 text-white rounded-md font-semibold text-xs uppercase tracking-[0.14em] transition-colors flex items-center justify-center gap-2 mt-2"
              >
                {loading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Creating account...</span>
                  </>
                ) : (
                  'Create Account'
                )}
              </button>

              <p className="text-center text-xs text-stone-500 pt-2">
                Already have an account?{' '}
                <button
                  type="button"
                  onClick={() => switchMode('login')}
                  className="text-stone-950 font-semibold underline underline-offset-2 hover:text-stone-700"
                >
                  Sign in
                </button>
              </p>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
