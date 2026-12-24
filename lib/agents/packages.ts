import { EMPTY, launchPlan } from './launch';
import { teamMicros, type TeamPart } from './workers';

/**
 * Work that many people need, as one form with one price. Each package turns what was typed into a request and a plan for the
 * team, without a model, so the price is there at once and the same words always give the same plan.
 */
export interface Field { k: string; label: string; small?: string; ph: string; area?: boolean; max: number; need?: number }
export interface Plan { title: string; text: string; parts: TeamPart[] }
export type Form = Record<string, string>;
export interface Package {
  /** On the menu, the page and the button. */
  name: string; head: [string, string]; lead: string; line: string;
  choose?: { k: string; label: string; of: Record<string, string> }; fields: Field[];
  /** What the title of the plan says while the form is empty, and what it says before the name. */
  of: string; key: string;
  get: string[]; not: string[]; after?: string;
  plan: (f: Form) => Plan;
}

const one = (v: unknown, n: number) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);
const long = (v: unknown, n: number) => String(v ?? '').replace(/\r/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const lines = (l: [string, string][]) => l.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join('\n');
const HONEST = 'Use only what is given here. Where something is missing, leave it out or leave a clear blank to fill in, and never make up prices, dates, reviews, awards, numbers or names.';
const CLEAN = 'No words, no letters, no logos and no recognizable faces in it.';
const picture = (shape: 'wide' | 'square' | 'tall') => ({ kind: 'picture' as const, shape, seconds: 6 as const, fine: false });
const sameLook = (look: string) => (look ? `The look: ${look}. All pictures share it.` : 'Pick one clear light and two or three colors that fit, the same in all pictures.');

const business: Package = {
  name: 'Open a business', head: ['Open the doors', 'today'], line: 'A site, two pictures, the texts that sell, and what others nearby charge.',
  lead: 'A bakery, a barber, a cleaning service, a shop on the internet. Say what you sell, and have a site and the words for it before lunch.',
  of: 'your business', key: 'name',
  fields: [
    { k: 'name', label: 'Name', ph: 'Marlow Street Bakery', max: 60, need: 2 },
    { k: 'what', label: 'What do you sell, and to whom?', ph: 'Sourdough and pies for the neighborhood. We bake at night and open at six.', area: true, max: 600, need: 12 },
    { k: 'where', label: 'Where', small: 'street, city, or online', ph: '214 Marlow Street, Dayton, Ohio', max: 120 },
    { k: 'prices', label: 'Prices', small: 'optional', ph: 'Loaf $8, pie $24, coffee $3', max: 300 },
    { k: 'reach', label: 'How people reach you', small: 'phone, email, hours', ph: '555 0142, open Tuesday to Sunday, 6 to 2', max: 200 },
    { k: 'look', label: 'The look', small: 'optional', ph: 'Warm, flour on dark wood, morning light', max: 200 },
  ],
  get: ['A site at an address you choose, or as files to host yourself.', 'Two pictures that belong together, yours to use.', 'A text for maps and directories, one for Instagram, three posts and a reply to a new customer, in a Word file.', 'What others nearby charge, with links.'],
  not: ['The site takes no payments and no bookings. People call, write or come by.', 'It does not register a company, and does not know which permits you need.', 'Pictures show the mood, not your real shop. Put your own photos in before you print a menu with them.'],
  plan: (f) => {
    const name = one(f.name, 60) || 'My business', look = one(f.look, 200), what = one(f.what, 600), where = one(f.where, 120);
    const facts = lines([['Name', name], ['What it sells, and to whom', what], ['Where', where], ['Prices', one(f.prices, 300)], ['How people reach it', one(f.reach, 200)], ['The look', look]]);
    return {
      title: `Opening ${name}`.slice(0, 70), text: `Help me open my business.\n\n${facts}\n\nI need a site, two pictures, the words for it, texts for my profiles, and what others charge.`,
      parts: [
        { who: 'researcher', title: where ? 'What others nearby charge' : 'What others charge', job: `${facts}\n\nFind four to six businesses that sell something close to this${where ? ' in or near the same place' : ''}, with their web addresses. For each: what it charges for the most comparable things, and what its customers praise or complain about. End with the usual price range and two things this business could do better than they do. This is for the owner, not for the site.` },
        { who: 'writer', title: 'The words for the site', job: `${facts}\n\nWrite the words for the site: a headline of at most seven words, one line below it, two to four short sections about what is sold, for whom and how to come by or order, and the words on the button. Friendly, plain and short. ${HONEST}` },
        { who: 'writer', title: 'Texts for maps, profiles and customers', doc: true, job: `${facts}\n\nWrite these texts, each with a heading: a description for a map or directory listing (at most 700 characters), a profile text for Instagram (at most 150 characters), three posts for the opening week, and a short reply to somebody who asks for the first time. Save them as one Word file named after the business. ${HONEST}` },
        { who: 'studio', title: 'A picture for the top of the site', job: `The main picture for ${name}. ${what} Show the thing itself being made or used, close and appetizing or inviting, with calm space on the left for a headline. ${sameLook(look)} ${CLEAN}`, shot: picture('wide') },
        { who: 'studio', title: 'A picture for posts', job: `A picture for ${name} on social media. ${what} One product or one tool of the trade, from close by. ${sameLook(look)} ${CLEAN}`, shot: picture('square') },
        { who: 'builder', title: 'The site', job: `${facts}\n\nBuild a one-page site for ${name}. First screen: the name, the headline and the wide picture. Then what is sold${one(f.prices, 300) ? ' with the prices as given' : ''}, where it is and when, and how to reach it, with a phone number and an email that can be pressed. It takes no payments. It has to feel like this place and no other. ${HONEST}` },
      ],
    };
  },
};

const job: Package = {
  name: 'Apply for a job', head: ['Ready', 'to apply'], line: 'A CV, a cover letter, a page about you, and what the company looks for.',
  lead: 'Paste the job and what you have done so far. You get a CV and a letter written for this one job, and a page about you to link to.',
  of: 'your application', key: 'job',
  fields: [
    { k: 'name', label: 'Your name', ph: 'Maya Torres', max: 60, need: 2 },
    { k: 'job', label: 'The job', small: 'title and company', ph: 'Store manager at Harbor Books, Seattle', max: 120, need: 4 },
    { k: 'ad', label: 'The job post', small: 'a link, or its text', ph: 'https://harborbooks.example/jobs/store-manager', area: true, max: 1500 },
    { k: 'past', label: 'What you have done so far', ph: 'Six years at a garden center, the last two leading a team of five. Cash office, orders, hiring. Before that, a cafe.', area: true, max: 2000, need: 20 },
    { k: 'reach', label: 'How they reach you', small: 'what may stand on the CV', ph: 'maya@example.com, 555 0118, Seattle', max: 200 },
  ],
  get: ['A CV as a Word file, one page if your story fits on one.', 'A cover letter as a Word file, about this job and not about any job.', 'A page about you that you put online with one button, or leave out.', 'What the company looks for, and what to expect in the talk.'],
  not: ['It does not add anything you have not done. Where a number would help, it leaves a blank for you.', 'It does not send the application. You read it, and you press send.', 'What you put on the page is public once you put it online. Leave your phone number out if you do not want that.'],
  plan: (f) => {
    const name = one(f.name, 60) || 'Me', title = one(f.job, 120) || 'a job', ad = long(f.ad, 1500), past = long(f.past, 2000), reach = one(f.reach, 200);
    const facts = [lines([['Name', name], ['The job', title], ['Contact for the CV', reach]]), ad && `The job post:\n${ad}`, past && `What I have done so far, in my words:\n${past}`].filter(Boolean).join('\n\n');
    const short = [lines([['Name', name], ['The job', title]]), ad && `The job post:\n${ad}`].filter(Boolean).join('\n\n');
    const TRUE = 'Use only what I have told you about myself. Do not add skills, numbers, titles, dates or schools. Where one is missing, leave a blank in square brackets.';
    return {
      title: `Application: ${title}`.slice(0, 70), text: `Help me apply for a job.\n\n${facts}\n\nI need a CV, a cover letter and a page about me.`,
      parts: [
        { who: 'researcher', title: 'What the company looks for', job: `${short}\n\nRead the job post if there is a link, and what the company says about itself. Tell: what this job is really about, the five things they ask for most, the words they use for them, and what is new at the company. End with six questions that could come up in the interview. If a page cannot be read, say so.` },
        { who: 'writer', title: 'The CV', doc: true, job: `${facts}\n\nWrite a CV for this job and save it as a Word file named "CV ${name}". Simple headings and short lines that a person and a program can both read: contact, two lines about me, work with the newest first, skills, education if I gave any. Put first what this job asks for. ${TRUE}` },
        { who: 'writer', title: 'The cover letter', doc: true, job: `${facts}\n\nWrite a cover letter for this job of at most 250 words and save it as a Word file named "Letter ${name}". Begin with why this job, then two things I have done that fit it, then one line about meeting. Warm and direct, no set phrases. ${TRUE}` },
        { who: 'builder', title: 'A page about you', job: `${lines([['Name', name], ['Looking for', title.replace(/ at .*/i, '')], ['Contact', reach]])}\n\nWhat I have done so far, in my words:\n${past}\n\nBuild a one-page site about ${name}: the name, one line about what I do, the work in short, and how to reach me. Quiet and well set, like a printed card. Do not name the company or the job I apply for. No picture of a person. ${TRUE}` },
      ],
    };
  },
};

const EVENTS = { wedding: 'A wedding', birthday: 'A birthday', opening: 'An opening', work: 'Something at work', other: 'Something else' };
const event: Package = {
  name: 'Invite people', head: ['Everyone gets', 'the message'], line: 'An invitation page, a picture for the chat, and the words to send.',
  lead: 'A wedding, a birthday, an opening night. Say what, when and where, and have something to send tonight that looks like you meant it.',
  of: 'your event', key: 'what', choose: { k: 'kind', label: 'What is it', of: EVENTS },
  fields: [
    { k: 'what', label: 'Its name, or whose it is', ph: 'Ana and Theo get married', max: 90, need: 3 },
    { k: 'when', label: 'When', ph: 'Saturday, June 12, 2027, at 3 pm', max: 120, need: 3 },
    { k: 'where', label: 'Where', ph: 'Old Orchard Barn, 88 Hill Road, Hudson, New York', max: 160 },
    { k: 'more', label: 'What people should know', small: 'food, clothes, gifts, the plan', ph: 'Dinner at six, dancing until late. Children are welcome. No gifts, please.', area: true, max: 700 },
    { k: 'reach', label: 'How to answer, and until when', ph: 'Write to anaandtheo@example.com by May 1', max: 160 },
    { k: 'look', label: 'The look', small: 'optional', ph: 'Apple blossom, soft green, evening light', max: 200 },
  ],
  get: ['A page with everything guests ask for, at an address you choose.', 'A tall picture for the chat and a wide one for the page.', 'The message to send, a reminder for the week before and a thank-you for after.'],
  not: ['The page cannot count answers. Guests write to you, the way you said.', 'It does not send anything to anyone. You choose who gets the link.', 'Anyone with the link can open the page, so think about whether your home address should stand on it.'],
  plan: (f) => {
    const what = one(f.what, 90) || 'My event', look = one(f.look, 200), kind = f.kind in EVENTS ? EVENTS[f.kind as keyof typeof EVENTS] : EVENTS.other;
    const facts = [lines([['What', what], ['Kind', kind], ['When', one(f.when, 120)], ['Where', one(f.where, 160)], ['How to answer', one(f.reach, 160)], ['The look', look]]), long(f.more, 700) && `What people should know:\n${long(f.more, 700)}`].filter(Boolean).join('\n');
    const mood = f.kind === 'other' || !f.kind ? `the event "${what}"` : `${kind.toLowerCase()}`;
    return {
      title: `Invitation: ${what}`.slice(0, 70), text: `Help me invite people.\n\n${facts}\n\nI need an invitation page, two pictures and the messages to send.`,
      parts: [
        { who: 'writer', title: 'The words and the messages', job: `${facts}\n\nWrite: the words for an invitation page (a headline, two or three warm sentences, and the practical things as short lines), a message of at most 60 words to send in a chat with a place for the link, a reminder for the week before, and a thank-you for after. It sounds like a person, not like a card from a shop. ${HONEST}` },
        { who: 'studio', title: 'A tall picture for the chat', job: `A picture that goes with the invitation to ${mood}. Show a place, a table, flowers, light or things that belong to it, with calm space in the upper third. ${sameLook(look)} ${CLEAN}`, shot: picture('tall') },
        { who: 'studio', title: 'A wide picture for the page', job: `The wide picture at the top of an invitation page to ${mood}. Show a place, a table, flowers, light or things that belong to it, with calm space on one side for the words. ${sameLook(look)} ${CLEAN}`, shot: picture('wide') },
        { who: 'builder', title: 'The invitation page', job: `${facts}\n\nBuild a one-page invitation. First screen: what it is, when and where, on the wide picture. Below: the practical things, how to answer with an address that can be pressed, a link to the place on a map, and a button that saves the date as a calendar file. If the date has a year, count the days until then. It cannot collect answers, so it has no form. ${HONEST}` },
      ],
    };
  },
};

const THINGS = { house: 'A house or a flat', car: 'A car', other: 'Something else' };
const sell: Package = {
  name: 'Sell a house or a car', head: ['Show it', 'as it is'], line: 'A page with your own photos, the text for the ad, a short film, and a fair price.',
  lead: 'Type what you know about it and add your own photos in the next step. You get a page to link to, and a text that answers the questions before they come.',
  of: 'what you sell', key: 'what', choose: { k: 'kind', label: 'What is it', of: THINGS },
  fields: [
    { k: 'what', label: 'What you sell', ph: '2019 Subaru Outback 2.5i, 61,000 miles', max: 120, need: 4 },
    { k: 'facts', label: 'Everything a buyer asks', ph: 'One owner, service book complete, new brakes in March. A scratch on the rear left door. Winter tires go with it.', area: true, max: 1500, need: 12 },
    { k: 'price', label: 'Price', small: 'empty if you are not sure', ph: '$21,500', max: 60 },
    { k: 'where', label: 'Where', small: 'the city is enough', ph: 'Boise, Idaho', max: 120 },
    { k: 'reach', label: 'How buyers reach you', ph: '555 0163, evenings', max: 160 },
  ],
  get: ['A page with your photos, large, and all the facts in order.', 'A text for the ad, long and short, that also names what is not perfect.', 'A four-second film that starts from your first photo.', 'What similar ones are offered for right now, with links.'],
  not: ['Your photos stay as they are. No room gets larger and no scratch goes away.', 'What others ask is not what a buyer pays, and not a valuation.', 'What you have to tell a buyer by law depends on where you live. That is for you, or an agent or a lawyer, to know.'],
  after: 'Add your photos in the next step, the best one first. Without them, leave the film out.',
  plan: (f) => {
    const what = one(f.what, 120) || 'My offer', kind = f.kind in THINGS ? THINGS[f.kind as keyof typeof THINGS] : THINGS.house, price = one(f.price, 60);
    const facts = [lines([['What', what], ['Kind', kind], ['Price', price || 'not decided yet'], ['Where', one(f.where, 120)], ['How buyers reach me', one(f.reach, 160)]]), long(f.facts, 1500) && `What a buyer should know:\n${long(f.facts, 1500)}`].filter(Boolean).join('\n');
    const TRUE = 'Say only what is given. Name the faults as plainly as the good sides. Never describe a neighborhood by the people who live in it.';
    return {
      title: `For sale: ${what}`.slice(0, 70), text: `Help me sell this.\n\n${facts}\n\nI need a page with my photos, the text for the ad, a short film and an idea of the price.`,
      parts: [
        { who: 'researcher', title: 'What similar ones are offered for', job: `${facts}\n\nFind five to eight offers of something as close to this as possible, in the same region if you can, with links. For each: the price asked and what is different. End with the range, and where in it this one fits and why. These are prices that are asked, not prices that were paid, and it says so. This is for the seller, not for the page.` },
        { who: 'writer', title: 'The text for the ad', job: `${facts}\n\nWrite two texts: a full one for a listing (a headline, one strong paragraph, then the facts as short lines), and a short one of at most 60 words for a group or a chat. ${TRUE} ${price ? '' : 'There is no price yet, so leave a blank for it. '}${HONEST}` },
        { who: 'studio', title: 'A film from your first photo', photo: true, job: 'The camera moves slowly and evenly over what is in this photo. Everything stays exactly as it is in the photo: nothing is added, removed, repaired, cleaned or made larger. No people, no words.', shot: { kind: 'video', shape: 'wide', seconds: 4, fine: false } },
        { who: 'builder', title: 'The page', job: `${facts}\n\nBuild a one-page offer. The seller's own photos are the main thing: large, all of them, the first one on the first screen with what it is, the price and the place. Below: the facts in clear groups, what is not perfect, and how to reach the seller, with a number or an address that can be pressed. If there are no photos, leave marked places for them and use no other pictures. ${TRUE} ${HONEST}` },
      ],
    };
  },
};

export const PACKAGES = { business, job, event, sell } as const;
export type PackageId = keyof typeof PACKAGES;
/** The addresses of all forms, with the launch of a project, which came first and has a page of its own. */
export const FORMS: [string, string, string][] = [...Object.entries(PACKAGES).map(([id, p]): [string, string, string] => ['/start/' + id, p.name, p.line]), ['/launch', 'Launch a project', 'The words, the pictures, a film, a week of posts and a site.']];
/** The price of a package with nothing left out. */
export const samplePlan = (id: PackageId | 'launch') => (id === 'launch' ? launchPlan(EMPTY) : PACKAGES[id].plan({}));

export const priceOf = (path: string) => '$' + (teamMicros(samplePlan((path === '/launch' ? 'launch' : path.split('/').at(-1)) as PackageId).parts) / 1e6).toFixed(2);

/* A token */

interface Coin { address: string; net: string; symbol: string; name?: string; links?: string[] }
/** The words that start a watch over the safety of a token. */
export const guardAsk = (c: Coin) => `Watch the token ${c.symbol} on ${c.net}: its liquidity, its large holders and its contract. ${c.address}`;
/** The watch that fits a finished report, from the words of its request. */
export const guardFrom = (ask: string) => { const m = ask.match(/: (.{1,40}?) on ([\w ]+), address (\w{32,44})/); return m ? { symbol: m[1], ask: guardAsk({ symbol: m[1], net: m[2], address: m[3] }) } : undefined; };
/** Everything there is to know before buying: what the network says, and what people say. */
export function reportPlan(c: Coin): Plan {
  const it = `${c.symbol} on ${c.net}, address ${c.address}`, links = c.links?.length ? `\nLinks that its makers give: ${c.links.join(', ')}` : '';
  const NO = 'This is for somebody who thinks about buying. Give facts and risks, each with where it is from. Never say whether to buy or to sell, never call it safe, and never guess a price. What cannot be found out is said, not filled in.';
  return {
    title: `Report on ${c.symbol}`.slice(0, 70), text: `Look into this token before I buy: ${it}${links}\n\nI want to know what the contract can do, who holds it, who is behind it, and what is said about it.`,
    parts: [
      { who: 'chain', title: 'The contract, the holders and the pools', job: `Look into the token ${it}.\n\nRead it by its address, and look for others with the same name. Tell: whether this is the most traded one of that name, what its contract allows its owner to do, who holds the most and whether those are wallets, pools or lockers, who made it and what else that wallet did if it can be seen, how deep the pools are against its market value, and how old it is. Begin with what matters most to a buyer. ${NO}` },
      { who: 'researcher', title: 'The people, the site and what is said', job: `Look into the project behind the token ${it}.${links}\n\nFind out: what the project says it is and what it has really built, who is behind it and whether they give their names, whether its site and accounts are older than the token, whether partners and audits it names confirm that themselves, and what critics and users say, with dates. An account on X often cannot be read without signing in: then say so. End with the three questions a buyer should have answered first. ${NO}` },
    ],
  };
}
