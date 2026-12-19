import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, LockKeyhole, ShieldCheck } from 'lucide-react';
import { authApi } from '../utils/authApi';

export const BuyerAccountSecurity: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);
    setSuccess(null);
    if (newPassword.length < 10) {
      setError('New password must contain at least 10 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('The new password and confirmation do not match.');
      return;
    }
    setBusy(true);
    try {
      await authApi.changePassword({ currentPassword, newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setSuccess('Your password has been changed. Other active sessions have been signed out.');
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : 'Unable to change your password.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="mx-auto w-full max-w-2xl space-y-5">
      <div>
        <h3 className="text-base font-black text-white">Account Security</h3>
        <p className="mt-1 text-xs text-emerald-100/75">Change your password and protect access to your buyer account.</p>
      </div>
      <div className="rounded-2xl border border-emerald-700 bg-white p-5 text-slate-800 shadow-sm sm:p-6">
        <div className="mb-5 flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-3 text-emerald-800"><ShieldCheck className="h-5 w-5" /></div>
          <div>
            <h4 className="text-sm font-extrabold">Change Password</h4>
            <p className="text-xs text-slate-500">Use at least 10 characters.</p>
          </div>
        </div>
        {error && <div role="alert" className="mb-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700"><AlertCircle className="h-4 w-4 shrink-0" />{error}</div>}
        {success && <div role="status" className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800"><CheckCircle2 className="h-4 w-4 shrink-0" />{success}</div>}
        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block text-xs font-bold text-slate-700">Current password
            <input required type="password" autoComplete="current-password" value={currentPassword} onChange={event => setCurrentPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label className="block text-xs font-bold text-slate-700">New password
            <input required minLength={10} maxLength={128} type="password" autoComplete="new-password" value={newPassword} onChange={event => setNewPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label className="block text-xs font-bold text-slate-700">Confirm new password
            <input required minLength={10} maxLength={128} type="password" autoComplete="new-password" value={confirmPassword} onChange={event => setConfirmPassword(event.target.value)} className="mt-1.5 w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <button type="submit" disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-emerald-800 px-5 py-3 text-sm font-extrabold text-white transition hover:bg-emerald-900 disabled:cursor-not-allowed disabled:opacity-60">
            <LockKeyhole className="h-4 w-4" />{busy ? 'Updating password…' : 'Update Password'}
          </button>
        </form>
      </div>
      <p className="text-xs leading-5 text-emerald-100/75">For your protection, the current password is verified on the server. Changing it signs out other active sessions and keeps this device signed in.</p>
    </section>
  );
};
