import { loadSite, publicCache } from '#lib/server/app.ts';

export async function load({ setHeaders }) {
	const { site, fresh } = await loadSite();
	setHeaders(publicCache(fresh));
	return { site };
}
