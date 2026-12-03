import type { Metadata } from "next"
import Link from "next/link"

import { Brand } from "@/components/app-shell/brand"
import { SUPPORT_EMAIL } from "@/lib/support-contact"

export const metadata: Metadata = { title: "Privacy and terms", robots: { index: false } }

export default function LegalPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-12 sm:py-20">
      <Brand href="/" compact />
      <h1 className="mt-12 font-display text-4xl font-medium sm:text-5xl">Privacy and terms</h1>
      <p className="mt-4 text-muted-foreground">MediDose is operated by the MediDose project team. For privacy or support requests, email <a className="underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>.</p>
      <section id="privacy" aria-labelledby="privacy-heading" className="mt-10 scroll-mt-6 space-y-5">
        <h2 id="privacy-heading" className="font-display text-3xl">Privacy policy</h2>
        <div>
          <h3 className="font-semibold">What we collect and why</h3>
          <p className="mt-2">MediDose uses your email address, display name, and account role to run your account. It stores the household and patient records you enter, including medicine names, dosages, schedules, stock, expiration dates, dose history, and any skip notes you add. It uses those records to show schedules and history, manage inventory, and generate reports. Cookies keep you signed in and remember settings such as your selected patient, time zone, and assistant language.</p>
        </div>
        <div>
          <h3 className="font-semibold">Who can see household records</h3>
          <p className="mt-2">Owners can view records in their household. Caregivers can view records in households they’ve joined. A linked patient account can view only its own patient record. Supabase provides authentication and database hosting, Vercel hosts the app, and the configured email provider delivers account and support email.</p>
        </div>
        <div>
          <h3 className="font-semibold">What is sent to the AI provider</h3>
          <p className="mt-2">When you use the assistant, MediDose sends your question, recent chat turns, and relevant details about the selected patient, including their name, medicines, and recent dose activity. For owners and caregivers, that context can also include the household name and patient names in that household. When an owner or caregiver generates a weekly summary, MediDose sends the patient’s first name, dose counts and skip-reason totals, and relevant medicine and stock information. The app does not persist assistant chat history, but it saves generated summaries in the household record. Please avoid putting contact details or unrelated health information in chat.</p>
        </div>
        <div>
          <h3 className="font-semibold">Support requests and spam prevention</h3>
          <p className="mt-2">The contact form emails your name and email address to MediDose support so the team can reply. The form’s rate limiter stores keyed hashes rather than raw email or IP addresses. Those entries expire after 24 hours and are removed on the next rate-limit check. Please do not send medication details or other health information through the contact form.</p>
        </div>
        <div>
          <h3 className="font-semibold">Account deletion and privacy requests</h3>
          <p className="mt-2">You can delete your account in Settings. Deleting an owner account also deletes its household from the app, including its patient, medicine, dose, and summary records. Deleting a caregiver or linked patient account removes that account, but the household keeps its records. Archiving a record does not delete it.</p>
          <p className="mt-2">In-app deletion does not set a deletion deadline for support emails, provider logs, or backups. No fixed retention schedule has been confirmed for those copies. To request access, correction, or deletion of your personal data, or to ask about how it is handled, email the project team at the address above.</p>
        </div>
      </section>
      <section id="terms" aria-labelledby="terms-heading" className="mt-10 scroll-mt-6 space-y-5">
        <h2 id="terms-heading" className="font-display text-3xl">Terms</h2>
        <div>
          <h3 className="font-semibold">Use MediDose for organization, not medical decisions</h3>
          <p className="mt-2">MediDose helps households organize medication schedules, stock, expiration dates, and dose records. It does not diagnose, prescribe, provide emergency help, or replace professional medical advice. Check entries and AI-generated answers or summaries against your records and instructions from a qualified healthcare professional. Do not rely on MediDose alone to decide what medicine to take, or when or how much to take.</p>
        </div>
        <div>
          <h3 className="font-semibold">Accounts and household access</h3>
          <p className="mt-2">Enter and share another person’s information only if you have their permission or other authority to do so. Keep your sign-in details private, and share invite or patient link codes only with the intended recipient. Do not try to access records you are not authorized to see, bypass safeguards, or misuse the contact form.</p>
        </div>
        <div>
          <h3 className="font-semibold">Availability and records</h3>
          <p className="mt-2">MediDose and its AI features may be unavailable at times. Keep a separate copy of medication instructions and other records you need for care, especially before deleting an owner account, which removes the household and its history from the app.</p>
        </div>
      </section>
      <div className="mt-10 flex flex-wrap gap-x-5 gap-y-1">
        <a className="inline-flex min-h-11 items-center underline underline-offset-4" href={`mailto:${SUPPORT_EMAIL}`}>Email support</a>
        <Link className="inline-flex min-h-11 items-center underline underline-offset-4" href="/">Back to MediDose</Link>
      </div>
    </main>
  )
}
