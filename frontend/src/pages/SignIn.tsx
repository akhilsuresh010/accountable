import { useState, type FormEvent } from 'react';
import { useAuth } from '../auth/auth';
import './SignIn.css';

export default function SignIn() {
  const { signIn, configError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setError('Invalid email or password.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await signIn(trimmedEmail, password);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid email or password.');
    } finally {
      setBusy(false);
    }
  }

  const displayError = error ?? configError;

  return (
    <main className="signin-page">
      <section className="panel signin-card" aria-labelledby="signin-title">
        <div className="signin-brand">
          <span className="brand-mark" aria-hidden="true">
            <i />
          </span>
          <h1 id="signin-title" className="signin-wordmark">
            Accountable
          </h1>
        </div>
        <p className="signin-subtitle">Shared sales pipeline and customer records.</p>

        <form className="signin-form" onSubmit={handleSubmit} noValidate>
          <div className="field">
            <label htmlFor="signin-email">Email</label>
            <input
              id="signin-email"
              type="email"
              className="input"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={displayError ? 'true' : undefined}
            />
          </div>

          <div className="field">
            <label htmlFor="signin-password">Password</label>
            <input
              id="signin-password"
              type="password"
              className="input"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-invalid={displayError ? 'true' : undefined}
            />
          </div>

          {displayError ? (
            <p className="signin-error" role="alert">
              {displayError}
            </p>
          ) : null}

          <button type="submit" className="btn btn-primary signin-submit" disabled={busy}>
            {busy ? 'Signing in...' : 'Sign in'}
          </button>
        </form>
      </section>
    </main>
  );
}
