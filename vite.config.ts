import adapter from '@sveltejs/adapter-vercel';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		sveltekit({
			adapter: adapter({ runtime: 'nodejs24.x', regions: ['sin1'] }),
			csp: {
				mode: 'hash',
				directives: {
					'default-src': ['self'],
					'script-src': ['self'],
					'style-src': ['self', 'unsafe-inline'],
					'img-src': ['self', 'data:', 'blob:'],
					'font-src': ['self', 'data:'],
					'connect-src': ['self'],
					'object-src': ['none'],
					'base-uri': ['self'],
					'form-action': ['self'],
					'frame-ancestors': ['none']
				}
			}
		})
	],
	test: {
		include: ['tests/**/*.test.ts'],
		coverage: {
			include: ['src/lib/**/*.ts'],
			// Perekat ke variabel lingkungan dan SMTP; tipe tanpa kode.
			exclude: ['src/lib/server/app.ts', 'src/lib/server/mail.ts', 'src/lib/types.ts'],
			thresholds: { lines: 80, functions: 80, branches: 80, statements: 80 }
		}
	}
});
