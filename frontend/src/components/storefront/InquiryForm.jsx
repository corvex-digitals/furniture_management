import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import storefrontApi from '../../services/storefrontApi';
import { Button, Field, Input, Notice, Textarea } from './ui';

const PLACEHOLDERS = {
  Bespoke: 'Tell us about the space and what you have in mind — room, rough sizes, materials, timing…',
  CustomSize: 'Which size do you need? Add the measurements of your space if you have them.',
  General: 'How can we help?',
};

/**
 * Inquiry form for bespoke projects, custom sizes and general contact.
 * Pre-fills the customer's details when they are logged in.
 */
const InquiryForm = ({ type = 'General', product = null, onDone, submitLabel = 'Send message' }) => {
  const { user } = useAuth();
  const [form, setForm] = useState({
    name: user?.fullName || '',
    phone: user?.phone || '',
    email: user?.email || '',
    message: product && type === 'CustomSize' ? `I'm interested in the ${product.name} in a custom size: ` : '',
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState({ state: 'idle', message: '' });

  const update = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    if (errors[key]) setErrors((er) => ({ ...er, [key]: undefined }));
  };

  const validate = () => {
    const next = {};
    if (form.name.trim().length < 2) next.name = 'Please tell us your name.';
    if (!/^[0-9+\-\s()]{9,20}$/.test(form.phone.trim())) next.phone = 'Please enter a phone number we can call.';
    if (form.email && !/^\S+@\S+\.\S+$/.test(form.email)) next.email = 'Please check the email address.';
    if (form.message.trim().length < 5) next.message = 'Please add a short message.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!validate()) return;
    setStatus({ state: 'sending', message: '' });
    try {
      const res = await storefrontApi.sendInquiry({ type, productId: product?.id ?? null, ...form });
      setStatus({ state: 'sent', message: res.message });
    } catch (err) {
      setStatus({ state: 'error', message: err.message });
    }
  };

  if (status.state === 'sent') {
    return (
      <Notice
        tone="success"
        title="Message received"
        action={onDone && <Button variant="secondary" size="sm" onClick={onDone}>Close</Button>}
      >
        {status.message} We usually reply within one working day.
      </Notice>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" required error={errors.name}>
          {(p) => <Input {...p} value={form.name} onChange={update('name')} autoComplete="name" />}
        </Field>
        <Field label="Phone" required error={errors.phone}>
          {(p) => <Input {...p} type="tel" value={form.phone} onChange={update('phone')} autoComplete="tel" placeholder="09…" />}
        </Field>
      </div>
      <Field label="Email" hint="Optional" error={errors.email}>
        {(p) => <Input {...p} type="email" value={form.email} onChange={update('email')} autoComplete="email" />}
      </Field>
      <Field label="Message" required error={errors.message}>
        {(p) => <Textarea {...p} rows={5} value={form.message} onChange={update('message')} placeholder={PLACEHOLDERS[type]} />}
      </Field>
      {status.state === 'error' && <Notice tone="error">{status.message}</Notice>}
      <Button type="submit" className="w-full sm:w-auto" loading={status.state === 'sending'}>
        {submitLabel} <span aria-hidden="true">↗</span>
      </Button>
    </form>
  );
};

export default InquiryForm;
