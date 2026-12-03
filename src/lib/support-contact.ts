export const SUPPORT_EMAIL = "medidosesupport@gmail.com"

export type ContactState = {
  status: "idle" | "invalid" | "error" | "sent"
  message?: string
  errors?: { name?: string; email?: string }
}

export function validateContact(form: FormData) {
  const names = form.getAll("name")
  const emails = form.getAll("email")
  const nameValue = names.length === 1 ? names[0] : undefined
  const emailValue = emails.length === 1 ? emails[0] : undefined
  const name = typeof nameValue === "string" ? nameValue.trim() : ""
  const email = typeof emailValue === "string" ? emailValue.trim() : ""
  const errors: NonNullable<ContactState["errors"]> = {}
  if (typeof nameValue !== "string" || !name || nameValue.length > 100 || /[\p{Cc}\p{Cf}]/u.test(nameValue)) {
    errors.name = "Enter your name (up to 100 characters)."
  }
  const [local, domain, extra] = email.split("@")
  if (typeof emailValue !== "string" || emailValue.length > 254 || /[\p{Cc}\p{Cf}]/u.test(emailValue)
    || extra !== undefined || !local || local.length > 64
    || !/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*$/i.test(local)
    || !domain || !/^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/i.test(domain)) {
    errors.email = "Enter a valid email address."
  }
  return { name, email, errors }
}
