import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { authApi } from '../../services/authApi';
import { AuthShell, PasswordInput } from '../../components/storefront/AuthShell';
import { Button, Field, Notice } from '../../components/storefront/ui';
import usePageTitle from '../../hooks/usePageTitle';

const MIN_PASSWORD = 8;

const ResetPassword = () => {
  usePageTitle('Choose a new password');
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const [form, setForm] = useState({ newPassword: '', confirmPassword: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.newPassword.length < MIN_PASSWORD) return setError(`Use at least ${MIN_PASSWORD} characters.`);
    if (form.newPassword !== form.confirmPassword) return setError('The two passwords do not match.');
    setLoading(true);
    setError('');
    try {
      await authApi.resetPassword(token, form.newPassword, form.confirmPassword);
      setDone(true);
      setTimeout(() => navigate('/login', { replace: true }), 2500);
    } catch (err) {
      setError(err.message || 'This reset link is invalid or has expired.');
    } finally {
      setLoading(false);
    }
    return undefined;
  };

  if (!token) {
    return (
      <AuthShell title="This link is incomplete" intro="Please open the reset link again, or request a new one.">
        <Button to="/forgot-password" className="w-full">Request a new link</Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      eyebrow="Account help"
      title={done ? 'Password updated' : 'Choose a new password'}
      footer={<Link to="/login" className="font-semibold text-walnut underline underline-offset-4">Back to log in</Link>}
    >
      {done ? (
        <Notice tone="success">Your password has been changed. Taking you to log in…</Notice>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          <Field label="New password" hint={`At least ${MIN_PASSWORD} characters.`}>
            {(p) => <PasswordInput {...p} value={form.newPassword} onChange={(e) => setForm((f) => ({ ...f, newPassword: e.target.value }))} autoComplete="new-password" autoFocus />}
          </Field>
          <Field label="Confirm new password">
            {(p) => <PasswordInput {...p} value={form.confirmPassword} onChange={(e) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))} autoComplete="new-password" />}
          </Field>
          {error && <Notice tone="error">{error}</Notice>}
          <Button type="submit" size="lg" className="w-full" loading={loading}>Update password</Button>
        </form>
      )}
    </AuthShell>
  );
};

export default ResetPassword;
