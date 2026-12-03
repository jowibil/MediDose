import { createHmac } from "node:crypto"
import { isIP } from "node:net"

import { getSupabaseAnonKey, getSupabaseUrl } from "@/lib/env"

/**
 * The form is a server action, so the browser always sends Origin and
 * Sec-Fetch-Site. Comparing the Origin's host with the Host header is enough:
 * the scheme may legitimately differ behind a TLS-terminating proxy, and
 * requiring a forwarded-proto header made the form unusable outside Vercel.
 */
export function isContactOrigin(headers: Headers): boolean {
  const site = headers.get("sec-fetch-site")
  if (site && site !== "same-origin") return false

  const origin = headers.get("origin")
  const host = headers.get("host")
  if (!origin || !host) return false

  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

function contactIp(headers: Headers): string {
  // Only trust the IP header when the Vercel ingress supplies it. On other
  // hosts (or without a valid IP), share one conservative IP bucket.
  const ip = process.env.VERCEL === "1" ? headers.get("x-vercel-forwarded-for") : null
  if (!ip || ip.includes("%")) return "unknown"
  if (isIP(ip) === 4) return ip
  if (isIP(ip) === 6) return new URL(`http://[${ip}]`).hostname
  return "unknown"
}

export async function reserveContactSend(headers: Headers, email: string): Promise<"ok" | "limited" | "unavailable"> {
  const token = process.env.CONTACT_RATE_LIMIT_SECRET?.trim()
  if (!token || !/^[0-9a-f]{64}$/.test(token)) return "unavailable"

  const hash = (kind: string, value: string) =>
    createHmac("sha256", token).update(`${kind}:${value}`).digest("hex")

  try {
    const response = await fetch(new URL("/rest/v1/rpc/reserve_contact_send", getSupabaseUrl()), {
      method: "POST",
      headers: { apikey: getSupabaseAnonKey(), "content-type": "application/json" },
      body: JSON.stringify({
        p_token: token,
        p_ip_key: hash("ip", contactIp(headers)),
        p_email_key: hash("email", email.toLowerCase()),
      }),
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(4000),
    })
    if (!response.ok) {
      console.error("[landing-contact] rate limiter HTTP failure", response.status)
      return "unavailable"
    }
    const result: unknown = await response.json()
    return result === "ok" || result === "limited" ? result : "unavailable"
  } catch {
    console.error("[landing-contact] rate limiter request failed")
    return "unavailable"
  }
}
