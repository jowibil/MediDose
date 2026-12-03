"use server"

import { headers } from "next/headers"

import { isContactOrigin, reserveContactSend } from "@/lib/contact-guard"
import { describeSendFailure, readSmtpConfig, sendRenderedEmail } from "@/lib/email/smtp"
import { escapeHtml } from "@/lib/email/templates"
import { SUPPORT_EMAIL, validateContact, type ContactState } from "@/lib/support-contact"

const unavailable: ContactState = { status: "error", message: "The contact form is unavailable right now. Please email support directly." }

export async function sendContact(_previous: ContactState, form: FormData): Promise<ContactState> {
  const requestHeaders = await headers()
  const honeypot = form.getAll("office")
  if (!isContactOrigin(requestHeaders) || honeypot.length !== 1 || honeypot[0] !== "") {
    return { status: "error", message: "The request could not be sent. Please email support directly." }
  }

  const { name, email, errors } = validateContact(form)
  if (errors.name || errors.email) return { status: "invalid", message: "Check the highlighted fields.", errors }

  const config = readSmtpConfig()
  if (!config) return unavailable

  const reservation = await reserveContactSend(requestHeaders, email)
  if (reservation === "unavailable") return unavailable
  if (reservation === "limited") {
    return { status: "error", message: "Too many contact requests. Try again later or email support directly." }
  }
  // Count even failed sends: the SMTP provider may have accepted the message
  // before a timeout, and a retry should not bypass the shared budget.

  try {
    await sendRenderedEmail({
      to: SUPPORT_EMAIL,
      subject: "MediDose website contact request",
      text: `New website contact request\n\nName: ${name}\nEmail: ${email}`,
      html: `<p>New website contact request</p><p>Name: ${escapeHtml(name)}<br>Email: ${escapeHtml(email)}</p>`,
    }, config, { bounded: true })
    return { status: "sent", message: "Your contact request was sent." }
  } catch (error) {
    console.error("[landing-contact] SMTP send failed", describeSendFailure(error))
    return { status: "error", message: "The request could not be sent. Try again or email support directly." }
  }
}
