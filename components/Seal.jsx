/** Each worker has a sign made of the same four tiles as the logo: a quarter circle around one corner, a square, a dot or nothing. */
const SIGN = {
  researcher: ['br', 'bl', 'tr', 'o'], // a glass
  builder: ['br', 'bl', 's', 's'], // a door
  studio: ['bl', 'tl', 'br', 'tr'], // a shutter
  analyst: ['o', 's', 's', 's'], // steps
  monitor: ['bl', 'bl', 'bl', 'bl'], // waves
  assistant: ['o', 'o', 'tr', 'tl'], // a face
  writer: ['s', 'bl', 's', 's'], // a page
};
/** The colors of the sky over the valley, from night to morning. */
export const TINT = { researcher: '#A9C3E0', builder: '#F2CC5C', studio: '#CDB0E4', analyst: '#8FD0C0', monitor: '#F0B48C', assistant: '#F2A9A0', writer: '#E9E3D3' };
export const tint = (id) => TINT[id] ?? '#C9CED8';
const own = (id) => { let h = 7; for (const c of String(id)) h = (h * 31 + c.charCodeAt(0)) >>> 0; return [0, 1, 2, 3].map((i) => ['br', 'bl', 'tr', 'tl', 'o', 's'][(h >>> (i * 5)) % 6]); };
const tile = (k, x, y) => {
  if (k === 's') return `M${x} ${y}h40v40h-40z`;
  if (k === 'o') return `M${x + 4} ${y + 20}a16 16 0 1 0 32 0a16 16 0 1 0-32 0z`;
  const X = k[1] === 'l' ? x : x + 40, Y = k[0] === 't' ? y : y + 40, sx = k[1] === 'l' ? 1 : -1, sy = k[0] === 't' ? 1 : -1;
  return `M${X} ${Y}h${40 * sx}A40 40 0 0 ${sx * sy > 0 ? 1 : 0} ${X} ${Y + 40 * sy}z`;
};
export const Seal = ({ id, size = 24, color }) => <svg width={size} height={size} viewBox="6 6 84 84" fill={color ?? tint(id)} aria-hidden="true" style={{ flex: 'none', display: 'block' }}>{(SIGN[id] ?? own(id)).map((k, i) => <path key={i} d={tile(k, i % 2 ? 50 : 6, i > 1 ? 50 : 6)} />)}</svg>;
