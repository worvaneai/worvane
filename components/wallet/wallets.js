import { CHAINS } from '@/lib/money/coins';

/** Finds wallets in this browser and signs in with one. */
export function watchWallets(set) {
  const found = new Map(), old = earlier();
  if (old) found.set('wc', old);
  const say = () => set([...found.values()]);
  const eth = (e) => {
    const { info, provider } = e.detail ?? {};
    if (!info?.rdns || !provider) return;
    const icon = sign(String(info.name), /^data:image\//.test(info.icon ?? '') ? info.icon : '/a/eth.svg');
    found.set('eth:' + info.rdns, { key: 'eth:' + info.rdns, kind: 'eth', name: info.name, icon, provider });
    say();
  };
  // A wallet that was connected somewhere else on the page.
  const far = () => { const w = earlier(); if (w) found.set('wc', w); say(); };
  window.addEventListener('worvane:wallet', far);
  window.addEventListener('eip6963:announceProvider', eth);
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  // Wallets can load a little later than the page.
  const look = () => {
    for (const [name, p] of [['Phantom', window.phantom?.solana], ['Solflare', window.solflare], ['Backpack', window.backpack], ['Solana wallet', window.solana]]) {
      if (p?.connect && p.signMessage && ![...found.values()].some((w) => w.provider === p)) found.set('sol:' + name, { key: 'sol:' + name, kind: 'sol', name, icon: name === 'Phantom' ? '/a/w/phantom.svg' : '/a/sol.svg', provider: p });
    }
    if (window.ethereum?.request && ![...found.values()].some((w) => w.kind === 'eth' && !w.far)) found.set('eth:injected', { key: 'eth:injected', kind: 'eth', name: window.ethereum.isMetaMask ? 'MetaMask' : 'Ethereum wallet', icon: window.ethereum.isMetaMask ? '/a/w/metamask.svg' : '/a/eth.svg', provider: window.ethereum });
    if (found.size > 1 && [...found.values()].some((w) => w.kind === 'eth' && !w.far && w.key !== 'eth:injected')) found.delete('eth:injected');
    say();
  };
  const timers = [300, 1200].map((t) => setTimeout(look, t));
  return () => {
    window.removeEventListener('worvane:wallet', far);
    window.removeEventListener('eip6963:announceProvider', eth);
    timers.forEach(clearTimeout);
  };
}

const refused = (e) => e?.code === 4001 || /reject|denied|cancel/i.test(e?.message ?? '');
export async function walletSignIn(w, api, add = false) {
  try {
    if (w.kind === 'eth') {
      const [address] = await w.provider.request({ method: 'eth_requestAccounts' });
      const { id, message } = await api('auth/wallet', 'POST', { kind: 'eth', address, add });
      const hex = '0x' + [...new TextEncoder().encode(message)].map((b) => b.toString(16).padStart(2, '0')).join('');
      const signature = await w.provider.request({ method: 'personal_sign', params: [hex, address] });
      return await api('auth/wallet', 'POST', { id, signature });
    }
    const c = await w.provider.connect();
    const address = (c?.publicKey ?? w.provider.publicKey).toString();
    const { id, message } = await api('auth/wallet', 'POST', { kind: 'sol', address, add });
    const s = await w.provider.signMessage(new TextEncoder().encode(message), 'utf8');
    const bytes = s?.signature ?? s;
    return await api('auth/wallet', 'POST', { id, signature: btoa(String.fromCharCode(...bytes)) });
  } catch (e) {
    throw refused(e) ? new Error('You closed the request in your wallet. Nothing was signed.') : e;
  }
}
/* Wallets that are not in this browser: another app on the phone, or a phone beside the computer. They connect through WalletConnect, which Reown runs. */

export const REOWN = process.env.NEXT_PUBLIC_REOWN_ID ?? '';
export const isPhone = () => /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
const enc = encodeURIComponent;
/** `wc` opens the app with our request, `web` opens this page in the browser of the app, `get` is where it can be had. */
const APPS = [
  { id: 'metamask', name: 'MetaMask', get: 'https://metamask.io/download', base: 'https://metamask.app.link', web: (u) => 'https://metamask.app.link/dapp/' + u.replace(/^https?:\/\//, '') },
  { id: 'robinhood', name: 'Robinhood Wallet', get: 'https://robinhood.com/us/en/web3-wallet/', base: 'robinhood-wallet://', app: true, icon: '/a/net-robinhood.svg' },
  { id: 'rabby', name: 'Rabby', get: 'https://rabby.io', base: 'rabby://' },
  { id: 'phantom', name: 'Phantom', get: 'https://phantom.com/download', web: (u) => `https://phantom.app/ul/browse/${enc(u)}?ref=${enc(location.origin)}` },
  { id: 'coinbase', name: 'Coinbase Wallet', get: 'https://www.coinbase.com/wallet/downloads', web: (u) => 'https://go.cb-w.com/dapp?cb_url=' + enc(u) },
  { id: 'okx', name: 'OKX Wallet', get: 'https://web3.okx.com/download', base: 'okex://main', web: (u) => 'https://web3.okx.com/download?deeplink=' + enc('okx://wallet/dapp/url?dappUrl=' + enc(u)) },
  { id: 'rainbow', name: 'Rainbow', get: 'https://rainbow.me/download', base: 'https://rnbwapp.com' },
  { id: 'trust', name: 'Trust Wallet', get: 'https://trustwallet.com/download', base: 'https://link.trustwallet.com', web: (u) => 'https://link.trustwallet.com/open_url?coin_id=60&url=' + enc(u) },
].map((a) => ({ icon: `/a/w/${a.id}.svg`, ...a }));
const plain = (s) => s.toLowerCase().replace(/wallet|[^a-z]/g, '');
/** Our own sign of a wallet we know, else the one it gave. */
const sign = (name, other) => APPS.find((a) => plain(a.name) === plain(name))?.icon ?? other;
/** The wallets to show below the ones that were found. `link` leads into the app, or to where it can be had. */
export function otherWallets(found, uri, phone) {
  const page = location.origin + (/^\/(app|sign-in)/.test(location.pathname) ? location.pathname : '/app');
  return APPS.filter((a) => !found.some((w) => plain(w.name) === plain(a.name))).flatMap((a) => {
    if (!phone) return a.app ? [] : [{ ...a, link: a.get, how: 'Install' }];
    if (uri && a.base) return [{ ...a, link: a.base.replace(/\/+$/, '') + (a.base.endsWith('://') ? '//' : '/') + 'wc?uri=' + enc(uri), how: 'wc' }];
    return a.web ? [{ ...a, link: a.web(page), how: 'web' }] : [];
  });
}

const NOTE = 'worvane.wallet';
const memo = { get: () => { try { return JSON.parse(localStorage.getItem(NOTE) ?? 'null'); } catch { return null; } }, set: (v) => { try { if (v) localStorage.setItem(NOTE, JSON.stringify(v)); else localStorage.removeItem(NOTE); } catch {} } };
let live, plain1, modal1;
/** One connection for the whole page. With two of them the answer of a wallet can reach the one that did not ask, and is lost. */
const client = (modal) => (modal ? (modal1 ??= client(false).then((p) => begin(true, p.signer.client)).catch((e) => { modal1 = undefined; throw e; })) : (plain1 ??= begin(false).catch((e) => { plain1 = undefined; throw e; })));
async function begin(modal, shared) {
  const { EthereumProvider } = await import('@walletconnect/ethereum-provider');
  const nets = Object.values(CHAINS).filter((c) => c.native === 'ETH').sort((a, b) => Number(b.id === 4663) - Number(a.id === 4663));
  return EthereumProvider.init({
    projectId: REOWN, optionalChains: nets.map((c) => c.id), rpcMap: Object.fromEntries(nets.map((c) => [c.id, c.rpc])), showQrModal: modal, ...(shared && { client: shared }),
    metadata: { name: 'Worvane', description: 'AI workers, hired by the task', url: location.origin, icons: [location.origin + '/apple-icon.png'] },
    ...(modal && { qrModalOptions: { themeMode: 'dark', themeVariables: { '--w3m-accent': '#F0B48C', '--w3m-color-mix': '#12151B', '--w3m-color-mix-strength': 38, '--w3m-font-family': 'Schib, system-ui, sans-serif', '--w3m-border-radius-master': '1px', '--w3m-z-index': 999 } } }),
  });
}
const asWallet = (p) => { const m = p.session.peer.metadata, name = (m.name || 'Your wallet').slice(0, 30), icon = sign(name, m.icons?.find((x) => /^https:\/\//.test(x)) ?? '/a/w/walletconnect.svg'); memo.set({ name, icon }); live = p; window.dispatchEvent(new Event('worvane:wallet')); return { key: 'wc', kind: 'eth', name, icon, provider: p, far: true }; };
/** Offers a connection. `uri` is what an app or a QR code takes, `done` comes once the wallet has said yes. */
export async function offer(modal = false) {
  const p = await client(modal);
  const uri = new Promise((f) => { p.once('display_uri', f); });
  const done = p.connect().then(() => asWallet(p));
  done.catch(() => {});
  return { uri, done, stop: () => { if (!p.session) p.signer?.abortPairingAttempt?.(); } };
}
const CHOICE = 'WALLETCONNECT_DEEPLINK_CHOICE';
/** The app that was chosen is the one that later requests open. */
export const remember = (a) => { try { if (a) localStorage.setItem(CHOICE, JSON.stringify({ href: a.base, name: a.name })); else localStorage.removeItem(CHOICE); } catch {} };
/** Leads back into the app of the connected wallet, where a request waits. */
export function appLink() {
  const s = live?.session, to = s?.peer.metadata.redirect;
  let href; try { href = JSON.parse(localStorage.getItem(CHOICE) ?? 'null')?.href; } catch {}
  href ||= to?.native || to?.universal;
  return s && /^(https:\/\/|(?!javascript|data|vbscript|blob|file)[a-z][a-z0-9+.-]*:\/\/)/i.test(href ?? '') ? href.replace(/\/$/, '') + '/wc?sessionTopic=' + s.topic : '';
}
/** A wallet that was connected on an earlier visit. It is only asked when it is used. */
function earlier() {
  const m = REOWN && memo.get();
  return m && { ...m, key: 'wc', kind: 'eth', far: true, provider: { request: async (r) => {
    live ??= await client(false);
    if (!live.session) { live = undefined; memo.set(null); throw Object.assign(new Error('That wallet is no longer connected. Connect it again.'), { gone: true }); }
    return live.request(r);
  } } };
}

/** Puts the wallet on a network. */
async function toNet(w, id) {
  const chainId = '0x' + id.toString(16);
  if ((await w.provider.request({ method: 'eth_chainId' })) !== chainId) {
    try {
      await w.provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] });
    } catch (e) {
      if (refused(e)) throw e;
      // A wallet that does not know the network yet is asked to add it.
      const n = Object.values(CHAINS).find((x) => x.id === id);
      try {
        await w.provider.request({ method: 'wallet_addEthereumChain', params: [{ chainId, chainName: n.name, nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }, rpcUrls: [n.rpc], blockExplorerUrls: [n.scan.replace(/\/tx\/$/, '')] }] });
        await w.provider.request({ method: 'wallet_switchEthereumChain', params: [{ chainId }] });
      } catch (x) {
        if (refused(x)) throw x;
        throw new Error(`Switch your wallet to ${n.name}, then try again.`);
      }
    }
  }
}
/** Pays an order from a wallet. The user sees and confirms the amount there. */
export async function payWith(w, o, api) {
  try {
    if (w.kind === 'eth') {
      const [from] = await w.provider.request({ method: 'eth_requestAccounts' });
      await toNet(w, o.chainId);
      const pad = (h) => h.replace(/^0x/, '').toLowerCase().padStart(64, '0');
      const units = '0x' + BigInt(o.units).toString(16);
      const tx = await w.provider.request({ method: 'eth_sendTransaction', params: [o.token ? { from, to: o.token, value: '0x0', data: '0xa9059cbb' + pad(o.address) + pad(units) } : { from, to: o.address, value: units }] });
      return await api('pay/' + o.id, 'POST', { tx });
    }
    const c = await w.provider.connect();
    const from = (c?.publicKey ?? w.provider.publicKey).toString();
    const { tx } = await api('pay/' + o.id, 'POST', { from });
    const { Transaction } = await import('@solana/web3.js');
    const r = await w.provider.signAndSendTransaction(Transaction.from(Uint8Array.from(atob(tx), (x) => x.charCodeAt(0))));
    return await api('pay/' + o.id, 'POST', { tx: r.signature ?? r });
  } catch (e) {
    if (refused(e)) throw new Error('You closed the request in your wallet. Nothing was sent.');
    if (/insufficient/i.test(e?.message ?? '')) throw new Error('Your wallet does not hold enough for this payment and its network fee.');
    throw e;
  }
}

/** Moves tokens of the user's own, from their wallet: burns them, or sends them to `o.address`. `o` says which token, how many, and which wallets belong to the account. */
async function moveWith(w, o, burn) {
  try {
    const [from] = await w.provider.request({ method: 'eth_requestAccounts' });
    if (!o.wallets.includes(from.toLowerCase())) throw new Error(`This wallet does not belong to your account yet. Connect it under Account first${o.wallets[0] ? `, or use ${o.wallets[0].slice(0, 6)}...${o.wallets[0].slice(-4)}` : ''}.`);
    await toNet(w, o.chainId);
    const pad = (h) => h.replace(/^0x/, '').toLowerCase().padStart(64, '0'), units = BigInt(o.units);
    const has = await w.provider.request({ method: 'eth_call', params: [{ to: o.token, data: '0x70a08231' + pad(from) }, 'latest'] }).then(BigInt, () => units);
    if (has < units) throw new Error(`This wallet holds ${(has / 10n ** 18n).toLocaleString('en-US')} WORVANE on Robinhood Chain, and it takes ${(units / 10n ** 18n).toLocaleString('en-US')}.`);
    return await w.provider.request({ method: 'eth_sendTransaction', params: [{ from, to: o.token, value: '0x0', data: burn ? '0x42966c68' + pad(units.toString(16)) : '0xa9059cbb' + pad(o.address) + pad(units.toString(16)) }] });
  } catch (e) {
    if (refused(e)) throw new Error(`You closed the request in your wallet. Nothing was ${burn ? 'burned' : 'sent'}.`);
    if (/insufficient/i.test(e?.message ?? '')) throw new Error('Your wallet needs a little ETH on Robinhood Chain for the network fee.');
    throw e;
  }
}
export const burnWith = (w, o) => moveWith(w, o, true);
export const sendWith = (w, o) => moveWith(w, o, false);
