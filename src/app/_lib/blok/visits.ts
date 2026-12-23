// Vercel Web Analytics counts only Bela blok's visits (the user, 24.12.: "I want to see bela blok visits"): every other
// page's visit is dropped before it leaves the phone. A partija's, a serija's or a shared result's id and the query
// don't go along, so all of them count as one page (/blok/r/abc → /blok/r).

export function blokVisitUrl(url: string): string | null {
  const {origin, pathname} = new URL(url);
  if (!/^\/blok(\/|$)/.test(pathname)) return null;
  return origin + pathname.replace(/^(\/blok\/(?:r|u|partija|serija))\/[^/]+/, "$1").replace(/\/$/, "");
}

export function onlyBlokVisits<E extends {url: string}>(event: E): E | null {
  const url = blokVisitUrl(event.url);
  return url == null ? null : {...event, url};
}
