import type { TeamPart } from './workers';

/** What a creator tells us about a project. Everything but the first two can stay empty. */
export interface Launch { name: string; what: string; kind: string; net: string; address: string; links: string; look: string }
export const KINDS = { app: 'An app or a tool', token: 'A token', nft: 'A collection', brand: 'A shop or a brand', group: 'A community' } as const;
export const NETS = { robinhood: 'Robinhood Chain', base: 'Base', ethereum: 'Ethereum', arbitrum: 'Arbitrum', bnb: 'BNB Chain', solana: 'Solana', none: 'Not on a network' } as const;
export const EMPTY: Launch = { name: '', what: '', kind: 'app', net: 'robinhood', address: '', links: '', look: '' };

const RULES = 'Promise no profit and no rising price. Invent no partners, users, numbers, audits, listings, dates or team members. What is only planned is called planned.';
/** The request and the plan for a launch, made from the form without a model, so it is there at once and always the same. */
export function launchPlan(f: Launch): { title: string; text: string; parts: TeamPart[] } {
  const s = (v: string, n: number) => v.replace(/\s+/g, ' ').trim().slice(0, n);
  const name = s(f.name, 40) || 'My project', what = s(f.what, 500).replace(/[.\s]*$/, '.'), look = s(f.look, 200), links = s(f.links, 300), address = s(f.address, 60);
  const kind = f.kind in KINDS ? (f.kind as keyof typeof KINDS) : 'app', net = f.net in NETS ? (f.net as keyof typeof NETS) : 'none', coin = kind === 'token' || kind === 'nft';
  const facts = [
    `${name}: ${what}`, `It is ${KINDS[kind].toLowerCase()}${net === 'none' ? '' : `${coin ? ' on' : ' built on'} ${NETS[net]}`}.`,
    address ? `Contract address, to be shown exactly like this: ${address}` : coin ? 'There is no contract address yet. Where it would stand, the site says that the address comes with the launch.' : '',
    links ? `Links, to be used exactly like this: ${links}` : 'There are no links yet.', look ? `The look: ${look}.` : '',
  ].filter(Boolean).join('\n');
  const style = look ? `The look is: ${look}. All pictures of this launch share it.` : 'Pick one clear light, two strong colors and one style that fit the project, the same as in the other pictures of this launch.';
  const picture = 'No words, no letters, no logos and no coins with signs of others in it.';
  return {
    title: `Launch of ${name}`.slice(0, 70),
    text: `Launch my project.\n\n${facts}\n\nI need the words, a picture for the banner, one for the profile, a short film, posts for the first week, and a site.`,
    parts: [
      { who: 'researcher', title: 'Who else does this', job: `${facts}\n\nFind three to five projects that do something close to this, with their addresses. For each: what it offers, for whom, and what its users like or miss. End with two or three things that could set ${name} apart. This is for the maker, not for the site.` },
      { who: 'writer', title: 'The words for the site', job: `${facts}\n\nWrite the words for the site of ${name}: a headline of at most seven words, one line below it, three or four short sections that say what it is, how it works and who it is for, and the words on the button. Plain, confident, short. ${RULES}` },
      { who: 'writer', title: 'Posts for the first week', job: `${facts}\n\nWrite six posts for X in English for the launch of ${name}: one to pin, one for the day before, one for launch day, and three for the days after, each about one thing it does. At most 270 characters each, no hashtags, no emoji. Put the day above each. ${RULES}` },
      { who: 'studio', title: 'A picture for the top and the banner', job: `The main picture for the launch of ${name}. ${what} Show one strong scene or object that stands for it, with calm space on the left for a headline. ${style} ${picture}`, shot: { kind: 'picture', shape: 'wide', seconds: 6, fine: false } },
      { who: 'studio', title: 'A picture for the profile', job: `The profile picture for ${name}. ${what} One simple object or shape in the middle, clear even when it is as small as a coin, on a plain background. ${style} ${picture}`, shot: { kind: 'picture', shape: 'square', seconds: 6, fine: false } },
      { who: 'studio', title: 'A film for the first post', job: `A short film for the launch of ${name}. ${what} One unbroken shot in which one thing happens, slow and close. ${style} ${picture}`, shot: { kind: 'video', shape: 'wide', seconds: 4, fine: false } },
      { who: 'builder', title: 'The site', job: `${facts}\n\nBuild a one-page site for ${name}. First screen: the name, the headline and the wide picture. Then the short sections, the film, and the links. ${coin ? 'Show the network and the contract address with a button to copy it. Never ask visitors to connect a wallet, send coins or enter keys. ' : ''}Below, one honest line about the risk if it is a token or a collection. It has to feel like this project and nobody else. ${RULES}` },
    ],
  };
}
