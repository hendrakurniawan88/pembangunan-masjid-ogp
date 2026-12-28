import { logFailure, mailer } from '#lib/server/app.ts';
import { attempt, need } from '#lib/server/action.ts';
import { readImages } from '#lib/server/images.ts';
import { getDonationSettings, lastFour, saveDonationSettings, saveQris, type DonationSaved } from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { parseDonationSettings, parseVersion } from '#lib/validate.ts';

export async function load({ locals }) {
	const { sql } = requireAdmin(locals);
	const { donation, version } = await getDonationSettings(sql);
	return { donation, version, qrisPreview: donation.qrisMediaId ? `/admin/media/${donation.qrisMediaId}?ukuran=besar` : null };
}

const verifiedBox = (form: FormData) => form.get('accountVerified') === 'on';

/** Rekening adalah sasaran penipuan: semua admin harus tahu bila berubah. */
async function describe({ before, after, bankChanges }: DonationSaved, emails: string[], by: string): Promise<string> {
	const notes = ['Pengaturan donasi disimpan.'];
	if (!after.accountVerified && (after.accountNumber || after.qrisMediaId))
		notes.push('Nomor rekening dan QRIS belum tampil di halaman warga. Cocokkan nomor yang tersimpan dengan buku rekening, centang verifikasi, lalu simpan sekali lagi.');
	if (bankChanges.length) {
		const sent = await mailer
			?.sendBankChanged(emails, by, bankChanges, lastFour(before.accountNumber), lastFour(after.accountNumber))
			.then(() => true)
			.catch((e) => {
				logFailure('Pemberitahuan rekening gagal dikirim', e);
				return false;
			});
		notes.push(
			sent
				? 'Semua admin sudah diberi tahu lewat email bahwa rekening berubah.'
				: 'Email pemberitahuan ke admin lain tidak terkirim. Beri tahu mereka sendiri bahwa rekening berubah.'
		);
	}
	return notes.join(' ');
}

export const actions = {
	simpan: async ({ request, locals }) => {
		const { sql, email, emails } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () =>
			describe(await saveDonationSettings(sql, email, parseVersion(form), need(parseDonationSettings(form))), emails, email)
		);
	},
	qris: async ({ request, locals }) => {
		const { sql, email, emails } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			const [image] = await readImages(form, 'qris', 'qris');
			return describe(await saveQris(sql, email, parseVersion(form), image, verifiedBox(form)), emails, email);
		});
	},
	hapusQris: async ({ request, locals }) => {
		const { sql, email, emails } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => describe(await saveQris(sql, email, parseVersion(form), null, verifiedBox(form)), emails, email));
	}
};
