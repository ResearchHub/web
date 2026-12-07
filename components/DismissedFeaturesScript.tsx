/**
 * Copies the features this browser has dismissed (`feature_<name>_dismissed`
 * in localStorage, written by `DismissedFeaturesProvider`) onto
 * `<html data-dismissed-features="a b">` before the first paint. A card that
 * is server-rendered can then hide itself with CSS before hydration, instead
 * of rendering nothing until mounted and pushing the page down when it
 * appears. Server-only: it belongs in the root layout's `<head>`.
 */
const SCRIPT = `try{var s=window.localStorage,d=[];for(var i=0;i<s.length;i++){var k=s.key(i);if(k&&k.indexOf('feature_')===0&&k.slice(-10)==='_dismissed'&&s.getItem(k)==='true')d.push(k.slice(8,-10))}if(d.length)document.documentElement.setAttribute('data-dismissed-features',d.join(' '))}catch(e){}`;

export function DismissedFeaturesScript() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />;
}
