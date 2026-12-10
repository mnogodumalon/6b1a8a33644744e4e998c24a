/**
 * Startpass nachtragen — 3-Schritt-Wizard.
 * Steps: 1) Kind ohne Startpass-Foto auswählen → 2) Foto des Startpasses hochladen → 3) Prüfen & speichern.
 * Reads: angemeldete_kinder (nur ohne Startpass). Writes: angemeldete_kinder (startpass, Update).
 * Composes: IntentWizardShell, EntitySelectStep, Bound, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { EntitySelectStep } from '@/components/blocks/EntitySelectStep';
import { Bound } from '@/components/blocks/Bound';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { fieldText, fieldLookup, isEmptyValue } from '@/lib/journey';
import { useStartpassNachreichenFlow } from '@/lib/journey/flows/StartpassNachreichen';
import { tx } from '@/i18n';

export default function StartpassNachreichenPage() {
  const [step, setStep] = useState(1);
  const flow = useStartpassNachreichenFlow({
    steps: { angemeldete_kinder: 1, startpass: 2 },
    where: {
      angemeldete_kinder: r => isEmptyValue(r.fields.startpass),
    },
    items: {
      angemeldete_kinder: r => ({
        id: r.id,
        title: `${fieldText(r, 'kind_vorname')} ${fieldText(r, 'kind_nachname')}`.trim(),
        subtitle: fieldLookup(r, 'strecke')?.label ?? '',
      }),
    },
  });

  return (
    <IntentWizardShell
      title={tx('Startpass nachtragen')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Das Foto des Startpasses für ein Kind nachreichen.'),
        needs: [tx('Name des Kindes'), tx('Foto des Startpasses')],
      }}
    >
      <WizardStep label={tx('Kind')} description={tx('Für welches Kind fehlt noch das Foto des Startpasses?')}>
        <EntitySelectStep
          {...flow.picks.angemeldete_kinder.select}
          {...flow.pick('angemeldete_kinder')}
          searchPlaceholder={tx('Vor- oder Nachname …')}
          emptyText={tx('Alle angemeldeten Kinder haben schon ein Startpass-Foto.')}
        />
      </WizardStep>
      <WizardStep
        label={tx('Startpass')}
        description={tx('Lade ein gut lesbares Foto des Startpasses hoch.')}
        needs={['angemeldete_kinder']}
      >
        <div className="space-y-4">
          <Bound form={flow.forms.angemeldete_kinder} name="startpass" />
          <StepNav
            onBack={() => setStep(1)}
            onNext={() => flow.validateStep(2)}
            nextStepLabel={tx('Prüfen')}
          />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Das Foto wird beim Kind gespeichert und ist sofort in der Anmeldung sichtbar.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Weiteres Kind nachtragen'), onClick: () => { flow.reset(); setStep(1); } },
            { label: tx('Familie nachmelden'), href: '#/intents/familie-nachmelden' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
