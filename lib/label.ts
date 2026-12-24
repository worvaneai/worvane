import { crc32 } from 'node:zlib';

const KIND = { made: 'trainedAlgorithmicMedia', edited: 'compositeWithTrainedAlgorithmicMedia' };
const xmp = (kind: keyof typeof KIND) => Buffer.from(`<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:Iptc4xmpExt="http://iptc.org/std/Iptc4xmpExt/2008-02-29/" xmlns:xmp="http://ns.adobe.com/xap/1.0/" xmlns:dc="http://purl.org/dc/elements/1.1/" xmp:CreatorTool="Worvane Studio" Iptc4xmpExt:DigitalSourceType="http://cv.iptc.org/newscodes/digitalsourcetype/${KIND[kind]}"><dc:description><rdf:Alt><rdf:li xml:lang="x-default">${kind === 'made' ? 'Made with AI' : 'Changed with AI'}</rdf:li></rdf:Alt></dc:description></rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="w"?>`);

/** Some makers sign what they made. A signed file must not change, or the signature breaks, and it says "AI" by itself. */
function signed(b: Buffer) {
  if (b.includes('digitalsourcetype/')) return true;
  const png = b[0] === 0x89, jpg = b[0] === 0xff, riff = b.subarray(0, 4).toString() === 'RIFF';
  for (let i = png ? 8 : jpg ? 2 : riff ? 12 : 0; i + 8 <= b.length;) {
    if (jpg) {
      if (b[i] !== 0xff || b[i + 1] === 0xda) return false;
      if (b[i + 1] === 0xeb) return true;
      i += 2 + b.readUInt16BE(i + 2);
    } else {
      const id = b.subarray(i + (riff ? 0 : 4), i + (riff ? 4 : 8)).toString('latin1');
      if (id === 'caBX' || id === 'C2PA' || (id === 'uuid' && b.subarray(i + 8, i + 24).toString('hex') === 'd8fec3d61b0e483c92975828877ec481')) return true;
      let n = riff ? 8 + b.readUInt32LE(i + 4) : b.readUInt32BE(i) + (png ? 12 : 0);
      if (riff) n += n % 2;
      if (!png && !riff && n === 1) n = Number(b.readBigUInt64BE(i + 8));
      if (n < 8) return false; // The last box may run to the end.
      i += n;
    }
  }
  return false;
}

/** Writes into a picture or video that AI made it, where photo apps and platforms look for it. The picture itself stays the same. */
export function label(b: Buffer, kind: keyof typeof KIND): Buffer {
  try {
    if (signed(b)) return b;
    const x = xmp(kind);
    if (b.subarray(0, 4).toString('latin1') === '\x89PNG') {
      const data = Buffer.concat([Buffer.from('iTXtXML:com.adobe.xmp\0\0\0\0\0'), x]);
      const n = Buffer.alloc(4), c = Buffer.alloc(4);
      n.writeUInt32BE(data.length - 4); c.writeUInt32BE(crc32(data));
      return Buffer.concat([b.subarray(0, 33), n, data, c, b.subarray(33)]);
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      const at = b[2] === 0xff && b[3] === 0xe0 ? 4 + b.readUInt16BE(4) : 2;
      const data = Buffer.concat([Buffer.from('http://ns.adobe.com/xap/1.0/\0'), x]);
      const h = Buffer.from([0xff, 0xe1, 0, 0]);
      h.writeUInt16BE(data.length + 2, 2);
      return Buffer.concat([b.subarray(0, at), h, data, b.subarray(at)]);
    }
    if (b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP') return webp(b, x);
    if (b.subarray(0, 3).toString('latin1') === 'ID3' || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return mp3(b, x, kind);
    if (b.subarray(4, 8).toString() === 'ftyp') {
      const h = Buffer.alloc(8);
      h.writeUInt32BE(24 + x.length); h.write('uuid', 4);
      return Buffer.concat([b, h, Buffer.from('be7acfcb97a942e89c71999491e3afac', 'hex'), x]);
    }
  } catch (e) {
    console.error('LABEL', String(e).slice(0, 200));
  }
  return b;
}
/** A recording says it in the tag that players show, in words and in the same form as a picture. */
function mp3(b: Buffer, x: Buffer, kind: keyof typeof KIND) {
  if (b.subarray(0, 200_000).includes('c2pa')) return b; // Signed by the maker.
  const seven = (n: number) => Buffer.from([(n >> 21) & 127, (n >> 14) & 127, (n >> 7) & 127, n & 127]);
  const part = (id: string, d: Buffer) => { const h = Buffer.alloc(10); h.write(id); h.writeUInt32BE(d.length, 4); return Buffer.concat([h, d]); };
  const words = kind === 'made' ? 'Made with AI' : 'Changed with AI';
  const rest = b.subarray(0, 3).toString('latin1') === 'ID3' ? b.subarray(10 + ((b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9])) : b;
  const all = Buffer.concat([part('TPE1', Buffer.from('\0Worvane Studio', 'latin1')), part('COMM', Buffer.from('\0eng\0' + words, 'latin1')), part('PRIV', Buffer.concat([Buffer.from('XMP\0'), x]))]);
  return Buffer.concat([Buffer.from([0x49, 0x44, 0x33, 3, 0, 0]), seven(all.length), all, rest]);
}
function webp(b: Buffer, x: Buffer) {
  const part = (id: string, d: Buffer) => { const h = Buffer.alloc(8); h.write(id); h.writeUInt32LE(d.length, 4); return Buffer.concat([h, d, Buffer.alloc(d.length % 2)]); };
  const first = b.subarray(12, 16).toString(), d = b.subarray(20);
  let rest = Buffer.from(b.subarray(12)), head = Buffer.alloc(0);
  if (first === 'VP8X') rest[8] |= 4;
  else {
    // A simple file gets the header that says "there is more in here than the picture", with its size.
    const lossless = first === 'VP8L', bits = lossless ? d.readUInt32LE(1) : 0;
    const w = lossless ? (bits & 0x3fff) + 1 : d.readUInt16LE(6) & 0x3fff, h = lossless ? ((bits >>> 14) & 0x3fff) + 1 : d.readUInt16LE(8) & 0x3fff;
    const v = Buffer.alloc(10);
    v[0] = 4 | (lossless && (bits >>> 28) & 1 ? 16 : 0);
    v.writeUIntLE(w - 1, 4, 3); v.writeUIntLE(h - 1, 7, 3);
    head = part('VP8X', v);
  }
  const all = Buffer.concat([Buffer.from('WEBP'), head, rest, part('XMP ', x)]), r = Buffer.alloc(8);
  r.write('RIFF'); r.writeUInt32LE(all.length, 4);
  return Buffer.concat([r, all]);
}
