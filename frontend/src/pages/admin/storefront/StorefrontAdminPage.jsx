/**
 * Admin: manage what customers see and send on the website —
 * inquiries, newsletter subscribers, testimonials, collections and website content.
 * Styled like the other admin pages (GlassCard, Table, slate/purple inputs).
 */
import { useCallback, useEffect, useState } from 'react';
import GlassCard from '../../../components/common/GlassCard';
import Button from '../../../components/common/Button';
import Table from '../../../components/common/Table';
import { RefreshCw, Trash2, Edit3, Download } from '../../../components/icons';
import { api, API_BASE_URL, getAuthToken } from '../../../services/api';
import { uploadApi } from '../../../services/uploadApi';
import { resolveImageUrl } from '../../../utils/imageUrl';
import { useAuth } from '../../../context/AuthContext';
import { isSuperAdmin } from '../../../utils/roleUtils';
import { describeDetails } from '../../../utils/inquiryOptions';

const ADMIN = '/api/storefront/admin';
const inputClass = 'w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl outline-none focus:ring-2 focus:ring-brand-500/50';
const labelClass = 'text-sm font-medium text-slate-700 dark:text-slate-300';

const TABS = [
  { id: 'inquiries', label: 'Inquiries' },
  { id: 'testimonials', label: 'Testimonials' },
  { id: 'collections', label: 'Collections' },
  { id: 'content', label: 'Website content' },
  { id: 'newsletter', label: 'Newsletter' },
];

const INQUIRY_TYPE = { Bespoke: 'New piece', CustomSize: 'Change a piece', General: 'General' };
const INQUIRY_STATUS = ['New', 'Contacted', 'Converted', 'Closed'];
const fmtDate = (d) => (d ? new Date(d).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' }) : '');

const Message = ({ state }) =>
  state?.text ? (
    <p className={`text-sm ${state.type === 'error' ? 'text-red-500' : 'text-emerald-600 dark:text-emerald-400'}`}>{state.text}</p>
  ) : null;

// ── Inquiries ──────────────────────────────────────

const InquiriesTab = () => {
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState('');
  const [loadedFor, setLoadedFor] = useState(null);
  const [refresh, setRefresh] = useState(0);
  const loading = loadedFor !== `${status}|${refresh}`;

  useEffect(() => {
    const key = `${status}|${refresh}`;
    api.get(`${ADMIN}/inquiries`, status ? { status } : {})
      .then((list) => { setItems(list); setLoadedFor(key); })
      .catch((err) => { alert(err.message); setLoadedFor(key); });
  }, [status, refresh]);

  const setInquiryStatus = async (id, next) => {
    try {
      await api.patch(`${ADMIN}/inquiries/${id}`, { status: next });
      setItems((list) => list.map((i) => (i.id === id ? { ...i, status: next } : i)));
    } catch (err) {
      alert(err.message);
    }
  };

  const columns = [
    { header: 'Received', accessor: 'createdAt', render: (v) => <span className="text-sm whitespace-nowrap">{fmtDate(v)}</span> },
    {
      header: 'From',
      accessor: 'name',
      render: (v, row) => (
        <div>
          <div className="font-semibold text-slate-900 dark:text-slate-100">{v}</div>
          <a href={`tel:${row.phone}`} className="text-sm text-brand-600 dark:text-brand-400">{row.phone}</a>
          {row.email && <div className="text-xs text-slate-500">{row.email}</div>}
        </div>
      ),
    },
    {
      header: 'Request',
      accessor: 'message',
      render: (v, row) => {
        // Guided requests: show the answers as labels; the message's first line is their summary, so show only the notes.
        const tags = describeDetails(row.details, row.product?.name)
          .filter((t) => !t.startsWith('Change:')) // the badge + product name already say this
          .map((t) => t.replace(/^New: /, ''));
        const notes = row.details ? v.split('\n\n').slice(1).join('\n\n') : v;
        return (
          <div className="max-w-md">
            <span className="inline-flex px-2 py-0.5 rounded-full text-xs font-medium bg-brand-100 text-brand-800 dark:bg-brand-900/30 dark:text-brand-300">
              {INQUIRY_TYPE[row.type] || row.type}
            </span>
            {row.product && <span className="ml-2 text-xs font-medium text-slate-700 dark:text-slate-300">{row.product.name}</span>}
            {tags.length > 0 && (
              <div className="mt-1.5 flex flex-wrap gap-1">
                {tags.map((t) => (
                  <span key={t} className="px-2 py-0.5 rounded-md text-xs bg-slate-100 text-slate-700 dark:bg-slate-700 dark:text-slate-200">{t}</span>
                ))}
              </div>
            )}
            {notes && <p className="mt-1.5 text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line">{notes}</p>}
          </div>
        );
      },
    },
    {
      header: 'Status',
      accessor: 'status',
      render: (v, row) => (
        <select aria-label="Inquiry status" className={`${inputClass} py-1.5`} value={v} onChange={(e) => setInquiryStatus(row.id, e.target.value)}>
          {INQUIRY_STATUS.map((s) => <option key={s}>{s}</option>)}
        </select>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <select aria-label="Filter by status" className={inputClass.replace("w-full ", "w-auto ")} value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          {INQUIRY_STATUS.map((s) => <option key={s}>{s}</option>)}
        </select>
        <Button variant="glass-secondary" onClick={() => setRefresh((n) => n + 1)} aria-label="Refresh"><RefreshCw className="w-4 h-4" /></Button>
      </div>
      {loading ? <p className="text-slate-500">Loading…</p> : <Table columns={columns} data={items} pagination pageSize={10} emptyMessage="No inquiries yet" />}
    </div>
  );
};

// ── Testimonials ───────────────────────────────────

const EMPTY_TESTIMONIAL = { quote: '', author: '', location: '', photoUrl: '', isActive: true, sortOrder: 0 };

const TestimonialsTab = () => {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY_TESTIMONIAL);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState(null);

  const load = useCallback(
    () => api.get(`${ADMIN}/testimonials`).then(setItems).catch((err) => setMsg({ type: 'error', text: err.message })),
    []
  );
  useEffect(() => {
    api.get(`${ADMIN}/testimonials`).then(setItems).catch((err) => setMsg({ type: 'error', text: err.message }));
  }, []);

  const save = async (e) => {
    e.preventDefault();
    const body = { ...form, sortOrder: Number(form.sortOrder) || 0 };
    try {
      if (editingId) await api.put(`${ADMIN}/testimonials/${editingId}`, body);
      else await api.post(`${ADMIN}/testimonials`, body);
      setForm(EMPTY_TESTIMONIAL);
      setEditingId(null);
      setMsg({ type: 'ok', text: 'Saved.' });
      load();
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this testimonial?')) return;
    await api.delete(`${ADMIN}/testimonials/${id}`).catch((err) => alert(err.message));
    load();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-3">
        <p className="text-sm text-slate-500">Only real customer quotes, shared with their permission. The two first active ones show on the home page.</p>
        {items.length === 0 && <p className="text-slate-500">No testimonials yet — the section stays hidden on the website until you add one.</p>}
        {items.map((t) => (
          <div key={t.id} className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 flex gap-4 items-start">
            <div className="flex-1">
              <p className="text-slate-800 dark:text-slate-200">“{t.quote}”</p>
              <p className="mt-2 text-sm text-slate-500">{t.author}{t.location && ` · ${t.location}`}{!t.isActive && ' · hidden'}</p>
            </div>
            <button onClick={() => { setEditingId(t.id); setForm({ ...EMPTY_TESTIMONIAL, ...t, location: t.location || '', photoUrl: t.photoUrl || '' }); }} className="p-2 text-slate-400 hover:text-brand-600" aria-label="Edit"><Edit3 className="w-4 h-4" /></button>
            <button onClick={() => remove(t.id)} className="p-2 text-slate-400 hover:text-red-500" aria-label="Delete"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>
      <form onSubmit={save} className="space-y-3 p-4 rounded-xl bg-slate-50 dark:bg-slate-900/50">
        <h3 className="font-semibold text-slate-900 dark:text-white">{editingId ? 'Edit testimonial' : 'Add testimonial'}</h3>
        <div className="space-y-1.5"><label className={labelClass}>Quote *</label><textarea required rows="4" className={inputClass} value={form.quote} onChange={(e) => setForm({ ...form, quote: e.target.value })} /></div>
        <div className="space-y-1.5"><label className={labelClass}>Customer name *</label><input required className={inputClass} value={form.author} onChange={(e) => setForm({ ...form, author: e.target.value })} /></div>
        <div className="space-y-1.5"><label className={labelClass}>Area / project</label><input className={inputClass} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Kitchen, Bole" /></div>
        <div className="space-y-1.5"><label className={labelClass}>Photo URL</label><input className={inputClass} value={form.photoUrl} onChange={(e) => setForm({ ...form, photoUrl: e.target.value })} /></div>
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"><input type="checkbox" className="accent-brand-600" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Show on website</label>
        <Message state={msg} />
        <div className="flex gap-2">
          <Button type="submit" variant="primary">{editingId ? 'Update' : 'Add'}</Button>
          {editingId && <Button type="button" variant="secondary" onClick={() => { setEditingId(null); setForm(EMPTY_TESTIMONIAL); }}>Cancel</Button>}
        </div>
      </form>
    </div>
  );
};

// ── Collections ────────────────────────────────────

const CollectionsTab = () => {
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api.get(`${ADMIN}/collections`).then(setItems).catch((err) => setMsg({ type: 'error', text: err.message }));
  }, []);

  const update = (id, patch) => setItems((list) => list.map((c) => (c.id === id ? { ...c, ...patch } : c)));

  const save = async (c) => {
    try {
      await api.put(`${ADMIN}/collections/${c.id}`, {
        name: c.name, description: c.description || '', imageUrl: c.imageUrl || '', sortOrder: Number(c.sortOrder) || 0, isActive: c.isActive,
      });
      setMsg({ type: 'ok', text: `${c.name} saved.` });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const upload = async (c, file) => {
    try {
      const res = await uploadApi.uploadImages([file]);
      if (res.urls?.[0]) update(c.id, { imageUrl: res.urls[0] });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-500">Rooms customers can filter by. Upload a room photo for each — until then the website uses placeholder images.</p>
      <Message state={msg} />
      {items.map((c) => (
        <div key={c.id} className="grid gap-4 md:grid-cols-[96px_1fr_auto] items-start p-4 rounded-xl border border-slate-200 dark:border-slate-700">
          <div className="w-24 h-24 rounded-lg overflow-hidden bg-slate-100 dark:bg-slate-800">
            {c.imageUrl && <img src={resolveImageUrl(c.imageUrl)} alt="" className="w-full h-full object-cover" />}
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1.5"><label className={labelClass}>Name</label><input className={inputClass} value={c.name} onChange={(e) => update(c.id, { name: e.target.value })} /></div>
            <div className="space-y-1.5"><label className={labelClass}>Order</label><input type="number" className={inputClass} value={c.sortOrder} onChange={(e) => update(c.id, { sortOrder: e.target.value })} /></div>
            <div className="space-y-1.5 sm:col-span-2"><label className={labelClass}>Description</label><input className={inputClass} value={c.description || ''} onChange={(e) => update(c.id, { description: e.target.value })} /></div>
            <div className="space-y-1.5"><label className={labelClass}>Room photo</label><input type="file" accept="image/*" className="text-sm text-slate-600 dark:text-slate-300" onChange={(e) => e.target.files[0] && upload(c, e.target.files[0])} /></div>
            <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 self-end pb-2"><input type="checkbox" className="accent-brand-600" checked={c.isActive} onChange={(e) => update(c.id, { isActive: e.target.checked })} /> Show on website</label>
          </div>
          <Button variant="primary" onClick={() => save(c)}>Save</Button>
        </div>
      ))}
    </div>
  );
};

// ── Website content ────────────────────────────────

const ContentTab = ({ canEdit }) => {
  const [settings, setSettings] = useState(null);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api.get('/api/storefront/settings').then(setSettings).catch((err) => setMsg({ type: 'error', text: err.message }));
  }, []);

  if (!settings) return <p className="text-slate-500">Loading…</p>;

  const set = (section, key, value) => setSettings((s) => ({ ...s, [section]: { ...s[section], [key]: value } }));
  const setStat = (i, key, value) =>
    setSettings((s) => ({ ...s, stats: { ...s.stats, items: s.stats.items.map((it, j) => (j === i ? { ...it, [key]: value } : it)) } }));

  const save = async () => {
    try {
      for (const key of ['contact', 'socials', 'stats', 'delivery']) {
        await api.put(`${ADMIN}/settings/${key}`, { value: settings[key] });
      }
      setMsg({ type: 'ok', text: 'Website content saved.' });
    } catch (err) {
      setMsg({ type: 'error', text: err.message });
    }
  };

  const field = (section, key, label, placeholder) => (
    <div className="space-y-1.5" key={`${section}.${key}`}>
      <label className={labelClass}>{label}</label>
      <input className={inputClass} disabled={!canEdit} value={settings[section]?.[key] || ''} placeholder={placeholder} onChange={(e) => set(section, key, e.target.value)} />
    </div>
  );

  return (
    <div className="space-y-8">
      {!canEdit && <p className="text-sm text-brand-600">Only a Super Admin can change website content.</p>}
      <section className="space-y-3">
        <h3 className="font-semibold text-slate-900 dark:text-white">Contact details</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('contact', 'phone', 'Phone')}
          {field('contact', 'email', 'Email')}
          {field('contact', 'whatsapp', 'WhatsApp number')}
          {field('contact', 'telegram', 'Telegram username / link')}
          {field('contact', 'address', 'Showroom address')}
          {field('contact', 'hours', 'Opening hours', 'e.g. Mon – Sat · 8:30 – 18:00')}
        </div>
      </section>
      <section className="space-y-3">
        <h3 className="font-semibold text-slate-900 dark:text-white">Social links</h3>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('socials', 'instagram', 'Instagram URL')}
          {field('socials', 'tiktok', 'TikTok URL')}
          {field('socials', 'facebook', 'Facebook URL')}
          {field('socials', 'telegram', 'Telegram channel URL')}
        </div>
      </section>
      <section className="space-y-3">
        <h3 className="font-semibold text-slate-900 dark:text-white">Company numbers (home page)</h3>
        <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300">
          <input type="checkbox" className="accent-brand-600" disabled={!canEdit} checked={Boolean(settings.stats?.show)} onChange={(e) => set('stats', 'show', e.target.checked)} />
          Show on the home page (use confirmed, real figures only)
        </label>
        <div className="grid gap-3">
          {(settings.stats?.items || []).map((it, i) => (
            <div key={i} className="grid grid-cols-[90px_70px_1fr] gap-2">
              <input aria-label="Value" className={inputClass} disabled={!canEdit} value={it.value} onChange={(e) => setStat(i, 'value', e.target.value)} />
              <input aria-label="Suffix" className={inputClass} disabled={!canEdit} value={it.suffix} onChange={(e) => setStat(i, 'suffix', e.target.value)} />
              <input aria-label="Label" className={inputClass} disabled={!canEdit} value={it.label} onChange={(e) => setStat(i, 'label', e.target.value)} />
            </div>
          ))}
        </div>
      </section>
      <section className="space-y-1.5">
        <h3 className="font-semibold text-slate-900 dark:text-white">Delivery note (product page “Shipping” tab)</h3>
        <textarea rows="3" className={inputClass} disabled={!canEdit} value={settings.delivery?.note || ''} onChange={(e) => set('delivery', 'note', e.target.value)} />
      </section>
      <Message state={msg} />
      {canEdit && <Button variant="primary" onClick={save}>Save website content</Button>}
    </div>
  );
};

// ── Newsletter ─────────────────────────────────────

const NewsletterTab = () => {
  const [items, setItems] = useState([]);
  useEffect(() => { api.get(`${ADMIN}/newsletter`).then(setItems).catch((err) => alert(err.message)); }, []);

  const download = async () => {
    const res = await fetch(`${API_BASE_URL}${ADMIN}/newsletter?format=csv`, { headers: { Authorization: `Bearer ${getAuthToken()}` } });
    if (!res.ok) return alert('Download failed');
    const url = URL.createObjectURL(await res.blob());
    const a = Object.assign(document.createElement('a'), { href: url, download: 'newsletter-subscribers.csv' });
    a.click();
    URL.revokeObjectURL(url);
    return undefined;
  };

  const columns = [
    { header: 'Email', accessor: 'email' },
    { header: 'Subscribed', accessor: 'createdAt', render: (v) => fmtDate(v) },
    { header: 'Status', accessor: 'unsubscribedAt', render: (v) => (v ? 'Unsubscribed' : 'Active') },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">{items.filter((i) => !i.unsubscribedAt).length} active subscribers</p>
        <Button variant="secondary" onClick={download} className="flex items-center gap-2"><Download className="w-4 h-4" /> Export CSV</Button>
      </div>
      <Table columns={columns} data={items} pagination pageSize={15} emptyMessage="No subscribers yet" />
    </div>
  );
};

// ── Page ───────────────────────────────────────────

const StorefrontAdminPage = () => {
  const [tab, setTab] = useState('inquiries');
  const { user } = useAuth();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Website sections">
        {TABS.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`px-3.5 py-1.5 rounded-lg text-sm font-medium transition-colors ${
              tab === t.id
                ? 'bg-brand-700 text-white dark:bg-brand-400 dark:text-slate-900'
                : 'text-slate-600 dark:text-slate-300 hover:bg-white dark:hover:bg-slate-800'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <GlassCard variant="standard">
        {tab === 'inquiries' && <InquiriesTab />}
        {tab === 'testimonials' && <TestimonialsTab />}
        {tab === 'collections' && <CollectionsTab />}
        {tab === 'content' && <ContentTab canEdit={isSuperAdmin(user?.role)} />}
        {tab === 'newsletter' && <NewsletterTab />}
      </GlassCard>
    </div>
  );
};

export default StorefrontAdminPage;
