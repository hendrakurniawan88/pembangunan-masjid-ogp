import { muatKamus, pisahBahasa } from '#lib/bahasa.ts';

export const load = async ({ url }) => ({ kamus: await muatKamus(pisahBahasa(url.pathname).bahasa) });
