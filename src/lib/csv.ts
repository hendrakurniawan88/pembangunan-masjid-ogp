/** Isian yang diawali tanda ini dijalankan sebagai rumus oleh Excel dan Google Sheets; kutip tunggal mematikannya. */
const FORMULA = /^[=+\-@\t\r]/;

const cell = (value: string | number) => {
	const text = typeof value === 'string' && FORMULA.test(value) ? `'${value}` : String(value);
	return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};

/** CSV dengan BOM, supaya Excel membaca huruf non-ASCII dengan benar. */
export const toCsv = (rows: (string | number)[][]) => `\uFEFF${rows.map((r) => `${r.map(cell).join(',')}\r\n`).join('')}`;
