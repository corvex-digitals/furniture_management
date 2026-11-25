import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { HelpCircle, MapPin, Package, Settings, User } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Button, Container, EmptyState, Eyebrow, Field, Input, Notice, Spinner } from '../../components/storefront/ui';
import { PasswordInput } from '../../components/storefront/AuthShell';
import InquiryForm from '../../components/storefront/InquiryForm';
import usePageTitle from '../../hooks/usePageTitle';
import { profileApi } from '../../services/profileApi';
import { formatDate } from '../../utils/format';

const TABS = [
  { id: 'details', label: 'My details', Icon: User },
  { id: 'addresses', label: 'Addresses', Icon: MapPin },
  { id: 'orders', label: 'Orders', Icon: Package },
  { id: 'preferences', label: 'Preferences', Icon: Settings },
  { id: 'help', label: 'Get help', Icon: HelpCircle },
];

const Card = ({ title, description, children }) => (
  <section className="rounded-xl border border-line bg-white p-5 sm:p-7">
    <h2 className="text-xl">{title}</h2>
    {description && <p className="mt-1 text-[15px] text-muted">{description}</p>}
    <div className="mt-6">{children}</div>
  </section>
);

// ── My details ─────────────────────────────────────

const DetailsTab = ({ profile, onSaved }) => {
  const [form, setForm] = useState({ fullName: profile.fullName || '', email: profile.email || '', phone: profile.phone || '' });
  const [status, setStatus] = useState({ state: 'idle', message: '' });
  const [pw, setPw] = useState({ oldPassword: '', newPassword: '' });
  const [pwStatus, setPwStatus] = useState({ state: 'idle', message: '' });

  const save = async (e) => {
    e.preventDefault();
    setStatus({ state: 'saving', message: '' });
    try {
      const res = await profileApi.updateProfile({ fullName: form.fullName.trim(), email: form.email.trim(), phone: form.phone.trim() });
      onSaved(res.data?.user || res.user || form);
      setStatus({ state: 'saved', message: 'Your details are saved.' });
    } catch (err) {
      setStatus({ state: 'error', message: err.message });
    }
  };

  const changePassword = async (e) => {
    e.preventDefault();
    if (pw.newPassword.length < 8) {
      setPwStatus({ state: 'error', message: 'Use at least 8 characters for your new password.' });
      return;
    }
    setPwStatus({ state: 'saving', message: '' });
    try {
      await profileApi.changePassword(pw.oldPassword, pw.newPassword);
      setPw({ oldPassword: '', newPassword: '' });
      setPwStatus({ state: 'saved', message: 'Password changed.' });
    } catch (err) {
      setPwStatus({ state: 'error', message: err.message });
    }
  };

  const update = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  return (
    <div className="space-y-6">
      <Card title="My details" description="We use these to confirm orders and arrange delivery.">
        <form onSubmit={save} className="space-y-4">
          <Field label="Full name">{(p) => <Input {...p} value={form.fullName} onChange={update('fullName')} autoComplete="name" required />}</Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Email">{(p) => <Input {...p} type="email" value={form.email} onChange={update('email')} autoComplete="email" required />}</Field>
            <Field label="Phone">{(p) => <Input {...p} type="tel" value={form.phone} onChange={update('phone')} autoComplete="tel" required />}</Field>
          </div>
          {status.message && <Notice tone={status.state === 'error' ? 'error' : 'success'}>{status.message}</Notice>}
          <Button type="submit" loading={status.state === 'saving'}>Save details</Button>
        </form>
      </Card>

      <Card title="Password">
        <form onSubmit={changePassword} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Current password">
              {(p) => <PasswordInput {...p} value={pw.oldPassword} onChange={(e) => setPw((s) => ({ ...s, oldPassword: e.target.value }))} autoComplete="current-password" required />}
            </Field>
            <Field label="New password" hint="At least 8 characters.">
              {(p) => <PasswordInput {...p} value={pw.newPassword} onChange={(e) => setPw((s) => ({ ...s, newPassword: e.target.value }))} autoComplete="new-password" required />}
            </Field>
          </div>
          {pwStatus.message && <Notice tone={pwStatus.state === 'error' ? 'error' : 'success'}>{pwStatus.message}</Notice>}
          <Button type="submit" variant="secondary" loading={pwStatus.state === 'saving'}>Change password</Button>
        </form>
      </Card>
    </div>
  );
};

// ── Addresses ──────────────────────────────────────

const EMPTY_ADDRESS = { street: '', city: 'Addis Ababa', state: '', zipCode: '', isDefault: false };

const AddressesTab = () => {
  const [addresses, setAddresses] = useState(null);
  const [editing, setEditing] = useState(null); // null | 'new' | address id
  const [form, setForm] = useState(EMPTY_ADDRESS);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () =>
    profileApi
      .getAddresses()
      .then((res) => setAddresses(Array.isArray(res) ? res : res?.data?.addresses || res?.addresses || []))
      .catch((err) => { setAddresses([]); setError(err.message); });

  useEffect(() => { load(); }, []);

  const startEdit = (address) => {
    setError('');
    setEditing(address ? address.id : 'new');
    setForm(address ? { street: address.street, city: address.city, state: address.state || '', zipCode: address.zipCode || '', isDefault: address.isDefault } : { ...EMPTY_ADDRESS, isDefault: !addresses?.length });
  };

  const save = async (e) => {
    e.preventDefault();
    if (form.street.trim().length < 3 || form.city.trim().length < 2) {
      setError('Please add the street / area and city.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const data = { street: form.street.trim(), city: form.city.trim(), state: form.state.trim(), zipCode: form.zipCode.trim(), isDefault: form.isDefault };
      if (editing === 'new') await profileApi.addAddress(data);
      else await profileApi.updateAddress(editing, data);
      setEditing(null);
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await profileApi.deleteAddress(id);
      await load();
    } catch (err) {
      setError(err.message);
    }
  };

  if (addresses === null) return <Spinner label="Loading addresses…" />;

  return (
    <Card title="Delivery addresses" description="Saved addresses appear when you place an order.">
      {addresses.length === 0 && editing === null && (
        <EmptyState icon={MapPin} title="No saved addresses" action={<Button onClick={() => startEdit(null)}>Add an address</Button>}>
          Add one now to make checkout quicker.
        </EmptyState>
      )}

      <ul className="space-y-3">
        {addresses.map((a) => (
          <li key={a.id} className="flex flex-wrap items-start justify-between gap-3 rounded-lg border border-line p-4">
            <div className="text-[15px]">
              <p className="font-semibold">
                {a.street}
                {a.isDefault && <span className="ml-2 rounded-full bg-surface px-2 py-0.5 text-xs font-semibold text-walnut">Default</span>}
              </p>
              <p className="text-muted">{[a.city, a.state, a.zipCode, a.country].filter(Boolean).join(', ')}</p>
            </div>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => startEdit(a)}>Edit</Button>
              <Button size="sm" variant="ghost" className="text-brick" onClick={() => remove(a.id)}>Delete</Button>
            </div>
          </li>
        ))}
      </ul>

      {editing !== null ? (
        <form onSubmit={save} className="mt-5 space-y-4 rounded-lg border border-dashed border-line p-5">
          <h3 className="text-lg">{editing === 'new' ? 'New address' : 'Edit address'}</h3>
          <Field label="Street / area" required>{(p) => <Input {...p} value={form.street} onChange={(e) => setForm((f) => ({ ...f, street: e.target.value }))} autoComplete="street-address" />}</Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="City" required>{(p) => <Input {...p} value={form.city} onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))} autoComplete="address-level2" />}</Field>
            <Field label="Sub-city / region">{(p) => <Input {...p} value={form.state} onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))} />}</Field>
            <Field label="Postal code">{(p) => <Input {...p} value={form.zipCode} onChange={(e) => setForm((f) => ({ ...f, zipCode: e.target.value }))} autoComplete="postal-code" />}</Field>
          </div>
          <label className="flex items-center gap-2.5 text-[15px]">
            <input type="checkbox" className="h-4 w-4 accent-walnut" checked={form.isDefault} onChange={(e) => setForm((f) => ({ ...f, isDefault: e.target.checked }))} />
            Use as my default address
          </label>
          {error && <Notice tone="error">{error}</Notice>}
          <div className="flex gap-2">
            <Button type="submit" loading={saving}>Save address</Button>
            <Button variant="ghost" onClick={() => setEditing(null)}>Cancel</Button>
          </div>
        </form>
      ) : (
        addresses.length > 0 && <Button variant="secondary" className="mt-5" onClick={() => startEdit(null)}>Add an address</Button>
      )}
      {error && editing === null && <Notice tone="error" className="mt-4">{error}</Notice>}
    </Card>
  );
};

// ── Preferences ────────────────────────────────────

const PREFERENCE_OPTIONS = [
  { key: 'orderUpdates', label: 'Order updates', help: 'Production and delivery updates for your orders.' },
  { key: 'smsNotifications', label: 'SMS messages', help: 'Get important updates by text message.' },
  { key: 'emailNotifications', label: 'Email messages', help: 'Get important updates by email.' },
  { key: 'newsletter', label: 'Newsletter', help: 'New pieces and inspiration, now and then.' },
  { key: 'promotionalEmails', label: 'Offers', help: 'Occasional offers and seasonal collections.' },
];

const PreferencesTab = () => {
  const [prefs, setPrefs] = useState(null);
  const [status, setStatus] = useState({ state: 'idle', message: '' });

  useEffect(() => {
    profileApi
      .getPreferences()
      .then((res) => setPrefs(res.data?.preferences || res.preferences || {}))
      .catch(() => setPrefs({}));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    setStatus({ state: 'saving', message: '' });
    try {
      const payload = Object.fromEntries(PREFERENCE_OPTIONS.map((o) => [o.key, Boolean(prefs[o.key])]));
      await profileApi.updatePreferences(payload);
      setStatus({ state: 'saved', message: 'Preferences saved.' });
    } catch (err) {
      setStatus({ state: 'error', message: err.message });
    }
  };

  if (prefs === null) return <Spinner label="Loading preferences…" />;

  return (
    <Card title="Preferences" description="Choose how we keep in touch.">
      <form onSubmit={save}>
        <ul className="divide-y divide-line">
          {PREFERENCE_OPTIONS.map((o) => (
            <li key={o.key}>
              <label className="flex cursor-pointer items-center justify-between gap-6 py-4">
                <span>
                  <span className="block text-[15px] font-semibold">{o.label}</span>
                  <span className="block text-sm text-muted">{o.help}</span>
                </span>
                <input
                  type="checkbox"
                  role="switch"
                  checked={Boolean(prefs[o.key])}
                  onChange={(e) => setPrefs((p) => ({ ...p, [o.key]: e.target.checked }))}
                  className="relative h-6 w-11 shrink-0 cursor-pointer appearance-none rounded-full bg-taupe transition-colors before:absolute before:left-0.5 before:top-0.5 before:h-5 before:w-5 before:rounded-full before:bg-white before:transition-transform checked:bg-walnut checked:before:translate-x-5"
                />
              </label>
            </li>
          ))}
        </ul>
        {status.message && <Notice tone={status.state === 'error' ? 'error' : 'success'} className="mt-4">{status.message}</Notice>}
        <Button type="submit" className="mt-5" loading={status.state === 'saving'}>Save preferences</Button>
      </form>
    </Card>
  );
};

// ── Page ───────────────────────────────────────────

const ProfilePage = () => {
  usePageTitle('My account');
  const { user, login } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.some((t) => t.id === searchParams.get('tab')) ? searchParams.get('tab') : 'details';
  const [profile, setProfile] = useState(null);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    profileApi
      .getProfile()
      .then((res) => setProfile(res.data?.user || res.user || user))
      .catch((err) => { setProfile(user); setLoadError(err.message); });
    // Load once on mount; `user` is only a fallback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSaved = (updated) => {
    setProfile((p) => ({ ...p, ...updated }));
    // Keep the header greeting in sync
    login({ ...user, ...updated, token: user.token });
  };

  if (!profile) return <Spinner label="Loading your account…" className="py-32" />;

  return (
    <Container className="py-10 sm:py-14">
      <Eyebrow>My account</Eyebrow>
      <h1 className="mt-3 text-[34px] leading-tight tracking-[-1.2px] sm:text-[40px]">Hello, {(profile.fullName || '').split(' ')[0] || 'there'}</h1>
      {profile.createdAt && <p className="mt-1 text-muted">Member since {formatDate(profile.createdAt, { month: 'long', year: 'numeric' })}</p>}
      {loadError && <Notice tone="error" className="mt-6">{loadError}</Notice>}

      <div className="mt-8 grid items-start gap-8 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Account sections" className="no-scrollbar -mx-4 flex gap-1 overflow-x-auto px-4 lg:mx-0 lg:flex-col lg:px-0">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setSearchParams(t.id === 'details' ? {} : { tab: t.id }, { replace: true })}
              aria-current={tab === t.id ? 'page' : undefined}
              className={`flex min-h-11 shrink-0 items-center gap-2.5 rounded-full px-4 text-[15px] lg:rounded-md ${
                tab === t.id ? 'bg-walnut text-white' : 'text-ink hover:bg-surface'
              }`}
            >
              <t.Icon className="h-4 w-4" aria-hidden="true" />{t.label}
            </button>
          ))}
        </nav>

        <div className="min-w-0">
          {tab === 'details' && <DetailsTab profile={profile} onSaved={onSaved} />}
          {tab === 'addresses' && <AddressesTab />}
          {tab === 'orders' && (
            <Card title="Orders" description="Follow every piece from the workshop to your door.">
              <Button to="/order-tracking">View my orders</Button>
            </Card>
          )}
          {tab === 'preferences' && <PreferencesTab />}
          {tab === 'help' && (
            <Card title="Get help" description="Questions about an order, care or a new project? Send us a message and we'll call you back.">
              <InquiryForm type="General" submitLabel="Send message" />
            </Card>
          )}
        </div>
      </div>
    </Container>
  );
};

export default ProfilePage;
