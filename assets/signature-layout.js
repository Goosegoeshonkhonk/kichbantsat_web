import {prepare, layout} from './pretext.js';
// Pretext sizes editorial copy only. Forms retain native layout and validation.
await document.fonts.ready;
const cache=new WeakMap();
function sizeCopy(){document.querySelectorAll('.archive-card p,.dispatch-card p,.investigation-copy>p:not(.investigation-caption)').forEach(el=>{if(!el.clientWidth)return;const style=getComputedStyle(el);const key=el.textContent+'|'+style.font;let item=cache.get(el);if(!item||item.key!==key){item={key,handle:prepare(el.textContent,style.font)};cache.set(el,item)}const result=layout(item.handle,el.clientWidth,parseFloat(style.lineHeight));el.style.minHeight=Math.ceil(result.height)+'px'})}
let frame;function schedule(){cancelAnimationFrame(frame);frame=requestAnimationFrame(sizeCopy)}
new ResizeObserver(schedule).observe(document.getElementById('side-cust'));
new MutationObserver(schedule).observe(document.getElementById('side-cust'),{childList:true,subtree:true,characterData:true});
schedule();
