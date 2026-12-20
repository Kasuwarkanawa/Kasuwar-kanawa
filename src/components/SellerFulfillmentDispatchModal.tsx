import React, { useEffect, useState } from 'react';
import { X, Package, Truck, MapPin, Loader2, CheckCircle2 } from 'lucide-react';
import { marketplaceApi } from '../utils/marketplaceApi';

type FulfillmentMethod = 'logistics_pickup' | 'centre_dropoff' | 'seller_delivery';
type Centre = {
  id: string;
  centreName: string;
  city: string;
  state: string;
  company?: { companyName?: string };
};

interface SellerFulfillmentDispatchModalProps {
  mode: 'fulfillment' | 'dispatch';
  orderId: string;
  onClose: () => void;
  onComplete: () => void;
}

const fieldClass = 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100';
const labelClass = 'mb-1 block text-xs font-bold text-slate-700';

export const SellerFulfillmentDispatchModal: React.FC<SellerFulfillmentDispatchModalProps> = ({
  mode, orderId, onClose, onComplete,
}) => {
  const [weight, setWeight] = useState('1');
  const [parcels, setParcels] = useState('1');
  const [method, setMethod] = useState<FulfillmentMethod>('logistics_pickup');
  const [length, setLength] = useState('');
  const [width, setWidth] = useState('');
  const [height, setHeight] = useState('');
  const [notes, setNotes] = useState('');
  const [centres, setCentres] = useState<Centre[]>([]);
  const [centreId, setCentreId] = useState('');
  const [logisticsCompany, setLogisticsCompany] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [loadingCentres, setLoadingCentres] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    if (mode !== 'fulfillment' || method !== 'centre_dropoff') return;
    let active = true;
    setLoadingCentres(true);
    marketplaceApi.sellerFulfillment.centres()
      .then((rows) => {
        if (!active) return;
        const available = rows as Centre[];
        setCentres(available);
        setCentreId((current) => current || available[0]?.id || '');
      })
      .catch((err) => { if (active) setError(err instanceof Error ? err.message : 'Unable to load approved drop-off centres.'); })
      .finally(() => { if (active) setLoadingCentres(false); });
    return () => { active = false; };
  }, [mode, method]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');
    if (saving) return;
    if (mode === 'dispatch') {
      if (logisticsCompany.trim().length < 2) return setError('Enter the logistics company name.');
      if (trackingNumber.trim().length < 3) return setError('Enter a valid tracking number.');
    } else {
      const numericWeight = Number(weight);
      const numericParcels = Number(parcels);
      if (!Number.isFinite(numericWeight) || numericWeight <= 0) return setError('Package weight must be greater than zero.');
      if (!Number.isInteger(numericParcels) || numericParcels < 1 || numericParcels > 100) return setError('Parcel count must be a whole number from 1 to 100.');
      const dimensions = [length, width, height].map((value) => value.trim() ? Number(value) : null);
      if (dimensions.some((value) => value !== null && (!Number.isFinite(value) || value <= 0))) return setError('Each package dimension must be a positive number, or left blank.');
      if (method === 'centre_dropoff' && !centreId) return setError('Select an approved drop-off centre.');
    }
    setSaving(true);
    try {
      if (mode === 'dispatch') {
        await marketplaceApi.orders.logisticsHandoff(orderId, logisticsCompany.trim(), trackingNumber.trim());
        setSuccess('Dispatch details saved. Buyer and Admin can now track the hand-off.');
      } else {
        const dimensions = [length, width, height].map((value) => value.trim() ? Number(value) : null);
        await marketplaceApi.sellerFulfillment.save(orderId, {
          packageWeightKg: Number(weight),
          parcelCount: Number(parcels),
          fulfillmentMethod: method,
          lengthCm: dimensions[0],
          widthCm: dimensions[1],
          heightCm: dimensions[2],
          ...(method === 'centre_dropoff' ? { pickupCentreId: centreId } : {}),
          sellerNotes: notes.trim(),
        });
        setSuccess('Package and fulfillment details saved successfully.');
      }
      onComplete();
      window.setTimeout(onClose, 650);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save these details. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const isDispatch = mode === 'dispatch';
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-slate-950/65 p-0 sm:items-center sm:p-4" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !saving) onClose(); }}>
      <section role="dialog" aria-modal="true" aria-labelledby="seller-fulfillment-modal-title" className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-6">
        <header className="mb-5 flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-700">{isDispatch ? <Truck className="h-5 w-5" /> : <Package className="h-5 w-5" />}</div>
            <div>
              <h2 id="seller-fulfillment-modal-title" className="text-base font-black text-slate-900">{isDispatch ? 'Dispatch & Logistics Handover' : 'Package & Fulfillment Details'}</h2>
              <p className="mt-1 text-xs text-slate-500">Order reference: {orderId}</p>
            </div>
          </div>
          <button type="button" aria-label="Close form" disabled={saving} onClick={onClose} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-40"><X className="h-5 w-5" /></button>
        </header>

        <form onSubmit={submit} className="space-y-4">
          {isDispatch ? (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <label><span className={labelClass}>Logistics company name *</span><input required minLength={2} maxLength={120} value={logisticsCompany} onChange={(e) => setLogisticsCompany(e.target.value)} placeholder="e.g. ABC Logistics" className={fieldClass} /></label>
              <label><span className={labelClass}>Tracking number *</span><input required minLength={3} maxLength={100} value={trackingNumber} onChange={(e) => setTrackingNumber(e.target.value)} placeholder="Enter tracking reference" className={fieldClass} /></label>
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label><span className={labelClass}>Package weight (kg) *</span><input type="number" required min="0.01" max="10000" step="0.01" value={weight} onChange={(e) => setWeight(e.target.value)} className={fieldClass} /></label>
                <label><span className={labelClass}>Number of parcels *</span><input type="number" required min="1" max="100" step="1" value={parcels} onChange={(e) => setParcels(e.target.value)} className={fieldClass} /></label>
              </div>
              <label><span className={labelClass}>Fulfillment method *</span><select value={method} onChange={(e) => setMethod(e.target.value as FulfillmentMethod)} className={fieldClass}>
                <option value="logistics_pickup">Logistics Pickup</option>
                <option value="centre_dropoff">Drop-off Centre</option>
                <option value="seller_delivery">Seller Delivery</option>
              </select></label>
              {method === 'centre_dropoff' && (
                <label><span className={labelClass}>Approved drop-off centre *</span><select required disabled={loadingCentres || centres.length === 0} value={centreId} onChange={(e) => setCentreId(e.target.value)} className={fieldClass}>
                  <option value="">{loadingCentres ? 'Loading centres…' : 'Select a centre'}</option>
                  {centres.map((centre) => <option key={centre.id} value={centre.id}>{centre.centreName} — {centre.city}, {centre.state} ({centre.company?.companyName || 'Logistics'})</option>)}
                </select>
                  {loadingCentres && <span className="mt-1 flex items-center gap-1 text-xs text-slate-500"><Loader2 className="h-3 w-3 animate-spin" /> Loading approved centres</span>}
                  {!loadingCentres && centres.length === 0 && <span className="mt-1 block text-xs text-amber-700">No approved active drop-off centres are available yet.</span>}
                </label>
              )}
              <div>
                <p className={labelClass}>Package dimensions (cm) — optional</p>
                <div className="grid grid-cols-3 gap-2">
                  <label><span className="mb-1 block text-[11px] text-slate-500">Length</span><input type="number" min="0.1" step="0.1" value={length} onChange={(e) => setLength(e.target.value)} placeholder="L" className={fieldClass} /></label>
                  <label><span className="mb-1 block text-[11px] text-slate-500">Width</span><input type="number" min="0.1" step="0.1" value={width} onChange={(e) => setWidth(e.target.value)} placeholder="W" className={fieldClass} /></label>
                  <label><span className="mb-1 block text-[11px] text-slate-500">Height</span><input type="number" min="0.1" step="0.1" value={height} onChange={(e) => setHeight(e.target.value)} placeholder="H" className={fieldClass} /></label>
                </div>
              </div>
              <label><span className={labelClass}>Seller notes — optional</span><textarea rows={3} maxLength={1000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Special handling instructions or notes" className={fieldClass} /></label>
              <div className="flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs text-slate-600"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-500" /><span>Confirm package weight, parcel count and delivery method before saving. These details are used by the logistics workflow.</span></div>
            </>
          )}

          {error && <div role="alert" className="rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700">{error}</div>}
          {success && <div role="status" className="flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800"><CheckCircle2 className="h-4 w-4 shrink-0" />{success}</div>}
          <footer className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-4 sm:flex-row sm:justify-end">
            <button type="button" disabled={saving} onClick={onClose} className="rounded-xl border border-slate-300 px-4 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-50">Cancel</button>
            <button type="submit" disabled={saving || (!!(!isDispatch && method === 'centre_dropoff' && (loadingCentres || !centreId)))} className="inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50">
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}{isDispatch ? 'Save Dispatch Details' : 'Save Fulfillment Details'}
            </button>
          </footer>
        </form>
      </section>
    </div>
  );
};
