import { error, redirect } from '@sveltejs/kit';
import { hariIni } from '#lib/format.ts';
import { attempt, need } from '#lib/server/action.ts';
import { getExpense, restoreExpense, saveExpense, voidExpense } from '#lib/server/money.ts';
import { budgetOptions } from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import type { Expense } from '#lib/types.ts';
import { clean, isUuid, parseExpense, parseVersion, parseVoid } from '#lib/validate.ts';

const NEW = 'baru';
const DONE = '/admin/pengeluaran?tersimpan=1';

const blank = (): Expense => ({
	id: crypto.randomUUID(), spentOn: hariIni(), amount: 0, description: '', budgetGroupId: null, budgetGroupTitle: '', vendor: '',
	reference: '', note: '', voidedAt: null, voidReason: '', version: 0, updatedBy: '', updatedAt: ''
});

const target = (id: string) => (isUuid(id) ? id : error(404, 'Pengeluaran tidak ditemukan.'));

export async function load({ params, locals }) {
	const { sql } = requireAdmin(locals);
	const isNew = params.id === NEW;
	const [expense, groups] = await Promise.all([isNew ? blank() : getExpense(sql, target(params.id)), budgetOptions(sql)]);
	if (!expense) error(404, 'Pengeluaran tidak ditemukan.');
	return { isNew, expense, groups, today: hariIni() };
}

export const actions = {
	simpan: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			const input = need(parseExpense(form));
			if (params.id === NEW) {
				const id = clean(form.get('id'));
				if (!isUuid(id)) error(400, 'Formulir tidak lengkap. Muat ulang halaman, lalu isi kembali.');
				await saveExpense(sql, email, id, null, input);
			} else await saveExpense(sql, email, target(params.id), parseVersion(form), input);
			redirect(303, DONE);
		});
	},
	batalkan: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			await voidExpense(sql, email, target(params.id), parseVersion(form), need(parseVoid(form)));
			redirect(303, DONE);
		});
	},
	pulihkan: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			await restoreExpense(sql, email, target(params.id), parseVersion(form));
			redirect(303, DONE);
		});
	}
};
