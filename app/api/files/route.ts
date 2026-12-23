import { mustUser } from '@/lib/auth';
import { q } from '@/lib/db';
import { fileName } from '@/lib/engine';
import { Say, limit, newId, route } from '@/lib/http';

const KINDS = /\.(csv|tsv|xlsx|xlsm|docx|pdf|txt|md|json|html?|xml|ya?ml|log)$/i;
/** One file as the raw body, with its name in ?name=. It belongs to no task until a task is started with it. */
export const POST = route(async (req) => {
  const u = await mustUser();
  await limit(`file:${u.id}`, 60, 3600);
  const name = fileName(new URL(req.url).searchParams.get('name') ?? '');
  if (!KINDS.test(name)) throw new Say('Add a sheet, a document, a PDF or a text file.');
  const data = Buffer.from(await req.arrayBuffer());
  if (!data.length) throw new Say('That file is empty.');
  if (data.length > 4_000_000) throw new Say('That file is too large. The most is 4 MB.', 413);
  const [s] = await q('select coalesce(sum(size), 0)::float8 as n from files where user_id = $1', [u.id]);
  if (s.n + data.length > 60_000_000) throw new Say('Your files take up all your space. Delete an old task first.');
  const id = newId();
  await q('insert into files (id, user_id, name, size, data) values ($1, $2, $3, $4, $5)', [id, u.id, name, data.length, data]);
  return { id, name };
});
