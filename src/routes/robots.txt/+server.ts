export const GET = ({ url }) =>
	new Response(`User-agent: *\nDisallow: /admin\n\nSitemap: ${url.origin}/sitemap.xml\n`, {
		headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'public, max-age=3600' }
	});
