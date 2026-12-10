import type { AngemeldeteKinder, AnmeldungDerEltern } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { MediaThumbnail } from '@/components/widgets/MediaViewer';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf } from '@/lib/journey/rules';

export interface AngemeldeteKinderDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: AngemeldeteKinder;
  /** N:1-Ziel „AnmeldungDerEltern": volle Liste (Hook-Array) — der Block löst Name + Schlüsselfelder selbst auf. */
  anmeldungDerElternList: AnmeldungDerEltern[];
  /** Klick auf die AnmeldungDerEltern-Relation → overlay.push auf dessen Detail. */
  onOpenAnmeldungDerEltern?: (record: AnmeldungDerEltern) => void;
}

export function AngemeldeteKinderDetails({
  record,
  anmeldungDerElternList,
  onOpenAnmeldungDerEltern,
}: AngemeldeteKinderDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  const anmeldungTarget = anmeldungDerElternList.find(r => r.record_id === extractRecordId(record.fields.anmeldung));
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('angemeldete_kinder', 'kind_vorname')} value={record.fields.kind_vorname} format="text" />
        <RecordField label={fieldLabel('angemeldete_kinder', 'kind_nachname')} value={record.fields.kind_nachname} format="text" />
        <RecordField label={fieldLabel('angemeldete_kinder', 'geburtsdatum')} value={record.fields.geburtsdatum} format="date" />
        <RecordField label={fieldLabel('angemeldete_kinder', 'strecke')} value={record.fields.strecke} format="pill" />
        <RecordField label={fieldLabel('angemeldete_kinder', 'startpass')} className="md:col-span-2">
          {record.fields.startpass ? (
            <MediaThumbnail src={record.fields.startpass as string} fit="contain" className="max-h-64 w-full rounded-lg" />
          ) : '—'}
        </RecordField>
        <RecordField label={fieldLabel('angemeldete_kinder', 'einwilligung_kind_email')} value={record.fields.einwilligung_kind_email} format="bool" />
        <RecordField label={fieldLabel('angemeldete_kinder', 'kind_email')} value={record.fields.kind_email} format="email" />
      </RecordSection>

      {/* N:1 — verknüpfte Records: IMMER klickbar, nie eine Text-Sackgasse. */}
      <RecordSection title={t('relations')} cols={1}>
        <RecordRelation
          label={fieldLabel('angemeldete_kinder', 'anmeldung')}
          name={anmeldungTarget ? (displayNameOf('anmeldung_der_eltern', anmeldungTarget.fields as Record<string, unknown>) || '—') : '—'}
          meta={[anmeldungTarget?.fields.eltern_email, anmeldungTarget?.fields.eltern_handy].filter(Boolean).join(' · ') || undefined}
          onClick={anmeldungTarget && onOpenAnmeldungDerEltern ? () => onOpenAnmeldungDerEltern!(anmeldungTarget!) : undefined}
        />
      </RecordSection>

      <RecordAttachments appId={APP_IDS.ANGEMELDETE_KINDER} recordId={record.record_id} readOnly={!perms.canWrite('angemeldete_kinder')} />
    </>
  );
}
