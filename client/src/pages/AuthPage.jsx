import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { Activity, ArrowRight, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../services/api';

export default function AuthPage({ mode = 'login' }) {
  const isRegister = mode === 'register';
  const { user, signIn, signUp } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  if (user) return <Navigate to="/" replace />;

  function update(event) {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }));
  }

  async function submit(event) {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      if (isRegister) await signUp(form);
      else await signIn({ email: form.email, password: form.password });
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(getErrorMessage(requestError));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-decoration auth-decoration-one" /><div className="auth-decoration auth-decoration-two" />
      <div className="auth-brand"><span className="brand-mark"><Activity size={19} /></span><span>devtrack<span className="brand-period">.</span></span></div>
      <div className="auth-layout">
        <section className="auth-story">
          <span className="eyebrow"><span className="eyebrow-dot" /> BUILT FOR INDEPENDENT BUILDERS</span>
          <h1>Turn scattered work into <span>steady progress.</span></h1>
          <p>One calm place to manage client projects, keep deadlines in sight and unblock the work that matters.</p>
          <div className="auth-benefits">
            <div><CheckCircle2 size={17} /><span>See every project at a glance</span></div>
            <div><CheckCircle2 size={17} /><span>Know what needs attention next</span></div>
            <div><CheckCircle2 size={17} /><span>Make blockers visible before they grow</span></div>
          </div>
          <div className="auth-quote"><div className="quote-lines"><span /><span /><span /></div><p>Clarity creates momentum. Momentum ships great work.</p><small>THE DEVTRACK WAY</small></div>
        </section>
        <section className="auth-card">
          <div className="auth-card-kicker">YOUR WORKSPACE STARTS HERE</div>
          <h2>{isRegister ? 'Create your account' : 'Welcome back'}</h2>
          <p className="auth-subtitle">{isRegister ? 'Set up your workspace and get moving.' : 'Pick up where you left off.'}</p>
          {error && <div className="form-error" role="alert">{error}</div>}
          <form onSubmit={submit} className="form-stack">
            {isRegister && <label className="field-label">Full name<input name="name" value={form.name} onChange={update} placeholder="Your name" autoComplete="name" minLength={2} maxLength={80} required /></label>}
            <label className="field-label">Email address<input name="email" type="email" value={form.email} onChange={update} placeholder="you@example.com" autoComplete="email" required /></label>
            <label className="field-label">Password<div className="password-field"><input name="password" type={showPassword ? 'text' : 'password'} value={form.password} onChange={update} placeholder={isRegister ? 'At least 8 characters' : 'Enter your password'} autoComplete={isRegister ? 'new-password' : 'current-password'} minLength={isRegister ? 8 : 1} required /><button type="button" className="password-toggle" onClick={() => setShowPassword((value) => !value)} aria-label={showPassword ? 'Hide password' : 'Show password'}>{showPassword ? <EyeOff size={17} /> : <Eye size={17} />}</button></div></label>
            <button className="button button-primary auth-submit" disabled={submitting}>{submitting ? 'Please wait…' : isRegister ? 'Create account' : 'Sign in'}<ArrowRight size={17} /></button>
          </form>
          <div className="auth-switch">{isRegister ? 'Already have an account?' : 'New to DevTrack?'} <Link to={isRegister ? '/login' : '/register'}>{isRegister ? 'Sign in' : 'Create an account'}</Link></div>
          <div className="auth-security">Your workspace is private and tied to your account.</div>
        </section>
      </div>
      <div className="auth-footer"><span>© {new Date().getFullYear()} DevTrack</span><span>Less noise. More shipped work.</span></div>
    </div>
  );
}
