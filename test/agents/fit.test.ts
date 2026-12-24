import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fit } from '../../lib/agents/fit';
import { EXAMPLES } from '../../lib/agents/examples';

test('a request goes to the worker it is for, and to the one that stood there when nothing tells', () => {
  for (const [ask, who] of [
    ['A page for my bakery. Loud, warm, and people can put a bag together.', 'builder'], ['Make me a website for my dog walking business', 'builder'], ['a tip calculator that splits the bill', 'builder'], ['I need a landing page', 'builder'],
    ['A travel poster for a night train through snowy mountains', 'studio'], ['make a short video of paper boats', 'studio'], ['Draw a logo with a fox', 'studio'], ['read this aloud: good evening', 'studio'],
    ['Tell me when ETH drops below $1,400', 'monitor'], ['let me know when tickets open at https://x.example', 'monitor'], ['is 0x39dBED3a2bd333467115dE45665cC57F813C4571 safe?', 'chain'], ['Who are the largest holders of CASHCAT', 'chain'], ['what did this wallet do last week', 'chain'],
    ['Write a letter to my landlord about the heating', 'writer'], ['Rewrite this so my landlord will actually answer', 'writer'], ['write the text for my website', 'writer'], ['Clean this sheet and chart sales by week', 'analyst'], ['fix my excel file', 'analyst'],
    ['Compare three e-readers under $150', 'researcher'], ['Find three bakeries near me and what they charge for a loaf', 'researcher'], ['Which video editor is best on a phone?', 'researcher'], ['how do I make sure my page ranks', 'researcher'], ['Best leather wallet under $50', 'researcher'], ['hi', 'researcher'],
  ]) assert.equal(fit(ask, 'researcher'), who, ask);
  assert.equal(fit('Compare three e-readers', 'writer'), 'writer');
  // Our own examples, apart from the one for the team and those that only describe a picture.
  for (const k of ['bakery', 'boats', 'mug', 'room', 'poster', 'move', 'cities', 'letter', 'eth', 'tsla', 'sales', 'update'] as const) { const x = EXAMPLES[k] as { ask: string; w: string }, got = fit(x.ask, 'researcher'); assert.ok(got === x.w || got === 'researcher', `${k}: ${got}`); }
});
