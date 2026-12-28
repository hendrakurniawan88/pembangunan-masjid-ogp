import { error, redirect } from '@sveltejs/kit';
import { hariIni } from '#lib/format.ts';
import { attempt, need } from '#lib/server/action.ts';
import { donorOptions, getDonation, restoreDonation, saveDonation, voidDonation } from '#lib/server/money.ts';
import { getDonationSettings, packageOptions } from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import type { Donation } from '#lib/types.ts';
import { clean, isUuid, parseDonation, parseVersion, parseVoid } from '#lib/validate.ts';

const NEW = 'baru';
const DONE = '/admin/donasi?tersimpan=1';

const blank = (): Donation => ({
	id: crypto.randomUUID(), receivedOn: hariIni(), amount: 0, channel: 'transfer', donorId: null, donorName: '', hideName: false,
	packageId: null, packageName: '', reference: '', note: '', voidedAt: null, voidReason: '', version: 0, updatedBy: '', updatedAt: ''
});

const target = (id: string) => (isUuid(id) ? id : error(404, 'Donasi tidak ditemukan.'));

export async function load({ params, locals }) {
	const { sql } = requireAdmin(locals);
	const isNew = params.id === NEW;
	const donation = isNew ? blank() : await getDonation(sql, target(params.id));
	if (!donation) error(404, 'Donasi tidak ditemukan.');
	const [donors, packages, settings] = await Promise.all([
		donorOptions(sql),
		packageOptions(sql, donation.packageId),
		getDonationSettings(sql)
	]);
	return { isNew, donation, donors, packages, openingAsOf: settings.donation.opening.asOf, today: hariIni() };
}

export const actions = {
	simpan: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			const input = need(parseDonation(form));
			if (params.id === NEW) {
				const id = clean(form.get('id'));
				if (!isUuid(id)) error(400, 'Formulir tidak lengkap. Muat ulang halaman, lalu isi kembali.');
				await saveDonation(sql, email, id, null, input);
			} else await saveDonation(sql, email, target(params.id), parseVersion(form), input);
			redirect(303, DONE);
		});
	},
	batalkan: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			await voidDonation(sql, email, target(params.id), parseVersion(form), need(parseVoid(form)));
			redirect(303, DONE);
		});
	},
	pulihkan: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			await restoreDonation(sql, email, target(params.id), parseVersion(form));
			redirect(303, DONE);
		});
	}
};
