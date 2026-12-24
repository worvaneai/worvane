import { emailReady, googleReady, isOwner, user } from './auth';
import { freeLeft } from './free';
import { overview, siteNotice } from '../agents/tasks';

/** What every public page wants to know about the visitor. */
export async function visitor() {
  const u = await user();
  return { signedIn: !!u, free: !u && (await freeLeft()) > 0 };
}

/** What the dashboard shows. Somebody without an account sees every page of it, only empty: running something is what needs one. */
export async function dashboard() {
  const u = await user();
  if (u) return { user: { name: u.name, first: u.first_worker, tz: u.tz, owner: await isOwner(u.id), guest: false }, free: false, ...(await overview(u.id)) };
  const [notice, free] = await Promise.all([siteNotice(), freeLeft()]);
  return { user: { name: '', first: null, tz: 'UTC', owner: false, guest: true }, free: free > 0, other: emailReady() || googleReady(), who: '', ways: 0, apps: [], mail: false, notice, balance: 0, tasks: [], watches: [], plans: [], approvals: [], files: [], workers: [], offers: [], coin: null, canBurn: false, ledger: [], memory: [], week: [], bill: [] };
}
