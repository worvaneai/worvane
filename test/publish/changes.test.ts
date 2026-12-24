import { test } from 'node:test';
import assert from 'node:assert/strict';
import { days, readDays } from '../../lib/publish/changes';

test('the changelog is read by day and group, and the real file has no gaps', async () => {
  assert.deepEqual(readDays('# x\n\ntext\n\n## 2 January 2027\n\n**New**\n- a\n- b\n\n**Better**\n- c\n\n## soon\n\n**New**\n- d\n'), [{ date: '2 January 2027', iso: '2027-01-02', groups: [{ name: 'New', lines: ['a', 'b'] }, { name: 'Better', lines: ['c'] }] }]);
  const l = await days(); assert.ok(l.length >= 2); assert.ok(l.every((d, i) => d.groups.length && d.groups.every((g) => g.lines.length) && (!i || d.iso < l[i - 1].iso)));
});
