/** Finds wallets in this browser and signs in with one. */
export function watchWallets(set) {
  const found = new Map();
  const say = () => set([...found.values()]);
  const eth = (e) => {
    const { info, provider } = e.detail ?? {};
    if (!info?.rdns || !provider) return;
    const icon = /^data:image\//.test(info.icon ?? '') ? info.icon : '/a/eth.svg';
    found.set('eth:' + info.rdns, { key: 'eth:' + info.rdns, kind: 'eth', name: info.name, icon, provider });
    say();
  };
  window.addEventListener('eip6963:announceProvider', eth);
  window.dispatchEvent(new Event('eip6963:requestProvider'));
  // Wallets can load a little later than the page.
  const look = () => {
    for (const [name, p] of [['Phantom', window.phantom?.solana], ['Solflare', window.solflare], ['Backpack', window.backpack], ['Solana wallet', window.solana]]) {
      if (p?.connect && p.signMessage && ![...found.values()].some((w) => w.provider === p)) found.set('sol:' + name, { key: 'sol:' + name, kind: 'sol', name, icon: '/a/sol.svg', provider: p });
    }
    if (window.ethereum?.request && ![...found.values()].some((w) => w.kind === 'eth')) found.set('eth:injected', { key: 'eth:injected', kind: 'eth', name: window.ethereum.isMetaMask ? 'MetaMask' : 'Ethereum wallet', icon: '/a/eth.svg', provider: window.ethereum });
    if (found.size > 1 && [...found.values()].some((w) => w.kind === 'eth' && w.key !== 'eth:injected')) found.delete('eth:injected');
    say();
  };
  const timers = [300, 1200].map((t) => setTimeout(look, t));
  return () => {
    window.removeEventListener('eip6963:announceProvider', eth);
    timers.forEach(clearTimeout);
  };
}

const refused = (e) => e?.code === 4001 || /reject|denied|cancel/i.test(e?.message ?? '');
export async function walletSignIn(w, api) {
  try {
    if (w.kind === 'eth') {
      const [address] = await w.provider.request({ method: 'eth_requestAccounts' });
      const { id, message } = await api('auth/wallet', 'POST', { kind: 'eth', address });
      const hex = '0x' + [...new TextEncoder().encode(message)].map((b) => b.toString(16).padStart(2, '0')).join('');
      const signature = await w.provider.request({ method: 'personal_sign', params: [hex, address] });
      return await api('auth/wallet', 'POST', { id, signature });
    }
    const c = await w.provider.connect();
    const address = (c?.publicKey ?? w.provider.publicKey).toString();
    const { id, message } = await api('auth/wallet', 'POST', { kind: 'sol', address });
    const s = await w.provider.signMessage(new TextEncoder().encode(message), 'utf8');
    const bytes = s?.signature ?? s;
    return await api('auth/wallet', 'POST', { id, signature: btoa(String.fromCharCode(...bytes)) });
  } catch (e) {
    throw refused(e) ? new Error('You closed the request in your wallet. Nothing was signed.') : e;
  }
}
/** On a phone without a wallet in the browser: opens this page inside the wallet app. */
export const walletApps = () => {
  const here = location.host + '/sign-in';
  return [
    { name: 'Open in MetaMask', icon: '/a/eth.svg', href: 'https://metamask.app.link/dapp/' + here },
    { name: 'Open in Phantom', icon: '/a/sol.svg', href: 'https://phantom.app/ul/browse/' + encodeURIComponent('https://' + here) + '?ref=' + encodeURIComponent('https://' + location.host) },
  ];
};
