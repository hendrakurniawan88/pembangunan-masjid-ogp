import { error, redirect } from '@sveltejs/kit';
import { hariIni } from '#lib/format.ts';
import { attempt, need } from '#lib/server/action.ts';
import { readImages } from '#lib/server/images.ts';
import {
	addPhotos, blankUpdate, createUpdate, deletePhoto, deleteUpdate, getUpdate, listPhases, saveAlt, saveUpdate
} from '#lib/server/project.ts';
import { requireAdmin } from '#lib/server/session.ts';
import { clean, isUuid, parseAlt, parseUpdate, parseVersion } from '#lib/validate.ts';

const NEW = 'baru';

const target = (id: string) => (isUuid(id) ? id : error(404, 'Kabar tidak ditemukan.'));
const photo = (form: FormData) => {
	const id = clean(form.get('mediaId'));
	return isUuid(id) ? id : error(400, 'Foto tidak dikenali. Muat ulang halaman.');
};

export async function load({ params, locals }) {
	const { sql } = requireAdmin(locals);
	const isNew = params.id === NEW;
	const [update, phases] = await Promise.all([isNew ? blankUpdate() : getUpdate(sql, target(params.id)), listPhases(sql)]);
	if (!update) error(404, 'Kabar tidak ditemukan. Mungkin sudah dihapus admin lain.');
	return { isNew, update, phases: phases.map(({ id, title }) => ({ id, title })), today: hariIni() };
}

export const actions = {
	simpan: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			const input = need(parseUpdate(form));
			if (params.id === NEW) redirect(303, `/admin/kabar/${await createUpdate(sql, email, input)}?tersimpan=1`);
			await saveUpdate(sql, email, target(params.id), parseVersion(form), input);
			return input.published
				? 'Kabar disimpan dan tampil di halaman warga dalam sekitar 1 menit.'
				: 'Kabar disimpan sebagai draf. Warga belum bisa melihatnya.';
		});
	},
	foto: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			const id = target(params.id);
			const alt = need(parseAlt(form));
			const images = await readImages(form, 'foto', 'foto');
			await addPhotos(sql, email, id, images, alt);
			return `${images.length} foto ditambahkan.`;
		});
	},
	ubahFoto: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			await saveAlt(sql, email, target(params.id), photo(form), need(parseAlt(form)));
			return 'Keterangan foto disimpan.';
		});
	},
	hapusFoto: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			await deletePhoto(sql, email, target(params.id), photo(form));
			return 'Foto dihapus. Salinan sementara di jaringan bisa bertahan paling lama 1 jam.';
		});
	},
	hapus: async ({ request, params, locals }) => {
		const { sql, email } = requireAdmin(locals);
		const form = await request.formData();
		return attempt(async () => {
			await deleteUpdate(sql, email, target(params.id), parseVersion(form));
			redirect(303, '/admin/kabar?tersimpan=1');
		});
	}
};
