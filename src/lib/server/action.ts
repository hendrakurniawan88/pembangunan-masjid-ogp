import { fail, type ActionFailure } from '@sveltejs/kit';
import type { ActionResult } from '../types.ts';
import type { Result } from '../validate.ts';
import { Refusal } from './db.ts';

/** Isi formulir yang sudah diperiksa; bila ada yang salah, tindakan berhenti dan admin melihat pesannya. */
export function need<T>(parsed: Result<T>): T {
	if (parsed.ok) return parsed.value;
	throw new Refusal(400, 'Belum tersimpan. Periksa isian yang ditandai merah.', parsed.errors);
}

/** Menjalankan satu tindakan admin. `run` mengembalikan pesan berhasil, atau redirect. */
export async function attempt<T extends object = {}>(
	run: () => Promise<string>,
	extra: T = {} as T
): Promise<(ActionResult & T) | ActionFailure<ActionResult & T>> {
	try {
		return { ...extra, saved: true, message: await run(), errors: {} };
	} catch (e) {
		if (e instanceof Refusal) return fail(e.status, { ...extra, saved: false, message: e.message, errors: e.errors });
		throw e;
	}
}

/** Id baris pada halaman yang memuat banyak kartu; '' = kartu tambah baru. */
export const rowId = (form: FormData): number | '' => {
	const v = form.get('id');
	return typeof v === 'string' && /^\d{1,9}$/.test(v) ? Number(v) : '';
};

/** Id yang wajib ada; 0 tidak pernah dipakai, sehingga berakhir sebagai "data sudah tidak ada". */
export const existingId = (id: number | '') => id || 0;
