import { useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi } from '../../services/authApi';
import { AuthShell } from '../../components/storefront/AuthShell';
import { Button, Field, Input, Notice } from '../../components/storefront/ui';
import usePageTitle from '../../hooks/usePageTitle';

const ForgotPassword = () => {
  usePageTitle('Reset your password');
  const [identifier, setIdentifier] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) {
      setError('Please enter the email or phone on your account.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await authApi.forgotPassword(identifier.trim());
      // Development only: the API currently returns the token instead of sending it.
      if (import.meta.env.DEV) setDevToken(result?.data?.resetToken || '');
      setSent(true);
    } catch (err) {
      setError(err.message || 'We could not process the request. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Account help"
      title={sent ? 'Check your messages' : 'Forgot your password?'}
      intro={sent
        ? `If an account exists for ${identifier}, you'll receive instructions to reset your password.`
        : "Enter the email or phone on your account and we'll help you reset it."}
      footer={<Link to="/login" className="font-semibold text-walnut underline underline-offset-4">Back to log in</Link>}
    >
      {sent ? (
        <div className="space-y-4">
          <Notice tone="success">Request received.</Notice>
          {devToken && (
            <Notice tone="info" title="Development mode" action={<Button size="sm" variant="secondary" to={`/reset-password?token=${devToken}`}>Open reset page</Button>}>
              Reset token: <code className="break-all text-xs">{devToken}</code>
            </Notice>
          )}
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Field label="Email or phone">
            {(p) => <Input {...p} value={identifier} onChange={(e) => setIdentifier(e.target.value)} autoComplete="username" autoFocus />}
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" size="lg" className="w-full" loading={loading}>Send reset instructions</Button>
        </form>
      )}
    </AuthShell>
  );
};

export default ForgotPassword;
