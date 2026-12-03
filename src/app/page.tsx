import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, CalendarDays, Check, ChevronDown, Clock3, Package, Pill, UsersRound } from "lucide-react"

import { Brand } from "@/components/app-shell/brand"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ContactForm } from "@/components/landing/contact-form"
import { SUPPORT_EMAIL } from "@/lib/support-contact"

import styles from "./landing.module.css"

export const metadata: Metadata = {
  title: "Household medication tracking",
  description: "See what’s due, what was taken, and what needs a refill with MediDose, a medication tracker for households and caregivers.",
}

const features = [
  { icon: CalendarDays, title: "See what’s due", text: "Use waking-hours, fixed-interval, or custom schedules to keep each person’s daily doses in view." },
  { icon: Package, title: "Plan the next pharmacy trip", text: "See estimated days of supply and copy or print a list of medicines that need attention." },
  { icon: Clock3, title: "Spot approaching expiration dates", text: "See what’s safe, expiring soon, or expired before you reach for the box." },
  { icon: UsersRound, title: "Give each person the right access", text: "Invite caregivers to help log doses and restock. Link a patient account to its own schedule and history." },
  { icon: Check, title: "Understand the week at a glance", text: "Owners and caregivers can generate an English and Filipino weekly summary, then mark it reviewed." },
] as const

const steps = [
  ["Create or join a household", "Choose your account role. Owners set up the household; caregivers and patients join with a code from the owner."],
  ["Set up the medicine cabinet", "The owner adds a patient and enters the medicines, schedule, stock count, and expiration dates."],
  ["Follow the daily schedule", "Patients log their own doses from the dashboard. Caregivers can log or correct doses in History and keep stock up to date."],
] as const

const questions = [
  ["Do I need an invite code?", "Only if you’re joining as a caregiver or patient. Owners create a household, then share a household invite with caregivers or a patient link code with the patient."],
  ["Can more than one person help?", "Yes. An owner can invite caregivers to the same household. A caregiver can also help more than one household from the same account."],
  ["Can patients see other people’s records?", "No. A patient account is linked to one patient record and can only view its own schedule and history."],
  ["Can MediDose tell me which medicine to take?", "No. MediDose organizes the information you enter. It does not diagnose, prescribe, or replace advice from a qualified healthcare professional."],
] as const

const previewDoses = [
  { time: "8:00 AM", name: "Morning medicine", status: "Taken", variant: "safe", icon: Check },
  { time: "12:00 PM", name: "Midday medicine", status: "Pending", variant: "outline", icon: Clock3 },
  { time: "8:00 PM", name: "Evening medicine", status: "Pending", variant: "outline", icon: Clock3 },
] as const

function SignupButton() {
  return <Button asChild size="lg" className="min-h-11 motion-safe:hover:-translate-y-0.5"><Link href="/signup" prefetch={false}>Create an account <ArrowRight aria-hidden="true" /></Link></Button>
}

function SchedulePreview() {
  return (
    <div className={styles.stage} data-visual>
      <div className={styles.window}>
        <div className={styles.windowBar}><span><Pill size={16} aria-hidden="true" /> MediDose dashboard</span><span>Sample data</span></div>
        <div className={styles.windowBody}>
          <div className={styles.windowHeading}>
            <div><p className="text-sm text-muted-foreground">Example household</p><p className="font-display text-2xl sm:text-3xl">Today’s doses</p></div>
            <CalendarDays className="text-sage-ink" size={24} aria-hidden="true" />
          </div>
          <ul className={styles.doses}>
            {previewDoses.map(({ time, name, status, variant, icon: Icon }) => (
              <li key={time}><div><span className="font-mono text-xs text-muted-foreground">{time}</span><p className="font-medium">{name}</p></div><Badge variant={variant}><Icon size={13} aria-hidden="true" />{status}</Badge></li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}

export default function HomePage() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={`${styles.wrap} ${styles.headerInner}`}>
          <a href="#main" className={styles.skip}>Skip to content</a>
          <Brand href="/" compact />
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <section className={`${styles.wrap} ${styles.hero}`} data-enter>
          <div>
            <p className={styles.kicker}>Medication tracking for households</p>
            <h1>Know what’s due.<br />Know what’s taken.</h1>
            <p className={styles.lead}>Keep medicine schedules, dose history, and what’s left in the cabinet in one place, with separate access for owners, caregivers, and patients.</p>
            <SignupButton />
          </div>
          <SchedulePreview />
        </section>

        <section className={styles.band} aria-labelledby="shared">
          <div className={`${styles.wrap} ${styles.split}`}>
            <div><h2 id="shared">One record for the whole care routine</h2><p className={styles.lead}>A note on the fridge can tell you when a dose is due. It can’t tell the next caregiver if someone already logged it. MediDose keeps the schedule and the record together.</p></div>
            <dl className={styles.handoff}>
              <div><dt><Clock3 aria-hidden="true" /> Before a dose</dt><dd>Check the day’s schedule and see which doses are still pending.</dd></div>
              <div><dt><Check aria-hidden="true" /> After a dose</dt><dd>See taken or skipped in History, along with the reason for a skip.</dd></div>
              <div><dt><Package aria-hidden="true" /> Before a refill</dt><dd>Check how much is left and what belongs on the pharmacy list.</dd></div>
            </dl>
          </div>
        </section>

        <section className={`${styles.wrap} ${styles.section}`} aria-labelledby="features">
          <h2 id="features">From dose time to refill day</h2>
          <div className={styles.features}>
            {features.map(({ icon: Icon, title, text }) => <article key={title}><Icon size={23} aria-hidden="true" /><h3>{title}</h3><p>{text}</p></article>)}
          </div>
        </section>

        <section className={styles.band} aria-labelledby="steps">
          <div className={`${styles.wrap} ${styles.section}`}>
            <h2 id="steps">Set up MediDose in three steps</h2>
            <ol className={styles.steps}>
              {steps.map(([title, text], index) => <li key={title}><span aria-hidden="true">0{index + 1}</span><h3>{title}</h3><p>{text}</p></li>)}
            </ol>
          </div>
        </section>

        <section className={styles.band} aria-labelledby="faq">
          <div className={`${styles.wrap} ${styles.split}`}>
            <div><h2 id="faq">Common questions</h2><p className={styles.lead}>What to know before setting up a household or joining one.</p></div>
            <div className={styles.faq}>
              {questions.map(([question, answer]) => <details key={question}><summary>{question}<ChevronDown size={18} aria-hidden="true" /></summary><p>{answer}</p></details>)}
            </div>
          </div>
        </section>

        <section className={`${styles.wrap} ${styles.split}`} id="contact" aria-labelledby="contact-title">
          <div><h2 id="contact-title">Contact MediDose</h2><p className={styles.lead}>Leave your name and email and the MediDose team can get back to you. Please don’t send medication details or other health information.</p></div>
          <ContactForm />
        </section>
      </main>
      <footer>
        <div className={styles.closing}>
          <div className={`${styles.wrap} ${styles.closeInner}`}><div><h2>A place for your household’s medicine routine</h2><p>Set up a household or join the people you help care for.</p></div><SignupButton /></div>
        </div>
        <div className={`${styles.wrap} ${styles.footerInner}`}>
          <Brand href="/" compact />
          <nav aria-label="Footer"><a href={`mailto:${SUPPORT_EMAIL}`}>Email support</a><Link href="/legal#privacy">Privacy policy</Link><Link href="/legal#terms">Terms</Link></nav>
        </div>
      </footer>
    </div>
  )
}
