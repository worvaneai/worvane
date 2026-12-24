import type { WorkerId } from './workers';

/**
 * Which worker a request is for, read from its words while somebody types. It only moves the choice on the screen:
 * the name and the price stand there before anything starts, and a worker that was chosen by hand stays.
 */
const THING = '(web ?site|site|landing page|web ?page|page|web ?app|app|calculator|quiz|game|portfolio|online shop)', MAKE = '(\\b(build|make|create|design|code|put up|set up)|^(i |we )?(need|want))';
const LOOK = '(picture|image|photo|poster|logo|illustration|drawing|painting|video|clip|film|animation|voice ?over)', DRAW = '(\\b(draw|paint|make|create|generate|design|film|render)|^(i |we )?(need|want))';
const RULES: [WorkerId, RegExp][] = [
  ['monitor', /\b(tell|let|notify|alert|warn|ping|message) me (know )?(when|if|once|as soon as)\b|\bkeep (watch|an eye)\b|^watch\b/i],
  ['chain', /\b0x[0-9a-f]{40}\b|\b(tokens?|memecoins?|on-?chain|holders|liquidity|smart contract|rug ?pull|honeypot)\b|\b(this|that|the|my|a) wallet (did|do|hold|bought|sold|own)|\b(did|does|do|is) (this|that) wallet\b/i],
  ['writer', /^(please )?(write|rewrite|draft|reword|proofread|shorten|translate|summari[sz]e (this|my)|turn (my|these|this) (rough )?notes)\b|\b(write|rewrite|draft) (me |us |my |a |an |the |this )/i],
  ['studio', new RegExp(`${DRAW}\\b(?! sure)[^.?!]{0,30}\\b${LOOK}s?\\b|^(an? )?([\\w-]+ ){0,3}${LOOK} (of|for|with)\\b|\\bread (this|it|the text|my text) (out|aloud)\\b`, 'i')],
  ['builder', new RegExp(`${MAKE}\\b(?! sure)[^.?!]{0,40}\\b${THING}s?\\b|^(an? )?([\\w-]+ ){0,3}${THING} (for|that|about|with)\\b`, 'i')],
  ['analyst', /\b(spreadsheet|csv|xlsx?|excel|pivot table)\b|\b(clean|chart|plot|graph|sum) (up )?(this|these|the|my) (sheet|data|numbers|table|file|sales)\b/i],
];
export function fit(text: string, start: string): string {
  const t = text.trim();
  return (t.length > 5 && RULES.find(([, r]) => r.test(t))?.[0]) || start;
}
