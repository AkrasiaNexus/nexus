import { redirect } from "next/navigation";
import { LeafLogo } from "@/components/art";
import { MFA_ROLES, currentUser, hasMfaSession } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { MfaForm } from "./MfaForm";

export const metadata = { title: "Two-step sign-in · EcoSphere AI" };

export default async function Mfa() {
  const user = await currentUser();
  if (!user) redirect("/login");
  if (!MFA_ROLES.includes(user.role) || (await hasMfaSession())) redirect("/home");
  const { data } = await (await createClient()).auth.mfa.listFactors();
  const enrolled = !!data?.totp.length; // .totp lists verified factors only
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col gap-8 px-6 pb-10 pt-20">
      <div className="flex flex-col items-center gap-3 text-center">
        <LeafLogo size={64} />
        <h1 className="text-2xl font-semibold">Two-step sign-in</h1>
        <p className="text-white/75">{enrolled
          ? "Enter the 6-digit code from your authenticator app."
          : "Admin accounts can see children’s data, so they need an authenticator app (Google Authenticator, Microsoft Authenticator, 1Password…) as well as a password."}</p>
      </div>
      <MfaForm enrolled={enrolled} />
      <p className="text-center text-sm text-white/60">Lost your phone? Ask a super admin to reset your two-step sign-in. · {/* plain <a>: a prefetched sign-out link would sign the user out */}<a href="/auth/signout" className="text-leaf">Sign out</a></p>
    </div>
  );
}
