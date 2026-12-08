"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { useRouter } from "next/navigation";
import { useFormStatus } from "react-dom";
import { Briefcase, ChevronLeft, Crown, GraduationCap, HeartPulse, Presentation, School, Users, UsersRound, Sprout } from "lucide-react";
import { signup } from "../actions";

const ROLES = [
  { id: "STUDENT", name: "Student", hint: "Track your progress and earn rewards", icon: GraduationCap },
  { id: "PARENT", name: "Parent", hint: "Monitor your child's impact", icon: Users },
  { id: "TEACHER", name: "Teacher / Staff", hint: "Manage your class, assign tasks", icon: Presentation },
  { id: "HEALTH_MONITOR", name: "Health Monitor", hint: "Classroom health, safety & attendance", icon: HeartPulse },
  { id: "SCHOOL_ADMIN", name: "School Administrator", hint: "Manage your school", icon: School },
  { id: "EMPLOYEE", name: "External Organisation Worker", hint: "Contribute from your organisation", icon: Briefcase },
  { id: "COMMUNITY", name: "Community Member", hint: "Join the green community", icon: UsersRound },
  { id: "COMMUNITY_ADMIN", name: "Community Admin", hint: "Run your community's campaigns", icon: Sprout },
  { id: "SUPER_ADMIN", name: "Super Administrator", hint: "Full platform access", icon: Crown },
] as const;

function Submit() {
  const { pending } = useFormStatus();
  return <button className="btn w-full" disabled={pending}>{pending ? "Creating…" : "Create account"}</button>;
}

type Option = { id: string; name: string };

export function SignupForm({ schools, communities }: { schools: Option[]; communities: Option[] }) {
  const [role, setRole] = useState<string>("STUDENT");
  const [step, setStep] = useState(1);
  const [state, action] = useActionState(signup, undefined);
  const router = useRouter();
  const needsSchool = ["STUDENT", "TEACHER", "HEALTH_MONITOR", "SCHOOL_ADMIN"].includes(role);
  const needsClass = ["STUDENT", "TEACHER", "HEALTH_MONITOR"].includes(role);
  const isStaff = role === "TEACHER" || role === "HEALTH_MONITOR";

  if (step === 1)
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col gap-4 px-6 py-8">
        <Link href="/" aria-label="Back" className="-ml-2 w-fit rounded-full p-2 hover:bg-card"><ChevronLeft /></Link>
        <h1 className="text-2xl font-semibold">Select Your Role</h1>
        <p className="-mt-2 text-white/70">Choose how you&apos;ll use EcoSphere</p>
        <div role="radiogroup" className="stagger flex flex-col gap-3">
          {ROLES.map(({ id, name, hint, icon: Icon }) => (
            <button key={id} type="button" role="radio" aria-checked={role === id} onClick={() => setRole(id)}
              className={`card flex items-center gap-4 p-4 text-left transition ${role === id ? "!border-leaf ring-1 ring-leaf" : ""}`}>
              <Icon size={30} className={id === "SUPER_ADMIN" ? "text-gold" : "text-leaf"} />
              <span><span className="block font-medium">{name}</span><span className="text-xs text-white/60">{hint}</span></span>
            </button>
          ))}
        </div>
        {role === "SUPER_ADMIN" && <p role="status" className="text-center text-xs text-gold">For security, Super Administrator accounts are issued by the EcoSphere team. Log in with the credentials you were given.</p>}
        <button className="btn mt-2 py-3.5" onClick={() => (role === "SUPER_ADMIN" ? router.push("/login") : setStep(2))}>Continue</button>
      </div>
    );

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-md flex-col gap-4 px-6 py-8">
      <button aria-label="Back" onClick={() => setStep(1)} className="-ml-2 w-fit rounded-full p-2 hover:bg-card"><ChevronLeft /></button>
      <h1 className="text-2xl font-semibold">Create your account</h1>
      <p className="-mt-2 text-mute">{ROLES.find((r) => r.id === role)?.name}</p>
      <form action={action} className="flex flex-col gap-3">
        <input type="hidden" name="role" value={role} />
        <input name="name" required minLength={2} placeholder="Full name" className="input" aria-label="Full name" />
        <input name="email" type="email" required placeholder="Email" className="input" aria-label="Email" autoComplete="email" />
        <input name="password" type="password" required minLength={8} placeholder="Password (8+ characters)" className="input" aria-label="Password" autoComplete="new-password" />
        <label className="block text-xs text-mute">Date of birth
          <input name="birthDate" type="date" required max={new Date().toISOString().slice(0, 10)} className="input mt-1" autoComplete="bday" />
        </label>
        {needsSchool && (
          <select name="schoolId" required className="input" aria-label="School" defaultValue="">
            <option value="" disabled>Choose your school</option>
            {schools.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
        )}
        {needsClass && <input name="grade" required placeholder={role === "STUDENT" ? "Your class (e.g. Class 10)" : "Class you look after (e.g. Class 10)"} className="input" aria-label="Class" />}
        {isStaff && <input name="adminCode" required placeholder="Staff code from your school" className="input" aria-label="Staff code" />}
        {role === "PARENT" && <input name="childEmail" type="email" placeholder="Your child's EcoSphere email (optional)" className="input" aria-label="Child email" />}
        {role === "EMPLOYEE" && <input name="department" placeholder="Department (e.g. Facilities)" className="input" aria-label="Department" />}
        {(role === "COMMUNITY" || role === "COMMUNITY_ADMIN") && (
          <select name="communityId" required className="input" aria-label="Community" defaultValue="">
            <option value="" disabled>Choose your community</option>
            {communities.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
        )}
        {role === "COMMUNITY_ADMIN" && <input name="adminCode" required placeholder="Admin code" className="input" aria-label="Admin code" />}
        {role === "SCHOOL_ADMIN" && <input name="adminCode" required placeholder="Admin code" className="input" aria-label="Admin code" />}
        {role === "STUDENT" && <p className="text-xs text-white/60">Your teacher or school approves your account before you can log in. Under 18? Your school looks after your parent or guardian&apos;s consent.</p>}
        <p className="text-xs text-white/60">By signing up you agree to the <Link href="/legal#terms" className="text-leaf underline">Terms</Link> and <Link href="/legal#privacy" className="text-leaf underline">Privacy Policy</Link>.</p>
        {state?.error && <p role="alert" className="text-sm text-red-400">{state.error}</p>}
        {state?.ok && <p role="status" className="text-sm text-leaf">{state.ok}</p>}
        <Submit />
      </form>
      <p className="text-center text-sm text-mute">Have an account? <Link href="/login" className="text-leaf">Log in</Link></p>
    </div>
  );
}
