import { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation, Navigate } from 'react-router-dom';
import { User, Mail, KeyRound, ArrowLeft } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Logo from '../components/ui/Logo';
import Input from '../components/ui/Input';
import PasswordInput from '../components/ui/PasswordInput';
import Button from '../components/ui/Button';
import GoogleSignIn from '../components/GoogleSignIn';
import AuthSlidePanel from '../components/auth/AuthSlidePanel';
import PageLoader from '../components/ui/PageLoader';

const RESEND_COOLDOWN_SECONDS = 60;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function Login() {
  const {
    token, user, loading: authLoading, requestOtp, verifyOtp, signInWithPassword, signInWithGoogle, isAdmin,
  } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;
  const requestedFrom = typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : null;
  const adminSignIn = Boolean(requestedFrom?.startsWith('/admin'));

  const [method, setMethod] = useState('code');
  const [step, setStep] = useState('email'); // 'email' | 'otp'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [needsName, setNeedsName] = useState(false);
  const [code, setCode] = useState('');
  const [cooldown, setCooldown] = useState(0);
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const usesPassword = !adminSignIn && method === 'password';

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  if (authLoading && localStorage.getItem('token')) {
    return <PageLoader fullScreen />;
  }

  // Already signed in -> send to the correct side.
  if (token && user) {
    const safeRedirect =
      requestedFrom && (!requestedFrom.startsWith('/admin') || isAdmin)
        ? requestedFrom
        : isAdmin
          ? '/admin'
          : '/';
    return <Navigate to={safeRedirect} replace />;
  }

  const validateRequestStep = () => {
    const errs = {};
    const trimmedEmail = email.trim();
    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      errs.email = 'Please enter a valid email address.';
    }
    if (needsName) {
      const trimmedName = name.trim();
      if (trimmedName.length < 2 || trimmedName.length > 80) {
        errs.name = 'Full name must be between 2 and 80 characters.';
      }
    }
    setFieldErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleRequestOtp = async (e) => {
    e?.preventDefault();
    setError('');

    if (!validateRequestStep()) return;

    setLoading(true);
    try {
      const data = await requestOtp(email, needsName ? name : undefined);
      setStep('otp');
      setCooldown(RESEND_COOLDOWN_SECONDS);
      addToast(data?.message || 'Verification code sent to your email.', 'success');
    } catch (err) {
      const resData = err?.response?.data;
      const msg =
        resData?.message || 'Unable to send verification code. Please try again.';
      const requiresName =
        Boolean(resData?.requiresName) ||
        /name is required/i.test(msg);

      if (requiresName && adminSignIn) {
        setNeedsName(true);
        setError('Enter your full name to receive your verification code.');
      } else if (requiresName) {
        setError('No account found for this email. Use “Create an account” below to get started.');
      } else {
        setError(msg);
        addToast(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordSignIn = async (e) => {
    e.preventDefault();
    setError('');
    const errors = {};
    if (!EMAIL_PATTERN.test(email.trim())) errors.email = 'Please enter a valid email address.';
    if (!password) errors.password = 'Enter your password.';
    setFieldErrors(errors);
    if (Object.keys(errors).length || loading) return;

    setLoading(true);
    try {
      await signInWithPassword({ email: email.trim(), password });
      setPassword('');
      addToast('Welcome back!', 'success');
      navigate(requestedFrom || '/', { replace: true });
    } catch (err) {
      setError(err?.response?.data?.message || 'Unable to sign in. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const changeMethod = (nextMethod) => {
    setMethod(nextMethod);
    setError('');
    setFieldErrors({});
    setPassword('');
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    setError('');

    const sanitizedCode = code.trim();
    if (!/^\d{6}$/.test(sanitizedCode)) {
      setError('Please enter the 6-digit verification code.');
      return;
    }

    setLoading(true);
    try {
      const data = await verifyOtp(email, sanitizedCode);
      addToast('Welcome back!', 'success');

      const role = data?.user?.role || JSON.parse(localStorage.getItem('user') || '{}').role;
      const isNextAdmin = role === 'ADMIN';
      const destination =
        requestedFrom && (!requestedFrom.startsWith('/admin') || isNextAdmin)
          ? requestedFrom
          : isNextAdmin
            ? '/admin'
            : '/';
      navigate(destination, { replace: true });
    } catch (err) {
      const msg =
        err?.response?.data?.message || 'Verification failed. Please check your code.';
      setError(msg);
      addToast(msg, 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignIn = async (credential) => {
    if (loading || !credential) return;
    setLoading(true);
    setError('');
    try {
      await signInWithGoogle(credential);
      addToast('Welcome back!', 'success');
      navigate(requestedFrom?.startsWith('/') && !requestedFrom.startsWith('//') && !requestedFrom.startsWith('/admin')
        ? requestedFrom : '/', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Google sign-in failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-screen bg-ivory lg:grid lg:grid-cols-2">
      <AuthSlidePanel />

      {/* Form panel */}
      <section className="flex min-h-screen flex-col px-6 py-10 sm:px-10 lg:px-14">
        <div className="flex items-center justify-between lg:justify-end">
          <Logo size="md" to="/" className="lg:hidden" />
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-accent text-sm text-ink-soft transition-colors hover:text-gold-dark"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back to store
          </Link>
        </div>

        <div className="flex flex-1 items-center justify-center">
          <div className="w-full max-w-md animate-fade-up py-10">
            <p className="font-accent text-xs uppercase tracking-[0.2em] text-gold-dark">
              Welcome back
            </p>
            <h1 className="mt-2 font-heading text-3xl text-ink sm:text-4xl">
              Sign in to your account
            </h1>
            <p className="mt-2 text-sm text-ink-mute">
              {step === 'email'
                ? (usesPassword
                  ? 'Enter your email address and password.'
                  : 'Enter your email address to receive a 6-digit verification code.')
                : `Enter the 6-digit code sent to ${email.trim()}.`}
            </p>

            {error && (
              <div
                role="alert"
                className="mt-6 rounded-input border border-maroon/30 bg-maroon/5 px-4 py-3 text-sm text-maroon"
              >
                {error}
              </div>
            )}

            {step === 'email' && !adminSignIn && (
              <>
                <div role="group" aria-label="Sign-in method" className="mt-6 grid grid-cols-2 gap-2">
                  {['code', 'password'].map((option) => (
                    <button
                      key={option}
                      type="button"
                      disabled={loading}
                      aria-pressed={method === option}
                      onClick={() => changeMethod(option)}
                      className="rounded-input border border-maroon/30 px-3 py-2 text-sm font-semibold text-maroon aria-pressed:bg-maroon aria-pressed:text-white"
                    >
                      {option === 'code' ? 'Email code' : 'Password'}
                    </button>
                  ))}
                </div>
                <GoogleSignIn onCredential={handleGoogleSignIn} />
              </>
            )}
            {step === 'email' ? (
              <form onSubmit={usesPassword ? handlePasswordSignIn : handleRequestOtp} className="mt-6 space-y-5" noValidate>
                <Input
                  label="Email address"
                  id="email"
                  name="email"
                  type="email"
                  autoComplete={usesPassword ? 'username' : 'email'}
                  required
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (needsName) {
                      setNeedsName(false);
                      setName('');
                    }
                    if (fieldErrors.email) {
                      setFieldErrors((prev) => ({ ...prev, email: undefined }));
                    }
                  }}
                  placeholder="you@example.com"
                  error={fieldErrors.email}
                  leftIcon={<Mail size={18} aria-hidden="true" />}
                />

                {usesPassword && (
                  <PasswordInput
                    label="Password"
                    id="password"
                    name="password"
                    autoComplete="current-password"
                    maxLength={128}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      setFieldErrors((prev) => ({ ...prev, password: undefined }));
                    }}
                    error={fieldErrors.password}
                  />
                )}

                {!usesPassword && needsName && (
                  <Input
                    label="Full name"
                    id="name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    required
                    minLength={2}
                    maxLength={80}
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (fieldErrors.name) {
                        setFieldErrors((prev) => ({ ...prev, name: undefined }));
                      }
                    }}
                    placeholder="Your full name"
                    error={fieldErrors.name}
                    leftIcon={<User size={18} aria-hidden="true" />}
                  />
                )}

                <Button type="submit" fullWidth size="lg" loading={loading}>
                  {usesPassword ? 'Sign in' : loading
                    ? 'Sending code…'
                    : needsName
                      ? 'Create account & Send code'
                      : 'Send verification code'}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerifyOtp} className="mt-6 space-y-5" noValidate>
                <Input
                  label="Verification code"
                  id="otp-code"
                  name="code"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit code"
                  hint="The code expires in 10 minutes."
                  leftIcon={<KeyRound size={18} aria-hidden="true" />}
                />

                <Button type="submit" fullWidth size="lg" loading={loading}>
                  {loading ? 'Verifying…' : 'Verify & Sign in'}
                </Button>

                <div className="flex items-center justify-between text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      setStep('email');
                      setCode('');
                      setNeedsName(false);
                      setName('');
                      setError('');
                    }}
                    className="font-accent text-ink-soft transition-colors hover:text-gold-dark"
                  >
                    Change email
                  </button>
                  <button
                    type="button"
                    disabled={cooldown > 0 || loading}
                    onClick={handleRequestOtp}
                    className="font-accent text-gold-dark transition-colors hover:text-gold disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {cooldown > 0 ? `Resend code in ${cooldown}s` : 'Resend code'}
                  </button>
                </div>
              </form>
            )}

            <p className="mt-8 text-center text-sm text-ink-mute">
              New to Wornora?{' '}
              <Link
                to="/register"
                state={requestedFrom ? { from: requestedFrom } : undefined}
                className="font-accent font-semibold text-gold-dark transition-colors hover:text-gold"
              >
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
