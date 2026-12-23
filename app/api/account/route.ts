import { mustUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { route } from '@/lib/http';

/** How this account signs in. */
export const GET = route(async () => ({ ways: await q('select kind, value from identities where user_id = $1 order by kind', [(await mustUser()).id]) }));
