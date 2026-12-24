// Round 5 bottom band: who, the study, the ask, and the button. dark=true for night pictures.
function BAND(dark = false, btn = 'Submit your theory') {
  const fg = dark ? '#fffaf2' : '#1d1b2c',
    bg = dark ? '#151132' : '#fffaf2',
    ac = dark ? '#ffc83d' : '#3971ff',
    logo = dark ? '../../public/icons/white_logo.png' : '../../public/logo_blue.png';
  return `<div class=abs style="left:0;right:0;bottom:0;height:262px;background:${bg};color:${fg};padding:30px 60px 0;display:flex;justify-content:space-between;align-items:center;gap:36px;z-index:5">
<div><img class=logo style="height:42px" src="${logo}"><div class=study style="font-size:35px;line-height:1.1;margin-top:14px">We're launching a large<br>consciousness study and<br><span style="color:${ac}">looking for your theory.</span></div></div>
<div class=btn style="margin-top:-24px;padding:28px 34px;font-size:46px;background:${ac};color:${dark ? '#151132' : '#fff'}">${btn}</div></div>`;
}
function ready() {
  document.body.insertAdjacentHTML('beforeend', BAND(document.body.dataset.dark == '1'));
  document.fonts.ready.then(() => setTimeout(() => (document.body.dataset.ready = 1), 100));
}
