import nodemailer from 'nodemailer';
import { CODE_MINUTES } from './auth.ts';

export interface MailConfig {
	host: string;
	port: number;
	user: string;
	pass: string;
}

export function createMailer({ host, port, user, pass }: MailConfig) {
	const local = host === '127.0.0.1' || host === 'localhost';
	const transport = nodemailer.createTransport({
		host,
		port,
		secure: port === 465,
		requireTLS: !local,
		auth: { user, pass },
		connectionTimeout: 10_000,
		socketTimeout: 15_000
	});
	const from = { name: 'Admin Pembangunan Masjid MAAR 3', address: user };

	return {
		sendCode: async (to: string, code: string) => {
			await transport.sendMail({
				from,
				to,
				subject: `Kode masuk admin: ${code}`,
				text: `Kode masuk halaman admin Pembangunan Masjid MAAR 3:\n\n${code}\n\nBerlaku ${CODE_MINUTES} menit dan hanya di browser yang memintanya.\nJangan berikan kode ini kepada siapa pun, termasuk panitia lain.\nBila Anda tidak meminta kode, abaikan email ini.`
			});
		},
		/** Nomor lengkap tidak pernah dikirim; cukup empat angka terakhir. */
		sendBankChanged: async (to: string[], by: string, changes: string[], before: string, after: string) => {
			await transport.sendMail({
				from,
				to,
				subject: 'Rekening donasi pembangunan masjid baru saja diubah',
				text: `Data rekening donasi diubah oleh ${by}.\n\nYang berubah: ${changes.join(', ')}\nNomor rekening sebelumnya: ${before}\nNomor rekening sekarang: ${after}\n\nBila perubahan ini tidak dikenal, segera masuk ke halaman admin, kembalikan datanya, dan hubungi admin lain.`
			});
		}
	};
}
