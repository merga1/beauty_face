import { useState } from 'react';
import { Alert, BrandLogo, Button, FormField } from '@shared/components';

export function LoginScreen({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      await onLogin(email, password);
    } catch (loginError) {
      setError(loginError.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="admin-login-page">
      <div className="admin-login-card">
        <BrandLogo href={null} />
        <span className="bf-eyebrow" style={{ marginTop: 28 }}>SITE ADMINISTRATION</span>
        <h1>Welcome back</h1>
        <p>Sign in to manage the Beauty Face platform.</p>
        <form onSubmit={submit} className="admin-form">
          <FormField label="Email address" type="email" autoComplete="username" value={email} onChange={(event) => setEmail(event.target.value)} required />
          <FormField label="Password" type="password" autoComplete="current-password" value={password} onChange={(event) => setPassword(event.target.value)} required />
          {error && <Alert variant="error">{error}</Alert>}
          <Button type="submit" variant="primary" full arrow loading={busy}>
            {busy ? 'Signing in…' : 'Sign in'}
          </Button>
        </form>
        <small className="admin-login-hint">
          Admin accounts are created by an existing administrator or the server bootstrap command.
        </small>
      </div>
    </main>
  );
}
