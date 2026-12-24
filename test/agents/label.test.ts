import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { label } from '../../lib/agents/label';
import { kindOf } from '../../lib/agents/studio';

const dir = mkdtempSync(join(tmpdir(), 'lb-'));
const py = (code: string, ...a: string[]) => execFileSync('python3', ['-I', '-c', code, dir, ...a], { encoding: 'utf8' }).trim();
test('pictures carry the note that AI made them, and stay the same picture', () => {
  py(`import sys,os
from PIL import Image
d=sys.argv[1]
r=Image.frombytes('RGB',(61,47),os.urandom(61*47*3)); a=Image.frombytes('RGBA',(61,47),os.urandom(61*47*4))
r.save(d+'/a.png'); a.save(d+'/b.png'); r.save(d+'/c.jpg'); r.save(d+'/d.jpg',exif=b'Exif\\0\\0II*\\0\\x08\\0\\0\\0\\0\\0'); r.save(d+'/e.webp'); r.save(d+'/f.webp',lossless=True); a.save(d+'/g.webp',lossless=True); a.save(d+'/h.webp')`);
  for (const f of ['a.png', 'b.png', 'c.jpg', 'd.jpg', 'e.webp', 'f.webp', 'g.webp', 'h.webp']) {
    const was = readFileSync(join(dir, f)), now = label(was, 'made');
    writeFileSync(join(dir, 'x' + f), now);
    assert.ok(now.length > was.length, f); assert.equal(kindOf(now)?.mime, kindOf(was)?.mime);
    const o = py(`import sys
from PIL import Image
a,b=(Image.open(sys.argv[1]+'/'+n) for n in sys.argv[2:4]); b.load()
x=b.info.get('xmp') or b.info.get('XML:com.adobe.xmp') or b''
x=x.decode() if isinstance(x,bytes) else x
print(a.size==b.size, a.mode==b.mode, a.tobytes()==b.tobytes(), 'digitalsourcetype/trainedAlgorithmicMedia' in x)`, f, 'x' + f);
    assert.equal(o, 'True True True True', f);
    assert.equal(label(now, 'made'), now, 'only once');
  }
  assert.match(label(readFileSync(join(dir, 'a.png')), 'edited').toString('latin1'), /compositeWithTrainedAlgorithmicMedia/);
});
test('a signed file, a video and something unknown', () => {
  const png = readFileSync(join(dir, 'a.png'));
  const sign = Buffer.concat([png.subarray(0, 33), Buffer.from([0, 0, 0, 0]), Buffer.from('caBX'), Buffer.alloc(4), png.subarray(33)]);
  assert.equal(label(sign, 'made'), sign);
  const jpg = readFileSync(join(dir, 'c.jpg')), js = Buffer.concat([jpg.subarray(0, 20), Buffer.from([0xff, 0xeb, 0, 6, 1, 2, 3, 4]), jpg.subarray(20)]);
  assert.equal(label(js, 'made'), js);
  const mp4 = readFileSync('test/fixtures/boats.mp4'), out = label(mp4, 'made');
  assert.ok(out.subarray(0, mp4.length).equals(mp4)); assert.match(out.subarray(mp4.length).toString('latin1'), /^....uuid.*trainedAlgorithmicMedia/s);
  assert.equal(out.readUInt32BE(mp4.length), out.length - mp4.length);
  const box = Buffer.concat([mp4, Buffer.from([0, 0, 0, 24]), Buffer.from('uuid'), Buffer.from('d8fec3d61b0e483c92975828877ec481', 'hex')]);
  assert.equal(label(box, 'made'), box);
  for (const x of [Buffer.alloc(0), Buffer.from('hello'), Buffer.from([0xff, 0xd8])]) assert.doesNotThrow(() => label(x, 'made'));
});
test('a recording carries the note too, and the sound stays the same', () => {
  const at = join(dir, 'v.mp3'), raw = (f: string) => execFileSync('ffmpeg', ['-v', 'error', '-i', f, '-f', 's16le', '-'], { maxBuffer: 1e8 });
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'sine=300:d=2', '-metadata', 'title=x', at]);
  const was = readFileSync(at), now = label(was, 'made'); writeFileSync(join(dir, 'w.mp3'), now);
  assert.equal(kindOf(was)?.ext, 'mp3'); assert.equal(kindOf(now)?.mime, 'audio/mpeg'); assert.equal(label(now, 'made'), now);
  assert.match(now.subarray(0, 4000).toString('latin1'), /^ID3.*Worvane Studio.*Made with AI.*trainedAlgorithmicMedia/s); assert.ok(raw(at).equals(raw(join(dir, 'w.mp3'))));
  const bare = was.subarray(10 + ((was[6] << 21) | (was[7] << 14) | (was[8] << 7) | was[9])); assert.equal(kindOf(bare)?.ext, 'mp3'); assert.equal(kindOf(label(bare, 'made'))?.ext, 'mp3');
});
