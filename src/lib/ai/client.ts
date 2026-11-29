/**
 * A small OpenAI-shaped wrapper. The provider stays swappable through
 * AI_API_BASE, and nothing here reads the environment at module scope: a
 * missing key must degrade one feature, not take down every route that
 * transitively imports this file.
 */
export class AiError extends Error {
  readonly kind: "unconfigured" | "request" | "response"
  /** HTTP status when the provider answered; null for a transport failure. */
  readonly status: number | null

  constructor(
    message: string,
    kind: "unconfigured" | "request" | "response",
    status: number | null = null,
  ) {
    super(message)
    this.name = "AiError"
    this.kind = kind
    this.status = status
  }
}

/**
 * Operator diagnostic. It names the missing variable for the server log and is
 * never returned to a person: the route and the summary action answer with
 * AI_UNAVAILABLE instead.
 */
export const AI_NOT_CONFIGURED = "AI is not configured: AI_API_KEY is missing."

/**
 * What a person sees when the provider is missing, slow, or failing. Nothing
 * about environment variables, provider status codes, or the request itself.
 */
export const AI_UNAVAILABLE =
  "The AI helper isn’t available right now. Please try again in a moment."

/** One earlier turn in the assistant conversation. */
export interface ChatTurn {
  role: "user" | "assistant"
  content: string
}

export function isAiConfigured(): boolean {
  return Boolean(process.env.AI_API_KEY?.trim())
}

function modelName(): string {
  return process.env.AI_MODEL?.trim() || "gpt-4o-mini"
}

/**
 * The provider says "busy, ask again" with these, and "your request is wrong"
 * with everything else. Only the former is worth a second attempt.
 */
const RETRYABLE_STATUSES = new Set([429, 500, 502, 503, 504])
const RETRY_DELAY_MS = 800

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

/** The host, for the log line. Never the key, never the full URL. */
function hostOf(base: string): string {
  try {
    return new URL(base).host
  } catch {
    return base
  }
}

/** One attempt. Throws AiError; knows nothing about retrying. */
async function requestCompletion({
  base,
  apiKey,
  model,
  system,
  user,
  history,
  json,
  timeoutMs,
}: {
  base: string
  apiKey: string
  model: string
  system: string
  user: string
  history: ChatTurn[]
  json: boolean
  timeoutMs: number
}): Promise<string> {
  let response: Response
  try {
    response = await fetch(`${base}/chat/completions`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${apiKey}`,
        "content-type": "application/json",
      },
      body: JSON.stringify({
        model,
        temperature: json ? 0.2 : 0.3,
        ...(json ? { response_format: { type: "json_object" } } : {}),
        messages: [
          { role: "system", content: system },
          ...history.map((turn) => ({ role: turn.role, content: turn.content })),
          { role: "user", content: user },
        ],
      }),
      signal: AbortSignal.timeout(timeoutMs),
    })
  } catch {
    throw new AiError("The AI service did not respond in time.", "request")
  }

  if (!response.ok) {
    // The provider's own sentence ("the model is overloaded", "quota exceeded")
    // is what turns a 5xx into something actionable. It goes to the server log
    // with the host and model, never to a person and never with the key.
    let detail = ""
    try {
      detail = (await response.text()).slice(0, 240).replace(/\s+/g, " ").trim()
    } catch {
      // Unreadable body still leaves the status.
    }
    throw new AiError(
      `The AI service rejected the request (${response.status}) at ${hostOf(base)} using ${model}${detail ? `: ${detail}` : "."}`,
      "request",
      response.status,
    )
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new AiError("The AI service returned an unreadable answer.", "response")
  }

  const content = extractContent(payload)
  if (!content) {
    throw new AiError("The AI service returned an empty answer.", "response")
  }

  return content
}

async function chat({
  system,
  user,
  history = [],
  json,
  timeoutMs,
}: {
  system: string
  user: string
  history?: ChatTurn[]
  json: boolean
  timeoutMs: number
}): Promise<{ content: string; model: string }> {
  const apiKey = process.env.AI_API_KEY?.trim()
  if (!apiKey) throw new AiError(AI_NOT_CONFIGURED, "unconfigured")

  const base = (
    process.env.AI_API_BASE?.trim() || "https://api.openai.com/v1"
  ).replace(/\/+$/, "")
  const model = modelName()

  // A provider "busy" answer used to reach the person as "the AI helper is not
  // available", with nothing anywhere saying which status caused it. One short
  // retry rides out a momentary 503; a failure that survives it is reported with
  // the status and the provider's own words in the log.
  for (let attempt = 0; ; attempt += 1) {
    try {
      const content = await requestCompletion({
        base,
        apiKey,
        model,
        system,
        user,
        history,
        json,
        timeoutMs,
      })
      return { content, model }
    } catch (error) {
      const retryable =
        error instanceof AiError &&
        error.kind === "request" &&
        (error.status === null || RETRYABLE_STATUSES.has(error.status))
      if (!retryable || attempt > 0) throw error
      await sleep(RETRY_DELAY_MS)
    }
  }
}

export interface JsonCompletion {
  data: Record<string, unknown>
  model: string
}

/**
 * One JSON-mode completion. The caller owns the shape of `data`; this function
 * only guarantees that the answer is an object and that failures are typed.
 */
export async function completeJson({
  system,
  user,
  timeoutMs = 25_000,
}: {
  system: string
  user: string
  timeoutMs?: number
}): Promise<JsonCompletion> {
  const { content, model } = await chat({ system, user, json: true, timeoutMs })

  let parsed: unknown
  try {
    parsed = JSON.parse(content)
  } catch {
    throw new AiError("The AI service returned an unreadable answer.", "response")
  }

  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new AiError("The AI service returned an unexpected shape.", "response")
  }

  return { data: parsed as Record<string, unknown>, model }
}

/** One plain-text completion, used by the assistant. */
export async function completeText({
  system,
  user,
  history,
  timeoutMs = 25_000,
}: {
  system: string
  user: string
  history?: ChatTurn[]
  timeoutMs?: number
}): Promise<string> {
  const { content } = await chat({
    system,
    user,
    history,
    json: false,
    timeoutMs,
  })
  return content.trim()
}

function extractContent(payload: unknown): string | null {
  if (typeof payload !== "object" || payload === null) return null
  const choices = (payload as { choices?: unknown }).choices
  if (!Array.isArray(choices) || choices.length === 0) return null
  const message = (choices[0] as { message?: { content?: unknown } }).message
  const content = message?.content
  return typeof content === "string" && content.trim() ? content : null
}

/** Reads a string field from a completion, trimmed, or null. */
export function completionText(
  data: Record<string, unknown>,
  key: string,
): string | null {
  const value = data[key]
  if (typeof value !== "string") return null
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}
