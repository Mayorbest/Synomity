'use client';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { pinKey } from '@/lib/api';

/**
 * Built like a normal login form (username + password fields) so phones
 * and Chrome offer to save and auto-fill the tracking ID and PIN.
 */
export function TrackForm({ initialId = '', title = 'Track a conversation' }: { initialId?: string; title?: string }) {
  const router = useRouter();
  const [id, setId] = useState(initialId);
  const [pin, setPin] = useState('');

  return (
    <form
      className="card flex flex-col gap-3"
      action="/track"
      onSubmit={(e) => {
        e.preventDefault();
        const clean = id.trim().toUpperCase();
        sessionStorage.setItem(pinKey(clean), pin.trim());
        router.push(`/c/${clean}`);
      }}
    >
      <h2 className="text-base font-bold text-forest">{title}</h2>
      <label className="label">
        Tracking ID
        <input className="field font-semibold tracking-wider uppercase" name="username" autoComplete="username" placeholder="SYN-XXXX-XXXX" value={id} onChange={(e) => setId(e.target.value)} required />
      </label>
      <label className="label">
        PIN
        <input className="field font-semibold" name="password" type="password" inputMode="numeric" autoComplete="current-password" pattern="\d{4}" maxLength={4} value={pin} onChange={(e) => setPin(e.target.value)} required />
      </label>
      <button className="btn-primary">Open conversation</button>
    </form>
  );
}
