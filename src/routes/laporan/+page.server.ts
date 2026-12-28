import { loadReport, publicCache } from '#lib/server/app.ts';
import { kartuLaporan, tautanKartu } from '#lib/server/kartu.ts';
import type { LedgerKind } from '#lib/server/public.ts';
import { pageParam } from '#lib/validate.ts';

export async function load({ url, setHeaders }) {
	const asked = url.searchParams.get('jenis');
	const jenis: LedgerKind = asked === 'masuk' || asked === 'keluar' ? asked : '';
	const { fresh, ...report } = await loadReport(jenis, pageParam(url));
	setHeaders(publicCache(fresh));
	return { ...report, jenis, card: tautanKartu('/bagikan/laporan.jpg', kartuLaporan(report.funds)) };
}
