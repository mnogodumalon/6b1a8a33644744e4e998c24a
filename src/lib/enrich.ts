import type { EnrichedAngemeldeteKinder } from '@/types/enriched';
import type { AngemeldeteKinder, AnmeldungDerEltern } from '@/types/app';
import { extractRecordId } from '@/services/livingAppsService';
import { displayPart } from '@/lib/journey/rules';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function resolveDisplay(url: unknown, map: Map<string, any>, ...fields: string[]): string {
  if (!url) return '';
  const id = extractRecordId(url);
  if (!id) return '';
  const r = map.get(id);
  if (!r) return '';
  return fields.map(f => displayPart(r.fields[f])).filter(Boolean).join(' ').trim();
}

interface AngemeldeteKinderMaps {
  anmeldungDerElternMap: Map<string, AnmeldungDerEltern>;
}

export function enrichAngemeldeteKinder(
  angemeldeteKinder: AngemeldeteKinder[],
  maps: AngemeldeteKinderMaps
): EnrichedAngemeldeteKinder[] {
  return angemeldeteKinder.map(r => ({
    ...r,
    anmeldungName: resolveDisplay(r.fields.anmeldung, maps.anmeldungDerElternMap, 'eltern_vorname'),
  }));
}
