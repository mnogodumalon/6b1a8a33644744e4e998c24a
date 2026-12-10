import { lookupLabel } from '@/i18n';

// AUTOMATICALLY GENERATED TYPES - DO NOT EDIT

export type LookupValue = { key: string; label: string };
/** A raw record URL (applookup reference). NEVER render this directly
 *  in JSX — it is a URL, not a display value. Show the enriched `*Name`
 *  field or resolve it via the entity map instead. Assignable to/from
 *  string everywhere; the `& {}` keeps the alias NAME visible in tsc
 *  error messages (a plain primitive alias gets normalized away). */
export type RecordUrl = string & {};
export type GeoLocation = { lat: number; long: number; info?: string };
/** A geo value as the REST API takes it on WRITE: `info` is required there
 *  (400 illegal_field_value "must contain the key 'info'" without it). A point
 *  nobody named — the device's position, a map click — is named by its
 *  coordinates. Every write path calls this (service, public client); anything
 *  that is not a point passes through untouched. */
export function geoForWire(v: unknown): unknown {
  if (!v || typeof v !== 'object' || Array.isArray(v)) return v;
  const g = v as { lat?: unknown; long?: unknown; info?: unknown };
  if (typeof g.lat !== 'number' || typeof g.long !== 'number') return v;
  if (typeof g.info === 'string' && g.info.trim()) return v;
  return { ...g, info: `${g.lat.toFixed(5)}, ${g.long.toFixed(5)}` };
}

export type AttachmentType = 'file' | 'note' | 'url' | 'json';
export interface Attachment {
  id: string;
  type: AttachmentType;
  label: string | null;
  value: string | null;
  active: boolean;
  createdat?: string | null;
  updatedat?: string | null;
}

export interface AttachmentInput {
  type: AttachmentType;
  label?: string;
  value: string;
  active?: boolean;
}

export interface AnmeldungDerEltern {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    eltern_vorname?: string;
    eltern_nachname?: string;
    eltern_email?: string;
    eltern_handy?: string;
    datenschutz?: boolean;
  };
}

export interface AngemeldeteKinder {
  record_id: string;
  /** The API field. */
  created_at: string;
  updated_at: string | null;
  /** Alias of created_at, filled by the read helpers. The API sends
   *  snake_case only — reading `createdat` off a raw record yields
   *  undefined, which type-checks and then crashes at runtime. */
  createdat: string;
  updatedat: string | null;
  fields: {
    anmeldung?: RecordUrl; // applookup -> URL zu 'AnmeldungDerEltern' Record
    kind_vorname?: string;
    kind_nachname?: string;
    geburtsdatum?: string; // Format: YYYY-MM-DD oder ISO String
    strecke?: LookupValue;
    startpass?: string;
    einwilligung_kind_email?: boolean;
    kind_email?: string;
  };
}

export const APP_IDS = {
  ANMELDUNG_DER_ELTERN: '6b1a89f9d7ce0ee45ea8cd02',
  ANGEMELDETE_KINDER: '6b1a8a16053b1a1090e3d8f1',
} as const;


export const LOOKUP_OPTIONS: Record<string, Record<string, {key: string, label: string}[]>> = {
  'angemeldete_kinder': {
    strecke: [{ key: "m_400", get label() { return lookupLabel('angemeldete_kinder', 'strecke', "m_400") ?? "400 m"; } }, { key: "km_1", get label() { return lookupLabel('angemeldete_kinder', 'strecke', "km_1") ?? "1 km"; } }, { key: "km_2_5", get label() { return lookupLabel('angemeldete_kinder', 'strecke', "km_2_5") ?? "2,5 km"; } }],
  },
};

// Optimistic LookupValue writes: never re-type a label — resolve the schema
// option instead (its label is a locale-aware getter; falls back to the key).
// WRONG: status: { key: 'offen', label: 'Offen' }   (frozen in one language)
// RIGHT: status: lookupOption('<appKey>', 'status', 'offen')
export function lookupOption(app: string, field: string, key: string): LookupValue {
  return LOOKUP_OPTIONS[app]?.[field]?.find(o => o.key === key) ?? { key, label: key };
}

export const FIELD_TYPES: Record<string, Record<string, string>> = {
  'anmeldung_der_eltern': {
    'eltern_vorname': 'string/text',
    'eltern_nachname': 'string/text',
    'eltern_email': 'string/email',
    'eltern_handy': 'string/tel',
    'datenschutz': 'bool',
  },
  'angemeldete_kinder': {
    'anmeldung': 'applookup/select',
    'kind_vorname': 'string/text',
    'kind_nachname': 'string/text',
    'geburtsdatum': 'date/date',
    'strecke': 'lookup/radio',
    'startpass': 'file',
    'einwilligung_kind_email': 'bool',
    'kind_email': 'string/email',
  },
};

export const HUB_TOPOLOGY: Record<string, { field: string; entity: string }[]> = {
};

type StripLookup<T> = {
  [K in keyof T]: T[K] extends LookupValue | undefined ? string | LookupValue | undefined
    : T[K] extends LookupValue[] | undefined ? string[] | LookupValue[] | undefined
    : T[K];
};

// Helper Types for creating new records (lookup fields as plain strings for API)
export type CreateAnmeldungDerEltern = StripLookup<AnmeldungDerEltern['fields']>;
export type CreateAngemeldeteKinder = StripLookup<AngemeldeteKinder['fields']>;