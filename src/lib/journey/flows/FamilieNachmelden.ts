/**
 * useFamilieNachmeldenFlow — the plumbing of the flow « Familie nachmelden », generated from the plan.
 *
 * Writes `anmeldung_der_eltern`: asks `eltern_vorname`, `eltern_nachname`, `eltern_email`, `eltern_handy`, `datenschutz`.
Writes `angemeldete_kinder` SEVERAL times — one record per entry of `flow.lists.angemeldete_kinder`; the form is the editor of one entry: asks `kind_vorname`, `kind_nachname`, `geburtsdatum`, `strecke`, `startpass`, `einwilligung_kind_email`; links `anmeldung` ← the created `anmeldung_der_eltern`.
 * The hook OWNS: the form(s) with exactly these fields and the plan's required
 * ingredients, one record search per picked field (columns and filter from
 * the plan), and the submit plan with its fixed and derived values. A page
 * that only calls `flow.submit.run()` cannot write a field the plan does not
 * know — there is no way to spell it.
 *
 * YOU decide what a person notices, through the options:
 *   steps     which wizard step asks which field (default: one step per pick,
 *             then one for the typed fields, then "Prüfen" = step 3)
 *   items     how a search hit is displayed per pick (title, subtitle, status …)
 *   initial   prefills for typed fields
 *   messages  the sentence for an empty required field, per field
 *
 *   Lists (several records of one entity per run): `flow.lists.<key>` holds the
 *   entries — `add()` validates the editor form and takes its values as one more
 *   record, `remove(id)`, `edit(id)` (back into the editor), `entries`, `count`.
 *   Render the editor's fields INSIDE <ListEntries list={flow.lists.<key>}> (the
 *   block adds „Hinzufügen“ and the entry list); „Weiter“ on that step takes a
 *   filled editor as one more entry and needs at least one entry.
 *
 *   const flow = useFamilieNachmeldenFlow({
 *     steps: { eltern_vorname: 1, eltern_nachname: 1, eltern_email: 1, eltern_handy: 1, datenschutz: 1, kind_vorname: 2, kind_nachname: 2, geburtsdatum: 2, strecke: 2, startpass: 2, einwilligung_kind_email: 2 },
 *   });
 *   <IntentWizardShell forms={flow.forms} draftKey={flow.draftKey} …>
 *     <Bound form={flow.forms.anmeldung_der_eltern} name="eltern_vorname" />
 *     <Bound form={flow.forms.anmeldung_der_eltern} name="eltern_nachname" />
 *     <Bound form={flow.forms.anmeldung_der_eltern} name="eltern_email" />
 *     <Bound form={flow.forms.anmeldung_der_eltern} name="eltern_handy" />
 *     <Bound form={flow.forms.anmeldung_der_eltern} name="datenschutz" />
 *     <ListEntries list={flow.lists.angemeldete_kinder}><Bound form={flow.forms.angemeldete_kinder} name="kind_vorname" /><Bound form={flow.forms.angemeldete_kinder} name="kind_nachname" /><Bound form={flow.forms.angemeldete_kinder} name="geburtsdatum" /><Bound form={flow.forms.angemeldete_kinder} name="strecke" /><Bound form={flow.forms.angemeldete_kinder} name="startpass" /><Bound form={flow.forms.angemeldete_kinder} name="einwilligung_kind_email" /></ListEntries>
 *     <StepNav onNext={() => flow.validateStep(n)} />
 *     {!flow.submit.done && <SummaryStep forms={flow.formList} submit={flow.submit} />}
 *     {flow.submit.result && <SuccessStep result={flow.submit.result} forms={flow.formList} submit={flow.submit} />}
 *   </IntentWizardShell>
 */
import { useEffect, useRef, useState } from 'react';
import { readJourneyExtra, writeJourneyExtra } from '@/lib/journey/draft';
import { DOOR_PARENTS, nounOne } from '@/config/plan';
import { syncDoorsAfterWrite } from '@/lib/publicDoors';
import {
  useStepForm, useJourneySubmit, useRecordSearch,
  fieldText, fieldLookup, fieldLookups, fieldNumber, fieldDate, fieldRef,
  todayIso, nowIso, isEmptyValue, policyFixedValue, withPickPolicy, usePolicyVersion,  type StepForm, type JourneyRecord, type RefContext, type SelectItemLike, type FormValues, type PlanStep, type PlanContext, type SummaryItem,} from '@/lib/journey';
import { servicePort } from '@/services/journeyPort';
import { readOnly } from '@/lib/journey/port';
import { entityLabel } from '@/lib/journey/rules';

export type FamilieNachmeldenFieldKey = 'datenschutz' | 'einwilligung_kind_email' | 'eltern_email' | 'eltern_handy' | 'eltern_nachname' | 'eltern_vorname' | 'geburtsdatum' | 'kind_nachname' | 'kind_vorname' | 'startpass' | 'strecke';

export interface FamilieNachmeldenForms {
  anmeldung_der_eltern: StepForm<'anmeldung_der_eltern'>;
  angemeldete_kinder: StepForm<'angemeldete_kinder'>;
}

// Alias so the option generics stay readable.
type Key = FamilieNachmeldenFieldKey;

export interface FamilieNachmeldenFlowOptions {
  /** field → wizard step that asks it; drives „Ändern“ links and answer chips. */
  steps?: Partial<Record<Key, number>>;
  initial?: Partial<Record<Key, unknown>>;
  messages?: Partial<Record<Key, string>>;
  /** The plan's checks BEFORE the write (custom-block spec, step 2: they had no way into the send — the page may
   *  not call useJourneySubmit next to its hook): fresh reads, the sentence that refuses, or null. */
  check?: (ctx: PlanContext) => Promise<string | null | undefined> | string | null | undefined;
}

/** One entry of a list the flow creates several records from (`flow.lists.<key>`). */
export interface ListEntry { id: string; values: FormValues; labels: Record<string, string>; rows: SummaryItem[] }

const DEFAULT_STEPS: Record<string, number> = {"datenschutz": 1, "einwilligung_kind_email": 2, "eltern_email": 1, "eltern_handy": 1, "eltern_nachname": 1, "eltern_vorname": 1, "geburtsdatum": 2, "kind_nachname": 2, "kind_vorname": 2, "startpass": 2, "strecke": 2};
/** The door a page of this flow reads through — one stable object, no write on it. */
const flowReadPort = readOnly(servicePort);

export const FAMILIENACHMELDEN_REVIEW_STEP = 3;

// local calendar day — the ISO-string of a Date is UTC and flips the date in the evening (J-7)
function isoDaysFromToday(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

// Returns T, not Partial<T>: a Record's index signature is already "maybe
// absent", and Partial<Record<string, string>> does not assign to the
// Record<string, string> useStepForm wants (tsc, live 23.09.2026 — eight
// errors, one per hook, caught only in the sandbox build).
function only<T extends Record<string, unknown>>(obj: T | undefined, keys: string[]): T | undefined {
  if (!obj) return undefined;
  const out: Record<string, unknown> = {};
  for (const k of keys) if (k in obj) out[k] = obj[k];
  return out as T;
}

function hasValues(form: StepForm): boolean {
  return form.keys.some(k => !isEmptyValue(form.values[k]));
}

export function useFamilieNachmeldenFlow(options: FamilieNachmeldenFlowOptions = {}) {
  const steps = { ...DEFAULT_STEPS, ...(options.steps ?? {}) } as Record<string, number>;
  const anmeldung_der_eltern = useStepForm('anmeldung_der_eltern', {
    fields: ["eltern_vorname", "eltern_nachname", "eltern_email", "eltern_handy", "datenschutz"],
    steps: only(steps, ["eltern_vorname", "eltern_nachname", "eltern_email", "eltern_handy", "datenschutz"]) as Record<string, number>,
    initial: only(options.initial as FormValues | undefined, ["eltern_vorname", "eltern_nachname", "eltern_email", "eltern_handy", "datenschutz"]),
    messages: only(options.messages as Record<string, string> | undefined, ["eltern_vorname", "eltern_nachname", "eltern_email", "eltern_handy", "datenschutz"]),
  });
  const angemeldete_kinder = useStepForm('angemeldete_kinder', {
    fields: ["kind_vorname", "kind_nachname", "geburtsdatum", "strecke", "startpass", "einwilligung_kind_email"],
    steps: only(steps, ["kind_vorname", "kind_nachname", "geburtsdatum", "strecke", "startpass", "einwilligung_kind_email"]) as Record<string, number>,
    // the plan builds a value from these — required here, whatever the app's base view says
    required: { einwilligung_kind_email: true },
    initial: only(options.initial as FormValues | undefined, ["kind_vorname", "kind_nachname", "geburtsdatum", "strecke", "startpass", "einwilligung_kind_email"]),
    messages: only(options.messages as Record<string, string> | undefined, ["kind_vorname", "kind_nachname", "geburtsdatum", "strecke", "startpass", "einwilligung_kind_email"]),
  });
  const [angemeldete_kinderEntries, setAngemeldeteKinderEntries] = useState<ListEntry[]>(() => readJourneyExtra<ListEntry[]>('familie-nachmelden', 'list:angemeldete_kinder') ?? []);
  useEffect(() => { writeJourneyExtra('familie-nachmelden', 'list:angemeldete_kinder', angemeldete_kinderEntries.length ? angemeldete_kinderEntries : null); }, [angemeldete_kinderEntries]);
  const forms: FamilieNachmeldenForms = { anmeldung_der_eltern, angemeldete_kinder };
  // the editor of a list is not a record of its own: the review and the success
  // page read the entries (PlanStep.review), never the half-filled editor
  const formList: StepForm[] = [anmeldung_der_eltern];
  const allForms: StepForm[] = [anmeldung_der_eltern, angemeldete_kinder];
  // The owner's rules after the build (intent-policies.json): a fixed value
  // for a field this flow sets itself, a narrower or wider pick — read at
  // render time, so a change works on the running application.
  usePolicyVersion();
  const searches = {
  };
  // Whether a pick offers „Neu anlegen“ is the plan's call: off for the record
  // this flow changes, for multi picks, for a catalogue entity and for an
  // entity with its own flow. The page spreads `.select` and writes no `create=`.
  const picks = {
  };

  // Lists — several records of one entity in one run („ein paar Termine“): the
  // editor form takes one entry at a time, `add()` validates it and puts it on
  // the list, the plan creates one record per entry (02.11.2026: the wish said
  // several, the flow made exactly one and nobody reported the difference)
  const lists = {
    angemeldete_kinder: {
      entries: angemeldete_kinderEntries,
      count: angemeldete_kinderEntries.length,
      label: nounOne('angemeldete_kinder', entityLabel('angemeldete_kinder')),
      /** Validates the editor and takes its values as one more `angemeldete_kinder`; false when a required field is empty. */
      add: (): boolean => {
        if (!angemeldete_kinder.validate()) return false;
        const rows = angemeldete_kinder.summary().filter(r => r.value !== '—');
        const id = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
        // the snapshot is taken HERE, never inside the updater: React may run the updater in the
        // next render, after reset() below emptied the editor — and payload() reads the latest
        // values (EF-38), so every entry arrived without its dates (EF-41, Doodle KB 5)
        const values = angemeldete_kinder.payload();
        const labels = { ...angemeldete_kinder.labels };
        setAngemeldeteKinderEntries(list => [...list, { id, values, labels, rows }]);
        angemeldete_kinder.reset();
        return true;
      },
      remove: (id: string) => setAngemeldeteKinderEntries(list => list.filter(e => e.id !== id)),
      /** Takes an entry back into the editor to change it. */
      edit: (id: string) => {
        const e = angemeldete_kinderEntries.find(x => x.id === id);
        if (!e) return;
        setAngemeldeteKinderEntries(list => list.filter(x => x.id !== id));
        angemeldete_kinder.reset(e.values, e.labels);
      },
    },
  };
  const plan: PlanStep[] = [
    {
      key: 'anmeldung_der_eltern', entity: 'anmeldung_der_eltern', form: anmeldung_der_eltern, label: nounOne('anmeldung_der_eltern', entityLabel('anmeldung_der_eltern')), primary: true,
      // the planner's assumptions that first act here — shown once with „Passt“ / „ändern“
      notices: () => [{"assumed": "die Plattform", "id": "nachmeldung-schlechtes-wlan", "question": "Nachmeldung am Lauftag im Vereins-WLAN"}],
    },
    ...angemeldete_kinderEntries.map((entry, i) => ({
      key: `angemeldete_kinder:${entry.id}`, entity: 'angemeldete_kinder', label: `${nounOne('angemeldete_kinder', entityLabel('angemeldete_kinder'))} ${i + 1}`,
      needs: ['anmeldung_der_eltern'],
      link: { anmeldung: 'anmeldung_der_eltern' },
      values: (): FormValues => ({
        ...entry.values,
      }),
      // the review lists every entry („1. Termin: …“); „Ändern“ leads back to the list's step
      review: () => entry.rows.map(r => ({ ...r, key: `angemeldete_kinder:${entry.id}:${r.key}`, label: `${i + 1}. ${r.label}`, step: steps[r.key] })),
    } as PlanStep)),
  ];

  const submit = useJourneySubmit(servicePort, plan, { draftKey: 'familie-nachmelden', ...(options.check ? { check: options.check } : {}), onSuccess: (r) => {
    // EF-51: a created or changed parent record keeps its pair of doors in step (made, closed, reopened)
    for (const [k, rec] of Object.entries(r.records)) {
      const ent = plan.find(s => s.key === k)?.entity;
      if (ent && Object.values(DOOR_PARENTS).some(d => d.entity === ent)) void syncDoorsAfterWrite(ent, rec.id, rec.fields);
    }
  } });

  // A typed field the plan prefills from the picked record (`user:from_pick`),
  // still the person's to change: filled once, only while empty (PV-12)
  const prefillFrom = (pickKey: string, rec: JourneyRecord) => {
    void pickKey; void rec;
  };

  // Opened with `?<field>=<value>` for a field this flow asks — a dashboard
  // link that pre-picks the event, a form that hands the question on (J-2):
  // a typed field takes the value while it is empty (a draft wins), a pick
  // loads the record, takes it into the pick and selects it WITH its name.
  // `initial` with a bare record id gets its name the same way.
  const [linkedParams] = useState(() => new URLSearchParams(window.location.hash.split('?')[1] ?? ''));
  useEffect(() => {
    let on = true;
    const coerce = (form: StepForm, key: string, raw: string): unknown => {
      const kind = form.rules[key]?.kind;
      if (kind === 'number') { const n = Number(raw); return Number.isFinite(n) ? n : raw; }
      if (kind === 'bool') return raw === 'true' || raw === '1' || raw === 'ja';
      return raw;
    };
    { const v = linkedParams.get('eltern_vorname'); if (v !== null && isEmptyValue(anmeldung_der_eltern.get('eltern_vorname'))) (anmeldung_der_eltern.set as (k: string, v: unknown) => void)('eltern_vorname', coerce(anmeldung_der_eltern, 'eltern_vorname', v)); }
    { const v = linkedParams.get('eltern_nachname'); if (v !== null && isEmptyValue(anmeldung_der_eltern.get('eltern_nachname'))) (anmeldung_der_eltern.set as (k: string, v: unknown) => void)('eltern_nachname', coerce(anmeldung_der_eltern, 'eltern_nachname', v)); }
    { const v = linkedParams.get('eltern_email'); if (v !== null && isEmptyValue(anmeldung_der_eltern.get('eltern_email'))) (anmeldung_der_eltern.set as (k: string, v: unknown) => void)('eltern_email', coerce(anmeldung_der_eltern, 'eltern_email', v)); }
    { const v = linkedParams.get('eltern_handy'); if (v !== null && isEmptyValue(anmeldung_der_eltern.get('eltern_handy'))) (anmeldung_der_eltern.set as (k: string, v: unknown) => void)('eltern_handy', coerce(anmeldung_der_eltern, 'eltern_handy', v)); }
    { const v = linkedParams.get('datenschutz'); if (v !== null && isEmptyValue(anmeldung_der_eltern.get('datenschutz'))) (anmeldung_der_eltern.set as (k: string, v: unknown) => void)('datenschutz', coerce(anmeldung_der_eltern, 'datenschutz', v)); }
    return () => { on = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per link
  }, []);

  /** Props for a single-record pick step: {...flow.picks.x.select} {...flow.pick('x')} */
  const pick = (field: FamilieNachmeldenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined; recordOf?(id: string): JourneyRecord | undefined }>)[field];
    return {
      selectedId: (typeof owner.get(field) === 'string' ? (owner.get(field) as string) : null) || null,
      // `field as never` collapsed the conditional SetArgs<E, never> to never and
      // no argument was assignable any more (tsc, live 23.09.2026); widen `set`
      // itself instead — the label stays a required third argument.
      onSelect: (id: string) => {
        (owner.set as (k: string, v: unknown, l?: string) => void)(field, id, search?.labelOf(id));
        const rec = search?.recordOf?.(id);
        if (rec) prefillFrom(field, rec);
      },
    };
  };
  /** Props for a multi-record pick step: {...flow.picks.x.select} {...flow.pickMany('x')} */
  const pickMany = (field: FamilieNachmeldenFieldKey) => {
    const owner = allForms.find(f => f.keys.includes(field)) ?? formList[0];
    const search = (picks as Record<string, { labelOf(id: string): string | undefined }>)[field];
    return owner.records(field, id => search?.labelOf(id));
  };
  /** Validate every field the wizard asks in step `n` — for StepNav.onNext. */
  const validateStep = (n: number): boolean =>
    formList.every(f => f.validate(f.keys.filter(k => steps[k] === n)))    // the list's step: a filled editor is taken as one more entry; at least one entry is needed
    && (steps['kind_vorname'] !== n || (hasValues(angemeldete_kinder) ? lists.angemeldete_kinder.add() : angemeldete_kinderEntries.length > 0 || angemeldete_kinder.validate()));
  const reset = () => { submit.reset(); formList.forEach(f => f.reset()); angemeldete_kinder.reset(); setAngemeldeteKinderEntries([]); };

  return {
    slug: 'familie-nachmelden' as const,
    draftKey: 'familie-nachmelden' as const,    entity: 'anmeldung_der_eltern' as const,
    form: anmeldung_der_eltern,
    forms, formList, picks, submit, steps, lists,    reviewStep: FAMILIENACHMELDEN_REVIEW_STEP,
    pick, pickMany, validateStep, reset,    // the door the hook reads through — for what it does not own: availability
    // (useOccupancy(flow.port, …)), a count (useRecordCount(flow.port, …)). A page
    // importing servicePort next to the hook fails gate 3 (fewo 05.10.2026: the
    // gate taught useOccupancy(servicePort, …) and forbade servicePort at once)
    // READ ONLY (list, count, get): the hook's submit plan is the one way this flow
    // writes — `flow.port.create` / `.update` do not exist, in the type or at runtime.
    port: flowReadPort,
  };
}

export type FamilieNachmeldenFlow = ReturnType<typeof useFamilieNachmeldenFlow>;
