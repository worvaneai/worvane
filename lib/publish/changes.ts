import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

/** CHANGELOG.md as days, each with its groups of lines. The file in the repository, the page and the feed are the same text. */
export interface Day { date: string; iso: string; groups: { name: string; lines: string[] }[] }
export function readDays(md: string): Day[] {
  return md.split(/^## /m).slice(1).flatMap((part) => {
    const [date, ...rest] = part.split('\n'), at = new Date(`${date.trim()} UTC`);
    if (Number.isNaN(at.getTime())) return [];
    const groups = rest.join('\n').split(/^\*\*(.+?)\*\*\s*$/m).slice(1).reduce<Day['groups']>((l, x, i, all) => (i % 2 ? l : [...l, { name: x, lines: all[i + 1].split('\n').filter((y) => y.startsWith('- ')).map((y) => y.slice(2).trim()) }]), []);
    return [{ date: date.trim(), iso: at.toISOString().slice(0, 10), groups }];
  });
}
export const days = async () => readDays(await readFile(join(process.cwd(), 'CHANGELOG.md'), 'utf8'));
