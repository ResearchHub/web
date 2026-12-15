/**
 * X's iPhone app opens links in its own viewer and keeps the post docked over
 * the bottom of the page, without shrinking the page, so anything pinned to
 * `bottom: 0` sits underneath it. This marks `<html>` with `x-in-app` before
 * the page paints; globals.css then sets `--covered-bottom`, and the pinned
 * bars pad their bottom by it so their buttons sit above X's post.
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
if(on){s.setItem(k,'1');d.classList.add('x-in-app')}
}catch(e){}})();`;

export default function XInAppBrowser() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
