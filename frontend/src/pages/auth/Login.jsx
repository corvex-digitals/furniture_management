import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import { afterLoginPath } from '../../utils/authRedirect';
import { AuthShell, PasswordInput } from '../../components/storefront/AuthShell';
import { Button, Field, Input, Notice } from '../../components/storefront/ui';
import usePageTitle from '../../hooks/usePageTitle';

const Login = () => {
  usePageTitle('Log in');
  const [credentials, setCredentials] = useState({ identifier: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!credentials.identifier.trim() || !credentials.password) {
      setError('Please enter your email or phone and your password.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      logout(false);
      const response = await authApi.login(credentials.identifier.trim(), credentials.password);
      const userObj = response.user || response.data?.user || response.data || response;
      const role = userObj.role || response.role || 'Customer';
      login({ ...userObj, token: response.token || response.data?.token || response.authToken });
      navigate(afterLoginPath(role, from), { replace: true });
    } catch (err) {
      setError(err.message || 'Login failed. Please check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  const update = (key) => (e) => {
    setCredentials((c) => ({ ...c, [key]: e.target.value }));
    if (error) setError('');
  };

  return (
    <AuthShell
      eyebrow="Welcome back"
      title="Log in to AddHomes"
      intro={from?.pathname?.startsWith('/order') ? 'Log in to finish your order.' : 'Follow your orders and save your delivery details.'}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field label="Email or phone">
          {(p) => <Input {...p} value={credentials.identifier} onChange={update('identifier')} autoComplete="username" autoFocus />}
        </Field>
        <Field label="Password">
          {(p) => <PasswordInput {...p} value={credentials.password} onChange={update('password')} autoComplete="current-password" />}
        </Field>
        <div className="-mt-2 text-right">
          <Link to="/forgot-password" className="text-sm font-medium text-walnut underline underline-offset-4">Forgot password?</Link>
        </div>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" size="lg" className="w-full" loading={loading}>Log in</Button>
      </form>

      {/* Account creation is as visible as logging in: new customers need an account to order. */}
      <div className="my-6 flex items-center gap-3 text-sm text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-line" />
        or
        <span className="h-px flex-1 bg-line" />
      </div>
      <p className="mb-3 text-center text-[15px] text-muted">New to AddHomes?</p>
      <Button to="/register" state={{ from }} variant="secondary" size="lg" className="w-full">Create an account</Button>
    </AuthShell>
  );
};

export default Login;
