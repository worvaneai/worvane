import { OWN_MICROS, REPEAT, WORKERS } from '@/lib/agents/workers';

export const EVERY = { 120: 'every 2 hours', 360: 'every 6 hours', 1440: 'every day' };
export const QUICK = { 5: 'every 5 minutes', 10: 'every 10 minutes', 60: 'every hour', 1440: 'every day' };
export const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
export const APP = { gmail: ['Gmail', 'gmail'], calendar: ['Calendar', 'googlecalendar'], sheets: ['Sheets', 'googlesheets'], notion: ['Notion', 'notion'], github: ['GitHub', 'github'] };
export const usd = (m) => (m < 0 ? '-' : '') + '$' + (Math.abs(m) / 1e6).toFixed(2);
export const clock = (d) => new Date(d).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit', hour12: false });
export const day = (d) => {
  const x = new Date(d), n = new Date(), k = (y) => y.toDateString();
  if (k(x) === k(n)) return 'Today';
  if (k(x) === k(new Date(n.getTime() - 864e5))) return 'Yesterday';
  if (k(x) === k(new Date(n.getTime() + 864e5))) return 'Tomorrow';
  return x.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};
export const when = (d) => `${day(d)}, ${clock(d)}`;
export const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };
/** The same inside a sentence. */
export const soon = (d) => when(d).replace(/^(Today|Tomorrow)/, (w) => w.toLowerCase());
export const zone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
export const nth = (n) => n + (n > 10 && n < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th');
export const spoken = (s) => ({ day: 'every day', weekday: 'every weekday', week: `every ${DAYS[s.day]}`, month: `on the ${nth(s.day)} of every month` })[s.every] + ' at ' + s.at;
/** Any worker by its id, also one the user made, or made and deleted. */
export const TEAM_KIND = { name: 'The team', micros: 0, files: true, hint: 'Launch my coffee brand in Austin: a site, two pictures and the words', examples: ['Launch my coffee brand: find out who else is there, write the words, make the pictures and put up a site'], apps: [] };
const pub = (d, id) => { const o = String(id).startsWith('pub:') && d.offers?.find((x) => 'pub:' + x.slug === id); return o && { name: o.name, micros: OWN_MICROS, files: o.uses.includes('files'), hint: `What should ${o.name} do for you?`, examples: [], apps: [] }; };
export const workerOf = (d, id) => WORKERS[id] ?? (pub(d, id) || undefined) ?? (id === 'team' ? TEAM_KIND : undefined) ?? { name: d.workers.find((w) => 'my:' + w.id === id)?.name ?? 'Your worker', micros: OWN_MICROS, files: d.workers.find((w) => 'my:' + w.id === id)?.uses.includes('files'), hint: 'Describe a task', examples: [], apps: [] };

export function When({ v, set }) {
  return <span style={{ display: 'inline-flex', flexWrap: 'wrap', gap: 8 }}>
    <select className="sel" aria-label="How often" value={v.every} onChange={(e) => set({ ...v, every: e.target.value, day: e.target.value === 'week' ? 1 : e.target.value === 'month' ? 1 : undefined })}>{Object.entries(REPEAT).filter(([k]) => v.once || k !== 'once').map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
    {v.every === 'week' && <select className="sel" aria-label="Day" value={v.day} onChange={(e) => set({ ...v, day: Number(e.target.value) })}>{[1, 2, 3, 4, 5, 6, 0].map((i) => <option key={i} value={i}>{DAYS[i]}</option>)}</select>}
    {v.every === 'month' && <select className="sel" aria-label="Day" value={v.day} onChange={(e) => set({ ...v, day: Number(e.target.value) })}>{Array.from({ length: 28 }, (_, i) => <option key={i} value={i + 1}>{nth(i + 1)}</option>)}</select>}
    {v.every !== 'once' && <input className="sel" type="time" aria-label="Time" required value={v.at} onChange={(e) => set({ ...v, at: e.target.value })} />}
  </span>;
}
export const Every = ({ w, set }) => <select className="sel" aria-label="How often" value={w.every} onChange={(e) => set(Number(e.target.value))}>{Object.entries(!w.kind || w.kind === 'page' ? EVERY : QUICK).filter(([k]) => w.kind !== 'wallet' || k > 5).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>;
