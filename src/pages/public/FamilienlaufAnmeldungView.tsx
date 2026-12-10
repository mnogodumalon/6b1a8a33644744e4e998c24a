import { Fragment, useEffect, useRef, type ReactNode } from 'react';
import { IconArrowLeft, IconLoader2 } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { tx } from '@/i18n';
import { useFamilienlaufAnmeldungPage } from '@/lib/journey/pages/FamilienlaufAnmeldung';
import type { StepForm } from '@/lib/journey/useStepForm';
import { Bound } from '@/components/blocks/Bound';
import { IntentWizardShell, WizardStep } from '@/components/blocks/IntentWizardShell';
import { StepNav } from '@/components/blocks/StepNav';
import { SummaryStep } from '@/components/blocks/SummaryStep';
import { SuccessCard } from '@/components/blocks/SuccessStep';
import { ListEntries } from '@/components/blocks/ListEntries';
import { PublicShell } from '@/components/PublicShell';
import { CustomSlot } from '@/components/public/CustomSlot';

export default function FamilienlaufAnmeldungView() {
  const page = useFamilienlaufAnmeldungPage();
  const e = page.entry;
  const thanksRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (page.state === 'sent') thanksRef.current?.focus?.();
  }, [page.state]);

  if (page.state === 'loading') return <PublicShell loading />;
  if (page.state === 'unavailable') {
    return (
      <PublicShell>
        <div className="flex flex-col items-start gap-3" role="alert">
          <p className="text-sm">{tx('Die Seite konnte gerade nicht geladen werden.')}</p>
          <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Erneut versuchen')}</Button>
        </div>
      </PublicShell>
    );
  }
  if (page.state === 'missing-link') {
    return (
      <PublicShell>
        <p className="text-sm" role="alert" data-public-link-invalid="">
          {tx('Dieser Link ist unvollständig. Bitte öffne den Link, den du bekommen hast.')}
        </p>
      </PublicShell>
    );
  }

  const fieldGrid = (keys: string[], of: StepForm = e.form): ReactNode => (keys.length > 0 ? (
    <div className="grid gap-3 sm:grid-cols-2" data-entry-fields="">
      {keys.map(k => {
        if (of === e.form && !e.fields.includes(k)) return null;
        const fb = of === e.form ? e.fieldBlock(k) : null;
        const kind = of.rules[k]?.kind;
        const wide = kind === 'textarea' || kind === 'lookup' || kind === 'bool' || kind === 'file';
        const placeholder = of === e.form ? {
          eltern_vorname: tx('Vorname des Elternteils'),
          eltern_nachname: tx('Nachname des Elternteils'),
          eltern_email: tx('name@beispiel.de'),
          eltern_handy: tx('z. B. 0171 1234567'),
        }[k] : undefined;
        const drawn = <Bound key={k} form={of} name={k} placeholder={placeholder} className={wide ? 'sm:col-span-2' : undefined} rows={4} />;
        return fb ? <div key={k} className="sm:col-span-2"><CustomSlot slot={`familienlauf-anmeldung/${fb.id}`} contract={fb} fallback={drawn} /></div> : drawn;
      })}
    </div>
  ) : null);

  const childrenEditor = (keys: string[]): ReactNode => (e.children
    ? <ListEntries list={e.children}>{fieldGrid(keys, e.children.form)}</ListEntries> : null);
  const alsoEditor = (keys: string[]): ReactNode => (e.also
    ? <ListEntries list={e.also}>{fieldGrid(keys, e.also.form)}</ListEntries> : null);

  const sendState = e.submit.error ? (
    <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive">{e.submit.error.message}</p>
  ) : e.blocked ? (
    <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" data-entry-blocked="">{e.blocked}</p>
  ) : null;
  const childNote = e.childError ? <p role="alert" className="text-sm text-destructive" data-entry-child-error>{e.childError}</p> : null;
  const partialState = e.partial.length > 0 ? (
    <p role="status" className="rounded-xl bg-muted px-3 py-2 text-sm" data-entry-partial="">
      {tx('Schon gespeichert: {parts}. „Senden“ schickt nur den Rest — nichts doppelt.').replace('{parts}', e.partial.join(', '))}
    </p>
  ) : null;

  let body: ReactNode;
  if (page.state === 'empty') {
    body = (
      <div className="flex flex-col items-start gap-3" data-entry-state="empty">
        <p className="text-sm text-muted-foreground">{tx('Gerade ist hier nichts zu beantworten. Schau später noch einmal vorbei.')}</p>
        <Button type="button" variant="outline" className="min-h-11" onClick={page.retry}>{tx('Neu laden')}</Button>
      </div>
    );
  } else if (page.state === 'sent') {
    body = (
      <SuccessCard focusRef={thanksRef} tabIndex={-1} className="outline-none" role="status"
        heading={tx('Danke, ihr seid angemeldet!')}
        rows={e.sent.map(row => ({ key: row.key, label: row.label, value: row.value }))} rowsProps={{ 'data-entry-sent': '' }}
        actions={(
          <Button type="button" variant="outline" className="min-h-11" onClick={e.another} data-journey-again="">
            {tx('Weitere Familie anmelden')}
          </Button>
        )} />
    );
  } else if (e.wizard) {
    const W = e.wizard;
    body = (
      <div className="flex flex-col gap-6">
        <p className="text-base font-medium" data-entry-question>{tx('Wer meldet die Familie an?')}</p>
        <IntentWizardShell currentStep={W.step} onStepChange={W.go} forms={[e.form]} draftKey={W.draftKey} back={false} surface="plain">
          {W.steps.map((keys, i) => {
            const n = i + 1;
            const kind = W.kinds[i];
            const last = n === W.steps.length && !W.review;
            const title = page.stepTitles[i] || (kind === 'children' ? e.children?.label ?? '' : kind === 'also' ? e.also?.label ?? '' : kind === 'parent' ? e.parent?.label ?? '' : '');
            const nextTitle = n === W.steps.length ? tx('Prüfen') : page.stepTitles[i + 1] || undefined;
            return (
              <WizardStep key={`step-${n}`} label={title}>
                <form
                  onSubmit={ev => {
                    if (last) { void e.send(ev); return; }
                    ev.preventDefault();
                    ev.currentTarget.querySelector<HTMLButtonElement>('[data-journey-next]')?.click();
                  }}
                  noValidate
                  className="flex flex-col gap-4"
                  data-entry-state="form"
                  data-entry-step={n}
                >
                  {kind === 'parent' && e.parent ? fieldGrid(keys, e.parent.form)
                    : kind === 'children' && e.children ? <>{childrenEditor(keys)}{childNote}</>
                    : kind === 'also' && e.also ? alsoEditor(keys)
                    : fieldGrid(keys)}
                  {last ? (
                    <>
                      {partialState}
                      {sendState}
                      <div className="mt-2 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
                        <Button type="button" variant="ghost" className="min-h-11 gap-1.5" onClick={() => W.go(n - 1)} data-journey-back="">
                          <IconArrowLeft size={16} aria-hidden="true" />{tx('Zurück')}
                        </Button>
                        <Button type="submit" disabled={e.submit.submitting} className="min-h-11 w-full sm:w-auto" data-journey-confirm="">
                          {e.submit.submitting ? <IconLoader2 size={16} stroke={1.5} className="mr-2 animate-spin" aria-hidden="true" /> : null}
                          {e.submit.submitting ? tx('Wird gesendet …') : tx('Familie anmelden')}
                        </Button>
                      </div>
                    </>
                  ) : (
                    <StepNav onNext={W.check} nextStepLabel={nextTitle} />
                  )}
                </form>
              </WizardStep>
            );
          })}
          {W.review ? (
            <WizardStep key="review" label={tx('Prüfen')}>
              <div className="flex flex-col gap-4">
                <SummaryStep
                  forms={e.parent ? [e.parent.form, e.form] : [e.form]}
                  submit={e.submit}
                  confirmLabel={tx('Familie anmelden')}
                  variants={[{ id: 'send', label: tx('Familie anmelden'), confirm: () => e.send() }]}
                  items={[
                    ...(e.children ? e.children.entries.map(en => ({ ...en.line, key: en.id, step: W.kinds.indexOf('children') + 1 })) : []),
                    ...(e.also ? e.also.entries.map(en => ({ ...en.line, key: en.id, step: W.kinds.indexOf('also') + 1 })) : []),
                  ]}
                />
                {partialState}
                {e.blocked ? (
                  <p role="alert" className="rounded-xl bg-destructive/10 px-3 py-2 text-sm text-destructive" data-entry-blocked="">{e.blocked}</p>
                ) : null}
              </div>
            </WizardStep>
          ) : null}
        </IntentWizardShell>
      </div>
    );
  } else {
    body = null;
  }

  return (
    <PublicShell title={page.heading} description={tx('Meldet euch und eure Kinder in einem Formular an, ein bis fünf Kinder pro Familie.')}
      eyebrow={tx('Familienlauf – wir freuen uns auf euch')}>
      <Fragment>{body}</Fragment>
    </PublicShell>
  );
}
