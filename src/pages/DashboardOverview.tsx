import { useMemo, useState } from 'react';
import { differenceInYears, format, parseISO } from 'date-fns';
import { IconAlertCircle, IconCheck, IconPlus, IconSearch, IconUserPlus, IconUsers, IconFileUpload } from '@tabler/icons-react';
import type { DashboardData } from '@/hooks/useDashboardData';
import { useEntityCrud } from '@/components/EntityCrud';
import { flowActionFor, countOf } from '@/config/plan';
import type { EnrichedAngemeldeteKinder } from '@/types/enriched';
import { LOOKUP_OPTIONS } from '@/types/app';
import { lookupKey, formatDate } from '@/lib/formatters';
import { useClock, gruss, namen, undoToast } from '@/lib/polish';
import { tx, appLabel } from '@/i18n';
import { DashboardGrid } from '@/components/DashboardGrid';
import { StatStrip, StatStripItem } from '@/components/StatCard';
import { WorkList } from '@/components/WorkList';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { FamilienlaufAnmeldungQr } from '@/components/widgets/JoinQr';

type Filter = 'all' | 'ohne' | 'heute';

export default function DashboardOverview({ data }: { data: DashboardData }) {
  const { anmeldungDerEltern, angemeldeteKinder, anmeldungDerElternMap } = data;
  const clock = useClock();
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');

  // Next workflow step of a child: upload the missing Startpass (owned by a flow).
  const crud = useEntityCrud(data, {
    footer: (top) => {
      if (top.type !== 'angemeldeteKinder' || top.record.fields.startpass) return undefined;
      const go = flowActionFor('angemeldete_kinder', 'startpass', top.record.record_id);
      return go ? { label: tx('Startpass nachtragen'), onClick: go } : undefined;
    },
  });
  const kinder: EnrichedAngemeldeteKinder[] = crud.enriched.angemeldeteKinder;

  const today = format(clock, 'yyyy-MM-dd');
  const elternName = (k: EnrichedAngemeldeteKinder) => {
    const e = anmeldungDerElternMap.get(String(k.fields.anmeldung ?? '').match(/([a-f0-9]{24})$/i)?.[1] ?? '');
    return e ? [e.fields.eltern_vorname, e.fields.eltern_nachname].filter(Boolean).join(' ') : k.anmeldungName;
  };
  const kindName = (k: EnrichedAngemeldeteKinder) => [k.fields.kind_vorname, k.fields.kind_nachname].filter(Boolean).join(' ') || '—';
  const isNachmeldung = (k: EnrichedAngemeldeteKinder) => format(parseISO(k.createdat), 'yyyy-MM-dd') === today;

  const ohne = useMemo(() => kinder.filter(k => !k.fields.startpass), [kinder]);
  const heute = useMemo(() => kinder.filter(k => k.createdat && isNachmeldung(k)), [kinder, today]);

  const q = query.trim().toLowerCase();
  const visible = kinder.filter(k => {
    if (filter === 'ohne' && k.fields.startpass) return false;
    if (filter === 'heute' && !(k.createdat && isNachmeldung(k))) return false;
    if (!q) return true;
    return `${kindName(k)} ${elternName(k)}`.toLowerCase().includes(q);
  });

  const strecken = LOOKUP_OPTIONS['angemeldete_kinder']?.strecke ?? [];
  const groups = [
    ...strecken.map(o => ({ key: o.key, label: o.label })),
    { key: '', label: tx('Ohne Strecke') },
  ].map(g => ({
    ...g,
    rows: visible
      .filter(k => (lookupKey(k.fields.strecke) ?? '') === g.key)
      .sort((a, b) => Number(!!a.fields.startpass) - Number(!!b.fields.startpass)
        || (a.fields.kind_nachname ?? '').localeCompare(b.fields.kind_nachname ?? '')),
  })).filter(g => g.key !== '' || g.rows.length > 0);

  const ageOf = (k: EnrichedAngemeldeteKinder) => {
    if (!k.fields.geburtsdatum) return null;
    try { return differenceInYears(clock, parseISO(k.fields.geburtsdatum)); } catch { return null; }
  };

  const openKind = (id: string) => {
    const r = angemeldeteKinder.find(x => x.record_id === id);
    if (r) crud.angemeldeteKinder.openDetail(r);
  };

  const missingAction = (k: EnrichedAngemeldeteKinder) => {
    const go = flowActionFor('angemeldete_kinder', 'startpass', k.record_id);
    return go ? { label: tx('Nachtragen'), onClick: () => { go(); undoToast(tx`Startpass für ${kindName(k)} wird nachgetragen`); } } : undefined;
  };

  const strong = ohne.length > 0 ? namen(ohne.map(k => k.fields.kind_vorname ?? '')) : '';
  const context = kinder.length === 0
    ? tx('Noch keine Anmeldungen — teile den Link zur Online-Anmeldung mit den Eltern.')
    : ohne.length === 1
      ? tx`${strong} fehlt noch der Startpass.`
      : ohne.length > 1
        ? tx`${strong} fehlen noch die Startpässe.`
        : heute.length > 0
          ? tx`Alle Startpässe sind da — zuletzt nachgemeldet: ${namen(heute.map(k => k.fields.kind_vorname ?? ''))}.`
          : tx('Alle Startpässe sind da — die Startliste ist vollständig.');

  const nachmelden = (
    <Button asChild>
      <a href="#/intents/familie-nachmelden"><IconUserPlus size={16} className="shrink-0" /> {tx('Familie nachmelden')}</a>
    </Button>
  );

  const header = (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-2xl font-semibold tracking-tight">{gruss(clock)}</h1>
        <p className="text-sm text-muted-foreground">{context}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {crud.angemeldeteKinder.canWrite && (
          <Button variant="outline" onClick={() => crud.angemeldeteKinder.openCreate({})}>
            <IconPlus size={16} className="shrink-0" /> {tx('Kind hinzufügen')}
          </Button>
        )}
        {nachmelden}
      </div>
    </div>
  );

  if (kinder.length === 0) {
    return (
      <div className="space-y-6">
        {header}
        <div className="rounded-[27px] bg-card shadow-lg p-8 flex flex-col items-center text-center gap-4 overflow-hidden">
          <IconUsers size={48} className="text-muted-foreground" />
          <p className="text-sm text-muted-foreground max-w-md">{tx('Sobald sich Familien anmelden, erscheint hier die Startliste je Strecke. Teile den Link oder den QR-Code mit den Eltern.')}</p>
          <FamilienlaufAnmeldungQr size={180} />
        </div>
        {crud.surfaces}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {header}
      <DashboardGrid
        variant="wide"
        kpis={
          <StatStrip>
            <StatStripItem
              title={tx('Kinder angemeldet')} value={kinder.length}
              icon={<IconUsers size={18} className="text-muted-foreground" />}
              onClick={() => setFilter('all')} active={filter === 'all'}
            />
            <StatStripItem title={appLabel('anmeldung_der_eltern')} value={anmeldungDerEltern.length} />
            <StatStripItem
              title={tx('Ohne Startpass')} value={ohne.length}
              icon={<IconAlertCircle size={18} className="text-muted-foreground" />}
              tone={ohne.length > 0 ? 'warning' : 'success'}
              onClick={() => setFilter(f => (f === 'ohne' ? 'all' : 'ohne'))} active={filter === 'ohne'}
            />
            <StatStripItem
              title={tx('Heute nachgemeldet')} value={heute.length}
              icon={<IconUserPlus size={18} className="text-muted-foreground" />}
              onClick={() => setFilter(f => (f === 'heute' ? 'all' : 'heute'))} active={filter === 'heute'}
            />
          </StatStrip>
        }
        primary={
          <div className="space-y-4">
            <div className="relative max-w-sm">
              <IconSearch size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
              <Input
                className="pl-9" value={query} onChange={e => setQuery(e.target.value)}
                placeholder={tx('Kind oder Elternteil suchen')}
              />
            </div>
            <div className="grid gap-4 md:grid-cols-3">
              {groups.map(g => {
                const missing = g.rows.filter(k => !k.fields.startpass).length;
                return (
                  <section key={g.key || 'none'} className="rounded-[27px] bg-card shadow-lg overflow-hidden min-w-0">
                    <header className="flex items-center justify-between gap-2 px-5 py-4 border-b border-border">
                      <h2 className="font-semibold truncate">{g.label}</h2>
                      <span className="text-sm text-muted-foreground shrink-0">
                        {countOf('angemeldete_kinder', g.rows.length, appLabel('angemeldete_kinder'))}
                      </span>
                    </header>
                    {missing > 0 && (
                      <p className="px-5 pt-3 text-xs font-medium text-amber-600">{tx`${missing} ohne Startpass — zuerst gelistet`}</p>
                    )}
                    <ul className="divide-y divide-border">
                      {g.rows.length === 0 && (
                        <li className="px-5 py-6 text-sm text-muted-foreground">{tx('Keine Kinder in dieser Auswahl.')}</li>
                      )}
                      {g.rows.map(k => {
                        const age = ageOf(k);
                        const act = !k.fields.startpass ? missingAction(k) : undefined;
                        return (
                          <li key={k.record_id}>
                            <div
                              role="button" tabIndex={0}
                              onClick={() => openKind(k.record_id)}
                              onKeyDown={e => { if (e.key === 'Enter') openKind(k.record_id); }}
                              className="flex items-center gap-3 px-5 py-3 cursor-pointer hover:bg-muted/50"
                            >
                              <div className="min-w-0 flex-1">
                                <div className="font-medium truncate">{kindName(k)}</div>
                                <div className="text-xs text-muted-foreground truncate">
                                  {age !== null && <>{tx`${age} Jahre`} · </>}
                                  {elternName(k) || '—'}
                                  {k.fields.geburtsdatum ? <> · {formatDate(k.fields.geburtsdatum)}</> : null}
                                </div>
                                {k.fields.startpass
                                  ? <span className="text-xs font-medium text-emerald-600 inline-flex items-center gap-1"><IconCheck size={12} />{tx('Startpass liegt vor')}</span>
                                  : <span className="text-xs font-medium text-amber-600">{tx('Startpass fehlt')}</span>}
                              </div>
                              {act && (
                                <span
                                  role="button" tabIndex={0}
                                  onClick={e => { e.stopPropagation(); act.onClick(); }}
                                  onKeyDown={e => { if (e.key === 'Enter') { e.stopPropagation(); act.onClick(); } }}
                                  className="shrink-0 inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary px-3 py-1.5 text-xs font-medium"
                                >
                                  <IconFileUpload size={14} />{act.label}
                                </span>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  </section>
                );
              })}
            </div>
          </div>
        }
        aside={
          <>
            <WorkList
              title={tx('Startpass fehlt')}
              items={ohne.map(k => ({
                id: k.record_id,
                title: kindName(k),
                secondLine: <><span className="font-medium text-amber-600">{k.fields.strecke?.label ?? tx('Ohne Strecke')}</span><span className="text-muted-foreground"> · {elternName(k)}</span></>,
                action: missingAction(k),
              }))}
              onItemClick={openKind}
              max={6}
              empty={{ text: tx('Alle Startpässe liegen vor.') }}
            />
            <WorkList
              title={tx('Heute nachgemeldet')}
              items={heute.map(k => ({
                id: k.record_id,
                title: kindName(k),
                secondLine: <span className="text-muted-foreground">{k.fields.strecke?.label ?? '—'} · {elternName(k)}</span>,
              }))}
              onItemClick={openKind}
              max={6}
              empty={{ text: tx('Noch keine Nachmeldung heute.'), action: { label: tx('Familie nachmelden'), onClick: () => { window.location.hash = '/intents/familie-nachmelden'; } } }}
            />
          </>
        }
      />
      {crud.surfaces}
    </div>
  );
}
