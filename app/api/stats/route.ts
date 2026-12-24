import { route } from '@/lib/http';
import { stats } from '@/lib/stats';

/** The numbers of the Stats page, for people and programs that want to keep their own count. */
export const GET = route(stats);
