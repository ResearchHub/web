// Round 11: captcha cards built for comments. Numbered tiles, an icon and a caption each.
const COL = {
  blue: '#3971ff',
  gold: '#ffc83d',
  green: '#12985a',
  pink: '#e8336f',
  ink: '#1d1b2c',
  indigo: '#2b2275',
  orange: '#ff7a45',
  purple: '#7a5af8',
  teal: '#0d9488',
  brown: '#9a5b3c',
};
function HD(s, h, sub, hs = 118) {
  return `<div class=hd><div class=s>${s}</div><div class=h style="font-size:${hs}px">${h}</div>${sub ? `<div class=s style="font-size:33px;margin-top:16px;opacity:.95">${sub}</div>` : ''}</div>`;
}
function TILES(list) {
  return `<div class=g>${list
    .map(([bg, icon, cap], i) => {
      const c = COL[bg] || bg;
      return `<div class="t tt" style="background:${c}">${icon == '+' ? `<div class=ico style="color:${COL.blue};font:800 120px 'Bricolage Grotesque'">+</div>` : `<div class=ico>${ic(icon, 118, bg == 'gold' ? '#1d1b2c' : '#fff')}</div>`}<span class=cap>${cap}</span><b class=num>${i + 1}</b></div>`;
    })
    .join('')}</div>`;
}
function done() {
  document.fonts.ready.then(() =>
    setTimeout(() => {
      const k = document.getElementById('k');
      k.style.top = Math.max(20, (1350 - k.offsetHeight) / 2) + 'px';
      document.body.dataset.ready = 1;
    }, 120)
  );
}
