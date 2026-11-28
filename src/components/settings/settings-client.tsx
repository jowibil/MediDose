"use client"

import { useState, useTransition } from "react"
import { useRouter } from "next/navigation"
import {
  Check,
  Copy,
  Link2,
  Pencil,
  RefreshCcw,
  Unlink,
  UserMinus,
  X,
} from "lucide-react"

import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ConfirmDialog } from "@/components/ui/confirm-dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  archivePatientAction,
  generatePatientLinkCodeAction,
  purgePatientAction,
  renamePatientAction,
  restorePatientAction,
  unlinkPatientAction,
} from "@/lib/actions/patients"
import {
  purgeMedicineAction,
  restoreMedicineAction,
} from "@/lib/actions/medicines"
import {
  regenerateInviteCodeAction,
  removeCaregiverAction,
  renameHouseholdAction,
  updateProfileAction,
} from "@/lib/actions/household"
import { deleteAccountAction } from "@/lib/actions/auth"
import type { ActionResult } from "@/lib/action-result"

export function HouseholdNameForm({
  householdId,
  name,
}: {
  householdId: string
  name: string
}) {
  const router = useRouter()
  const [value, setValue] = useState(name)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [isPending, startTransition] = useTransition()

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        setError(null)
        setSaved(false)
        startTransition(async () => {
          const result = await renameHouseholdAction(householdId, value)
          if (!result.ok) {
            setError(result.error)
            return
          }
          setSaved(true)
          router.refresh()
        })
      }}
    >
      <Label htmlFor="household-name">Household name</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="household-name"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="max-w-xs"
        />
        <Button type="submit" disabled={isPending || !value.trim()}>
          {isPending ? "Saving…" : "Save"}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-xs text-sage">
          Household name updated.
        </p>
      ) : null}
    </form>
  )
}

export function ProfileNameForm({ displayName }: { displayName: string }) {
  const router = useRouter()
  const [value, setValue] = useState(displayName)
  const [error, setError] = useState<string | null>(null)
  const [saved, setSaved] = useState(false)
  const [isPending, startTransition] = useTransition()

  return (
    <form
      className="flex flex-col gap-2"
      onSubmit={(event) => {
        event.preventDefault()
        setError(null)
        setSaved(false)
        startTransition(async () => {
          const result = await updateProfileAction(value)
          if (!result.ok) {
            setError(result.error)
            return
          }
          setSaved(true)
          router.refresh()
        })
      }}
    >
      <Label htmlFor="display-name">Display name</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id="display-name"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          className="max-w-xs"
        />
        <Button type="submit" disabled={isPending || !value.trim()}>
          {isPending ? "Saving…" : "Save"}
        </Button>
      </div>
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
      {saved ? (
        <p role="status" className="text-xs text-sage">
          Display name updated.
        </p>
      ) : null}
    </form>
  )
}

type DeleteAccountCardProps =
  | { role: "caregiver" }
  | { role: "patient" }
  | {
      role: "owner"
      householdName: string
      caregivers: number
      patients: number
    }

function countLabel(count: number, noun: string): string {
  return `${count} ${noun}${count === 1 ? "" : "s"}`
}

/**
 * Irreversible: the account row is deleted, so the sign-in is gone. An owner's
 * household goes with it, taking other people's access and history — hence the
 * household name, not a generic word, is what must be typed.
 */
export function DeleteAccountCard(props: DeleteAccountCardProps) {
  const owner = props.role === "owner"

  return (
    <ConfirmDialog
      trigger={
        <Button variant="destructive" size="sm">
          Delete my account
        </Button>
      }
      title={
        owner
          ? `Delete ${props.householdName} and your account?`
          : "Delete your MediDose account?"
      }
      description={
        props.role === "owner" ? (
          <>
            This deletes your sign-in and profile, and the household{" "}
            <span className="font-medium text-foreground">
              {props.householdName}
            </span>{" "}
            with every medicine, dose log, stock movement, frozen week, and
            summary in it. It removes access for{" "}
            <span className="font-medium text-foreground">
              {countLabel(props.caregivers, "caregiver")}
            </span>{" "}
            and{" "}
            <span className="font-medium text-foreground">
              {countLabel(props.patients, "patient")}
            </span>,
            and every patient&rsquo;s dose history goes with it. This cannot be
            undone.
          </>
        ) : props.role === "patient" ? (
          <>
            Your sign-in and profile are deleted. Your patient record and dose
            history stay with the household, and the owner can link a new
            account with a fresh code. This cannot be undone.
          </>
        ) : (
          <>
            Your sign-in and profile are deleted. The households you help keep
            their patients and dose history, including the doses you logged.
            This cannot be undone.
          </>
        )
      }
      confirmLabel="Delete account"
      requireText={props.role === "owner" ? props.householdName : "DELETE"}
      onConfirm={async () => {
        const result = await deleteAccountAction()
        if (!result.ok) return result
        // The server session is already gone; a full load drops the old shell.
        window.location.assign("/login")
        return result
      }}
    />
  )
}

export function InviteCodeCard({
  householdId,
  initialCode,
}: {
  householdId: string
  initialCode: string | null
}) {
  const [code, setCode] = useState(initialCode)
  const [copied, setCopied] = useState(false)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-3">
        <code className="rounded-xl border border-border/60 bg-muted/40 px-4 py-2 font-mono text-2xl tracking-[0.3em]">
          {code ?? "Unavailable"}
        </code>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={!code}
          onClick={async () => {
            if (!code) return
            try {
              await navigator.clipboard.writeText(code)
              setCopied(true)
              window.setTimeout(() => setCopied(false), 2000)
            } catch {
              setCopied(false)
            }
          }}
        >
          {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
          {copied ? "Copied" : "Copy code"}
        </Button>

        <ConfirmDialog
          trigger={
            <Button type="button" size="sm" variant="outline">
              <RefreshCcw className="size-4" />
              Regenerate
            </Button>
          }
          title="Regenerate the invite code?"
          description="The old code stops working immediately. Caregivers already linked keep their access."
          confirmLabel="Regenerate"
          destructive={false}
          onConfirm={async (): Promise<ActionResult> => {
            const result = await regenerateInviteCodeAction(householdId)
            if (!result.ok) return result
            setCode(result.data.code)
            return { ok: true, data: null }
          }}
        />
      </div>
      <p className="text-xs text-muted-foreground">
        Share this six-character code out-of-band. It contains no zeros, O’s,
        ones, or I’s.
      </p>
    </div>
  )
}

export function CaregiverRemoveButton({
  householdId,
  userId,
  displayName,
}: {
  householdId: string
  userId: string
  displayName: string
}) {
  return (
    <ConfirmDialog
      trigger={
        <Button size="sm" variant="ghost" aria-label={`Remove ${displayName}`}>
          <UserMinus className="size-4 text-destructive" />
        </Button>
      }
      title="Remove this caregiver?"
      description={
        <>
          <span className="font-medium text-foreground">{displayName}</span> loses
          access immediately. Their historical dose logs stay intact.
        </>
      }
      confirmLabel="Remove caregiver"
      onConfirm={() => removeCaregiverAction(householdId, userId)}
    />
  )
}

export interface PatientLinkState {
  status: "linked" | "code" | "none"
  code: string | null
}

export function PatientAdminList({
  patients,
}: {
  patients: {
    id: string
    name: string
    medicineCount: number
    link: PatientLinkState
  }[]
}) {
  const router = useRouter()
  const [editingId, setEditingId] = useState<string | null>(null)
  const [editName, setEditName] = useState("")
  const [error, setError] = useState<string | null>(null)

  return (
    <div className="flex flex-col gap-2">
      {patients.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active patients.</p>
      ) : (
        <ul className="divide-y divide-border/50">
          {patients.map((patient) => (
            <li
              key={patient.id}
              className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
            >
              {editingId === patient.id ? (
                <form
                  className="flex flex-wrap items-center gap-2"
                  onSubmit={(event) => {
                    event.preventDefault()
                    setError(null)
                    void renamePatientAction(patient.id, editName).then(
                      (result) => {
                        if (!result.ok) {
                          setError(result.error)
                          return
                        }
                        setEditingId(null)
                        router.refresh()
                      },
                    )
                  }}
                >
                  <Input
                    value={editName}
                    onChange={(event) => setEditName(event.target.value)}
                    aria-label="Patient name"
                    className="max-w-52"
                  />
                  <Button type="submit" size="sm">
                    Save
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => setEditingId(null)}
                  >
                    <X className="size-4" />
                  </Button>
                </form>
              ) : (
                <>
                  <span className="text-sm font-medium">{patient.name}</span>
                  <span className="flex items-center gap-1">
                    <span className="mr-2 text-xs text-muted-foreground">
                      {patient.medicineCount} medicine
                      {patient.medicineCount === 1 ? "" : "s"}
                    </span>
                    <PatientLinkControl patient={patient} />
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => {
                        setEditingId(patient.id)
                        setEditName(patient.name)
                      }}
                      aria-label={`Rename ${patient.name}`}
                    >
                      <Pencil className="size-4" />
                    </Button>
                    {patient.medicineCount > 0 ? (
                      <ConfirmDialog
                        trigger={
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Archive ${patient.name}`}
                          >
                            Archive
                          </Button>
                        }
                        title="Archive this patient?"
                        description={
                          <>
                            {patient.name} has {patient.medicineCount} active
                            medicine{patient.medicineCount === 1 ? "" : "s"}.
                            Archiving hides the patient and their medicines from
                            active views but keeps their history.
                          </>
                        }
                        confirmLabel="Archive patient"
                        onConfirm={() => archivePatientAction(patient.id)}
                      />
                    ) : (
                      <ConfirmDialog
                        trigger={
                          <Button
                            size="sm"
                            variant="ghost"
                            aria-label={`Archive ${patient.name}`}
                          >
                            Archive
                          </Button>
                        }
                        title="Archive this patient?"
                        description={`${patient.name} will be hidden from the patient selector. Their history stays available.`}
                        confirmLabel="Archive patient"
                        onConfirm={() => archivePatientAction(patient.id)}
                      />
                    )}
                  </span>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {error ? (
        <p role="alert" className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}

/**
 * Owner-side account link for one patient: mint a code, show the live one, or
 * detach an account. `patients.user_id` and `link_code` are unreadable here, so
 * the state arrives from the owner-only RPCs in src/lib/data.ts.
 */
function PatientLinkControl({
  patient,
}: {
  patient: { id: string; name: string; link: PatientLinkState }
}) {
  const router = useRouter()
  const [status, setStatus] = useState(patient.link.status)
  const [code, setCode] = useState(patient.link.code)
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  if (status === "linked") {
    return (
      <span className="flex items-center gap-1">
        <Badge variant="safe">Account linked</Badge>
        <ConfirmDialog
          trigger={
            <Button
              size="sm"
              variant="ghost"
              aria-label={`Unlink ${patient.name}`}
            >
              <Unlink className="size-4" />
            </Button>
          }
          title="Unlink this account?"
          description={`${patient.name} loses access immediately. Their dose history stays, and you can mint a new link code later.`}
          confirmLabel="Unlink account"
          onConfirm={async () => {
            const result = await unlinkPatientAction(patient.id)
            if (result.ok) {
              setStatus("none")
              setCode(null)
              router.refresh()
            }
            return result
          }}
        />
      </span>
    )
  }

  return (
    <span className="flex flex-wrap items-center gap-1">
      {status === "code" && code ? (
        <>
          <code className="rounded-lg border border-border/60 bg-muted/40 px-2 py-1 font-mono text-xs tracking-[0.2em]">
            {code}
          </code>
          <Button
            size="sm"
            variant="ghost"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(code)
                setCopied(true)
                window.setTimeout(() => setCopied(false), 2000)
              } catch {
                setCopied(false)
              }
            }}
          >
            {copied ? <Check className="size-4" /> : <Copy className="size-4" />}
            {copied ? "Copied" : "Copy"}
          </Button>
        </>
      ) : null}

      <Button
        size="sm"
        variant="outline"
        disabled={isPending}
        onClick={() => {
          setError(null)
          startTransition(async () => {
            const result = await generatePatientLinkCodeAction(patient.id)
            if (!result.ok) {
              setError(result.error)
              return
            }
            setCode(result.data.code)
            setStatus("code")
            router.refresh()
          })
        }}
      >
        <Link2 className="size-4" />
        {status === "code" ? "New code" : "Link account"}
      </Button>

      {error ? (
        <span role="alert" className="text-xs text-destructive">
          {error}
        </span>
      ) : null}
    </span>
  )
}

export function ArchivedPatientList({
  patients,
}: {
  patients: { id: string; name: string }[]
}) {
  if (patients.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No archived patients.</p>
    )
  }

  return (
    <ul className="divide-y divide-border/50">
      {patients.map((patient) => (
        <li
          key={patient.id}
          className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
        >
          <span className="text-sm">{patient.name}</span>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void restorePatientAction(patient.id)
              }}
            >
              Restore
            </Button>
            <ConfirmDialog
              trigger={
                <Button size="sm" variant="ghost">
                  Purge
                </Button>
              }
              title="Permanently delete this patient?"
              description="This removes the patient, every medicine, all dose history, and all stock movements. This cannot be undone."
              confirmLabel="Purge permanently"
              requireText={patient.name}
              onConfirm={() => purgePatientAction(patient.id)}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function ArchivedMedicineList({
  medicines,
}: {
  medicines: { id: string; name: string; patientName: string }[]
}) {
  if (medicines.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No archived medicines.</p>
    )
  }

  return (
    <ul className="divide-y divide-border/50">
      {medicines.map((medicine) => (
        <li
          key={medicine.id}
          className="flex flex-wrap items-center justify-between gap-2 py-2 first:pt-0 last:pb-0"
        >
          <span className="text-sm">
            <span className="font-medium">{medicine.name}</span>{" "}
            <span className="text-xs text-muted-foreground">
              · {medicine.patientName}
            </span>
          </span>
          <div className="flex items-center gap-1">
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                void restoreMedicineAction(medicine.id)
              }}
            >
              Restore
            </Button>
            <ConfirmDialog
              trigger={
                <Button size="sm" variant="ghost">
                  Purge
                </Button>
              }
              title="Permanently delete this medicine?"
              description="This removes the medicine, every dose log, and all stock movements. This cannot be undone."
              confirmLabel="Purge permanently"
              requireText={medicine.name}
              onConfirm={() => purgeMedicineAction(medicine.id)}
            />
          </div>
        </li>
      ))}
    </ul>
  )
}

