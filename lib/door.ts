import { user } from './auth';
import { freeLeft } from './free';

/** What every public page wants to know about the visitor. */
export async function visitor() {
  const u = await user();
  return { signedIn: !!u, free: !u && (await freeLeft()) > 0 };
}
