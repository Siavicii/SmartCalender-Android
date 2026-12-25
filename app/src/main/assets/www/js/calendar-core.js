// SmartCal calendar core: Jalali/Gregorian conversion math.
// Extracted from app.js (Phase 3 modularization, step 1). Loaded before
// app.js; defines globals used across the app. Covered by
// tests/calendar-core.test.mjs — keep behavior identical when editing.

const div=(a,b)=>~~(a/b),mod=(a,b)=>a-~~(a/b)*b;

// Jalali & Gregorian Math
function jalCal(jy){const br=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];let gy=jy+621,leapJ=-14,jp=br[0],jm,jump,leap,n,i;for(i=1;i<br.length;i++){jm=br[i];jump=jm-jp;if(jy<jm)break;leapJ+=div(jump,33)*8+div(mod(jump,33),4);jp=jm}n=jy-jp;leapJ+=div(n,33)*8+div(mod(n,33)+3,4);if(mod(jump,33)===4&&jump-n===4)leapJ++;let leapG=div(gy,4)-div((div(gy,100)+1)*3,4)-150,march=20+leapJ-leapG;if(jump-n<6)n=n-jump+div(jump+4,33)*33;leap=mod(mod(n+1,33)-1,4);if(leap===-1)leap=4;return{leap,gy,march}}
const isLeap=y=>jalCal(y).leap===0;
const mLen=(y,m)=>m<=6?31:m<=11?30:isLeap(y)?30:29;
const isValidJalaliDate=(y,m,d)=>Number.isInteger(y)&&Number.isInteger(m)&&Number.isInteger(d)&&m>=1&&m<=12&&d>=1&&d<=mLen(y,m);
const isValidGregorianDate=(y,m,d)=>{if(!Number.isInteger(y)||!Number.isInteger(m)||!Number.isInteger(d)||m<1||m>12||d<1)return false;const leap=(y%4===0&&y%100!==0)||y%400===0;return d<=[31,leap?29:28,31,30,31,30,31,31,30,31,30,31][m-1]};
const g2d=(gy,gm,gd)=>{let d=div((gy+div(gm-8,6)+100100)*1461,4)+div(153*mod(gm+9,12)+2,5)+gd-34840408;return d-div(div(gy+100100+div(gm-8,6),100)*3,4)+752};
function d2g(jdn){let j=4*jdn+139361631;j+=div(div(4*jdn+183187720,146097)*3,4)*4-3908;let i=div(mod(j,1461),4)*5+308,gd=div(mod(i,153),5)+1,gm=mod(div(i,153),12)+1,gy=div(j,1461)-100100+div(8-gm,6);return{gy,gm,gd}}
function j2d(jy,jm,jd){const r=jalCal(jy);return g2d(r.gy,3,r.march)+(jm-1)*31-div(jm,7)*(jm-7)+jd-1}
function d2j(jdn){let gy=d2g(jdn).gy,jy=gy-621,r=jalCal(jy),k=jdn-g2d(gy,3,r.march),jm,jd;if(k>=0){if(k<=185)return{jy,jm:1+div(k,31),jd:mod(k,31)+1};k-=186}else{jy--;k+=179;if(r.leap===1)k++}return{jy,jm:7+div(k,30),jd:mod(k,30)+1}}
const toG=(y,m,d)=>d2g(j2d(y,m,d)),toJ=(y,m,d)=>d2j(g2d(y,m,d));
const wDay=(y,m,d)=>{const g=toG(y,m,d);return(new Date(g.gy,g.gm-1,g.gd).getDay()+1)%7};
