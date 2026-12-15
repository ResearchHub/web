// Shared captcha pieces: the nine tile pictures from H, a tile builder and small icons.
const arms = [
  [222, 196, 206, 120, 186, 96, 246],
  [236, 214, 246, 158, 236, 140, 296],
  [252, 244, 262, 208, 280, 212, 322],
  [264, 262, 262, 252, 300, 258, 330],
]
  .map(([x0, x1, y1, x2, y2, x3, y3]) =>
    [1, -1]
      .map((m) => {
        const X = (x) => 270 + (x - 270) * m;
        return `<path d="M${X(x0)} 176C${X(x1)} ${y1} ${X(x2)} ${y2} ${X(x3)} ${y3}" stroke-width=32 fill=none stroke-linecap=round />`;
      })
      .join('')
  )
  .join('');
const I = '#1d1b2c',
  P = '#fffaf2',
  Y = '#ffc83d',
  T = [
    ['#3971ff', `<path d="${headD(146, 146, 236)}" fill="${P}"/>`],
    [
      '#ffc83d',
      `<g transform="translate(-38 14) scale(.68)"><g fill="${I}"><path d="M190 110C130 70 96 130 104 196C110 236 152 236 172 196Z"/><path d="M350 110C410 70 444 130 436 196C430 236 388 236 368 196Z"/><path d="M270 66C350 66 372 116 372 166C372 190 340 204 334 236C328 276 300 288 270 288C240 288 212 276 206 236C200 204 168 190 168 166C168 116 190 66 270 66Z"/></g><g fill="${Y}"><circle cx=226 cy=152 r=13 /><circle cx=314 cy=152 r=13 /><path d="M240 206Q270 192 300 206Q296 236 270 238Q244 236 240 206Z"/></g></g>`,
    ],
    [
      '#12985a',
      `<g transform="translate(-135 -36)"><path d="M270 236C266 170 270 130 270 92" stroke="${P}" stroke-width=13 fill=none stroke-linecap=round /><g fill="${P}"><path d="M268 176C216 176 164 148 158 92C216 88 266 118 268 176Z"/><path d="M272 146C274 92 318 58 384 58C386 116 338 150 272 146Z"/><path d="M190 226H350L332 320H208Z"/></g></g>`,
    ],
    [
      '#e8336f',
      `<g transform="translate(-38 20) scale(.68)"><g fill="${P}" stroke="${P}">${arms}<path d="M270 34C342 34 366 90 350 140C344 162 340 190 270 196C200 190 196 162 190 140C174 90 198 34 270 34Z" stroke=none /></g><circle cx=236 cy=132 r=13 fill="${I}"/><circle cx=304 cy=132 r=13 fill="${I}"/></g>`,
    ],
    [
      '#1d1b2c',
      `<g transform="translate(-124 -25)"><g stroke="${Y}" stroke-width=14 stroke-linecap=round>${[206, 248, 292, 334].map((v) => `<path d="M${v} 44V272"/>`).join('')}${[94, 137, 180, 222].map((v) => `<path d="M156 ${v}H384"/>`).join('')}</g><rect x=176 y=64 width=188 height=188 rx=26 fill="${Y}"/><text x=268 y=194 text-anchor=middle font-family="Bricolage Grotesque" font-weight=800 font-size=104 letter-spacing=-3 fill="${I}">AI</text></g>`,
    ],
    [
      '#2b2275',
      `<path d="M128 40A92 92 0 1 0 232 168A74 74 0 0 1 128 40Z" fill="${Y}"/><g fill="none" stroke="${P}" stroke-width=13 stroke-linecap=round stroke-linejoin=round><path d="M184 42H232L184 98H232"/><path d="M176 122H204L176 156H204" stroke-width=10 /></g>`,
    ],
    [
      '#c9c4d8',
      `<path d="M40 214C36 168 76 108 128 92C176 78 236 124 256 176C268 208 262 222 246 224H54C46 224 41 222 40 214Z" fill="#6f6a86"/><path d="M128 92C112 128 122 150 152 168C176 182 172 206 166 224H246C262 222 268 208 256 176C236 124 176 78 128 92Z" fill="#544f6b"/>`,
    ],
    [
      '#f4ede0',
      `<g transform="translate(-62 22) scale(.78) rotate(-14 270 160)"><g fill="#3971ff" opacity=.55><ellipse cx=236 cy=92 rx=44 ry=78 transform="rotate(-24 236 92)"/><ellipse cx=312 cy=92 rx=44 ry=78 transform="rotate(22 312 92)"/></g><clipPath id=bb><path d="M150 186C150 130 220 126 280 126C350 126 408 152 420 186C408 222 350 248 280 248C220 248 150 242 150 186Z"/></clipPath><g clip-path="url(#bb)"><rect x=140 y=110 width=300 height=150 fill="${Y}"/><g fill="${I}"><rect x=140 y=110 width=76 height=150 /><rect x=256 y=110 width=36 height=150 /><rect x=330 y=110 width=34 height=150 /><rect x=396 y=110 width=40 height=150 /></g></g><circle cx=176 cy=176 r=9 fill="#f4ede0"/></g>`,
    ],
    [
      '#ff7a45',
      `<circle cx=146 cy=133 r=94 fill="${P}"/><path d="M82 186A84 84 0 1 1 210 186" fill=none stroke="#e8336f" stroke-width=15 stroke-linecap=round /><text x=146 y=164 text-anchor=middle font-family="Bricolage Grotesque" font-weight=800 font-size=76 letter-spacing=-2 fill="${I}">21°</text>`,
    ],
  ];

const CHECK = `<svg viewBox="0 0 60 60" style="position:absolute;left:4px;top:4px;width:66px;height:66px;z-index:2"><circle cx=30 cy=30 r=27 fill="#3971ff" stroke="#fff" stroke-width=5 /><path d="M18 31L27 40L43 22" stroke="#fff" stroke-width=6 fill=none stroke-linecap=round stroke-linejoin=round /></svg>`;
const QMARK = `<svg viewBox="0 0 60 60" style="position:absolute;left:4px;top:4px;width:66px;height:66px;z-index:2"><circle cx=30 cy=30 r=27 fill="#e8336f" stroke="#fff" stroke-width=5 /><text x=30 y=42 text-anchor=middle font-family="Bricolage Grotesque" font-weight=800 font-size=36 fill="#fff">?</text></svg>`;
// sel: false | true (blue tick, picture shrinks) | '?' (pink question mark)
function tile([c, s], sel) {
  if (!sel)
    return `<div class=t style="background:${c}"><svg viewBox="0 0 292 266" preserveAspectRatio="xMidYMid slice">${s}</svg></div>`;
  return `<div class=t style="background:#fff"><div style="position:absolute;inset:18px;background:${c};overflow:hidden"><svg viewBox="0 0 292 266" preserveAspectRatio="xMidYMid slice">${s}</svg></div>${sel == '?' ? QMARK : CHECK}</div>`;
}
// Footer for rounds 4+: the study, the ask for theories, and the button.
const FOOT = (btn = 'Submit proposal') =>
  `<div class=ft><div class=study style="font-size:37px;line-height:1.1">ResearchHub is launching a large consciousness study. <span style="color:var(--blue)">We're looking for your theory.</span></div><div class=btn style="padding:24px 30px;font-size:42px">${btn}</div></div>`;
// Brain picture tinted for a light background; calls back with a data URL.
function tintBrain(cb, a = [30, 26, 60], m = [132, 122, 168], b = [252, 248, 255]) {
  const im = new Image();
  im.onload = () => {
    const c = document.createElement('canvas');
    c.width = im.width;
    c.height = im.height;
    const g = c.getContext('2d');
    g.drawImage(im, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height),
      p = d.data;
    for (let i = 0; i < p.length; i += 4) {
      const v = Math.min(1, (p[i] / 255) * 1.04);
      for (let k = 0; k < 3; k++)
        p[i + k] = v < 0.5 ? a[k] + (m[k] - a[k]) * v * 2 : m[k] + (b[k] - m[k]) * (v - 0.5) * 2;
    }
    g.putImageData(d, 0, 0);
    cb(c.toDataURL());
  };
  im.src = BRAIN;
}
