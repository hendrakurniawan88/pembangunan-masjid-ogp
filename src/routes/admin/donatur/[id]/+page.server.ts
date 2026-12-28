import { error, redirect } from '@sveltejs/kit';
import { attempt, need } from '#lib/server/action.ts';
import { deleteDonor, getDonor, saveDonor } from '#lib/server/money.ts';
import { requireAdmin } from '#lib/server/session.ts';
import type { Donation, Donor } from '#lib/types.ts';
import { isUuid, parseDonor, parseVersion } from '#lib/validate.ts';

const NEW = 'baru';
const DONE = '/admin/donatur?tersimpan=1';

const blank: Donor = {
	id: '', name: '', publicName: '', consentPublic: false, consentNote: '', phone: '', email: '', address: '', note: '',
	version: 0, donationCount: 0, donationTotal: 0
};

const target = (id: string) => (isUuid(id) ? id : error(404, 'Donatur tidak ditemukan.'));

export async function load({ params, locals }) {
	const { sql } = requireAdmin(locals);
	if (params.id === NEW) return { isNew: true, donor: blank, donations: [] as Donation[] };
	const found = await getDonor(sql, target(params.id));
	if (!found) error(404, 'Donatur tidak ditemukan. Mungkin sudah dihapus admin lain.');
	return { isNew: false, ...found };
}

export const actions = {
	simpan: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			const input = need(parseDonor(form));
			if (params.id === NEW) await saveDonor(sql, email, crypto.randomUUID(), null, input);
			else await saveDonor(sql, email, target(params.id), parseVersion(form), input);
			redirect(303, DONE);
		});
	},
	hapus: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			await deleteDonor(sql, email, target(params.id), parseVersion(form));
			redirect(303, DONE);
		});
	}
};
