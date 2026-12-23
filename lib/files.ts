import { q } from './db';
import { fileName } from './engine';
import { Say, limit, newId } from './http';

const KINDS = /\.(csv|tsv|xlsx|xlsm|docx|pdf|txt|md|json|html?|xml|ya?ml|log)$/i;
export const FILE_MAX = 4_000_000;
/** What can be said about a file before its bytes are here. */
export function checkFile(given: string, size: number) {
  const name = fileName(given);
  if (!KINDS.test(name)) throw new Say('Add a sheet, a document, a PDF or a text file.');
  if (size > FILE_MAX) throw new Say('That file is too large. The most is 4 MB.', 413);
  return name;
}
/** Keeps a file the user added. It belongs to no task until a task is started with it. */
export async function keepFile(userId: string, given: string, bytes: () => Promise<Buffer>) {
  await limit(`file:${userId}`, 60, 3600);
  checkFile(given, 0);
  const data = await bytes();
  const name = checkFile(given, data.length);
  if (!data.length) throw new Say('That file is empty.');
  const [s] = await q('select coalesce(sum(size), 0)::float8 as n from files where user_id = $1', [userId]);
  if (s.n + data.length > 60_000_000) throw new Say('Your files take up all your space. Delete an old task first.');
  const id = newId();
  await q('insert into files (id, user_id, name, size, data) values ($1, $2, $3, $4, $5)', [id, userId, name, data.length, data]);
  return { id, name };
}
