const loaves = [['Country sourdough', 7], ['Dark rye', 6.5], ['Seeded batard', 7.5], ['Cardamom bun', 4]], bag = {};
const list = document.querySelector('.list'), sum = document.querySelector('.bag');
function draw() {
  list.replaceChildren(...loaves.map(([name, price], i) => {
    const li = document.createElement('li'), b = document.createElement('button'), n = document.createElement('b');
    n.textContent = bag[i] || '+'; n.className = bag[i] ? 'on' : '';
    b.append(name, Object.assign(document.createElement('span'), { textContent: '$' + price.toFixed(2) }), n);
    b.onclick = () => { bag[i] = (bag[i] || 0) + 1; draw(); list.children[i].firstChild.focus(); };
    li.append(b); return li;
  }));
  const all = Object.entries(bag), total = all.reduce((t, [i, k]) => t + loaves[i][1] * k, 0);
  if (!all.length) return;
  const mail = document.createElement('a');
  mail.textContent = 'Send the order'; mail.href = 'mailto:hello@example.com?subject=Bread%20for%20tomorrow&body=' + encodeURIComponent(all.map(([i, k]) => k + ' ' + loaves[i][0]).join('\n'));
  sum.replaceChildren('Your bag: $' + total.toFixed(2), mail);
}
draw();
const d = new Date(), h = d.getHours(), w = d.getDay(), t = w === 6 ? [8, 14] : w > 1 ? [7, 15] : null;
document.querySelector('.now').textContent = t && h >= t[0] && h < t[1] ? 'We are open now.' : 'We are closed now.';
