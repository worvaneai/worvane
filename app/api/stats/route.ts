import { route } from '@/lib/core/http';
import { stats } from '@/lib/agents/stats';

/** The numbers of the Stats page, for people and programs that want to keep their own count. */
export const GET = route(stats);
