/**
 * X's iPhone app opens links in its own viewer with the post's bar (close,
 * address, replies, likes) docked at the bottom, about 128px tall. Sometimes
 * that bar sits over the page, so anything pinned to `bottom: 0` is hidden
 * under it; other times X shrinks the page to end above the bar. Before the
 * page paints, this sets `--covered-bottom` on `<html>` to the part of the bar
 * that overlaps the page; the pinned bars pad their bottom by it (0 elsewhere).
 *
 * The overlap is the bar's height less the room the page already gives up at
 * the bottom: the screen's height minus the page's, less the status bar above
 * the page (about 60px). It is never less than 48px, because even when X
 * shrinks the page its close button and address row float over the page's
 * bottom edge. It is worked out again whenever the page resizes.
 *
 * The viewer is a WKWebView, so its user agent has no `Safari/` token (Safari
 * and SFSafariViewController both have it). X marks it with "Twitter" in some
 * versions; otherwise the visit comes through t.co. The mark is kept for the
 * tab, since the referrer is gone after the first page. `?inapp=x` forces it,
 * to check the layout in any browser.
 */
const SCRIPT = `(function(){try{
var d=document.documentElement,s=window.sessionStorage,k='rh-x-in-app',u=navigator.userAgent;
var on=s.getItem(k)==='1'||/[?&]inapp=x(&|$)/.test(location.search);
if(!on&&/iPhone|iPad|iPod/.test(u)&&!/Safari\\//.test(u)){
var r='';try{r=new URL(document.referrer).hostname}catch(e){}
on=/Twitter/i.test(u)||r==='t.co';
}
if(!on)return;
s.setItem(k,'1');
var fit=function(){
var given=Math.max(0,screen.height-window.innerHeight-60);
d.style.setProperty('--covered-bottom',Math.max(48,128-given)+'px');
};
fit();window.addEventListener('resize',fit);
}catch(e){}})();`;

export default function XInAppBrowser() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
