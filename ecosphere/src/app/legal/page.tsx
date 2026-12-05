import Link from "next/link";
import { LeafLogo } from "@/components/art";

export const metadata = { title: "Privacy, terms & contact · EcoSphere AI" };

// Fill these before launch (docs/DEPLOY_CHECKLIST.md). Have a lawyer review this page too.
const OPERATOR = "the EcoSphere AI team";
const GRIEVANCE_OFFICER = "the Grievance Officer";
const CONTACT_EMAIL = "privacy@ecosphere.example";
const UPDATED = "5 December 2026";

const H2 = "mt-12 text-2xl font-semibold tracking-tight text-white scroll-mt-10";
const H3 = "mt-6 font-semibold text-white";
const LIST = "mt-3 list-disc space-y-2 pl-5 leading-relaxed";

export default function Legal() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-16 text-white/80">
      <Link href="/" className="mb-10 flex items-center gap-2 font-semibold text-white"><LeafLogo size={22} />EcoSphere <span className="text-leaf">AI</span></Link>
      <p className="text-sm text-white/60">Last updated {UPDATED}</p>

      <section id="privacy" className="scroll-mt-10">
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-white">Privacy Policy</h1>
        <p className="mt-4 leading-relaxed">EcoSphere AI is run by {OPERATOR}. Schools, communities and workplaces use it to track recycling. Many users are children, so we collect as little as we can and keep students visible only inside their own school.</p>

        <h3 className={H3}>What we collect</h3>
        <ul className={LIST}>
          <li><b>Account:</b> name, email, password (stored hashed by our auth provider, never readable by us), date of birth, role, and your school and class, community or department.</li>
          <li><b>Activity:</b> waste you log (item, bin, estimated weight), EcoCreds earned and spent, tasks, event sign-ups, marketplace listings and claims, notifications.</li>
          <li><b>Scanner:</b> the camera image is processed on your device and is not uploaded. If you leave “Help the scanner learn” on, we store a 512-number fingerprint of the photo (not the photo) with the bin you chose, for 180 days.</li>
          <li><b>Marketplace photos:</b> uploaded only when you add one to a listing. Location and camera data are removed first.</li>
          <li><b>Classroom health checks:</b> staff record class-level readings (air, temperature, attendance) and incident notes.</li>
          <li><b>Security records:</b> an activity log of sign-ins, approvals and account changes, and short-lived rate-limit counters (deleted within a day).</li>
        </ul>
        <p className="mt-3 leading-relaxed">We do not use advertising, tracking or analytics cookies, and we never sell data. The only cookies are the ones that keep you signed in.</p>

        <h3 className={H3}>Children</h3>
        <ul className={LIST}>
          <li>Anyone under 18 can only join as a Student, and a student account stays locked until a teacher or school admin approves it.</li>
          <li>By approving, the school confirms it holds consent from the student’s parent or guardian, as schools do for other learning tools. Parents can ask the school or us to see, correct or delete their child’s data at any time.</li>
          <li>Students appear only to their own school. Parents see a child only after the school confirms the link. Students cannot trade with anyone outside their school.</li>
          <li>We don’t profile children, target them with ads, or track their location.</li>
        </ul>

        <h3 className={H3}>Why we use it</h3>
        <p className="mt-3 leading-relaxed">To run the service you or your school signed up for: show your impact, award EcoCreds, run class tasks and events, keep the marketplace safe, and protect accounts. For students, the legal basis is the consent the school collects from parents; for adults, the agreement to these terms.</p>

        <h3 className={H3}>Who else handles it</h3>
        <ul className={LIST}>
          <li><b>Supabase</b> stores the database, sign-in and photos, in Mumbai, India.</li>
          <li>The scanner’s AI model is downloaded from Hugging Face and jsDelivr. No personal data is sent to them.</li>
          <li>We disclose data only if the law requires it.</li>
        </ul>

        <h3 className={H3}>How long we keep it</h3>
        <ul className={LIST}>
          <li>Account data: until you or your school delete the account.</li>
          <li>Scanner fingerprints: 180 days.</li>
          <li>Security activity log: at least one year, as Indian law requires, and only seen by platform admins.</li>
        </ul>

        <h3 className={H3}>Your rights</h3>
        <p className="mt-3 leading-relaxed">Wherever you live (including under India’s DPDP Act, the GDPR and COPPA) you can see, download, correct and delete your data. Signed-in users can download everything or delete their account from <b>Privacy</b> in the app. Deleting removes your profile, photos and activity. For anything else, or to complain, contact the Grievance Officer below. You can also complain to your data protection authority.</p>

        <h3 className={H3}>Security and breaches</h3>
        <p className="mt-3 leading-relaxed">Data is encrypted in transit and at rest, access is checked on every row in the database, and admin actions are logged. If a breach affects you, we will tell you and the relevant authorities as the law requires.</p>
      </section>

      <section id="terms">
        <h2 className={H2}>Terms of Use</h2>
        <ul className={LIST}>
          <li><b>Accounts.</b> Give accurate details, including your date of birth, and keep your password private. Schools and organisations are responsible for the people they approve.</li>
          <li><b>Be kind and safe.</b> No bullying, hate, sharing other people’s personal information, or trying to break or misuse the service. We may remove content or suspend accounts that do.</li>
          <li><b>Marketplace.</b> Only list clean, safe items you own and are allowed to give away. No food, medicine, sharp objects, weapons or anything illegal. Hand items over at school or in a public place, never alone. Listings are checked before they go live.</li>
          <li><b>EcoCreds</b> have no cash value, can’t be sold or transferred outside the app, and may be adjusted if earned unfairly.</li>
          <li><b>The AI scanner can be wrong.</b> Always follow your local recycling rules and the bin labels. Impact figures are estimates from published averages, not audits.</li>
          <li><b>The service is provided as is.</b> We work to keep it running and accurate but can’t promise it always will be. To the extent the law allows, we are not liable for indirect losses.</li>
          <li>We may update these terms and will show the new date at the top. Using the service after a change means you accept it.</li>
        </ul>
      </section>

      <section id="contact">
        <h2 className={H2}>Contact & grievances</h2>
        <p className="mt-4 leading-relaxed">Students, parents and staff can contact their school or community admin first. To reach us, request your data, or raise a complaint, write to {GRIEVANCE_OFFICER} at <a href={`mailto:${CONTACT_EMAIL}`} className="text-leaf underline underline-offset-4">{CONTACT_EMAIL}</a>. We acknowledge complaints within 24 hours and resolve them within 15 days.</p>
      </section>

      <div className="mt-12 flex gap-3"><Link href="/signup" className="btn">Get started</Link><Link href="/login" className="btn-ghost">Log in</Link></div>
    </main>
  );
}
