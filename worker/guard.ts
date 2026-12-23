/**
 * A worker that has seen private things may only open addresses that it was given: by the user, by a search, or by a page or
 * document it read. An address it made up itself could carry what it read to somebody else, because a hidden line in
 * an invitation or a shared note can tell it to. So this is decided by code, not by asking the model to be careful.
 */
const FOUND = /https?:\/\/[^\s<>"'|`\\]+/gi;
const BARE = /(?<![\w@.-])(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d+)?(?:\/[^\s<>"'|`\\]*)?/gi;

/** The same page, however it is written: without scheme, "www.", a last slash or the part after "#". */
export function sameness(url: string): { page: string; host: string; bare: string } | undefined {
  try {
    const u = new URL(url);
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return;
    const host = u.host.toLowerCase().replace(/^www\./, '');
    const bare = host + u.pathname.replace(/\/+$/, '');
    return { page: bare + u.search, host, bare };
  } catch {}
}
/** An address in running text often ends with a bracket or a full stop that is not part of it. */
const ends = (s: string) => {
  const out = [s];
  while (/[.,;:!?)\]}*_]$/.test(s)) out.push((s = s.slice(0, -1)));
  return out;
};

export class Known {
  private pages = new Set<string>();
  private hosts = new Set<string>();
  /** What the user wrote. A name such as shop.com/item counts there too. */
  told(text: string) {
    for (const m of text.match(BARE) ?? []) this.add('https://' + m);
    this.read(text);
  }
  /** What came back from a search, a page or an app. "by" is what the worker itself put in: that proves nothing. */
  read(text: string, by = '') {
    for (const m of text.match(FOUND) ?? []) if (!by.includes(m)) this.add(m);
  }
  private add(found: string) {
    for (const s of ends(found)) {
      const a = sameness(s);
      if (!a) continue;
      this.pages.add(a.page);
      this.pages.add(a.bare);
      this.hosts.add(a.host);
    }
  }
  /** A known page, or the home page of a site it knows. */
  has(url: string) {
    const a = sameness(url);
    return !!a && (this.pages.has(a.page) || (a.page === a.host && this.hosts.has(a.host)));
  }
}
export const STRANGE = 'ERROR this address was not opened, because it is not in the request, the search results or anything you read. Use an address exactly as you found it, or search first.';
