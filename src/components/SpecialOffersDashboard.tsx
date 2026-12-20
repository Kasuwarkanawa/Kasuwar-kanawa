import React, { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Clock3, Edit3, Eye, Flame, PauseCircle, Plus, Search, ShieldCheck, Sparkles, StopCircle, XCircle } from 'lucide-react';
import { Product } from '../types';
import { marketplaceApi, SpecialOfferCampaign } from '../utils/marketplaceApi';

interface SpecialOffersDashboardProps {
  products: Product[];
  onProductUpdated: (product: Product) => void;
  onEditProduct: (product: Product) => void;
  onEditDiscount: (product: Product) => void;
  onAddProduct: () => void;
}

const localDateValue = (date: Date) => {
  const shifted = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return shifted.toISOString().slice(0, 16);
};
const statusLabel: Record<string, string> = {
  draft: 'Draft', pending_approval: 'Pending approval', approved: 'Approved',
  scheduled: 'Upcoming', active: 'Live now', ended: 'Ended', rejected: 'Rejected',
};

export const SpecialOffersDashboard: React.FC<SpecialOffersDashboardProps> = ({
  products, onEditProduct, onEditDiscount, onAddProduct,
}) => {
  const [campaigns, setCampaigns] = useState<SpecialOfferCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<SpecialOfferCampaign | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [bannerImage, setBannerImage] = useState('');
  const [productIds, setProductIds] = useState<string[]>([]);
  const [startsAt, setStartsAt] = useState(localDateValue(new Date(Date.now() + 5 * 60000)));
  const [endsAt, setEndsAt] = useState(localDateValue(new Date(Date.now() + 24 * 60 * 60000)));
  const [adminNotes, setAdminNotes] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ campaign: SpecialOfferCampaign; action: 'approve' | 'reject' | 'start' | 'end' } | null>(null);

  const loadCampaigns = async () => {
    setLoading(true);
    try { setCampaigns(await marketplaceApi.specialOffers.adminList()); }
    catch (error) { setFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Unable to load Special Offer campaigns.' }); }
    finally { setLoading(false); }
  };
  useEffect(() => { void loadCampaigns(); }, []);

  const counts = useMemo(() => ({
    all: campaigns.length,
    pending: campaigns.filter(c => c.status === 'pending_approval').length,
    upcoming: campaigns.filter(c => c.status === 'scheduled' || (c.status === 'approved' && new Date(c.startsAt) > new Date())).length,
    live: campaigns.filter(c => c.status === 'active' && new Date(c.endsAt) > new Date()).length,
    ended: campaigns.filter(c => c.status === 'ended' || (c.status === 'active' && new Date(c.endsAt) <= new Date())).length,
  }), [campaigns]);

  const filtered = campaigns.filter(c => c.title.toLowerCase().includes(search.toLowerCase()) || c.description.toLowerCase().includes(search.toLowerCase()));
  const resetForm = () => {
    setEditing(null); setTitle(''); setDescription(''); setBannerImage(''); setProductIds([]);
    setStartsAt(localDateValue(new Date(Date.now() + 5 * 60000)));
    setEndsAt(localDateValue(new Date(Date.now() + 24 * 60 * 60000)));
    setAdminNotes(''); setFormOpen(false);
  };
  const beginEdit = (campaign: SpecialOfferCampaign) => {
    setEditing(campaign); setTitle(campaign.title); setDescription(campaign.description || '');
    setBannerImage(campaign.bannerImage || ''); setProductIds(campaign.productIds || []);
    setStartsAt(localDateValue(new Date(campaign.startsAt))); setEndsAt(localDateValue(new Date(campaign.endsAt)));
    setFormOpen(true);
  };
  const submitCampaign = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!title.trim() || productIds.length === 0) { setFeedback({ type: 'error', message: 'Enter an offer title and select at least one approved product.' }); return; }
    if (new Date(endsAt) <= new Date(startsAt)) { setFeedback({ type: 'error', message: 'End date must be after start date.' }); return; }
    setSaving(true);
    try {
      const payload = { title: title.trim(), description, bannerImage: bannerImage.trim(), productIds, startsAt: new Date(startsAt).toISOString(), endsAt: new Date(endsAt).toISOString() };
      if (editing) {
        await marketplaceApi.specialOffers.action(editing.id, { action: 'edit', ...payload });
        setFeedback({ type: 'success', message: 'Offer changes saved. The campaign has returned to Pending Approval.' });
      } else {
        await marketplaceApi.specialOffers.create(payload);
        setFeedback({ type: 'success', message: 'Offer campaign created and sent for approval.' });
      }
      resetForm(); await loadCampaigns();
    } catch (error) { setFeedback({ type: 'error', message: error instanceof Error ? error.message : 'Unable to save the offer campaign.' }); }
    finally { setSaving(false); }
  };
  const runAction = (campaign: SpecialOfferCampaign, action: 'approve' | 'reject' | 'start' | 'end') => {
    setAdminNotes('');
    setConfirmAction({ campaign, action });
  };
  const confirmAndRunAction = async () => {
    if (!confirmAction) return;
    const { campaign, action } = confirmAction;
    setSaving(true);
    try {
      await marketplaceApi.specialOffers.action(campaign.id, { action, adminNotes: adminNotes.trim() || undefined });
      setConfirmAction(null);
      setAdminNotes('');
      setFeedback({ type: 'success', message: `Campaign ${action === 'end' ? 'ended' : action === 'start' ? 'started or scheduled' : action === 'approve' ? 'approved' : 'rejected'} successfully.` });
      await loadCampaigns();
    } catch (error) { setFeedback({ type: 'error', message: error instanceof Error ? error.message : 'The offer action could not be completed.' }); }
    finally { setSaving(false); }
  };
  const productsById = new Map(products.map(p => [p.id, p]));

  return (
    <section className="special-offers-admin space-y-5 text-white">
      <style>{`
        .special-offers-admin { color-scheme: dark; }
        .special-offers-admin .offer-panel { background:linear-gradient(145deg,#092f25 0%,#064e3b 58%,#0b3b30 100%); border:1px solid rgba(167,243,208,.22); box-shadow:0 18px 50px rgba(2,25,19,.22); }
        .special-offers-admin .offer-input { width:100%; border:1px solid rgba(167,243,208,.28); border-radius:10px; background:#082d24; color:#f0fdf4; padding:10px 12px; font-size:12px; outline:none; }
        .special-offers-admin .offer-input:focus { border-color:#fbbf24; box-shadow:0 0 0 2px rgba(251,191,36,.16); }
        .special-offers-admin .offer-label { display:block; margin-bottom:6px; color:#bbf7d0; font-size:10px; font-weight:800; letter-spacing:.08em; text-transform:uppercase; }
        .special-offers-admin .offer-vfx { position:relative; overflow:hidden; }
        .special-offers-admin .offer-vfx:after { content:''; position:absolute; inset:0 auto 0 -45%; width:28%; pointer-events:none; background:linear-gradient(90deg,transparent,rgba(255,255,255,.12),transparent); transform:skewX(-18deg); animation:offerSweep 6s ease-in-out infinite; }
        @keyframes offerSweep { 0%,55% { left:-45%; } 100% { left:140%; } }
        @media(prefers-reduced-motion:reduce){.special-offers-admin .offer-vfx:after{animation:none}}
      `}</style>

      {feedback && <div role={feedback.type === 'error' ? 'alert' : 'status'} aria-live="polite" className={`rounded-xl border px-4 py-3 text-xs font-semibold ${feedback.type === 'error' ? 'border-red-300 bg-red-50 text-red-800' : 'border-emerald-300 bg-emerald-50 text-emerald-900'}`}>
        <div className="flex items-start justify-between gap-3"><span>{feedback.message}</span><button type="button" onClick={() => setFeedback(null)} className="shrink-0 underline">Dismiss</button></div>
      </div>}

      <header className="offer-panel offer-vfx rounded-2xl p-5 sm:p-6">
        <div className="relative z-10 flex flex-wrap items-center justify-between gap-4">
          <div className="max-w-2xl">
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-emerald-200/30 bg-emerald-950/50 px-3 py-1 text-[10px] font-black uppercase tracking-[.18em] text-amber-200"><Sparkles className="h-3.5 w-3.5" /> VFX Promotion Studio</div>
            <h2 className="text-xl font-black sm:text-2xl">Special Offer Campaign Manager</h2>
            <p className="mt-2 text-xs leading-5 text-emerald-100/80">Create campaigns, review approvals, schedule start dates, launch offers and end them. Each campaign is saved separately from the product catalogue.</p>
          </div>
          <button type="button" onClick={() => { resetForm(); setFormOpen(true); }} className="inline-flex items-center gap-2 rounded-xl border border-amber-200/50 bg-amber-300 px-4 py-3 text-xs font-black text-emerald-950 shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-200"><Plus className="h-4 w-4" /> Create Special Offer</button>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        {[
          ['All campaigns', counts.all, 'text-white'],
          ['Pending approval', counts.pending, 'text-amber-300'],
          ['Upcoming', counts.upcoming, 'text-sky-300'],
          ['Live offers', counts.live, 'text-emerald-300'],
          ['Ended', counts.ended, 'text-slate-300'],
        ].map(([label,value,color]) => <div key={String(label)} className="offer-panel rounded-xl p-3"><p className="text-[9px] font-bold uppercase tracking-wider text-emerald-100/70">{label}</p><strong className={`mt-1 block text-2xl ${color}`}>{value}</strong></div>)}
      </div>

      {formOpen && <form onSubmit={submitCampaign} className="offer-panel rounded-2xl p-4 sm:p-5">
        <div className="mb-4 flex items-center justify-between gap-3"><div><h3 className="text-sm font-black text-white">{editing ? 'Edit offer campaign' : 'Create new offer campaign'}</h3><p className="mt-1 text-[10px] text-emerald-100/70">Saved campaigns enter the approval queue before they can go live.</p></div><button type="button" onClick={resetForm} className="rounded-lg border border-emerald-200/30 px-3 py-2 text-xs font-bold text-emerald-100">Cancel</button></div>
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="offer-label">Offer title</span><input className="offer-input" value={title} onChange={e=>setTitle(e.target.value)} placeholder="e.g. Weekend Mega Deals" required maxLength={140} /></label>
          <label><span className="offer-label">Banner image URL (optional)</span><input className="offer-input" value={bannerImage} onChange={e=>setBannerImage(e.target.value)} placeholder="https://..." /></label>
          <label className="sm:col-span-2"><span className="offer-label">Description</span><textarea className="offer-input min-h-20" value={description} onChange={e=>setDescription(e.target.value)} placeholder="Describe this campaign..." maxLength={5000} /></label>
          <label><span className="offer-label">Start date and time</span><input className="offer-input" type="datetime-local" value={startsAt} onChange={e=>setStartsAt(e.target.value)} required /></label>
          <label><span className="offer-label">End date and time</span><input className="offer-input" type="datetime-local" value={endsAt} onChange={e=>setEndsAt(e.target.value)} required /></label>
        </div>
        <div className="mt-4"><div className="mb-2 flex items-center justify-between gap-2"><span className="offer-label mb-0">Select products ({productIds.length} selected)</span><button type="button" onClick={onAddProduct} className="text-[10px] font-black text-amber-300 underline">Add a new product</button></div>
          <div className="grid max-h-56 gap-2 overflow-y-auto rounded-xl border border-emerald-200/20 bg-emerald-950/35 p-3 sm:grid-cols-2">
            {products.filter(p => p.isApproved !== false).map(product => <label key={product.id} className="flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-100/10 bg-emerald-900/30 p-2 text-xs">
              <input type="checkbox" checked={productIds.includes(product.id)} onChange={e=>setProductIds(old=>e.target.checked?[...old,product.id]:old.filter(id=>id!==product.id))} className="accent-amber-400" />
              <img src={product.image} alt="" className="h-9 w-9 rounded-md bg-white object-cover" />
              <span className="min-w-0 flex-1"><strong className="block truncate text-emerald-50">{product.name}</strong><span className="text-[10px] text-emerald-100/60">₦{product.price.toLocaleString()} · {product.category}</span></span>
            </label>)}
            {products.length===0 && <p className="text-xs text-emerald-100/70">No products are available to add yet.</p>}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap justify-end gap-2"><button type="button" onClick={resetForm} className="rounded-lg border border-emerald-100/30 px-4 py-2 text-xs font-bold text-emerald-50">Cancel</button><button disabled={saving} type="submit" className="rounded-lg bg-amber-300 px-5 py-2 text-xs font-black text-emerald-950 disabled:opacity-50">{saving ? 'Saving…' : editing ? 'Save changes & resubmit' : 'Create offer & request approval'}</button></div>
      </form>}

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200/20 bg-[#082d24] p-3">
        <div><h3 className="text-sm font-black text-white">Campaign activity</h3><p className="text-[10px] text-emerald-100/65">Edit · Approval · Start Offering · End Offer</p></div>
        <label className="flex min-w-[190px] items-center gap-2 rounded-lg border border-emerald-100/20 bg-emerald-950/50 px-3 py-2 sm:max-w-xs"><Search className="h-4 w-4 text-emerald-200/60" /><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search campaigns…" className="w-full bg-transparent text-xs text-white outline-none placeholder:text-emerald-100/40" /></label>
      </div>

      {loading ? <div className="offer-panel rounded-xl p-8 text-center text-sm text-emerald-100">Loading campaign records…</div> : filtered.length===0 ? <div className="offer-panel rounded-2xl border-dashed p-10 text-center"><Sparkles className="mx-auto mb-3 h-9 w-9 text-amber-300" /><h3 className="text-sm font-black text-white">No offer campaigns created yet</h3><p className="mt-1 text-xs text-emerald-100/65">Use Create Special Offer to create the first campaign. It will appear here for approval and publishing.</p></div> :
        <div className="grid gap-3 xl:grid-cols-2">{filtered.map(campaign => {
          const linked = campaign.productIds.map(id=>productsById.get(id)).filter(Boolean) as Product[];
          const status = campaign.status === 'approved' && new Date(campaign.startsAt)>new Date() ? 'scheduled' : campaign.status;
          return <article key={campaign.id} className="offer-panel offer-vfx rounded-2xl p-4">
            <div className="relative z-10">
              <div className="flex flex-wrap items-start justify-between gap-2"><div className="min-w-0"><span className="inline-flex items-center gap-1 rounded-full border border-amber-200/30 bg-amber-300/10 px-2 py-1 text-[9px] font-black uppercase tracking-wider text-amber-200"><Flame className="h-3 w-3" /> {statusLabel[status] || status}</span><h4 className="mt-2 text-sm font-black text-white">{campaign.title}</h4><p className="mt-1 text-[11px] text-emerald-100/70">{campaign.description || 'No campaign description provided.'}</p></div>{campaign.bannerImage && <img src={campaign.bannerImage} alt="" className="h-16 w-24 rounded-lg border border-white/10 object-cover" />}</div>
              <div className="mt-3 grid grid-cols-2 gap-2 rounded-xl bg-emerald-950/45 p-3 text-[10px]"><div><span className="text-emerald-100/55">Starts</span><strong className="mt-1 block text-emerald-50">{new Date(campaign.startsAt).toLocaleString()}</strong></div><div><span className="text-emerald-100/55">Ends</span><strong className="mt-1 block text-emerald-50">{new Date(campaign.endsAt).toLocaleString()}</strong></div></div>
              <div className="mt-3 flex flex-wrap gap-2">{linked.slice(0,4).map(p=><div key={p.id} className="inline-flex items-center gap-2 rounded-lg border border-emerald-100/15 bg-emerald-950/30 p-1.5"><button type="button" onClick={()=>onEditProduct(p)} className="inline-flex min-w-0 items-center gap-2 text-left"><img src={p.image} alt="" className="h-8 w-8 rounded object-cover" /><span className="max-w-28 truncate text-[10px] text-emerald-50">{p.name}</span></button><button type="button" onClick={()=>onEditDiscount(p)} className="text-[9px] text-amber-300">Price</button></div>)}</div>
              <div className="mt-4 flex flex-wrap gap-2 border-t border-emerald-100/15 pt-3">
                {!['active','ended'].includes(campaign.status) && <button type="button" disabled={saving} onClick={()=>beginEdit(campaign)} className="inline-flex items-center gap-1 rounded-lg border border-emerald-100/25 px-3 py-2 text-[10px] font-bold text-emerald-50"><Edit3 className="h-3 w-3" /> Edit</button>}
                {campaign.status==='pending_approval' && <><button type="button" disabled={saving} onClick={()=>void runAction(campaign,'approve')} className="inline-flex items-center gap-1 rounded-lg bg-emerald-300 px-3 py-2 text-[10px] font-black text-emerald-950"><ShieldCheck className="h-3 w-3" /> Approve</button><button type="button" disabled={saving} onClick={()=>void runAction(campaign,'reject')} className="inline-flex items-center gap-1 rounded-lg border border-red-300/40 px-3 py-2 text-[10px] font-bold text-red-200"><XCircle className="h-3 w-3" /> Reject</button></>}
                {['approved','scheduled'].includes(campaign.status) && <button type="button" disabled={saving} onClick={()=>void runAction(campaign,'start')} className="inline-flex items-center gap-1 rounded-lg bg-amber-300 px-3 py-2 text-[10px] font-black text-emerald-950"><Eye className="h-3 w-3" /> Start Offering</button>}
                {['active','scheduled','approved'].includes(campaign.status) && <button type="button" disabled={saving} onClick={()=>void runAction(campaign,'end')} className="inline-flex items-center gap-1 rounded-lg border border-red-300/40 px-3 py-2 text-[10px] font-bold text-red-200"><StopCircle className="h-3 w-3" /> End Offer</button>}
                {campaign.status==='active' && <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-black text-emerald-300"><CheckCircle2 className="h-3.5 w-3.5" /> Storefront live</span>}
                {campaign.status==='scheduled' && <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-bold text-sky-300"><Clock3 className="h-3.5 w-3.5" /> Upcoming</span>}
                {campaign.status==='ended' && <span className="ml-auto inline-flex items-center gap-1 text-[10px] text-slate-300"><PauseCircle className="h-3.5 w-3.5" /> Campaign ended</span>}
              </div>
              {campaign.adminNotes && <p className="mt-2 text-[10px] text-amber-200">Admin note: {campaign.adminNotes}</p>}
            </div>
          </article>;
        })}</div>}
      {confirmAction && <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/70 p-4" role="presentation" onMouseDown={event => { if (event.target === event.currentTarget && !saving) setConfirmAction(null); }}>
        <section role="alertdialog" aria-modal="true" aria-labelledby="special-offer-confirm-title" aria-describedby="special-offer-confirm-description" className="w-full max-w-md rounded-2xl border border-emerald-200 bg-white p-5 text-slate-900 shadow-2xl">
          <h3 id="special-offer-confirm-title" className="text-base font-black">Confirm campaign action</h3>
          <p id="special-offer-confirm-description" className="mt-2 text-sm text-slate-600">{({ approve: 'Approve this campaign?', reject: 'Reject this campaign?', start: 'Start this offer now or keep it scheduled until its start time?', end: 'End this campaign now?' } as const)[confirmAction.action]} <strong>{confirmAction.campaign.title}</strong></p>
          {confirmAction.action === 'reject' && <label className="mt-4 block text-xs font-bold text-slate-700">Reason or admin note (optional)<textarea value={adminNotes} onChange={event => setAdminNotes(event.target.value)} maxLength={1000} rows={3} className="mt-1 w-full rounded-lg border border-slate-300 p-2 text-sm" /></label>}
          <div className="mt-5 flex justify-end gap-2"><button type="button" disabled={saving} onClick={() => setConfirmAction(null)} className="rounded-lg border border-slate-300 px-4 py-2 text-xs font-bold">Cancel</button><button type="button" disabled={saving} onClick={() => void confirmAndRunAction()} className="rounded-lg bg-emerald-800 px-4 py-2 text-xs font-black text-white disabled:opacity-50">{saving ? 'Working…' : 'Confirm'}</button></div>
        </section>
      </div>}
    </section>
  );
};
