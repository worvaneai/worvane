import { isLater } from './workers';

/** The public pages of the workers: address, title and what a search engine shows. */
export const BY_PATH: Record<string, { id: string; title: string; text: string }> = {
  researcher: { id: 'researcher', title: 'Researcher: one answer with its sources', text: 'An AI worker that reads the sources, checks them against each other and tells you what it could not confirm. $0.08 a task.' },
  builder: { id: 'builder', title: 'Builder: websites from a sentence', text: 'An AI worker that makes websites and small web apps, tries them on a computer and a phone, and gives you a link. $1.00 a site.' },
  studio: { id: 'studio', title: 'Studio: pictures, short films and voices', text: 'An AI worker that makes pictures for $0.12, films with sound for $0.10 a second and a minute of voice for $0.15. You see the price first.' },
  'chain-analyst': { id: 'chain', title: 'Chain Analyst: tokens, wallets and transactions', text: 'An AI worker that reads who holds a token, what its contract can do and what a wallet did, on Robinhood Chain and five other networks. $0.08 a task.' },
  'data-analyst': { id: 'analyst', title: 'Data Analyst: clean sheets and charts', text: 'An AI worker that fixes a messy sheet, tells you what it changed and draws the chart. $0.06 a task.' },
  'web-monitor': { id: 'monitor', title: 'Web Monitor: alerts for pages, coins and wallets', text: 'An AI worker that watches a page, a coin or a wallet and writes to you when something happens. $0.02 a day.' },
  assistant: { id: 'assistant', title: isLater('google') ? (isLater('notion') ? 'Assistant: issues and code on GitHub' : 'Assistant: Notion and GitHub') : 'Assistant: calendar, sheets, notes and code', text: (isLater('assistant') ? 'Opens later. ' : '') + 'An AI worker that does errands in your apps and asks before it sends anything. $0.05 a task.' },
  writer: { id: 'writer', title: 'Writer: from notes to a finished page', text: 'An AI worker that turns rough notes into something you can send, and adds nothing you did not say. $0.06 a task.' },
};
