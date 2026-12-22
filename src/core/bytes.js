// Embedded files are data: links. Unpack them directly rather than fetching, because a hosted page may not allow fetch.
export async function bytes(url) {
  if (!url.startsWith('data:')) return (await fetch(url)).arrayBuffer();
  const i = url.indexOf(','), head = url.slice(0, i), body = url.slice(i + 1); if (!/;base64/.test(head)) return new TextEncoder().encode(decodeURIComponent(body)).buffer;
  const s = atob(body), a = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k); return a.buffer;
}
// Let the browser paint and take input between two pieces of heavy work.
export const breathe = () => new Promise((r) => setTimeout(r, 0));
export const json = async (url) => JSON.parse(new TextDecoder().decode(await bytes(url)));
