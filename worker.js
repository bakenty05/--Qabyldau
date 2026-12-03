export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname.startsWith("/api/")) {
      const backend = new URL(url.pathname + url.search, env.BACKEND_URL);
      return fetch(new Request(backend, request), { redirect: "manual" });
    }

    return env.ASSETS.fetch(request);
  },
};