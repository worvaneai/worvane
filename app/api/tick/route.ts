import { handleSchedule } from '@vercel/schedules';
import { tick } from '@/lib/agents/tasks';

export const maxDuration = 800;

/** Called every minute by Vercel's scheduler. It has no public address. */
export const POST = handleSchedule(async () => {
  console.log('TICK', JSON.stringify(await tick()));
});
