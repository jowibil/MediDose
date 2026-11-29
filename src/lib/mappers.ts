import type {
  DoseLogStatus,
  DoseUnit,
  Medicine,
  Patient,
  ScheduleMode,
  SkipReason,
} from "@/types/medicine"
import type { Tables } from "@/types/database.types"
import { dateInTimeZone, normalizeTime } from "@/lib/dates"

// Column-level grants on public.patients exclude user_id and link_code, so the
// row handed in is whatever the query selected, never the whole table.
export function toPatient(
  row: Pick<
    Tables<"patients">,
    "id" | "household_id" | "name" | "archived_at" | "created_at"
  >,
): Patient {
  return {
    id: row.id,
    householdId: row.household_id,
    name: row.name,
    archivedAt: row.archived_at,
    createdAt: row.created_at,
  }
}

/**
 * `timeZone` is the viewer's household timezone. `created_at` is an instant, so
 * the schedule's first day must be its calendar date there; slicing the UTC
 * timestamp started the medicine a day early for anyone east of UTC who added
 * it soon after local midnight.
 */
export function toMedicine(
  row: Tables<"medicines">,
  timeZone: string = "UTC",
): Medicine {
  return {
    id: row.id,
    patientId: row.patient_id,
    name: row.name,
    dosageAmount: Number(row.dosage_amount),
    dosageUnit: row.dosage_unit as DoseUnit,
    stock: row.stock_on_hand,
    expirationDate: row.expiration_date,
    frequencyPerDay: row.frequency_per_day,
    scheduleMode: row.schedule_mode as ScheduleMode,
    firstDoseTime: normalizeTime(row.first_dose_time),
    customTimes: row.custom_times
      ? row.custom_times.map((time) => normalizeTime(time))
      : null,
    scheduleTimes: (row.schedule_times ?? []).map((time) => normalizeTime(time)),
    treatmentEndDate: row.treatment_end_date,
    archivedAt: row.archived_at,
    archivedDate: row.archived_at
      ? (dateInTimeZone(row.archived_at, timeZone) ??
        row.archived_at.slice(0, 10))
      : null,
    createdDate:
      dateInTimeZone(row.created_at, timeZone) ?? row.created_at.slice(0, 10),
    createdAt: row.created_at,
  }
}

export interface DoseLogRow {
  id: string
  medicine_id: string
  patient_id: string
  scheduled_date: string
  scheduled_time: string
  status: DoseLogStatus
  skip_reason: SkipReason | null
  skip_note: string | null
  logged_by: string | null
  logged_at: string
  last_modified_by: string | null
  updated_at: string
}

/** Formats a numeric dosage without floating noise (500, 2.5). */
export function formatDosage(amount: number, unit: DoseUnit): string {
  return `${Number.isInteger(amount) ? amount : amount.toFixed(2)}${unit}`
}
