import { searchServer } from '@/lib/search';

// A prerendered Orama index, read by the search dialog in the browser.
export const revalidate = false;

export const { staticGET: GET } = searchServer;
