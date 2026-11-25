import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../services/authApi';
import { afterLoginPath } from '../../utils/authRedirect';
import { AuthShell, PasswordInput } from '../../components/storefront/AuthShell';
import { Button, Field, Input, Notice } from '../../components/storefront/ui';
import usePageTitle from '../../hooks/usePageTitle';

const MIN_PASSWORD = 8;

const Register = () => {
  usePageTitle('Create an account');
  const [form, setForm] = useState({ fullName: '', phone: '', email: '', password: '' });
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { login } = useAuth();
  const navigate = useNavigate();
  const from = useLocation().state?.from;

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (form.fullName.trim().length < 2) next.fullName = 'Please enter your full name.';
    if (!/^[0-9+\-\s()]{10,20}$/.test(form.phone.trim())) next.phone = 'Please enter a phone number, e.g. 0911 234 567.';
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) next.email = 'Please enter a valid email address.';
    if (form.password.length < MIN_PASSWORD) next.password = `Use at least ${MIN_PASSWORD} characters.`;
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    setError('');
    try {
      const payload = {
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        phone: form.phone.trim(),
        password: form.password,
        confirmPassword: form.password,
        role: 'Customer',
      };
      await authApi.register(payload);
      // Sign straight in so the customer can carry on (e.g. back to their order)
      try {
        const res = await authApi.login(payload.email, payload.password);
        login({ ...res.user, token: res.token });
        navigate(afterLoginPath('Customer', from), { replace: true });
      } catch {
        navigate('/login', { replace: true, state: { from } });
      }
    } catch (err) {
      setError(err.message || 'We could not create your account. Please try again.');
      setLoading(false);
    }
  };

  return (
    <AuthShell
      eyebrow="Join AddHomes"
      title="Create your account"
      intro="Order pieces, follow production and save your delivery details."
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" state={{ from }} className="font-semibold text-walnut underline underline-offset-4">Log in</Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        <Field label="Full name" required error={errors.fullName}>
          {(p) => <Input {...p} value={form.fullName} onChange={update('fullName')} autoComplete="name" autoFocus />}
        </Field>
        <Field label="Phone" required error={errors.phone} hint="We'll call this number about delivery.">
          {(p) => <Input {...p} type="tel" value={form.phone} onChange={update('phone')} autoComplete="tel" />}
        </Field>
        <Field label="Email" required error={errors.email}>
          {(p) => <Input {...p} type="email" value={form.email} onChange={update('email')} autoComplete="email" />}
        </Field>
        <Field label="Password" required error={errors.password} hint={`At least ${MIN_PASSWORD} characters.`}>
          {(p) => <PasswordInput {...p} value={form.password} onChange={update('password')} autoComplete="new-password" />}
        </Field>
        {error && <Notice tone="error">{error}</Notice>}
        <Button type="submit" size="lg" className="w-full" loading={loading}>Create account</Button>
      </form>
    </AuthShell>
  );
};

export default Register;
