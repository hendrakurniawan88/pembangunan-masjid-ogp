import { loadSite, publicCache } from '#lib/server/app.ts';
import { kartuBeranda, tautanKartu } from '#lib/server/kartu.ts';

export async function load({ setHeaders }) {
	const { site, fresh } = await loadSite();
	setHeaders(publicCache(fresh));
	return { site, card: tautanKartu('/bagikan/beranda.jpg', kartuBeranda(site.content)) };
}
