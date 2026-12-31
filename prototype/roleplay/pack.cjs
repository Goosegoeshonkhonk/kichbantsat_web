const fs=require('fs'),path=require('path');process.chdir(__dirname);
const read=f=>fs.readFileSync(f,'utf8'),data=f=>'data:'+({webp:'image/webp',jpg:'image/jpeg',woff2:'font/woff2'})[f.split('.').pop()]+';base64,'+fs.readFileSync('art/'+f).toString('base64');
let fonts='';
for(let [font,name,w] of [['barlow-condensed','Cond',600],['be-vietnam-pro','Be',400],['be-vietnam-pro','Be',600]])for(let language of ['latin','vietnamese'])fonts+='@font-face{font-family:'+name+';font-weight:'+w+';font-display:swap;src:url('+data(font+'-'+language+w+'.woff2')+') format("woff2");'+(language==='vietnamese'?'unicode-range:U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB;':'')+'}';
const art=Object.fromEntries(fs.readdirSync('art').filter(f=>!f.endsWith('woff2')).map(f=>[f,data(f)]));

const variables=':root{--trip:url("'+art['trip.webp']+'")}';
const css=fonts+variables+['sheets.css','style.css','responsive.css','pages.css','profile.css','venues.css','hosts.css'].map(read).join('\n');
const images=Object.fromEntries(Object.entries(art).filter(([k])=>k!=='trip.webp'));
const js='const images='+JSON.stringify(images)+';\n'+['catalog.js','board.js','extras.js','profile.js','venues.js','hosts.js','app.js','sheets.js'].map(read).join('\n');
new Function(js);
const file=read('frame.html').replace('/*STYLES*/',()=>css).replace('/*SCRIPT*/',()=>js);
fs.writeFileSync('../exports/kbs-nhap-vai.html',file+'<!--\n'+read('licenses.txt')+'\n-->');
