'use client';
import { Ic, P } from './bits';
import { host } from './words';

const STEP = { part: ['', ''], write_file: ['Writing', 'Wrote'], edit_file: ['Changing', 'Changed'], read_site: ['Reading', 'Read'], remove_file: ['Removing', 'Removed'], look: ['Trying it on a computer and a phone', 'Tried it on a computer and a phone'], order: ['Planning the shot', 'Planned the shot'], draw: ['Making', 'Made'], film: ['Filming, which can take a few minutes:', 'Filmed'], search: ['Searching for', 'Searched for'], token: ['Reading the token', 'Read the token'], wallet: ['Reading the wallet', 'Read the wallet'], transaction: ['Reading the transaction', 'Read the transaction'], open: ['Opening', 'Read'], find: ['Looking for', 'Looked for'], links: ['Looking through links for', 'Looked through links for'], read_file: ['Reading', 'Read'], save_document: ['Writing', 'Wrote'], mail_search: ['Searching your mail for', 'Searched your mail for'], mail_read: ['Reading an email', 'Read an email'], mail_file: ['Filing emails:', 'Filed emails:'], mail_draft: ['Drafting', 'Drafted'], mail_send: ['Preparing', 'Prepared'], calendar_list: ['Reading your calendar', 'Read your calendar'], calendar_add: ['Preparing', 'Prepared'], sheet_read: ['Reading your sheet', 'Read your sheet'], sheet_write: ['Preparing rows', 'Prepared rows'], notion_search: ['Searching Notion for', 'Searched Notion for'], notion_read: ['Reading a Notion page', 'Read a Notion page'], notion_page: ['Preparing', 'Prepared'], github_list: ['Reading GitHub', 'Read GitHub'], github_read: ['Reading a file on GitHub', 'Read a file on GitHub'], github_issue: ['Preparing', 'Prepared'], github_pr: ['Preparing', 'Prepared'], hand_over: ['Needs you:', 'You helped:'] };
const FAILED = { token: 'Could not read', wallet: 'Could not read', transaction: 'Could not read', part: 'Not done:', write_file: 'Could not write', edit_file: 'Tried to change', order: 'Could not plan', draw: 'Could not make', film: 'Could not film', open: 'Could not open', python: 'Tried', read_file: 'Could not read', save_document: 'Could not save', hand_over: 'Went on without you:' };
/** What a worker does right now, or did, in words. */
export function stepText(s, now) {
  const text = s.do === 'open' ? host(s.text) : s.do === 'find' && /[\\|()^*+?[\]]/.test(s.text) ? 'details on the page' : s.text;
  if (s.state === 'failed' && s.do === 'look') return 'Could not try it out';
  if (s.state === 'failed') return `${FAILED[s.do] ?? 'Got nothing from'} ${text || 'this step'}`;
  return s.do === 'part' ? text : s.do === 'python' ? text || 'Working in Python' : `${(STEP[s.do] ?? ['Using ' + s.do, 'Used ' + s.do])[now ? 0 : 1]} ${text}`;
}
export const PICTURE = /\.(png|jpe?g|webp)$/i;
const size = (n) => (n > 999_999 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1000)) + ' KB');
export const FileRow = ({ f }) => <a className="b" href={'/api/files/' + f.id} download style={{ display: 'flex', alignItems: 'center', gap: 13, background: 'var(--pan)', borderRadius: 4, padding: '12px 16px', textDecoration: 'none' }}><span style={{ color: 'var(--sf)', display: 'flex' }}><Ic d={P.file} size={20} /></span><span style={{ flex: 1, minWidth: 0, lineHeight: 1.35 }}><span className="cut" style={{ display: 'block' }}>{f.name}</span><span className="mu sm">{size(f.size)}</span></span><Ic d={P.down} /></a>;

