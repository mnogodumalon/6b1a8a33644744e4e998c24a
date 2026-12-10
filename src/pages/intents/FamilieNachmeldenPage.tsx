/**
 * Familie nachmelden — 3-Schritt-Wizard für den Lauftag im Vereinsheim.
 * Steps: 1) Elterndaten erfassen → 2) Kinder erfassen (Strecke, Startpass-Foto, Einwilligung) → 3) Prüfen & anlegen.
 * Reads: —. Writes: anmeldung_der_eltern, angemeldete_kinder (eine Anmeldung pro Kind, verknüpft mit den Eltern).
 * Composes: IntentWizardShell, Bound, ListEntries, StepNav, SummaryStep, SuccessStep.
 */
import { useState } from 'react';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { Bound } from '@/components/blocks/Bound';
import { ListEntries } from '@/components/blocks/ListEntries';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessStep } from '@/components/blocks/SuccessStep';
import { useFamilieNachmeldenFlow } from '@/lib/journey/flows/FamilieNachmelden';
import { tx } from '@/i18n';

export default function FamilieNachmeldenPage() {
  const [step, setStep] = useState(1);
  const flow = useFamilieNachmeldenFlow({
    steps: {
      eltern_vorname: 1, eltern_nachname: 1, eltern_email: 1, eltern_handy: 1, datenschutz: 1,
      kind_vorname: 2, kind_nachname: 2, geburtsdatum: 2, strecke: 2, startpass: 2, einwilligung_kind_email: 2,
    },
  });

  return (
    <IntentWizardShell
      title={tx('Familie nachmelden')}
      currentStep={step}
      onStepChange={setStep}
      forms={flow.formList}
      draftKey={flow.draftKey}
      intro={{
        description: tx('Eltern und mehrere Kinder am Lauftag in einem Zug anmelden.'),
        needs: [tx('Name, E-Mail und Handynummer der Eltern'), tx('Name, Geburtsdatum und Strecke jedes Kindes')],
      }}
    >
      <WizardStep label={tx('Eltern')} description={tx('Wer meldet die Familie an?')}>
        <div className="space-y-4">
          <Bound form={flow.forms.anmeldung_der_eltern} name="eltern_vorname" />
          <Bound form={flow.forms.anmeldung_der_eltern} name="eltern_nachname" />
          <Bound form={flow.forms.anmeldung_der_eltern} name="eltern_email" />
          <Bound form={flow.forms.anmeldung_der_eltern} name="eltern_handy" />
          <Bound form={flow.forms.anmeldung_der_eltern} name="datenschutz" />
          <StepNav onNext={() => flow.validateStep(1)} nextStepLabel={tx('Kinder')} />
        </div>
      </WizardStep>
      <WizardStep label={tx('Kinder')} description={tx('Jedes Kind einzeln erfassen und hinzufügen — ein bis fünf Kinder.')}>
        <div className="space-y-4">
          <ListEntries list={flow.lists.angemeldete_kinder} addLabel={tx('Kind hinzufügen')}>
            <Bound form={flow.forms.angemeldete_kinder} name="kind_vorname" />
            <Bound form={flow.forms.angemeldete_kinder} name="kind_nachname" />
            <Bound form={flow.forms.angemeldete_kinder} name="geburtsdatum" />
            <Bound form={flow.forms.angemeldete_kinder} name="strecke" />
            <Bound form={flow.forms.angemeldete_kinder} name="startpass" hint={tx('Optional — kann auch später nachgereicht werden.')} />
            <Bound form={flow.forms.angemeldete_kinder} name="einwilligung_kind_email" />
          </ListEntries>
          <StepNav onBack={() => setStep(1)} onNext={() => flow.validateStep(2)} nextStepLabel={tx('Prüfen')} />
        </div>
      </WizardStep>
      <WizardStep label={tx('Prüfen')}>
        {!flow.submit.done && (
          <SummaryStep
            forms={flow.formList}
            submit={flow.submit}
            whatHappensNext={tx('Die Eltern und jedes Kind werden angemeldet.')}
          />
        )}
      </WizardStep>
      {flow.submit.result && (
        <SuccessStep
          result={flow.submit.result}
          forms={flow.formList}
          submit={flow.submit}
          next={[
            { label: tx('Startpass nachtragen'), href: '#/intents/startpass-nachreichen' },
            { label: tx('Zum Dashboard'), href: '#/' },
          ]}
        />
      )}
    </IntentWizardShell>
  );
}
