import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { API, invalidateApiCache } from '../utils/api';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { toast } from 'sonner';
import { ArrowRight, BellRing, Eye, EyeOff, ListChecks, LockKeyhole, ShieldCheck, UserRound, Video } from 'lucide-react';

// Mobile numbers are 10 digits: when the box holds only digits (or +91 / spaces), keep just the 10-digit number.
const mobileInput = (v) => {
  if (!/^[\d\s+()-]*$/.test(v) || !/\d/.test(v)) return v;
  let d = v.replace(/\D/g, '');
  if (d.length === 12 && d.startsWith('91')) d = d.slice(2);
  else if (d.length === 11 && d.startsWith('0')) d = d.slice(1);
  return d.slice(0, 10);
};
const badMobile = (v) => /^\d+$/.test(v) && v.length !== 10;

// Admins and officers live in separate tables, so one form tries the admin login and then the officer login.
const authenticate = async (credentials) => {
  try {
    const response = await axios.post(`${API}/auth/admin/login`, credentials);
    return { data: response.data, home: '/admin/dashboard' };
  } catch (error) {
    if (error.response?.status !== 401) throw error;
  }
  const response = await axios.post(`${API}/auth/officer/login`, credentials);
  return { data: response.data, home: '/officer/dashboard' };
};

const inputClass = 'mt-1.5 h-12 rounded-xl border-[#E6DCCF] bg-[#FFFDF9] focus-visible:border-[#721C24] focus-visible:ring-2 focus-visible:ring-[#F4C430]/60';
const labelClass = 'text-[13px] font-semibold text-[#4A1016]';
const submitClass = 'w-full h-12 rounded-xl bg-gradient-to-r from-[#8B2330] to-[#5A121B] text-base font-semibold text-white shadow-lg shadow-[#721C24]/25 transition-all hover:brightness-110';
const linkClass = 'text-[13px] text-[#9A3412] hover:underline font-semibold';

const Login = () => {
  // Secure login - credentials hidden from UI
  const navigate = useNavigate();
  // 'login' -> 'forgot' (ask for OTP) -> 'reset' (enter OTP and new password)
  const [mode, setMode] = useState('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const showLogin = () => {
    setMode('login');
    setOtp('');
    setNewPassword('');
    setConfirmPassword('');
  };

  const handleLogin = async (e) => {
    e.preventDefault();
    if (badMobile(email)) { toast.error('Enter the 10-digit mobile number'); return; }
    setLoading(true);

    try {
      const { data, home } = await authenticate({ email, password });

      invalidateApiCache();
      localStorage.setItem('token', data.token);
      localStorage.setItem('user', JSON.stringify(data.user));
      toast.success('Login successful!');
      navigate(home);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e) => {
    e?.preventDefault();
    if (badMobile(identifier)) { toast.error('Enter the 10-digit mobile number'); return; }
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/forgot-password`, { identifier });
      toast.success(response.data.message);
      setMode('reset');
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not send OTP');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = async (e) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      const response = await axios.post(`${API}/auth/reset-password`, {
        identifier,
        otp,
        new_password: newPassword,
      });
      toast.success(response.data.message);
      if (identifier.includes('@')) setEmail(identifier);
      setPassword('');
      showLogin();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Could not reset password');
    } finally {
      setLoading(false);
    }
  };

  const titles = { login: 'Sign in', forgot: 'Forgot password', reset: 'Reset password' };
  const subs = {
    login: 'Admins and officers: use your email or mobile number',
    forgot: 'We will send an OTP on WhatsApp',
    reset: 'Enter the OTP and choose a new password',
  };

  return (
    <div className="min-h-screen bg-[#FBF6EE] lg:grid lg:grid-cols-[1.05fr_1fr]">
      {/* Brand panel */}
      <div className="login-brand relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between p-12 text-white">
        <div className="relative z-10 flex items-center gap-4">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white p-2 shadow-xl">
            <img src="/ts-logo.png" alt="Government of Telangana" className="h-full w-full object-contain" />
          </div>
          <div>
            <p className="text-lg font-bold leading-tight">Government of Telangana</p>
            <p className="text-sm font-semibold text-[#F4C430]">Endowment Department</p>
          </div>
        </div>

        <div className="relative z-10 max-w-lg">
          <p className="mb-3 text-xs font-bold uppercase tracking-[0.3em] text-[#F4C430]">Devotee feedback, done right</p>
          <h1 className="text-5xl font-extrabold leading-[1.08] tracking-tight" style={{ color: "#fff" }}>Temple Feedback<br />Management System</h1>
          <p className="mt-4 text-lg text-white/75">One place to hear every devotee, act on every complaint and see how each temple is doing.</p>
          <div className="mt-8 grid gap-3">
            {[
              [Video, 'Video & touch-screen feedback', 'Telugu, English and Hindi kiosks'],
              [BellRing, 'Officer assignment & WhatsApp alerts', 'Every complaint reaches the right officer'],
              [ListChecks, 'Question-wise reports', 'Excellent / Good / Average / Poor for every question'],
            ].map(([Icon, t, d]) => (
              <div key={t} className="flex items-center gap-4 rounded-2xl border border-white/10 bg-white/[0.06] p-4 backdrop-blur-sm">
                <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#F4C430] text-[#4A1016]"><Icon size={20} /></span>
                <span><span className="block font-semibold">{t}</span><span className="text-sm text-white/65">{d}</span></span>
              </div>
            ))}
          </div>
        </div>

        <p className="relative z-10 text-sm text-white/55">Powered by Aatreya Infotech Systems</p>
      </div>

      {/* Form side */}
      <div className="flex min-h-screen items-center justify-center px-4 py-10 sm:px-8">
        <div className="w-full max-w-md">
          {/* phone brand */}
          <div className="mb-6 flex items-center justify-center gap-3 lg:hidden">
            <img src="/ts-logo.png" alt="Government of Telangana" className="h-14 w-14 object-contain" />
            <div>
              <p className="font-bold leading-tight text-[#0EA854]">Government of Telangana</p>
              <p className="text-sm font-semibold text-[#721C24]">Endowment Department</p>
            </div>
          </div>

          <div className="overflow-hidden rounded-3xl bg-white shadow-[0_20px_60px_-20px_rgba(74,16,22,0.35)] ring-1 ring-[#721C24]/10">
            <div className="login-card-head px-7 py-6 text-white">
              <div className="flex items-center gap-3">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-white p-1 ring-2 ring-[#F4C430]">
                  <img src="/aatreya-logo-icon.png" alt="Aatreya" className="h-full w-full object-contain" />
                </span>
                <div>
                  <h2 className="text-2xl font-extrabold leading-tight" style={{ color: "#fff" }}>{titles[mode]}</h2>
                  <p className="text-sm text-white/75">{subs[mode]}</p>
                </div>
              </div>
            </div>

            <div className="px-7 py-7">
              {mode === 'login' && (
                <form onSubmit={handleLogin} className="space-y-5">
                  <div>
                    <Label htmlFor="email" className={labelClass}>Email or mobile number</Label>
                    <div className="relative">
                      <UserRound size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#721C24]/50" />
                      <Input
                        id="email"
                        type="text"
                        inputMode="email"
                        autoComplete="username"
                        value={email}
                        onChange={(e) => setEmail(mobileInput(e.target.value))}
                        data-testid="login-email-input"
                        placeholder="you@temple.com or 10-digit mobile"
                        className={`${inputClass} pl-10`}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="password" className={labelClass}>Password</Label>
                      <button
                        type="button"
                        onClick={() => { setIdentifier(email); setMode('forgot'); }}
                        data-testid="forgot-password-link"
                        className={linkClass}
                      >
                        Forgot password?
                      </button>
                    </div>
                    <div className="relative">
                      <LockKeyhole size={18} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#721C24]/50" />
                      <Input
                        id="password"
                        type={showPassword ? 'text' : 'password'}
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        data-testid="login-password-input"
                        placeholder="Enter your password"
                        className={`${inputClass} pl-10 pr-11`}
                        required
                      />
                      <button type="button" onClick={() => setShowPassword((v) => !v)} aria-label={showPassword ? 'Hide password' : 'Show password'}
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1.5 text-[#721C24]/60 hover:bg-[#721C24]/5">
                        {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                      </button>
                    </div>
                  </div>

                  <Button type="submit" disabled={loading} data-testid="login-button" className={submitClass}>
                    {loading ? 'Signing in…' : <span className="inline-flex items-center gap-2">Sign in <ArrowRight size={18} /></span>}
                  </Button>
                </form>
              )}

              {mode === 'forgot' && (
                <form onSubmit={handleSendOtp} className="space-y-5">
                  <div>
                    <Label htmlFor="identifier" className={labelClass}>Email or mobile number</Label>
                    <Input
                      id="identifier"
                      value={identifier}
                      onChange={(e) => setIdentifier(mobileInput(e.target.value))}
                      data-testid="forgot-identifier-input"
                      placeholder="you@temple.com or 10-digit mobile"
                      className={inputClass}
                      required
                    />
                    <p className="mt-2 text-xs text-[#4A5568]">
                      We will send an OTP on WhatsApp to the mobile number saved on your account.
                    </p>
                  </div>

                  <Button type="submit" disabled={loading} data-testid="send-otp-button" className={submitClass}>
                    {loading ? 'Sending…' : 'Send OTP on WhatsApp'}
                  </Button>
                </form>
              )}

              {mode === 'reset' && (
                <form onSubmit={handleReset} className="space-y-5">
                  <p className="rounded-xl bg-[#FFF8E6] p-3 text-sm text-[#5C4A3A]">
                    Enter the 6-digit OTP sent on WhatsApp for <span className="font-semibold">{identifier}</span>. It is valid for 10 minutes.
                  </p>
                  <div>
                    <Label htmlFor="otp" className={labelClass}>OTP</Label>
                    <Input
                      id="otp"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      value={otp}
                      onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
                      data-testid="reset-otp-input"
                      placeholder="6-digit OTP"
                      className={`${inputClass} tracking-[0.4em] font-semibold`}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="new-password" className={labelClass}>New password</Label>
                    <Input
                      id="new-password"
                      type="password"
                      minLength={6}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      data-testid="reset-new-password-input"
                      placeholder="At least 6 characters"
                      className={inputClass}
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="confirm-password" className={labelClass}>Confirm new password</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      minLength={6}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      data-testid="reset-confirm-password-input"
                      placeholder="Re-enter new password"
                      className={inputClass}
                      required
                    />
                  </div>

                  <Button type="submit" disabled={loading} data-testid="reset-password-button" className={submitClass}>
                    {loading ? 'Saving…' : 'Reset password'}
                  </Button>
                  <div className="text-center">
                    <button type="button" onClick={() => handleSendOtp()} disabled={loading} className={linkClass}>
                      Resend OTP
                    </button>
                  </div>
                </form>
              )}

              {mode !== 'login' && (
                <div className="mt-6 text-center">
                  <button type="button" onClick={showLogin} className={linkClass}>
                    ← Back to sign in
                  </button>
                </div>
              )}
            </div>
          </div>

          <p className="mt-6 flex items-center justify-center gap-2 text-xs text-[#7A6A60]">
            <ShieldCheck size={14} /> Secure sign-in · for temple staff only
          </p>
        </div>
      </div>
    </div>
  );
};

export default Login;
