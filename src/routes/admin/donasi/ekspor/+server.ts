import { toCsv } from '#lib/csv.ts';
import { channelLabel, hariIni } from '#lib/format.ts';
import { exportDonations } from '#lib/server/money.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { filterParams } from '#lib/validate.ts';

/** Tanpa kontak dan tanpa catatan bebas, karena catatan bisa memuat nomor telepon. */
export async function GET({ locals, url }) {
	const { sql } = requireAdmin(locals);
	const rows = await exportDonations(sql, filterParams(url));
	const csv = toCsv([
		['Tanggal', 'Jumlah (Rp)', 'Cara', 'Donatur', 'Nama disembunyikan', 'Paket', 'Referensi', 'Status', 'Alasan batal', 'ID'],
		...rows.map((d) => [
			d.receivedOn, d.amount, channelLabel[d.channel], d.donorName || 'Hamba Allah', d.hideName ? 'ya' : 'tidak', d.packageName,
			d.reference, d.voidedAt ? 'batal' : 'tercatat', d.voidReason, d.id
		])
	]);
	return new Response(csv, {
		headers: {
			'content-type': 'text/csv; charset=utf-8',
			'content-disposition': `attachment; filename="donasi-${hariIni()}.csv"`,
			'cache-control': 'no-store'
		}
	});
}
