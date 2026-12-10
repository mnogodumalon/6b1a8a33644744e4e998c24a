// Generated from the plan — the page „familienlauf-anmeldung“: its workings are the hook, its look the block list.
import { DesignedPage, type BlockDrawers } from '@/components/public/DesignedPage';
import { DesignedEntry } from '@/components/public/DesignedEntry';
import { PAGE_BLOCKS } from '@/config/designs';
import { useFamilienlaufAnmeldungPage } from '@/lib/journey/pages/FamilienlaufAnmeldung';

// the drawers of the block types this page has — nothing else is loaded with it
const DRAW = { entry: DesignedEntry } as unknown as BlockDrawers;

export default function FamilienlaufAnmeldung() {
  return <DesignedPage slug="familienlauf-anmeldung" blocks={PAGE_BLOCKS['familienlauf-anmeldung']} page={useFamilienlaufAnmeldungPage()} draw={DRAW} />;
}
