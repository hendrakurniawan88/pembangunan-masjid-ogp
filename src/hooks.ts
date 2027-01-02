import type { Reroute } from '@sveltejs/kit/hooks';
import { ruteBahasa } from '#lib/bahasa.ts';

/** /ar/laporan memakai rute /laporan yang sama; bahasanya dibaca dari alamat. */
export const reroute: Reroute = ({ url }) => ruteBahasa(url.pathname);
