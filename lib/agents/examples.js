/** Real tasks from December 23 and 24, 2026. The words of the request and the results are what was asked and what came back; long answers are shortened, and say so. */
export const EXAMPLES = {
  ferry: { w: 'team', title: 'A coffee brand, from one sentence', s: 82, usd: 1.78, ask: 'I want to sell coffee for people who work nights. It is called Night Ferry, roasted in Portland, Oregon. Find out what others charge for a bag, write the words, make two pictures and a short film, and put up a site.', img: '/a/crew/site-s.webp', big: '/a/crew/site.webp', more: ['/r/launch-of-night-ferry-coffee-fca811', 'See everything they made'] },
  bakery: { w: 'builder', title: 'A bakery with a bag to fill', s: 33, usd: 1, ask: 'A page for my bakery. Loud, warm, and people can put a bag together.', img: '/a/real/bakery-page.webp', site: 'bakery', say: 'The goods and prices are samples. Orders go out as an email, because a page like this cannot take a payment.' },
  split: { w: 'builder', title: 'A bill splitter that looks like the bill', s: 28, usd: 1, ask: 'Something that splits a dinner bill, and looks like the bill.', img: '/a/real/split-page.webp', site: 'split', say: 'Tax and tip are shared by what each person had, and the cents add up. Try it.' },
  planets: { w: 'builder', title: 'A space quiz for a class', s: 36, usd: 1, ask: 'A space quiz for my class of ten-year-olds. Big buttons, big planets.', img: '/a/real/planets-page.webp', site: 'planets', say: 'Ten questions, a short fact after each, and a score at the end. Play it.' },
  room: { w: 'studio', title: 'A quiet corner', s: 20, usd: .12, ask: 'A quiet reading corner with a green armchair, afternoon sun through blinds, film photo', img: '/a/real/room-s.webp', big: '/a/real/room.webp', shot: { kind: 'picture', shape: 'wide' } },
  poster: { w: 'studio', title: 'A poster for a night train', s: 21, usd: .12, ask: 'A travel poster for a night train through snowy mountains, flat shapes, three colors, no words', img: '/a/real/poster-s.webp', big: '/a/real/poster.webp', shot: { kind: 'picture', shape: 'tall' } },
  boats: { w: 'studio', title: 'Six seconds of paper boats', s: 37, usd: .6, ask: 'Paper boats at dusk on dark water, warm windows behind them. Slow drift, wide shot.', img: '/a/real/boats-s.webp', film: '/a/real/boats.mp4', shot: { kind: 'video', shape: 'wide', seconds: 6 } },
  voice: { w: 'studio', title: 'A welcome, read aloud', s: 3, usd: .15, ask: 'Good evening, and welcome to the lighthouse. The stairs are steep, so take your time. At the top you can see the whole bay.', voice: true, shot: { kind: 'voice', voice: 'george', minutes: 1 } },
  mug: { w: 'studio', title: 'A mug on wet stone', s: 20, usd: .12, ask: 'A ceramic mug on wet stone, soft morning light', img: '/a/real/mug-s.webp', big: '/a/real/mug.webp', shot: { kind: 'picture', shape: 'wide' } },
  move: { w: 'researcher', title: 'What a move really costs', s: 46, usd: .08, cut: 'Shortened. The full answer links 14 sources.', ask: 'I am moving a two-bedroom apartment from Austin to Denver in March. Truck rental, moving container or full-service movers: what does each cost, and what do people regret?', lead: ['$2,200 to $3,400', 'is what driving a truck yourself comes to'], text: `These are third-party estimates from 2026 pages, not quotes, and they disagree widely, so get written quotes for your own things and dates.

**Costs, as rough ranges**
- **A truck you drive:** all-in about $2,200 to $3,400. Insurance and fees are extra.
- **A moving container:** about $1,250 to $4,700, depending on the source. Extra months of storage cost more.
- **Full-service movers:** about $2,400 to $5,600 in most sources, with some estimates up to $8,600.

**What people regret**
- **The quote for the truck.** It often leaves out fuel, insurance, tolls, lodging and helpers. Budget 10 to 20% more.
- **An estimate that is not binding.** You can owe about 10% more at the door. A binding one caps the total.
- **The lowest price.** It is not necessarily the best deal, and paying all of it up front is a red flag.
- **A truck that is too small.** It means driving twice.

**What I could not confirm:** two official pages refused to open, so the rules above come only from search summaries. I found no official prices from the large companies, and no 2027 rates are announced yet.` },
  cities: { w: 'researcher', big1: true, title: 'Three cities, one dog', s: 312, usd: .5, cut: 'A Big task, shortened. The full comparison came as a document, with its sources.', ask: 'Compare living in Lisbon, Valencia and Athens for a remote worker with a dog in 2027: rent for a one-bedroom, visa for US citizens, dog rules, and flights to New York.', lead: ['Lisbon or Athens', 'are the easiest fits, for different reasons'], text: `**Short answer:** Lisbon and Athens are the easiest fits, with different trade-offs. Athens has the cheapest rent, but landlords there often still refuse pets. Lisbon has the most nonstop flights to New York, but the highest rent. Valencia is the hardest, with no nonstop flight yet: one is planned from June 2027.

| | Lisbon | Valencia | Athens |
|---|---|---|---|
| One-bedroom, a month | €1,390 to €1,459 | €1,293 to €1,482 | €625 to €660 |
| Income for the visa | about €3,680 | €2,442 | €3,500 net |
| Nonstop to New York | JFK and Newark | planned for June 2027 | JFK and Newark |

**The dog:** all three accept a US dog with a microchip, a rabies vaccine given after the chip, and a health certificate. Portugal restricts seven breeds, so check yours first.

**Gaps:** several official pages did not open, and the 2027 income figures for Portugal and Spain are not in a published decree yet. The rents are mostly asking prices from secondary sites.` },
  tsla: { w: 'chain', title: 'Two tokens, one name', s: 21, usd: .08, cut: 'Shortened. The numbers are from December 24, 2026 and have changed since.', ask: 'There are two tokens called TSLA on Robinhood Chain. Which one is Robinhood’s?', lead: ['0x322F…3b2d', 'is the one on Robinhood’s own list'], text: `**Robinhood’s TSLA is \`0x322F0929c4625eD5bAd873c95208D54E1c003b2d\`**, named "Tesla • Robinhood Token". The other one, \`0x3062596B8c14af98b1B1296eDD6BBfe272631337\`, is not Robinhood’s.

| | Tesla • Robinhood Token | TESLA |
|---|---|---|
| On Robinhood’s list | Yes | No |
| In its pool | about $355K | about $4K |
| First pool | 87 days ago | 30 hours ago |

I matched the address against Robinhood’s own contract list. That page says that a token with the same name and another address is not a Robinhood Stock Token.

- The code of the real one can be replaced by its issuer. This is common for a large issuer, but it means the rules are not fixed.
- Of its ten largest holders, eight are contracts, such as pools or vaults, and not people.

**What I could not see:** I could not check the other token’s code or holders, so I cannot say whether it is a scam. I only know that it is not on Robinhood’s list.` },
  sales: { w: 'analyst', title: 'A messy sheet, charted', s: 24, usd: .06, cut: 'Shortened, with a sheet we made for it. It also gave back the clean workbook and the chart as files.', file: 'Add your own sheet before you start.', ask: 'Clean this sheet and chart sales by week. Which week was best?', chart: true, text: `The best week started on Monday, November 16, 2026. It brought in $9,517.50 from 1,798 units.

**What I fixed**
- Two ways of writing a date became one.
- The dollar signs came off 8 prices, so that they are numbers.
- Store names with a stray space or small letters are now North or South.
- One exact duplicate was removed (October 29, North, Croissant, 190 units). If that was two separate sales, tell me and I will add it back.

**What I left alone:** no sales are recorded from October 19 to 26. I did not fill that in. It may be a closure or missing data, and you should check which.` },
  letter: { w: 'writer', title: 'A letter that gets an answer', s: 4, usd: .06, paper: true, ask: 'Rewrite this so my landlord will actually answer. notes: heating off 4 days, 14 degrees celsius in kids room, called twice, email monday no reply, lease says 24h, want date for repair by tomorrow, will ask the city housing office otherwise. keep it polite but firm.', head: 'Heating repair needed, reply requested by December 24', text: `Hello [landlord name],

The heating in my apartment at [address] has been off for 4 days. The temperature in my children’s room is 14°C (about 57°F). I called you twice and emailed on Monday, December 21, and I have not had a reply.

My lease says heating problems must be fixed within 24 hours.

Please reply by tomorrow, December 24, with the date the heating will be repaired. If I do not hear from you by then, I will contact the city housing office.

Thank you,`, say: 'It also listed what was still missing: the landlord’s name, the address and the dates of the two calls.' },
  update: { w: 'writer', title: 'Notes in, a team update out', s: 6, usd: .06, paper: true, ask: 'Turn my notes into a one-page update for the team and save it as a document. notes: week 51. best sales week so far, 9.6k. halden contract final, ready to sign. photo shoot tuesday 9 to 1, studio on 5th. need someone to pick the final pictures by friday. shop newsletter went out, 41% opened it. thanks to priya for fixing the label printer', head: 'Team update: week 51', text: `**Wins**
- Best sales week so far: 9.6k.
- The Halden contract is final and ready to sign.
- The shop newsletter went out. 41% of people opened it.
- Thanks to Priya for fixing the label printer.

**Coming up**
- Photo shoot on Tuesday, 9 to 1, at the studio on 5th.
- We need someone to pick the final pictures by Friday.`, say: 'It came as a Word document, and asked what the notes leave open: 9.6k of what, and who picks the pictures.' },
  eth: { w: 'monitor', title: 'A watch on a price', s: 1, usd: .02, per: 'a day', ask: 'Tell me when ETH drops below $1,400', watch: true, text: `Watching ETH. It is $1,521 now. You hear from me when it is below $1,400.` },
};
/** What hangs together on one line, with how much of the line each takes. */
export const WALL = [
  ['Open it,', 'and click around', [['ferry', 19], ['bakery', 24], ['planets', 24], ['split', 20]]],
  ['Look,', 'and listen', [['room', 24], ['poster', 12], ['boats', 25], ['voice', 17], ['mug', 15]]],
  ['Know', 'before you decide', [['move', 21], ['tsla', 23], ['sales', 24], ['cities', 21]]],
  ['Send it,', 'or let it wait', [['letter', 29], ['update', 28], ['eth', 30]]],
];
