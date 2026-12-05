"use client";

import { useActionState, useState } from "react";
import { startMfaEnroll, verifyMfa } from "../mfa-actions";

export function MfaForm({ enrolled }: { enrolled: boolean }) {
  const [state, action, pending] = useActionState(verifyMfa, undefined);
  const [setup, setSetup] = useState<{ factorId: string; qr: string; secret: string }>();
  const [setupError, setSetupError] = useState<string>();
  const [starting, setStarting] = useState(false);

  if (!enrolled && !setup) return (
    <div className="flex flex-col gap-3">
      <button className="btn py-3.5" disabled={starting} onClick={async () => {
        setStarting(true);
        const r = await startMfaEnroll();
        setStarting(false);
        if ("error" in r) setSetupError(r.error); else setSetup(r);
      }}>{starting ? "Starting…" : "Set up authenticator"}</button>
      {setupError && <p role="alert" className="text-sm text-red-400">{setupError}</p>}
    </div>
  );

  return (
    <form action={action} className="flex flex-col gap-4">
      {setup && (
        <div className="card flex flex-col items-center gap-3 p-4 text-center text-sm">
          <p className="text-white/75">1. Scan this with your authenticator app.</p>
          {/* eslint-disable-next-line @next/next/no-img-element -- inline SVG data URL from Supabase */}
          <img src={setup.qr} alt="QR code to add EcoSphere to your authenticator app" width={180} height={180} className="rounded-xl bg-white p-2" />
          <p className="text-white/60">Can’t scan? Enter this key: <code data-testid="mfa-secret" className="select-all break-all font-mono text-white">{setup.secret}</code></p>
          <p className="text-white/75">2. Type the 6-digit code it shows.</p>
          <input type="hidden" name="factorId" value={setup.factorId} />
        </div>
      )}
      <input name="code" required inputMode="numeric" autoComplete="one-time-code" pattern="\d{6}" maxLength={6} autoFocus
        placeholder="123456" aria-label="6-digit code" className="input py-3.5 text-center font-mono text-xl tracking-[.3em]" />
      {state?.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
      <button className="btn py-3.5" disabled={pending}>{pending ? "Checking…" : setup ? "Turn on two-step sign-in" : "Verify"}</button>
    </form>
  );
}
