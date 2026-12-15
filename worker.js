// Game disajikan di games.kanino.dev/recursio: buang awalan /recursio lalu ambil aset statis.
const BASE = '/recursio';

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === BASE) {
      url.pathname = BASE + '/';
      return Response.redirect(url.toString(), 301);
    }
    if (!url.pathname.startsWith(BASE + '/')) return new Response('Not found', { status: 404 });
    url.pathname = url.pathname.slice(BASE.length);
    const res = await env.ASSETS.fetch(new Request(url, request));
    // Redirect dari aset (mis. /characters.html ke /characters) harus tetap di bawah /recursio.
    const loc = res.headers.get('Location');
    if (!loc) return res;
    const target = new URL(loc, url);
    if (target.origin !== url.origin) return res;
    target.pathname = BASE + target.pathname;
    const out = new Response(res.body, res);
    out.headers.set('Location', target.pathname + target.search);
    return out;
  },
};
