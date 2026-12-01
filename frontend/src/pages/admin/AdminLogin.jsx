import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Lock,
  Mail,
  Shield,
  AlertCircle,
  Eye,
  EyeOff,
  CheckCircle2,
  Key,
  RefreshCw,
  ArrowLeft,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api } from '../../services/api';

export default function AdminLogin({ initialStep = 'login' }) {
  // Step state: 'login' | 'request-otp' | 'verify-otp' | 'new-password' | 'success'
  const [step, setStep] = useState(initialStep === 'request' ? 'request-otp' : 'login');

  // Login credentials
  const [email, setEmail] = useState('rajendra.jewels24@gmail.com');
  const [password, setPassword] = useState('virat123');

  // Recovery state
  const [maskedEmail, setMaskedEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Status & Timers
  const [timer, setTimer] = useState(300); // 300 seconds (5 minutes)
  const [isTimerRunning, setIsTimerRunning] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [mockNotice, setMockNotice] = useState(false);
  const [devOtp, setDevOtp] = useState('');
  const [redirectCountdown, setRedirectCountdown] = useState(3);

  const otpInputRef = useRef(null);
  const { login } = useAuth();
  const navigate = useNavigate();

  // Load masked email info from backend
  const fetchRecoveryInfo = async () => {
    try {
      const data = await api.getForgotPasswordInfo();
      if (data && data.masked_email) {
        setMaskedEmail(data.masked_email);
      }
    } catch (e) {
      setMaskedEmail('ra*************@gmail.com');
    }
  };

  useEffect(() => {
    fetchRecoveryInfo();
  }, []);

  // 300s Countdown timer for OTP expiry and resend
  useEffect(() => {
    let interval = null;
    if (isTimerRunning && timer > 0) {
      interval = setInterval(() => {
        setTimer((prev) => prev - 1);
      }, 1000);
    } else if (timer === 0) {
      setIsTimerRunning(false);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isTimerRunning, timer]);

  // Success auto-redirect countdown
  useEffect(() => {
    let redirectTimer = null;
    if (step === 'success') {
      redirectTimer = setInterval(() => {
        setRedirectCountdown((prev) => {
          if (prev <= 1) {
            clearInterval(redirectTimer);
            setStep('login');
            return 3;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (redirectTimer) clearInterval(redirectTimer);
    };
  }, [step]);

  // Focus OTP input on step enter
  useEffect(() => {
    if (step === 'verify-otp' && otpInputRef.current) {
      otpInputRef.current.focus();
    }
  }, [step]);

  // Format seconds to MM:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  // --- Handlers ---

  // 1. Regular Staff Login
  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await login(email, password);
      navigate('/admin/dashboard');
    } catch (err) {
      setError(err.message || 'Invalid staff credentials');
    } finally {
      setLoading(false);
    }
  };

  // 2. Request OTP
  const handleSendOtp = async (e) => {
    if (e) e.preventDefault();
    setLoading(true);
    setError('');
    setInfoMessage('');
    try {
      const res = await api.sendForgotPasswordOtp();
      setMaskedEmail(res.masked_email || maskedEmail || 'ra*************@gmail.com');
      setTimer(res.resend_available_in || 300);
      setIsTimerRunning(true);
      setMockNotice(!!res.mock_mode);
      if (res.dev_otp) {
        setDevOtp(res.dev_otp);
      }
      setInfoMessage(
        res.mock_mode
          ? 'Verification code generated below for instant testing (Gmail App Password pending).'
          : 'Verification code sent! Please check your recovery email inbox.'
      );
      setStep('verify-otp');
    } catch (err) {
      setError(err.message || 'Unable to send OTP. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // 3. Verify OTP
  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanOtp = otp.trim();
    if (cleanOtp.length !== 6) {
      setError('Please enter the full 6-digit verification code.');
      return;
    }
    setLoading(true);
    setError('');
    setInfoMessage('');
    try {
      const res = await api.verifyForgotPasswordOtp(cleanOtp);
      setResetToken(res.reset_token);
      setInfoMessage('Code verified successfully! Please choose a new password.');
      setStep('new-password');
    } catch (err) {
      setError(err.message || 'Invalid or expired verification code.');
    } finally {
      setLoading(false);
    }
  };

  // 4. Save New Password
  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (!newPassword.trim()) {
      setError('Please enter a new password.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please re-enter confirmation password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      await api.resetForgotPassword({
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      });
      // Clear sensitive state
      setOtp('');
      setResetToken('');
      setNewPassword('');
      setConfirmPassword('');
      setRedirectCountdown(3);
      setStep('success');
    } catch (err) {
      setError(err.message || 'Unable to update password. Please restart the reset process.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-12 sm:py-16 bg-ivory">
      <div className="max-w-md w-full bg-white border border-luxuryBorder p-8 sm:p-10 shadow-luxury rounded-sm transition-all duration-300">
        
        {/* Header Icon & Title */}
        <div className="text-center space-y-3 mb-6">
          <div className="w-12 h-12 rounded-full bg-ivory border border-luxuryBorder flex items-center justify-center text-gold mx-auto shadow-sm">
            {step === 'login' && <Shield size={22} />}
            {step === 'request-otp' && <Mail size={22} />}
            {step === 'verify-otp' && <Key size={22} />}
            {step === 'new-password' && <Lock size={22} />}
            {step === 'success' && <CheckCircle2 size={24} className="text-emerald-600" />}
          </div>

          <h1 className="font-serif text-2xl text-charcoal tracking-tight">
            {step === 'login' && 'Staff Portal Login'}
            {step === 'request-otp' && 'Reset Admin Password'}
            {step === 'verify-otp' && 'Verify Security Code'}
            {step === 'new-password' && 'Create New Password'}
            {step === 'success' && 'Password Updated!'}
          </h1>

          <p className="text-xs text-subText">
            {step === 'login' && 'Rajendra Diamond Jewels Management Panel'}
            {step === 'request-otp' && 'Secure verification via registered recovery email'}
            {step === 'verify-otp' && `Enter the 6-digit code sent to ${maskedEmail || 'recovery email'}`}
            {step === 'new-password' && 'Set a strong, encrypted password for staff access'}
            {step === 'success' && 'Your credentials have been securely updated'}
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 text-xs text-red-600 rounded flex items-start gap-2 animate-fadeIn">
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span className="leading-relaxed">{error}</span>
          </div>
        )}

        {/* Info Alert */}
        {infoMessage && (
          <div className="mb-4 p-3 bg-amber-50/70 border border-gold/40 text-xs text-charcoal rounded flex items-start gap-2 animate-fadeIn">
            <CheckCircle2 size={15} className="shrink-0 mt-0.5 text-gold" />
            <span className="leading-relaxed">{infoMessage}</span>
          </div>
        )}

        {/* Dev Mock Mode Notice (Only shown if dev mock active) */}
        {mockNotice && step === 'verify-otp' && (
          <div className="mb-4 p-3 bg-amber-50/90 border border-gold/40 text-xs rounded space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-charcoal">Demo / Test OTP Code:</span>
              <span className="font-mono font-bold text-gold text-sm tracking-widest bg-white px-2 py-0.5 rounded border border-gold/30">
                {devOtp || 'Check console'}
              </span>
            </div>
            <p className="text-[11px] text-subText leading-relaxed">
              Real emails require a Gmail SMTP App Password in <code className="bg-ivory px-1 rounded text-charcoal font-mono">backend/.env</code>. Since it is currently pending, your security code is displayed above.
            </p>
            {devOtp && (
              <button
                type="button"
                onClick={() => {
                  setOtp(devOtp);
                  if (error) setError('');
                }}
                className="w-full py-1.5 bg-gold/15 text-gold hover:bg-gold hover:text-white rounded text-[11px] font-semibold transition-colors cursor-pointer"
              >
                Autofill Code ({devOtp})
              </button>
            )}
          </div>
        )}

        {/* ============================================================== */}
        {/* VIEW 1: STAFF LOGIN                                           */}
        {/* ============================================================== */}
        {step === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-charcoal font-medium mb-1">
                Staff Email
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-3 text-subText" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="rajendra.jewels24@gmail.com"
                  className="w-full bg-ivory/30 border border-luxuryBorder pl-10 pr-3 py-2.5 text-xs text-charcoal focus:outline-none focus:border-gold transition-colors"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-charcoal font-medium mb-1">
                Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-3 text-subText" />
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-ivory/30 border border-luxuryBorder pl-10 pr-3 py-2.5 text-xs text-charcoal focus:outline-none focus:border-gold transition-colors"
                />
              </div>
              <div className="flex justify-end pt-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setError('');
                    setInfoMessage('');
                    setStep('request-otp');
                  }}
                  className="text-[11px] text-gold hover:text-gold-dark hover:underline font-medium transition-colors cursor-pointer"
                >
                  Forgot Password?
                </button>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-gold py-3 text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-luxury hover:shadow-luxury-hover transition-all"
              >
                {loading ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Authenticating...</span>
                  </>
                ) : (
                  <span>Sign In to Panel</span>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ============================================================== */}
        {/* VIEW 2: REQUEST OTP (MASKED EMAIL)                             */}
        {/* ============================================================== */}
        {step === 'request-otp' && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-charcoal font-medium mb-1">
                Authorized Recovery Email
              </label>
              <div className="relative">
                <Mail size={16} className="absolute left-3 top-3 text-gold" />
                <input
                  type="text"
                  readOnly
                  disabled
                  value={maskedEmail || 'ra*************@gmail.com'}
                  className="w-full bg-beige-light/70 border border-luxuryBorder pl-10 pr-3 py-2.5 text-xs text-charcoal font-mono tracking-wider cursor-not-allowed select-none"
                />
              </div>
              <p className="text-[11px] text-subText mt-2 leading-relaxed">
                For security reasons, recovery codes are only delivered to the official administrator email on file. 
                This address cannot be changed.
              </p>
            </div>

            <div className="pt-2 space-y-2.5">
              <button
                type="submit"
                disabled={loading}
                className="w-full btn-gold py-3 text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-luxury hover:shadow-luxury-hover transition-all"
              >
                {loading ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Sending Security Code...</span>
                  </>
                ) : (
                  <span>Send OTP Code</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfoMessage('');
                  setStep('login');
                }}
                className="w-full py-2.5 text-xs text-subText hover:text-charcoal transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back to Staff Sign In</span>
              </button>
            </div>
          </form>
        )}

        {/* ============================================================== */}
        {/* VIEW 3: VERIFY OTP (WITH 300s COUNTDOWN TIMER)                 */}
        {/* ============================================================== */}
        {step === 'verify-otp' && (
          <form onSubmit={handleVerifyOtp} className="space-y-4">
            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs uppercase tracking-wider text-charcoal font-medium">
                  6-Digit Verification Code
                </label>
                <span
                  className={`text-[11px] font-mono font-semibold ${
                    timer < 60 ? 'text-red-500' : 'text-gold'
                  }`}
                >
                  {timer > 0 ? `Expires in ${formatTime(timer)}` : 'Code Expired'}
                </span>
              </div>

              <div className="relative">
                <Key size={16} className="absolute left-3 top-3 text-subText" />
                <input
                  ref={otpInputRef}
                  type="text"
                  required
                  maxLength={6}
                  value={otp}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '').slice(0, 6);
                    setOtp(val);
                    if (error) setError('');
                  }}
                  placeholder="123456"
                  className="w-full bg-ivory/30 border border-luxuryBorder pl-10 pr-3 py-2.5 text-base sm:text-lg font-mono font-bold tracking-[0.35em] text-center text-charcoal focus:outline-none focus:border-gold transition-colors"
                />
              </div>

              <div className="flex items-center justify-between mt-2 pt-1">
                <p className="text-[11px] text-subText">Didn't receive the email?</p>
                <button
                  type="button"
                  disabled={isTimerRunning || loading}
                  onClick={handleSendOtp}
                  className={`text-[11px] font-medium transition-colors ${
                    isTimerRunning
                      ? 'text-subText/50 cursor-not-allowed'
                      : 'text-gold hover:text-gold-dark hover:underline cursor-pointer'
                  }`}
                >
                  {isTimerRunning ? `Resend in ${timer}s` : 'Resend Code'}
                </button>
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <button
                type="submit"
                disabled={loading || otp.length !== 6 || timer === 0}
                className="w-full btn-gold py-3 text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-luxury hover:shadow-luxury-hover transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Verifying Code...</span>
                  </>
                ) : (
                  <span>Verify & Set Password</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfoMessage('');
                  setOtp('');
                  setStep('request-otp');
                }}
                className="w-full py-2.5 text-xs text-subText hover:text-charcoal transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <ArrowLeft size={14} />
                <span>Back to Recovery Email</span>
              </button>
            </div>
          </form>
        )}

        {/* ============================================================== */}
        {/* VIEW 4: NEW PASSWORD & CONFIRM PASSWORD                        */}
        {/* ============================================================== */}
        {step === 'new-password' && (
          <form onSubmit={handleResetPassword} className="space-y-4">
            <div>
              <label className="block text-xs uppercase tracking-wider text-charcoal font-medium mb-1">
                New Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-3 text-subText" />
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  value={newPassword}
                  onChange={(e) => {
                    setNewPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Enter new password"
                  className="w-full bg-ivory/30 border border-luxuryBorder pl-10 pr-10 py-2.5 text-xs text-charcoal focus:outline-none focus:border-gold transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-2.5 text-subText hover:text-charcoal cursor-pointer"
                  tabIndex={-1}
                >
                  {showNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs uppercase tracking-wider text-charcoal font-medium mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <Lock size={16} className="absolute left-3 top-3 text-subText" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (error) setError('');
                  }}
                  placeholder="Confirm new password"
                  className="w-full bg-ivory/30 border border-luxuryBorder pl-10 pr-10 py-2.5 text-xs text-charcoal focus:outline-none focus:border-gold transition-colors"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-2.5 text-subText hover:text-charcoal cursor-pointer"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <div className="pt-2 space-y-2.5">
              <button
                type="submit"
                disabled={loading || !newPassword || newPassword !== confirmPassword}
                className="w-full btn-gold py-3 text-xs uppercase tracking-widest font-semibold flex items-center justify-center gap-2 cursor-pointer shadow-luxury hover:shadow-luxury-hover transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <RefreshCw size={14} className="animate-spin" />
                    <span>Updating Password...</span>
                  </>
                ) : (
                  <span>Update Password</span>
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  setError('');
                  setInfoMessage('');
                  setStep('login');
                }}
                className="w-full py-2 text-xs text-subText hover:text-charcoal transition-colors cursor-pointer"
              >
                Cancel & Return
              </button>
            </div>
          </form>
        )}

        {/* ============================================================== */}
        {/* VIEW 5: SUCCESS & AUTO-REDIRECT                                */}
        {/* ============================================================== */}
        {step === 'success' && (
          <div className="text-center space-y-5 py-4">
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-sm text-xs text-emerald-800 leading-relaxed">
              Your staff portal password has been changed successfully. All previous active sessions have been invalidated for security.
            </div>

            <p className="text-xs text-subText font-mono">
              Redirecting to sign-in in <span className="font-bold text-gold">{redirectCountdown}s</span>...
            </p>

            <button
              type="button"
              onClick={() => setStep('login')}
              className="w-full btn-gold py-3 text-xs uppercase tracking-widest font-semibold cursor-pointer shadow-luxury hover:shadow-luxury-hover transition-all"
            >
              Proceed to Staff Login
            </button>
          </div>
        )}

        {/* Footer info */}
        <div className="mt-6 pt-4 border-t border-luxuryBorder text-center">
          {step === 'login' ? (
            <Link to="/" className="inline-block text-xs text-gold hover:underline">
              ← Back to Storefront
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setError('');
                setInfoMessage('');
                setStep('login');
              }}
              className="text-xs text-gold hover:underline cursor-pointer"
            >
              ← Back to Sign In Screen
            </button>
          )}
        </div>

      </div>
    </div>
  );
}
