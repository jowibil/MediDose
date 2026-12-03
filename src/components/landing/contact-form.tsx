"use client"

import { useActionState, useEffect, useRef, useState } from "react"

import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { sendContact } from "@/lib/actions/contact"

export function ContactForm() {
  const [state, action, pending] = useActionState(sendContact, { status: "idle" })
  const [name, setName] = useState("")
  const [email, setEmail] = useState("")
  const nameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (state.errors?.name) nameRef.current?.focus()
    else if (state.errors?.email) emailRef.current?.focus()
  }, [state])

  return (
    <form action={action} aria-label="Contact MediDose" aria-busy={pending} className="grid gap-4 rounded-[var(--radius)] border bg-card p-5 sm:p-7">
      {state.status !== "sent" && <>
        <div className="grid gap-1.5">
          <label className="font-medium" htmlFor="contact-name">Name</label>
          <Input id="contact-name" ref={nameRef} name="name" autoComplete="name" maxLength={100} required value={name} onChange={(event) => setName(event.target.value)} className="min-h-12 text-base" aria-invalid={!!state.errors?.name} aria-describedby={state.errors?.name ? "contact-name-error" : undefined} />
          {state.errors?.name && <p id="contact-name-error" className="text-sm text-destructive">{state.errors.name}</p>}
        </div>
        <div className="grid gap-1.5">
          <label className="font-medium" htmlFor="contact-email">Email</label>
          <Input id="contact-email" ref={emailRef} name="email" type="email" autoComplete="email" maxLength={254} required value={email} onChange={(event) => setEmail(event.target.value)} className="min-h-12 text-base" aria-invalid={!!state.errors?.email} aria-describedby={state.errors?.email ? "contact-email-error" : undefined} />
          {state.errors?.email && <p id="contact-email-error" className="text-sm text-destructive">{state.errors.email}</p>}
        </div>
        <div hidden><label htmlFor="contact-office">Leave this blank</label><input id="contact-office" name="office" tabIndex={-1} autoComplete="off" /></div>
        <Button variant="outline" type="submit" disabled={pending} className="min-h-11 justify-self-start motion-safe:hover:-translate-y-0.5">{pending ? "Sending…" : "Send contact request"}</Button>
      </>}
      <p role="status" className={state.status === "error" ? "text-sm text-destructive" : "text-sm text-muted-foreground"}>{pending ? "Sending your contact request." : state.message}</p>
    </form>
  )
}
