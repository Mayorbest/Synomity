'use client';
import { useCallback, useEffect, useState } from 'react';
import { StaffShell } from '@/components/StaffShell';
import { ErrorText, Icon } from '@/components/ui';
import { api } from '@/lib/api';

type SetRow = { set: number; utme: number; de: number; accounts: number };
type Check = { valid: boolean; listed?: boolean; set?: number; entry?: string; hasAccount?: boolean };

function ClassLists() {
  const [sets, setSets] = useState<SetRow[]>([]);
  const [msg, setMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [matric, setMatric] = useState('');
  const [check, setCheck] = useState<Check | null>(null);

  const load = useCallback(() => api<{ sets: SetRow[] }>('/api/staff/class-list').then((r) => setSets(r.sets)).catch((e) => setError(e.message)), []);
  useEffect(() => void load(), [load]);

  async function upload(file: File) {
    setError(null);
    setMsg(null);
    if (!/\.(csv|txt)$/i.test(file.name)) return setError('Please upload a .csv or .txt file. In Excel use File › Save As › CSV.');
    setBusy(true);
    try {
      // Pull out every 9-digit number in the file, whatever the column layout.
      const matrics = [...new Set((await file.text()).match(/\b\d{9}\b/g) ?? [])];
      const r = await api<{ added: number; invalid: string[] }>('/api/staff/class-list', { matrics });
      setMsg(`Added ${r.added} matric numbers.${r.invalid.length ? ` Skipped ${r.invalid.length} that are not EEE numbers: ${r.invalid.slice(0, 8).join(', ')}${r.invalid.length > 8 ? '…' : ''}` : ''}`);
      await load();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Upload failed.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h1 className="text-[26px] font-bold text-forest">Class lists</h1>
        <p className="text-sm text-muted">Only matric numbers on these lists can create an account. Each matric number can have one account.</p>
      </div>
      <ErrorText>{error}</ErrorText>
      {msg && <p className="rounded-xl bg-mint px-3.5 py-2.5 text-sm text-forest">{msg}</p>}
      <div className="flex flex-wrap gap-4">
        <label className="flex min-w-0 flex-[2_1_420px] cursor-pointer flex-col items-center gap-2.5 rounded-[18px] border-2 border-dashed border-[#9FC4B5] bg-white p-7 text-center">
          <span className="flex h-13 w-13 items-center justify-center rounded-2xl bg-mint p-3 text-forest"><Icon d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12" size={24} /></span>
          <span className="font-bold text-forest">{busy ? 'Uploading…' : 'Upload a class list'}</span>
          <span className="text-[13px] text-muted">CSV file with matric numbers (any column layout)</span>
          <span className="btn-primary min-h-[44px] text-sm">Choose file</span>
          <input type="file" accept=".csv,.txt" className="sr-only" disabled={busy} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
        </label>
        <form className="flex min-w-0 flex-[1_1_280px] flex-col gap-3 rounded-[18px] border border-[#E1E9E5] bg-white p-5"
          onSubmit={(e) => { e.preventDefault(); api<Check>(`/api/staff/class-list?matric=${encodeURIComponent(matric)}`).then(setCheck).catch((er) => setError(er.message)); }}>
          <h2 className="font-bold text-forest">Check a matric number</h2>
          <label className="label">Matric number<input className="field font-semibold tracking-wider" inputMode="numeric" maxLength={9} value={matric} onChange={(e) => { setMatric(e.target.value.replace(/\D/g, '')); setCheck(null); }} /></label>
          <button className="btn-outline min-h-[44px] text-sm">Check</button>
          {check && (
            <div className={`rounded-xl px-3 py-2.5 text-[13px] ${check.valid && check.listed ? 'bg-mint text-forest' : 'bg-danger-soft text-danger'}`}>
              {!check.valid ? 'Not a valid EEE matric number.' : (
                <><b>{check.listed ? `On the ${check.set} set list` : `Not on the ${check.set} set list yet`}</b><br />{check.entry === 'DE' ? 'Direct Entry' : 'UTME'} · {check.hasAccount ? 'account created' : 'no account yet'}</>
              )}
            </div>
          )}
        </form>
      </div>
      <div className="overflow-x-auto rounded-[18px] border border-[#E1E9E5] bg-white">
        <table className="w-full min-w-[560px] text-sm">
          <thead><tr className="text-left text-xs text-muted"><th className="px-4 py-3.5 font-semibold">Set</th><th className="px-3 py-3.5 font-semibold">UTME students</th><th className="px-3 py-3.5 font-semibold">DE students</th><th className="px-4 py-3.5 font-semibold">Accounts created</th></tr></thead>
          <tbody>
            {sets.map((s) => (
              <tr key={s.set} className="border-t border-[#EEF2F0]"><td className="px-4 py-3.5 font-bold text-forest">{s.set} set</td><td className="px-3 py-3.5">{s.utme}</td><td className="px-3 py-3.5">{s.de}</td><td className="px-4 py-3.5">{s.accounts}</td></tr>
            ))}
            {!sets.length && <tr><td colSpan={4} className="px-4 py-10 text-center text-muted">No class lists uploaded yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ClassListsPage() {
  return <StaffShell allow={['exco']}><ClassLists /></StaffShell>;
}
