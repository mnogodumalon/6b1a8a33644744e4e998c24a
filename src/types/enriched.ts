import type { AngemeldeteKinder } from './app';

export type EnrichedAngemeldeteKinder = AngemeldeteKinder & {
  anmeldungName: string;
};
