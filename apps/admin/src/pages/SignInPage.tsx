import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { adminFetch, StaffProfile } from '../api';
import { useAdminAuth } from '../authContext';

export function SignInPage() {
  const { completeAuth } = useAdminAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const inviteToken = searchParams.get('invite') || '';

  const [needsBootstrap, setNeedsBootstrap] = useState<boolean | null>(null);
  const [step, setStep] = useState<'credentials' | 'code'>('credentials');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [devCodeHint, setDevCodeHint] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    adminFetch<{ needs_bootstrap: boolean }>('/v1/admin/auth/status')
      .then((res) => setNeedsBootstrap(res.needs_bootstrap))
      .catch(() => setNeedsBootstrap(false));
  }, []);

  const handleBootstrap = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await adminFetch<{ access_token: string; staff: StaffProfile }>('/v1/admin/auth/bootstrap', {
        method: 'POST',
        body: JSON.stringify({ email, name, password }),
      });
      completeAuth(res.access_token, res.staff);
      navigate('/team', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Could not create super admin.');
    } finally {
      setBusy(false);
    }
  };

  const handleAcceptInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await adminFetch<{ access_token: string; staff: StaffProfile }>('/v1/admin/team/accept-invite', {
        method: 'POST',
        body: JSON.stringify({ token: inviteToken, password, name }),
      });
      completeAuth(res.access_token, res.staff);
      navigate('/profile', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Could not accept invite.');
    } finally {
      setBusy(false);
    }
  };

  const handleLoginStep1 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfoMsg(null);
    setBusy(true);
    try {
      const res = await adminFetch<{ status: string; email: string; email_sent: boolean; dev_code?: string }>(
        '/v1/admin/auth/login',
        {
          method: 'POST',
          body: JSON.stringify({ email, password }),
        },
      );
      setDevCodeHint(res.dev_code || null);
      setInfoMsg(
        res.email_sent
          ? `We sent a 6-digit verification code to ${res.email}.`
          : `Enter the 6-digit verification code for ${res.email}.`,
      );
      setStep('code');
    } catch (err: any) {
      setError(err?.message || 'Sign-in failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleVerifyStep2 = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      const res = await adminFetch<{ access_token: string; staff: StaffProfile }>('/v1/admin/auth/verify', {
        method: 'POST',
        body: JSON.stringify({ email, code }),
      });
      completeAuth(res.access_token, res.staff);
      navigate('/profile', { replace: true });
    } catch (err: any) {
      setError(err?.message || 'Invalid verification code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth-center">
      <div className="auth-card">
        <div className="brand-logo" style={{ padding: 0, marginBottom: 18 }}>
          <span className="brand-dot" />
          <span>Grove admin</span>
        </div>

        {inviteToken ? (
          <>
            <h1 style={{ fontSize: 26, marginBottom: 6 }}>Accept staff invite</h1>
            <p style={{ color: 'var(--ink2)', margin: '0 0 20px' }}>
              Set your display name and staff password to activate your admin account.
            </p>
            {error && <div className="banner-error">{error}</div>}
            <form onSubmit={handleAcceptInvite}>
              <div className="field-group">
                <label className="field-label">Your name</label>
                <input className="field-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="Ada" />
              </div>
              <div className="field-group">
                <label className="field-label">Choose password</label>
                <input
                  type="password"
                  className="field-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
                {busy ? 'Activating...' : 'Activate staff account'}
              </button>
            </form>
          </>
        ) : needsBootstrap ? (
          <>
            <h1 style={{ fontSize: 26, marginBottom: 6 }}>Set up Super admin</h1>
            <p style={{ color: 'var(--ink2)', margin: '0 0 20px' }}>
              Create the first owner Super admin account. You can add a backup super admin on the Team page anytime.
            </p>
            {error && <div className="banner-error">{error}</div>}
            <form onSubmit={handleBootstrap}>
              <div className="field-group">
                <label className="field-label">Owner email</label>
                <input
                  type="email"
                  className="field-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field-group">
                <label className="field-label">Display name</label>
                <input
                  className="field-input"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Owner"
                  required
                />
              </div>
              <div className="field-group">
                <label className="field-label">Password (8+ chars, letter, number, symbol)</label>
                <input
                  type="password"
                  className="field-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
                {busy ? 'Creating...' : 'Create Super admin'}
              </button>
            </form>
          </>
        ) : step === 'credentials' ? (
          <>
            <h1 style={{ fontSize: 26, marginBottom: 6 }}>Staff sign in</h1>
            <p style={{ color: 'var(--ink2)', margin: '0 0 20px' }}>
              Enter your staff email and password. We will email a 6-digit code for step 2.
            </p>
            {error && <div className="banner-error">{error}</div>}
            <form onSubmit={handleLoginStep1}>
              <div className="field-group">
                <label className="field-label">Staff email</label>
                <input
                  type="email"
                  className="field-input"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>
              <div className="field-group">
                <label className="field-label">Password</label>
                <input
                  type="password"
                  className="field-input"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required
                />
              </div>
              <button type="submit" className="btn btn-primary" style={{ width: '100%' }} disabled={busy}>
                {busy ? 'Sending code...' : 'Continue'}
              </button>
            </form>
          </>
        ) : (
          <>
            <h1 style={{ fontSize: 26, marginBottom: 6 }}>Enter 6-digit code</h1>
            {infoMsg && <div className="banner-info">{infoMsg}</div>}
            {devCodeHint && (
              <div className="banner-info">
                Dev code: <strong>{devCodeHint}</strong>
              </div>
            )}
            {error && <div className="banner-error">{error}</div>}
            <form onSubmit={handleVerifyStep2}>
              <div className="field-group">
                <label className="field-label">6-digit code</label>
                <input
                  className="field-input"
                  inputMode="numeric"
                  maxLength={6}
                  style={{ fontSize: 22, letterSpacing: '0.28em', textAlign: 'center', fontWeight: 700 }}
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  autoFocus
                  required
                />
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', marginBottom: 10 }}
                disabled={busy || code.length !== 6}
              >
                {busy ? 'Verifying...' : 'Verify & sign in'}
              </button>
              <button
                type="button"
                className="btn btn-glass"
                style={{ width: '100%' }}
                onClick={() => {
                  setStep('credentials');
                  setCode('');
                  setError(null);
                }}
              >
                Back
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
