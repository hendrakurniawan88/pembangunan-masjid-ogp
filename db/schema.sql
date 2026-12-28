-- Aman dijalankan berulang kali. Uang selalu bigint rupiah; tanggal transaksi selalu date (WIB).
-- Setelah dipakai di Production: "create table if not exists" tidak mengubah tabel yang sudah ada.
-- Untuk kolom baru, ubah create table di bawah DAN tambahkan "alter table ... add column if not exists ..." di akhir berkas.
create table if not exists settings (
	key text primary key check (key in ('konten', 'donasi')),
	data jsonb not null,
	version integer not null default 1,
	updated_at timestamptz not null default now(),
	updated_by text not null default 'awal'
);

create table if not exists donors (
	id uuid primary key,
	name text not null,
	public_name text not null default '',
	consent_public boolean not null default false,
	consent_note text not null default '',
	phone text not null default '',
	email text not null default '',
	address text not null default '',
	note text not null default '',
	version integer not null default 1,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	updated_by text not null
);

create table if not exists packages (
	id integer generated always as identity primary key,
	position integer not null,
	name text not null,
	price bigint not null check (price > 0),
	unit text not null default '',
	description text not null default '',
	active boolean not null default true,
	version integer not null default 1,
	updated_at timestamptz not null default now(),
	updated_by text not null default 'awal'
);

create table if not exists budget_groups (
	id integer generated always as identity primary key,
	position integer not null,
	code text not null,
	title text not null,
	note text not null default '',
	version integer not null default 1,
	updated_at timestamptz not null default now(),
	updated_by text not null default 'awal'
);
create table if not exists budget_items (
	id integer generated always as identity primary key,
	group_id integer not null references budget_groups on delete cascade,
	position integer not null,
	code text not null default '',
	label text not null,
	amount bigint not null check (amount > 0)
);
create index if not exists budget_items_group_idx on budget_items (group_id, position);

create table if not exists phases (
	id integer generated always as identity primary key,
	position integer not null,
	title text not null,
	month_start integer not null check (month_start > 0),
	month_end integer not null,
	items jsonb not null default '[]',
	goal text not null default '',
	status text not null default 'rencana',
	progress integer not null default 0,
	started_on date,
	finished_on date,
	note text not null default '',
	version integer not null default 1,
	updated_at timestamptz not null default now(),
	updated_by text not null default 'awal',
	check (month_end >= month_start),
	-- coalesce: tanpa ini, tanggal kosong membuat hasil pemeriksaan null dan dianggap lolos.
	check (coalesce(case status
		when 'rencana' then progress = 0 and started_on is null and finished_on is null
		when 'berjalan' then progress between 0 and 99 and started_on is not null and finished_on is null
		when 'selesai' then progress = 100 and finished_on >= started_on
	end, false))
);

-- Donasi dan pengeluaran tidak pernah dihapus, hanya dibatalkan dengan alasan.
create table if not exists donations (
	id uuid primary key,
	received_on date not null,
	amount bigint not null check (amount > 0),
	channel text not null check (channel in ('transfer', 'qris', 'kitabisa', 'tunai', 'lainnya')),
	donor_id uuid references donors on delete set null,
	hide_name boolean not null default false,
	package_id integer references packages,
	reference text not null default '',
	note text not null default '',
	voided_at timestamptz,
	void_reason text not null default '',
	version integer not null default 1,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	updated_by text not null,
	check ((voided_at is null) = (void_reason = ''))
);
create index if not exists donations_date_idx on donations (received_on desc, created_at desc);
create index if not exists donations_donor_idx on donations (donor_id);
create index if not exists donations_package_idx on donations (package_id);

create table if not exists expenses (
	id uuid primary key,
	spent_on date not null,
	amount bigint not null check (amount > 0),
	description text not null,
	budget_group_id integer references budget_groups,
	vendor text not null default '',
	reference text not null default '',
	note text not null default '',
	voided_at timestamptz,
	void_reason text not null default '',
	version integer not null default 1,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	updated_by text not null,
	check ((voided_at is null) = (void_reason = ''))
);
create index if not exists expenses_date_idx on expenses (spent_on desc, created_at desc);
create index if not exists expenses_group_idx on expenses (budget_group_id);

-- Hasil olahan sharp (WebP tanpa EXIF), bukan berkas asli dari pengunggah.
create table if not exists media (
	id uuid primary key,
	large bytea not null,
	small bytea not null,
	width integer not null,
	height integer not null,
	created_at timestamptz not null default now()
);

create table if not exists updates (
	id uuid primary key,
	slug text not null unique,
	title text not null,
	body text not null,
	date date not null,
	phase_id integer references phases,
	published boolean not null default false,
	version integer not null default 1,
	created_at timestamptz not null default now(),
	updated_at timestamptz not null default now(),
	updated_by text not null
);
create index if not exists updates_public_idx on updates (date desc, created_at desc) where published;
create table if not exists update_photos (
	media_id uuid primary key references media on delete cascade,
	update_id uuid not null references updates on delete cascade,
	position integer not null,
	alt text not null default ''
);
create index if not exists update_photos_update_idx on update_photos (update_id, position);

-- Kode masuk. Email orang yang bukan admin tidak disimpan, hanya sidik HMAC-nya untuk pembatasan.
create table if not exists login_codes (
	id uuid primary key,
	email text,
	email_hash text not null,
	ip_hash text not null,
	code_hash text not null,
	attempts integer not null default 0,
	used boolean not null default false,
	created_at timestamptz not null default now(),
	expires_at timestamptz not null
);
create index if not exists login_codes_email_idx on login_codes (email_hash, created_at);
create index if not exists login_codes_ip_idx on login_codes (ip_hash, created_at);

create table if not exists sessions (
	token_hash text primary key,
	email text not null,
	created_at timestamptz not null default now(),
	expires_at timestamptz not null
);

create table if not exists history (
	id bigint generated always as identity primary key,
	at timestamptz not null default now(),
	email text not null,
	action text not null,
	label text not null,
	before jsonb,
	after jsonb
);
