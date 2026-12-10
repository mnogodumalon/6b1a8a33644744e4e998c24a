import type { AnmeldungDerEltern, AngemeldeteKinder } from '@/types/app';
import { APP_IDS } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import {
  RecordSection, RecordField, RecordRelation, RecordAttachments,
} from '@/components/widgets/RecordView';
import { t, appLabel, fieldLabel } from '@/i18n';
import { SatelliteSection } from '@/components/SatelliteSection';
import { usePermissions } from '@/lib/permissions';
import { displayNameOf, displayPart } from '@/lib/journey/rules';

export interface AnmeldungDerElternDetailsProps {
  /** Der Record — enriched oder roh; alle Felder werden hier gerendert. */
  record: AnmeldungDerEltern;
  /** 1:N „Angemeldete Kinder" (anmeldung): VOLLE Liste — der Block filtert auf diesen Record. */
  angemeldeteKinderList: AngemeldeteKinder[];
  /** Zeilen-Klick → overlay.push auf das AngemeldeteKinder-Detail (nie der Edit-Dialog). */
  onOpenAngemeldeteKinder: (record: AngemeldeteKinder) => void;
  /** Kontextuelles „+": öffnet den AngemeldeteKinder-Dialog mit diesem Record vorgesetzt. */
  onAddAngemeldeteKinder?: () => void;
}

export function AnmeldungDerElternDetails({
  record,
  angemeldeteKinderList,
  onOpenAngemeldeteKinder,
  onAddAngemeldeteKinder,
}: AnmeldungDerElternDetailsProps) {
  // attachments are a write to this record — read-only without the platform right
  const perms = usePermissions();
  return (
    <>
      <RecordSection title={t('details')} cols={2}>
        <RecordField label={fieldLabel('anmeldung_der_eltern', 'eltern_vorname')} value={record.fields.eltern_vorname} format="text" />
        <RecordField label={fieldLabel('anmeldung_der_eltern', 'eltern_nachname')} value={record.fields.eltern_nachname} format="text" />
        <RecordField label={fieldLabel('anmeldung_der_eltern', 'eltern_email')} value={record.fields.eltern_email} format="email" />
        <RecordField label={fieldLabel('anmeldung_der_eltern', 'eltern_handy')} value={record.fields.eltern_handy} format="text" />
        <RecordField label={fieldLabel('anmeldung_der_eltern', 'datenschutz')} value={record.fields.datenschutz} format="bool" />
      </RecordSection>

      <SatelliteSection
        title={appLabel('angemeldete_kinder')}
        items={angemeldeteKinderList.filter(r => extractRecordId(r.fields.anmeldung) === record.record_id)}
        map={r => ({ name: displayNameOf('angemeldete_kinder', r.fields as Record<string, unknown>) || appLabel('angemeldete_kinder'), meta: displayPart(r.fields.geburtsdatum) })}
        onOpen={onOpenAngemeldeteKinder}
        onAdd={onAddAngemeldeteKinder}
        getKey={r => r.record_id}
      />

      <RecordAttachments appId={APP_IDS.ANMELDUNG_DER_ELTERN} recordId={record.record_id} readOnly={!perms.canWrite('anmeldung_der_eltern')} />
    </>
  );
}
