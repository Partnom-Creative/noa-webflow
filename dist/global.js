"use strict";(()=>{var Le=Object.defineProperty;var Rt=(e,t,r)=>t in e?Le(e,t,{enumerable:!0,configurable:!0,writable:!0,value:r}):e[t]=r;var le=(e,t)=>()=>(e&&(t=e(e=0)),t);var At=(e,t)=>{for(var r in t)Le(e,r,{get:t[r],enumerable:!0})};var d=(e,t,r)=>Rt(e,typeof t!="symbol"?t+"":t,r);var $,I,qt,$t,Xt,nt=le(()=>{"use strict";$=window;$.gsap||console.error("[noa] GSAP not found. Turn on GSAP (and ScrollTrigger, SplitText, CustomEase) in Webflow Site settings, then publish.");I=$.gsap,qt=$.ScrollTrigger,$t=$.SplitText,Xt=$.CustomEase;if(I){let e=[qt,$t,Xt].filter(Boolean);e.length&&I.registerPlugin(...e)}});function at(e){if(!document.documentElement.hasAttribute("data-page-entering")){e();return}document.addEventListener("noa:page-enter",()=>e(),{once:!0})}var st=le(()=>{"use strict"});var be={};At(be,{DEFAULTS:()=>L,initGradientReveals:()=>Zt,initReveal:()=>ft,setSweep:()=>dt,toAngle:()=>ut});function k(e,t){var r=parseFloat(e);return isNaN(r)?t:r}function jt(e,t){var r=k(e,NaN);return isNaN(r)?t:/ms\s*$/i.test(e)||!/s\s*$/i.test(e)&&r>=10?r/1e3:r}function ut(e){return e in lt?lt[e]:k(e,k(L.dir,90))}function Se(e){var t=function(r){return e.getAttribute("data-anm-reveal-"+r)};return{angle:ut((e.getAttribute("data-anm-reveal")||L.dir).trim()),duration:Math.max(.01,k(t("duration"),L.duration)),delay:Math.max(0,jt(t("delay"),L.delay)),soft:Math.min(2,Math.max(.05,k(t("soft"),L.soft))),color:t("color")||L.color,ease:t("ease")||L.ease,start:Math.min(100,Math.max(0,k(t("start"),L.start))),once:t("once")!=null&&t("once")!=="false"}}function Yt(e,t){var r=e.getBoundingClientRect(),i=document.createRange();i.selectNodeContents(e);var n=[].filter.call(i.getClientRects(),function(u){return u.width&&u.height}),s=t*Math.PI/180,o=Math.sin(s),a=-Math.cos(s),c=Math.abs(r.width*o)+Math.abs(r.height*a);if(!n.length||!c)return{lo:0,hi:1};var l=1/0,f=-1/0;return n.forEach(function(u){[[u.left,u.top],[u.right,u.top],[u.left,u.bottom],[u.right,u.bottom]].forEach(function(m){var h=((m[0]-r.left-r.width/2)*o+(m[1]-r.top-r.height/2)*a)/c+.5;l=Math.min(l,h),f=Math.max(f,h)})}),{lo:l,hi:f}}function dt(e,t,r){var i=r?{lo:0,hi:1}:Yt(e,t.angle);I.set(e,{"--gr-a":t.angle+"deg","--gr-lo":i.lo,"--gr-hi":i.hi,"--gr-b":t.soft*(i.hi-i.lo),"--gr-c":t.color==="none"?"currentColor":t.color})}function ft(e){if(e.anmReveal)return;if(e.matches('[data-anm-reveal="off"], [data-anm-text-fill], [data-anm-counter], [data-anm-count]')){e.setAttribute("data-anm-reveal-ready","");return}var t=e;if(e.querySelector(ct)||e.matches(ct))e.setAttribute("data-anm-reveal-mask","");else{for(t=document.createElement("span"),t.setAttribute("data-anm-reveal-part",getComputedStyle(e).display==="inline"?"inline":"");e.firstChild;)t.appendChild(e.firstChild);e.appendChild(t)}var r=null,i=!1,n=!1;function s(){r&&(r.kill(),r=null),i=!0,n=!1,t.setAttribute("data-anm-reveal-done","")}function o(){r&&(r.kill(),r=null),i=!1,n=!1,t.removeAttribute("data-anm-reveal-done"),I.set(t,{"--gr-p":0})}function a(){return parseFloat(getComputedStyle(t).getPropertyValue("--gr-p"))||0}function c(){var h=n?a():0;o(),i=!0;var g=Se(e);dt(t,g),r=I.fromTo(t,{"--gr-p":h},{"--gr-p":1,duration:g.duration*(1-h),delay:h?0:g.delay,ease:g.ease,onComplete:s})}function l(){if(i){var h=t.hasAttribute("data-anm-reveal-done")?1:a();o(),n=!0,r=I.fromTo(t,{"--gr-p":h},{"--gr-p":0,duration:Se(e).duration*.4*h,ease:"sine.inOut",onComplete:o})}}var f=e.anmReveal={play:c,reset:o,hide:l,finish:s,held:!1};o(),e.setAttribute("data-anm-reveal-ready","");var u=Se(e),m=function(h){i||f.held||(h.boundingClientRect.bottom<=0?s():c())};new IntersectionObserver(function(h){var g=h[h.length-1];g.isIntersecting&&m(g)},{rootMargin:"100000px 0px -"+(100-u.start)+"% 0px"}).observe(e),new IntersectionObserver(function(h){var g=h[h.length-1],y=g.boundingClientRect.top;if(!g.isIntersecting){i&&!f.held&&!u.once&&y>0&&o();return}var x=document.documentElement.scrollHeight-innerHeight-scrollY;y-x>innerHeight*u.start/100&&m(g)},{rootMargin:"100000px 0px 0px 0px"}).observe(e)}function Zt(e){var t=[].slice.call((e||document).querySelectorAll("[data-anm-reveal]"));if(!t.length||!I||window.matchMedia("(prefers-reduced-motion: reduce)").matches){t.forEach(function(i){i.setAttribute("data-anm-reveal-ready","")});return}var r=function(){at(function(){t.forEach(ft)})};document.fonts&&document.fonts.ready?document.fonts.ready.then(r):r()}var L,lt,ct,ye=le(()=>{"use strict";nt();st();L={dir:"125",duration:1.4,delay:0,soft:.5,color:"#5f8a4a",ease:"sine.inOut",start:70},lt={right:90,left:270,down:180,up:0,diagonal:135,"diagonal-up":45},ct="img, picture, video, canvas, svg, iframe, button, input"});function Te(e){document.readyState==="loading"?document.addEventListener("DOMContentLoaded",e):e()}var ce="http://www.w3.org/2000/svg",Me=[[0,"to",1],[.45,"from",1],[.6,"from",.85],[.75,"from",.5],[.9,"from",.15],[1,"from",0]];function Pe(e,t){var r="mark-wipe-"+(window.noaMarks=(window.noaMarks||0)+1),i=document.createElementNS(ce,"defs"),n=document.createElementNS(ce,"linearGradient");n.id=r,n.setAttribute("gradientUnits","userSpaceOnUse");var s=Me.map(function(l){var f=document.createElementNS(ce,"stop");return f.setAttribute("offset",l[0]),f.setAttribute("stop-opacity",l[2]),n.appendChild(f)});i.appendChild(n),e.insertBefore(i,e.firstChild);var o=null,a=0;function c(l){if(a=l,!!o){var f=e.viewBox.baseVal,u=o.angle*Math.PI/180,m=Math.sin(u),h=-Math.cos(u),g=Math.abs(f.width*m)+Math.abs(f.height*h),y=l*(1+o.soft)-o.soft;[y,y+o.soft].forEach(function(x,O){n.setAttribute("x"+(O+1),(f.x+f.width/2+m*g*(x-.5)).toFixed(3)),n.setAttribute("y"+(O+1),(f.y+f.height/2+h*g*(x-.5)).toFixed(3))})}}return{configure:function(l){o=l,s.forEach(function(f,u){f.style.stopColor=o[Me[u][1]]}),t.forEach(function(f){f.style.fill="url(#"+r+")"}),c(a)},set:c,off:function(){o=null,t.forEach(function(l){l.style.fill=""})}}}var T="#181c16",Q="#d6f0d2",ue="80px",de="noa:page-transition",ee="noa:page-swipe";var Ue=()=>{let e=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${fe}"><path fill="${Q}" d="${he}"/></svg>`;return`html[data-page-cover]{background:${T}}html[data-page-cover]::before{content:"";position:fixed;inset:0;z-index:2147483000;background:${T} url("data:image/svg+xml,${encodeURIComponent(e)}") center/${ue} auto no-repeat}`},fe="0 0 24 21.6075",he="M24 10.8038C24 9.10975 22.6267 7.73646 20.9327 7.73642C19.3241 7.73637 18.3188 5.99496 19.1231 4.60188L19.1222 4.60242C19.1224 4.60212 19.1226 4.60184 19.1227 4.60155C19.9697 3.13446 19.4671 1.25849 18 0.411476C16.5329 -0.435565 14.6569 0.0671099 13.8099 1.5342C12.9629 3.00129 13.4655 4.87725 14.9326 5.72427C15.4171 6.00398 15.9461 6.13563 16.468 6.13486L16.4664 6.13573C18.075 6.13569 19.0805 7.87705 18.2762 9.27017L18.2768 9.2698C18.0156 9.72114 17.8653 10.2448 17.8653 10.8038C17.8653 11.3628 18.0156 11.8864 18.2768 12.3377L18.2762 12.3374C19.0805 13.7305 18.075 15.4719 16.4664 15.4718L16.468 15.4727H16.4647L16.4662 15.4718C14.8576 15.4719 13.8522 13.7305 14.6565 12.3374L14.6558 12.3377C14.9171 11.8864 15.0673 11.3628 15.0673 10.8038C15.0673 9.10976 13.6941 7.73647 12.0001 7.73643C10.3914 7.73638 9.38613 5.99497 10.1905 4.60189L10.1889 4.60278C10.7184 3.68489 10.758 2.51785 10.1901 1.53421C9.34307 0.0670938 7.46709 -0.435573 5.99999 0.411468C4.53289 1.25848 4.03022 3.13446 4.87724 4.60154C4.87743 4.60184 4.87764 4.60212 4.87779 4.60241L4.87684 4.60187C5.6812 5.99496 4.67586 7.73636 3.06726 7.73641C1.37322 7.73645 0 9.10974 0 10.8038C0 12.4978 1.37322 13.8711 3.06726 13.8711C4.67586 13.8712 5.68121 15.6126 4.87684 17.0057L4.87779 17.0051C4.87763 17.0054 4.87743 17.0057 4.87724 17.006C4.03022 18.4731 4.53289 20.349 5.99999 21.1961C7.46709 22.0431 9.34306 21.5404 10.1901 20.0734C11.0371 18.6063 10.5344 16.7303 9.06733 15.8833C8.58287 15.6035 8.05388 15.4719 7.53205 15.4727L7.53356 15.4718C5.92496 15.4718 4.91951 13.7305 5.72378 12.3374L5.72315 12.3377C5.9844 11.8864 6.13469 11.3628 6.13469 10.8038C6.13469 10.2447 5.9844 9.72112 5.72315 9.26978L5.72378 9.27016C4.91951 7.87703 5.92496 6.13567 7.53356 6.13572L7.53205 6.13484C7.53312 6.13484 7.5342 6.13484 7.53527 6.13484L7.53376 6.13572C9.14236 6.13568 10.1478 7.87704 9.34354 9.27016L9.34417 9.26979C9.08292 9.72113 8.93263 10.2448 8.93263 10.8038C8.93263 12.4978 10.3059 13.8711 11.9999 13.8711C13.6085 13.8712 14.6138 15.6126 13.8095 17.0057L13.811 17.0048C13.2816 17.9227 13.242 19.0897 13.8099 20.0734C14.6569 21.5404 16.5329 22.0431 18 21.1961C19.4671 20.349 19.9697 18.4731 19.1227 17.006C19.1225 17.0057 19.1224 17.0054 19.1222 17.0051L19.1231 17.0057C18.3188 15.6126 19.3241 13.8712 20.9327 13.8711C22.6267 13.8711 24 12.4978 24 10.8038Z";var Ie="noa:scroll",Ot=8e3,Fe=e=>e.pathname+e.search,A=null;function Be(){try{return JSON.parse(sessionStorage.getItem(Ie))||{}}catch{return{}}}function N(){if(!A)return;let e=Be();e[A.key]=Math.round(window.scrollY);try{sessionStorage.setItem(Ie,JSON.stringify(e))}catch{}}function te(){if(history.scrollRestoration!=="manual")return;let e=A&&Be()[A.key],t=e===void 0&&location.hash&&document.getElementById(decodeURIComponent(location.hash.slice(1)));t?t.scrollIntoView():window.scrollTo({top:e||0,behavior:"instant"})}var ze=()=>Math.random().toString(36).slice(2,10);function me(){A=history.state&&history.state.noa||null,!A&&(A={key:ze(),i:0},history.replaceState({...history.state,noa:A},""))}function Ve(e){N(),history.scrollRestoration="manual",A={key:ze(),i:A.i+1},history.pushState({noa:A},"",e)}var pe=()=>window.noaSwap?window.noaSwap.path:(window.noaSwap={path:Fe(location)}).path,re=()=>Fe(location);async function Ge(e){if(navigator.connection&&/2g/.test(navigator.connection.effectiveType||""))return null;let r=new AbortController,i=setTimeout(()=>r.abort(),Ot);try{let n=await fetch(e,{credentials:"same-origin",signal:r.signal}),s=new URL(n.url);if(!n.ok||s.origin!==location.origin||!/text\/html/.test(n.headers.get("content-type")||""))return null;let o=await n.text(),a=document.documentElement.getAttribute("data-wf-site");return!a||!o.includes(`data-wf-site="${a}"`)?null:(s.hash=new URL(e,location.href).hash,{html:o,url:s.href})}catch{return null}finally{clearTimeout(i)}}function Ct(){try{window.ScrollTrigger&&window.ScrollTrigger.killAll()}catch{}try{window.UnicornStudio&&window.UnicornStudio.destroy&&window.UnicornStudio.destroy()}catch{}for(let e=window.setTimeout(()=>{},0);e>0;e--)window.clearTimeout(e);for(let e=window.requestAnimationFrame(()=>{});e>0;e--)window.cancelAnimationFrame(e);["gsap","ScrollTrigger","SplitText","CustomEase","Webflow","jQuery","$"].forEach(e=>{try{delete window[e]}catch{window[e]=void 0}}),Object.keys(window).filter(e=>/^webpackChunk/.test(e)).forEach(e=>{try{delete window[e]}catch{window[e]=void 0}})}async function ke(e){let t=re();[document.documentElement,document.body].forEach(i=>i.style.setProperty("background",T,"important")),await new Promise(i=>{setTimeout(i,50)});let r=e.replace(/<html\b/i,"<html data-page-cover data-page-entering").replace(/<head\b[^>]*>/i,i=>`${i}<style>${Ue()}</style>`);window.noaSwap={path:t,fresh:!0},Ct(),window.scrollTo({top:0,behavior:"instant"}),document.open(),document.write(r),document.close()}var ie=950,Lt=.5,De=500,Tt=250,Mt=150,Pt=900,Ut=.5,It=.3,Ft=3e3,Bt="#4b5e42",V=40,zt=.3,Ne=28,We=1.5,He=-.2,qe={s:.2,q:2},$e={s:.5,q:2},B={b:.3,s:.56,q:2.6},W=.42,ge=.9,Xe=1.7,M=96,Vt=1.5,Qe=.92,z=.5,P=(e,t,r)=>e+(t-e)*r,et=e=>.5-Math.cos(Math.PI*e)/2,je=e=>[1,3,5].map(t=>parseInt(e.slice(t,t+2),16)),Gt=(()=>{let e=(s,o,a)=>s.map((c,l)=>P(c,o[l],a)),t=je(Bt),r=[249,250,247],i=je(T),n=[e(t,r,.82),e(t,r,.45),t,e(t,i,.55),i];return Array.from({length:V},(s,o)=>{let a=(o+.5)/(V+.5)*(n.length-1),c=Math.min(n.length-2,Math.floor(a));return`rgba(${n[c].map((f,u)=>Math.round(P(f,n[c+1][u],a-c))).join(",")},${et(Math.min(1,(o+1)/(V*zt))).toFixed(3)})`})})();function we(){let e=document.createElement("div");e.className="pt_cover",e.setAttribute("aria-hidden","true"),e.innerHTML=`<canvas class="pt_canvas"></canvas><svg class="pt_logo" viewBox="${fe}"><path fill="${Q}" d="${he}"/></svg>`;let t=e.firstChild,r=e.lastChild;r.style.width=ue;let i=t.getContext("2d"),n=Pe(r,[r.querySelector("path")]),s=p=>p.preventDefault();e.addEventListener("wheel",s,{passive:!1}),e.addEventListener("touchmove",s,{passive:!1}),document.documentElement.appendChild(e);let o=Math.ceil(Ne*(1+We)*2),a=new Float32Array(M+1),c,l,f,u,m=[0,!1];function h(){c=e.clientWidth||1,l=e.clientHeight||1,f=Math.max(c,l*.9),Object.assign(t.style,{left:-o+"px",top:-o+"px",width:c+2*o+"px",height:l+2*o+"px"}),t.width=Math.round((c+2*o)*z),t.height=Math.round((l+2*o)*z);let p=ge**Xe;u=Math.max(...[qe,$e].map(w=>{let E=P(w.s,B.s,ge)*f,R=P(w.q,B.q,ge);return((1+o/l)/W-P(He,B.b,p))/Math.exp(-.5*((c/2+o)/E)**R)/p}))}function g(p,w,E){let R=b=>-o+b/M*(c+2*o),C=b=>E?b:l-b;i.beginPath();for(let b=0;b<=M;b++)i.lineTo(R(b),C(p*a[b]));for(let b=M;b>=0;b--)i.lineTo(R(b),C(w===null?-o-l:w*a[b]-Vt));i.closePath(),i.fill()}function y(p,w){m=[p,w];let E=w?$e:qe,R=p**Xe,C=u*R,b=P(He,B.b,R),j=P(E.s,B.s,p)*f,Y=P(E.q,B.q,p);for(let _=0;_<=M;_++){let F=Math.abs(-o+_/M*(c+2*o)-c/2)/j;a[_]=(C*Math.exp(-.5*F**Y)+b)*l}t.style.filter=`blur(${Math.round(Ne*(1+We*R)*2)/2}px)`,i.setTransform(z,0,0,z,o*z,o*z),i.clearRect(-o,-o,c+2*o,l+2*o);let v=p>=1||W*a[0]>=l+o;if(e.style.background=v?T:"",!v){for(let _=0;_<V;_++)i.fillStyle=Gt[_],g(1-(1-W)*_/V,1-(1-W)*(_+1)/V,w);i.fillStyle=T,g(W,null,w)}}let x=p=>{let w=Math.round((p+o)/(c+2*o)*M);return a[Math.min(M,Math.max(0,w))]*It},O=()=>{h(),y(m[0],m[1])};return window.addEventListener("resize",O),h(),n.configure({angle:125,soft:.6,from:"#f9f9f3",to:Q}),{draw:y,edge:x,logoIn:p=>{r.style.opacity=1,p<1?n.set(p):n.off()},logoOpacity:p=>{r.style.opacity=p},remove(){window.removeEventListener("resize",O),e.remove()}}}function xe(e,t){return new Promise(r=>{let i=0,n=null,s=!1,o=()=>{s||(s=!0,clearTimeout(a),t(1),r())},a=setTimeout(o,e*3+500);t(0),requestAnimationFrame(function c(l){if(!s){if(n!==null&&(i+=Math.min(50,l-n)),n=l,i>=e){o();return}t(i/e),requestAnimationFrame(c)}})})}var Ye=e=>new Promise(t=>{setTimeout(t,e)}),G=document.documentElement,S=null,U=!1;function q(){S&&S.remove(),S=null,U=!1}var ve=null;async function oe(e,{back:t=!1,covered:r=!1}={}){if(ve={href:e,back:t,page:Ge(e)},U)return;U=!0,r=r||G.hasAttribute("data-page-entering"),S&&S.remove();let i=S=we();if(r)G.removeAttribute("data-page-cover"),i.draw(1,!1),i.logoIn(1);else{i.logoOpacity(0);let o=ie*Lt,a=Math.max(ie,o+De);await xe(a,c=>{let l=c*a;i.draw(l<ie?Qe*(l/ie):1,!1),l>=o&&i.logoIn(et(Math.min(1,(l-o)/De)))})}let n,s;do n=ve,s=await n.page;while(n!==ve);if(s){n.back||Ve(s.url),ke(s.html);return}N();try{sessionStorage.setItem(de,String(Date.now()))}catch{}n.back?location.reload():location.href=n.href,setTimeout(()=>{S===i&&q()},12e3)}function tt(){G.hasAttribute("data-page-entering")&&(G.removeAttribute("data-page-entering"),document.dispatchEvent(new Event("noa:page-enter")))}function rt(){return S&&S.remove(),S=we(),S.draw(1,!0),S.logoIn(1),S}async function it(){let e=rt();G.removeAttribute("data-page-cover"),await Promise.all([Ye(Tt),Promise.race([Promise.all([window.noaPageReady,document.fonts&&document.fonts.ready]),Ye(Ft)])]),S===e&&(te(),await xe(Mt,t=>e.logoOpacity(1-t)),S===e&&(await xe(Pt,t=>{S===e&&(e.draw(Qe*(1-t),!0),t>=Ut&&tt(),document.dispatchEvent(new CustomEvent("noa:page-uncover",{detail:{edge:t<1?e.edge:()=>-1/0}})))}),S===e&&q()))}var Ze=40,ne=0;function Ke(){if(!(Date.now()-ne<100)){ne=Date.now();try{sessionStorage.setItem(ee,String(ne))}catch{}}}function kt(){window.addEventListener("touchstart",e=>{let t=e.touches[0].clientX;(t<Ze||t>window.innerWidth-Ze)&&Ke()},{passive:!0}),window.addEventListener("wheel",e=>{e.target.closest&&e.target.closest("[data-anm-team-band]")||Math.abs(e.deltaX)>Math.abs(e.deltaY)&&Ke()},{passive:!0})}var H=()=>matchMedia("(prefers-reduced-motion: reduce)").matches;function Dt(e){N(),e.persisted&&(H()?q():rt())}function Nt(e){if(!e.persisted)return;let t=0;try{t=Number(sessionStorage.getItem(ee)),sessionStorage.removeItem(ee),sessionStorage.removeItem(de)}catch{}U=!1,H()||Date.now()-t<2500?(q(),tt()):it()}function Wt(e){if(re()===pe()&&!U){me();return}if(U||N(),H()){location.reload();return}let t="hasUAVisualTransition"in e?e.hasUAVisualTransition:Date.now()-ne<2500;oe(location.href,{back:!0,covered:t})}function Ht(e){if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return null;let t=e.target.closest&&e.target.closest("a[href]");if(!t||t.hasAttribute("download")||t.target&&t.target!=="_self"||t.closest("[data-no-transition]"))return null;let r=new URL(t.href,location.href);return r.origin!==location.origin||r.pathname===location.pathname&&r.search===location.search||/\.(?!html?$)[a-z0-9]{2,5}$/i.test(r.pathname)?null:r.href}function ot(){let e=pe()!==re();me(),e?oe(location.href,{back:!0,covered:!0}):G.hasAttribute("data-page-cover")?it():document.readyState!=="complete"?window.addEventListener("load",te,{once:!0}):te(),window.addEventListener("click",t=>{if(U){t.target.closest&&t.target.closest("a[href]")&&t.preventDefault();return}if(H())return;let r=Ht(t);r&&(t.preventDefault(),oe(r))}),kt(),window.addEventListener("popstate",Wt),window.addEventListener("pagehide",Dt),window.addEventListener("pageshow",Nt),window.noaTransition={go(t){let r=new URL(t,location.href);H()||r.origin!==location.origin?location.href=r.href:U||oe(r.href)},scrub(t){S=S||we(),S.logoOpacity(t===1?1:0),t===1&&S.logoIn(1),S.draw(t<=1?t:2-t,t>1)},clear:q}}var ht="(max-width: 767px)";var Kt=".nav_menu_label, .nav_menu_link, .nav_menu_address > *",Jt="[data-anm-ffg-item]";function Qt(e){if(e.matches(".nav_menu_label"))return e.setAttribute("data-anm-reveal-mask",""),{line:e,pieces:[e],rises:!1};let t=document.createElement("span"),r=e.querySelector("[data-nav-count]");return t.append(...[...e.childNodes].filter(i=>i!==r)),e.prepend(t),e.matches(".nav_menu_link")?t.setAttribute("data-anm-reveal-part","inline"):(t.setAttribute("data-anm-reveal-mask",""),t.style.display="block"),r?.setAttribute("data-anm-reveal-mask",""),{line:e,pieces:r?[t,r]:[t],rises:!0}}async function _e(e){for(let t of e.querySelectorAll("[data-nav-count]")){let r=`noa-count-${t.dataset.navCount}`;try{let i=sessionStorage.getItem(r);if(!i){let n=await(await fetch(t.closest("a").href)).text();if(i=new DOMParser().parseFromString(n,"text/html").querySelectorAll(Jt).length,!i)continue;sessionStorage.setItem(r,i)}t.textContent=t.textContent.replace(/\d+/,i)}catch{}}}function mt(){let e=document.querySelector("[data-nav-toggle]"),t=document.querySelector("[data-nav-menu]");if(!e||!t)return;let r=document.documentElement,i=e.querySelectorAll("[data-nav-toggle-text]"),n=e.closest("nav"),s=[...document.body.children].filter(u=>!u.contains(n)).concat(n.querySelector(".nav_ticker_wrap")||[]),o=[],a=!1,c=null;Promise.resolve().then(()=>(ye(),be)).then(({setSweep:u,DEFAULTS:m})=>{let h=window.gsap;if(!h||a)return;let g=[...t.querySelectorAll(Kt)].map(Qt),y=g.flatMap(p=>p.pieces);y.forEach(p=>u(p,{angle:Number(m.dir),soft:m.soft,color:m.color},!0));let x=p=>{y.forEach(w=>w.toggleAttribute("data-anm-reveal-done",p)),g.forEach(w=>{w.rises&&(w.line.style.clipPath=p?"":"inset(-0.1em -0.5em)")})};x(!1),c=h.timeline({paused:!0,onUpdate(){this.progress()<1&&x(!1)},onComplete:()=>x(!0),onReverseComplete:()=>t.classList.remove("is-active")}).fromTo(t,{clipPath:"inset(0% 0% 100% 0%)"},{clipPath:"inset(0% 0% 0% 0%)",duration:.8,ease:"power3.inOut"},0),g.forEach((p,w)=>{let E=.35+w*.06;c.fromTo(p.pieces,{"--gr-p":0},{"--gr-p":1,duration:.6,ease:"sine.inOut",stagger:.25},E),p.rises&&c.fromTo(p.pieces,{y:parseFloat(getComputedStyle(p.line).lineHeight)*1.1},{y:0,duration:1,ease:"power2.out"},E)});let O=t.querySelector(".nav_contact.is-menu");O&&c.fromTo(O,{yPercent:150},{yPercent:0,duration:.8,ease:"power3.out"},.7)}),matchMedia(ht).matches&&(window.requestIdleCallback||setTimeout)(()=>_e(t));function l(u,m){if(u===a){m&&!a&&f();return}if(a=u,i.forEach((h,g)=>h.classList.toggle("is-active",g===Number(a))),e.setAttribute("aria-expanded",String(a)),r.classList.toggle("nav-menu-open",a),t.inert=!a,a&&(o=s.filter(h=>!h.inert)),o.forEach(h=>{h.inert=a}),a){if(t.classList.contains("is-active")||(t.classList.add("is-active"),t.scrollTop=0),!c)return;matchMedia("(prefers-reduced-motion: reduce)").matches?c.pause().reversed(!1).progress(1):c.timeScale(1).play()}else m||!c||matchMedia("(prefers-reduced-motion: reduce)").matches?f():c.timeScale(1.5).reverse()}function f(){c&&c.pause(0),t.classList.remove("is-active")}e.addEventListener("click",u=>{u.preventDefault(),l(!a)}),e.addEventListener("keydown",u=>{u.key===" "&&(u.preventDefault(),l(!a))}),document.addEventListener("keydown",u=>{u.key==="Escape"&&a&&(l(!1),e.focus())}),t.addEventListener("click",u=>{u.target.closest('a[href^="#"]')&&l(!1)}),matchMedia(ht).addEventListener("change",u=>{u.matches||l(!1,!0)}),window.addEventListener("pagehide",()=>l(!1,!0))}function pt(e){let t=document.createElement("canvas"),r=t.getContext("2d");t.setAttribute("aria-hidden","true"),t.style.cssText="display:block;width:100%;height:100%",e.append(t);let i={x:0,y:0},n={x:0,y:0},s={x:0,y:0},o=0,a=0,c=0,l=!1,f=!1,u=0,m=0,h="#fff",g={x:0,y:0};function y(){let v=e.getBoundingClientRect();if(!v.width)return;let _=Math.min(window.devicePixelRatio||1,2);({width:u,height:m}=v),t.width=Math.round(u*_),t.height=Math.round(m*_),r.setTransform(_,0,0,_,0,0),h=getComputedStyle(e).color,x()}function x(){r.clearRect(0,0,u,m),r.fillStyle=h;let v=u%16/2,_=m%16/2;for(let F=_;F<=m;F+=16)for(let Z=v;Z<=u;Z+=16){let se=0;if(o>0){let J=1-Math.hypot(Z-s.x,F-s.y)/220;J>0&&(se=J*J*(3-2*J)*o)}let K=1.5+(2.5-1.5)*se;r.globalAlpha=.13+(.32-.13)*se,r.fillRect(Z-K/2,F-K/2,K,K)}}function O(){if(c=0,!!l){o<.02&&a&&(Object.assign(n,i),Object.assign(s,i));for(let v of["x","y"])n[v]+=(i[v]-n[v])*.264,s[v]+=(n[v]-s[v])*.264;o+=(a-o)*.12,Math.abs(a-o)<.002&&(o=a),x(),(o!==a||o&&Math.hypot(i.x-s.x,i.y-s.y)>.1)&&p()}}function p(){l&&!c&&(c=requestAnimationFrame(O))}function w(){if(!e.isConnected){Y.stop();return}let v=e.getBoundingClientRect();i.x=g.x-v.left,i.y=g.y-v.top,a=i.x>=0&&i.y>=0&&i.x<=v.width&&i.y<=v.height?1:0,p()}function E(v){g.x=v.clientX,g.y=v.clientY,f=!0,w()}function R(){f&&w()}function C(){f=!1,a=0,p()}function b(v){v.pointerType!=="mouse"&&C()}let j=new ResizeObserver(y),Y={start(){l||(l=!0,j.observe(e),window.addEventListener("pointermove",E,{passive:!0}),window.addEventListener("scroll",R,{passive:!0}),window.addEventListener("pointerup",b),window.addEventListener("pointercancel",C),document.documentElement.addEventListener("pointerleave",C))},stop(){l&&(l=!1,o=a=0,f=!1,cancelAnimationFrame(c),c=0,j.disconnect(),window.removeEventListener("pointermove",E),window.removeEventListener("scroll",R),window.removeEventListener("pointerup",b),window.removeEventListener("pointercancel",C),document.documentElement.removeEventListener("pointerleave",C))}};return Y}var gt=`#version 300 es
precision mediump float;

layout(location = 0) in vec4 a_position;

uniform vec2 u_resolution;
uniform float u_pixelRatio;
uniform float u_imageAspectRatio;
uniform float u_originX;
uniform float u_originY;
uniform float u_worldWidth;
uniform float u_worldHeight;
uniform float u_fit;
uniform float u_scale;
uniform float u_rotation;
uniform float u_offsetX;
uniform float u_offsetY;

out vec2 v_objectUV;
out vec2 v_objectBoxSize;
out vec2 v_responsiveUV;
out vec2 v_responsiveBoxGivenSize;
out vec2 v_patternUV;
out vec2 v_patternBoxSize;
out vec2 v_imageUV;

vec3 getBoxSize(float boxRatio, vec2 givenBoxSize) {
  vec2 box = vec2(0.);
  // fit = none
  box.x = boxRatio * min(givenBoxSize.x / boxRatio, givenBoxSize.y);
  float noFitBoxWidth = box.x;
  if (u_fit == 1.) { // fit = contain
    box.x = boxRatio * min(u_resolution.x / boxRatio, u_resolution.y);
  } else if (u_fit == 2.) { // fit = cover
    box.x = boxRatio * max(u_resolution.x / boxRatio, u_resolution.y);
  }
  box.y = box.x / boxRatio;
  return vec3(box, noFitBoxWidth);
}

void main() {
  gl_Position = a_position;

  vec2 uv = gl_Position.xy * .5;
  vec2 boxOrigin = vec2(.5 - u_originX, u_originY - .5);
  vec2 givenBoxSize = vec2(u_worldWidth, u_worldHeight);
  givenBoxSize = max(givenBoxSize, vec2(1.)) * u_pixelRatio;
  float r = u_rotation * 3.14159265358979323846 / 180.;
  mat2 graphicRotation = mat2(cos(r), sin(r), -sin(r), cos(r));
  vec2 graphicOffset = vec2(-u_offsetX, u_offsetY);


  // ===================================================

  float fixedRatio = 1.;
  vec2 fixedRatioBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );

  v_objectBoxSize = getBoxSize(fixedRatio, fixedRatioBoxGivenSize).xy;
  vec2 objectWorldScale = u_resolution.xy / v_objectBoxSize;

  v_objectUV = uv;
  v_objectUV *= objectWorldScale;
  v_objectUV += boxOrigin * (objectWorldScale - 1.);
  v_objectUV += graphicOffset;
  v_objectUV /= u_scale;
  v_objectUV = graphicRotation * v_objectUV;

  // ===================================================

  v_responsiveBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  float responsiveRatio = v_responsiveBoxGivenSize.x / v_responsiveBoxGivenSize.y;
  vec2 responsiveBoxSize = getBoxSize(responsiveRatio, v_responsiveBoxGivenSize).xy;
  vec2 responsiveBoxScale = u_resolution.xy / responsiveBoxSize;

  #ifdef ADD_HELPERS
  v_responsiveHelperBox = uv;
  v_responsiveHelperBox *= responsiveBoxScale;
  v_responsiveHelperBox += boxOrigin * (responsiveBoxScale - 1.);
  #endif

  v_responsiveUV = uv;
  v_responsiveUV *= responsiveBoxScale;
  v_responsiveUV += boxOrigin * (responsiveBoxScale - 1.);
  v_responsiveUV += graphicOffset;
  v_responsiveUV /= u_scale;
  v_responsiveUV.x *= responsiveRatio;
  v_responsiveUV = graphicRotation * v_responsiveUV;
  v_responsiveUV.x /= responsiveRatio;

  // ===================================================

  float patternBoxRatio = givenBoxSize.x / givenBoxSize.y;
  vec2 patternBoxGivenSize = vec2(
  (u_worldWidth == 0.) ? u_resolution.x : givenBoxSize.x,
  (u_worldHeight == 0.) ? u_resolution.y : givenBoxSize.y
  );
  patternBoxRatio = patternBoxGivenSize.x / patternBoxGivenSize.y;

  vec3 boxSizeData = getBoxSize(patternBoxRatio, patternBoxGivenSize);
  v_patternBoxSize = boxSizeData.xy;
  float patternBoxNoFitBoxWidth = boxSizeData.z;
  vec2 patternBoxScale = u_resolution.xy / v_patternBoxSize;

  v_patternUV = uv;
  v_patternUV += graphicOffset / patternBoxScale;
  v_patternUV += boxOrigin;
  v_patternUV -= boxOrigin / patternBoxScale;
  v_patternUV *= u_resolution.xy;
  v_patternUV /= u_pixelRatio;
  if (u_fit > 0.) {
    v_patternUV *= (patternBoxNoFitBoxWidth / v_patternBoxSize.x);
  }
  v_patternUV /= u_scale;
  v_patternUV = graphicRotation * v_patternUV;
  v_patternUV += boxOrigin / patternBoxScale;
  v_patternUV -= boxOrigin;
  // x100 is a default multiplier between vertex and fragmant shaders
  // we use it to avoid UV presision issues
  v_patternUV *= .01;

  // ===================================================

  vec2 imageBoxSize;
  if (u_fit == 1.) { // contain
    imageBoxSize.x = min(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else if (u_fit == 2.) { // cover
    imageBoxSize.x = max(u_resolution.x / u_imageAspectRatio, u_resolution.y) * u_imageAspectRatio;
  } else {
    imageBoxSize.x = min(10.0, 10.0 / u_imageAspectRatio * u_imageAspectRatio);
  }
  imageBoxSize.y = imageBoxSize.x / u_imageAspectRatio;
  vec2 imageBoxScale = u_resolution.xy / imageBoxSize;

  v_imageUV = uv;
  v_imageUV *= imageBoxScale;
  v_imageUV += boxOrigin * (imageBoxScale - 1.);
  v_imageUV += graphicOffset;
  v_imageUV /= u_scale;
  v_imageUV.x *= u_imageAspectRatio;
  v_imageUV = graphicRotation * v_imageUV;
  v_imageUV.x /= u_imageAspectRatio;

  v_imageUV += .5;
  v_imageUV.y = 1. - v_imageUV.y;
}`;var vt=1920*1080*4,X=class{constructor(t,r,i,n,s=0,o=0,a=2,c=vt,l=[]){d(this,"parentElement");d(this,"canvasElement");d(this,"gl");d(this,"program",null);d(this,"uniformLocations",{});d(this,"fragmentShader");d(this,"rafId",null);d(this,"lastRenderTime",0);d(this,"currentFrame",0);d(this,"speed",0);d(this,"currentSpeed",0);d(this,"providedUniforms");d(this,"mipmaps",[]);d(this,"hasBeenDisposed",!1);d(this,"resolutionChanged",!0);d(this,"textures",new Map);d(this,"minPixelRatio");d(this,"maxPixelCount");d(this,"isSafari",rr());d(this,"uniformCache",{});d(this,"textureUnitMap",new Map);d(this,"ownerDocument");d(this,"initProgram",()=>{let t=er(this.gl,gt,this.fragmentShader);t&&(this.program=t,this.gl.useProgram(t))});d(this,"setupPositionAttribute",()=>{let t=this.gl.getAttribLocation(this.program,"a_position"),r=this.gl.createBuffer();this.gl.bindBuffer(this.gl.ARRAY_BUFFER,r);let i=[-1,-1,1,-1,-1,1,-1,1,1,-1,1,1];this.gl.bufferData(this.gl.ARRAY_BUFFER,new Float32Array(i),this.gl.STATIC_DRAW),this.gl.enableVertexAttribArray(t),this.gl.vertexAttribPointer(t,2,this.gl.FLOAT,!1,0,0)});d(this,"setupUniforms",()=>{let t={u_time:this.gl.getUniformLocation(this.program,"u_time"),u_pixelRatio:this.gl.getUniformLocation(this.program,"u_pixelRatio"),u_resolution:this.gl.getUniformLocation(this.program,"u_resolution")};Object.entries(this.providedUniforms).forEach(([r,i])=>{if(t[r]=this.gl.getUniformLocation(this.program,r),i instanceof HTMLImageElement){let n=`${r}AspectRatio`;t[n]=this.gl.getUniformLocation(this.program,n)}}),this.uniformLocations=t});d(this,"renderScale",1);d(this,"parentWidth",0);d(this,"parentHeight",0);d(this,"parentDevicePixelWidth",0);d(this,"parentDevicePixelHeight",0);d(this,"devicePixelsSupported",!1);d(this,"intersectionObserver",null);d(this,"isInViewport",!0);d(this,"resizeObserver",null);d(this,"setupResizeObserver",()=>{this.resizeObserver=new ResizeObserver(([t])=>{if(t?.borderBoxSize[0]){let r=t.devicePixelContentBoxSize?.[0];r!==void 0&&(this.devicePixelsSupported=!0,this.parentDevicePixelWidth=r.inlineSize,this.parentDevicePixelHeight=r.blockSize),this.parentWidth=t.borderBoxSize[0].inlineSize,this.parentHeight=t.borderBoxSize[0].blockSize}this.handleResize()}),this.resizeObserver.observe(this.canvasElement)});d(this,"setupIntersectionObserver",()=>{let t=this.ownerDocument.defaultView;t?.IntersectionObserver&&(this.intersectionObserver=new t.IntersectionObserver(([r])=>{this.isInViewport=r?.isIntersecting??!0,this.updateCurrentSpeed()}),this.intersectionObserver.observe(this.parentElement))});d(this,"handleVisualViewportChange",()=>{this.resizeObserver?.disconnect(),this.setupResizeObserver()});d(this,"handleResize",()=>{let t=0,r=0,i=Math.max(1,window.devicePixelRatio),n=visualViewport?.scale??1;if(this.devicePixelsSupported){let f=Math.max(1,this.minPixelRatio/i);t=this.parentDevicePixelWidth*f*n,r=this.parentDevicePixelHeight*f*n}else{let f=Math.max(i,this.minPixelRatio)*n;if(this.isSafari){let u=ir(this.ownerDocument);f*=Math.max(1,u)}t=Math.round(this.parentWidth)*f,r=Math.round(this.parentHeight)*f}let s=Math.sqrt(this.maxPixelCount)/Math.sqrt(t*r),o=Math.min(1,s),a=Math.round(t*o),c=Math.round(r*o),l=a/Math.round(this.parentWidth);(this.canvasElement.width!==a||this.canvasElement.height!==c||this.renderScale!==l)&&(this.renderScale=l,this.canvasElement.width=a,this.canvasElement.height=c,this.resolutionChanged=!0,this.gl.viewport(0,0,this.gl.canvas.width,this.gl.canvas.height),this.render(performance.now()))});d(this,"render",t=>{if(this.hasBeenDisposed)return;if(this.program===null){console.warn("Tried to render before program or gl was initialized");return}let r=t-this.lastRenderTime;this.lastRenderTime=t,this.currentSpeed!==0&&(this.currentFrame+=r*this.currentSpeed),this.gl.clear(this.gl.COLOR_BUFFER_BIT),this.gl.uniform1f(this.uniformLocations.u_time,this.currentFrame*.001),this.resolutionChanged&&(this.gl.uniform2f(this.uniformLocations.u_resolution,this.gl.canvas.width,this.gl.canvas.height),this.gl.uniform1f(this.uniformLocations.u_pixelRatio,this.renderScale),this.resolutionChanged=!1),this.gl.drawArrays(this.gl.TRIANGLES,0,6),this.currentSpeed!==0?this.requestRender():this.rafId=null});d(this,"requestRender",()=>{this.rafId!==null&&cancelAnimationFrame(this.rafId),this.rafId=requestAnimationFrame(this.render)});d(this,"setTextureUniform",(t,r)=>{if(!r.complete||r.naturalWidth===0)throw new Error(`Paper Shaders: image for uniform ${t} must be fully loaded`);let{texture:i,textureUnit:n}=this.createTexture(t);this.gl.texImage2D(this.gl.TEXTURE_2D,0,this.gl.RGBA,this.gl.RGBA,this.gl.UNSIGNED_BYTE,r),this.mipmaps.includes(t)&&(this.gl.generateMipmap(this.gl.TEXTURE_2D),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR_MIPMAP_LINEAR));let s=this.gl.getError();if(s!==this.gl.NO_ERROR||i===null){console.error("Paper Shaders: WebGL error when uploading texture:",s);return}this.textures.set(t,i);let o=this.uniformLocations[t];if(o){this.gl.uniform1i(o,n);let a=`${t}AspectRatio`,c=this.uniformLocations[a];if(c){let l=r.naturalWidth/r.naturalHeight;this.gl.uniform1f(c,l)}}});d(this,"createTexture",t=>{let r=this.textures.get(t);r&&this.gl.deleteTexture(r),this.textureUnitMap.has(t)||this.textureUnitMap.set(t,this.textureUnitMap.size);let i=this.textureUnitMap.get(t);this.gl.activeTexture(this.gl.TEXTURE0+i);let n=this.gl.createTexture();return this.gl.bindTexture(this.gl.TEXTURE_2D,n),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_S,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_WRAP_T,this.gl.CLAMP_TO_EDGE),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MIN_FILTER,this.gl.LINEAR),this.gl.texParameteri(this.gl.TEXTURE_2D,this.gl.TEXTURE_MAG_FILTER,this.gl.LINEAR),{texture:n,textureUnit:i}});d(this,"areUniformValuesEqual",(t,r)=>t===r?!0:Array.isArray(t)&&Array.isArray(r)&&t.length===r.length?t.every((i,n)=>this.areUniformValuesEqual(i,r[n])):!1);d(this,"setUniformValues",t=>{Object.entries(t).forEach(([r,i])=>{let n=i;if(i instanceof HTMLImageElement&&(n=`${i.src.slice(0,200)}|${i.naturalWidth}x${i.naturalHeight}`),this.areUniformValuesEqual(this.uniformCache[r],n))return;this.uniformCache[r]=n;let s=this.uniformLocations[r];if(!s){console.warn(`Uniform location for ${r} not found`);return}if(i instanceof HTMLImageElement)this.setTextureUniform(r,i);else if(Array.isArray(i)){let o=null,a=null;if(i[0]!==void 0&&Array.isArray(i[0])){let c=i[0].length;if(i.every(l=>l.length===c))o=i.flat(),a=c;else{console.warn(`All child arrays must be the same length for ${r}`);return}}else o=i,a=o.length;switch(a){case 2:this.gl.uniform2fv(s,o);break;case 3:this.gl.uniform3fv(s,o);break;case 4:this.gl.uniform4fv(s,o);break;case 9:this.gl.uniformMatrix3fv(s,!1,o);break;case 16:this.gl.uniformMatrix4fv(s,!1,o);break;default:console.warn(`Unsupported uniform array length: ${a}`)}}else typeof i=="number"?this.gl.uniform1f(s,i):typeof i=="boolean"?this.gl.uniform1i(s,i?1:0):console.warn(`Unsupported uniform type for ${r}: ${typeof i}`)})});d(this,"getCurrentFrame",()=>this.currentFrame);d(this,"setFrame",t=>{this.currentFrame=t,this.lastRenderTime=performance.now(),this.renderUnlessAnimating()});d(this,"setSpeed",(t=1)=>{this.speed=t,this.updateCurrentSpeed()});d(this,"updateCurrentSpeed",()=>{this.setCurrentSpeed(this.ownerDocument.hidden||!this.isInViewport?0:this.speed)});d(this,"setCurrentSpeed",t=>{this.currentSpeed=t,this.rafId===null&&t!==0&&(this.lastRenderTime=performance.now(),this.rafId=requestAnimationFrame(this.render)),this.rafId!==null&&t===0&&(cancelAnimationFrame(this.rafId),this.rafId=null)});d(this,"setMaxPixelCount",(t=vt)=>{this.maxPixelCount=t,this.handleResize()});d(this,"setMinPixelRatio",(t=2)=>{this.minPixelRatio=t,this.handleResize()});d(this,"setUniforms",t=>{this.setUniformValues(t),this.providedUniforms={...this.providedUniforms,...t},this.renderUnlessAnimating()});d(this,"renderUnlessAnimating",()=>{this.rafId===null&&this.render(performance.now())});d(this,"handleDocumentVisibilityChange",()=>{this.updateCurrentSpeed()});d(this,"dispose",()=>{this.hasBeenDisposed=!0,this.rafId!==null&&(cancelAnimationFrame(this.rafId),this.rafId=null),this.gl&&this.program&&(this.textures.forEach(t=>{this.gl.deleteTexture(t)}),this.textures.clear(),this.gl.deleteProgram(this.program),this.program=null,this.gl.bindBuffer(this.gl.ARRAY_BUFFER,null),this.gl.bindBuffer(this.gl.ELEMENT_ARRAY_BUFFER,null),this.gl.bindRenderbuffer(this.gl.RENDERBUFFER,null),this.gl.bindFramebuffer(this.gl.FRAMEBUFFER,null),this.gl.getError()),this.gl.getExtension("WEBGL_lose_context")?.loseContext(),this.resizeObserver&&(this.resizeObserver.disconnect(),this.resizeObserver=null),this.intersectionObserver&&(this.intersectionObserver.disconnect(),this.intersectionObserver=null),visualViewport?.removeEventListener("resize",this.handleVisualViewportChange),this.ownerDocument.removeEventListener("visibilitychange",this.handleDocumentVisibilityChange),this.uniformLocations={},this.canvasElement.remove(),delete this.parentElement.paperShaderMount});if(t?.nodeType===1)this.parentElement=t;else throw new Error("Paper Shaders: parent element must be an HTMLElement");if(this.ownerDocument=t.ownerDocument,!this.ownerDocument.querySelector("style[data-paper-shader]")){let m=this.ownerDocument.createElement("style");m.innerHTML=tr,m.setAttribute("data-paper-shader",""),this.ownerDocument.head.prepend(m)}let f=this.ownerDocument.createElement("canvas");this.canvasElement=f,this.parentElement.prepend(f),this.fragmentShader=r,this.providedUniforms=i,this.mipmaps=l,this.currentFrame=o,this.minPixelRatio=a,this.maxPixelCount=c;let u=f.getContext("webgl2",{antialias:!1,depth:!1,stencil:!1,...n});if(!u)throw new Error("Paper Shaders: WebGL is not supported in this browser");this.gl=u,this.gl.pixelStorei(this.gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,!0),this.initProgram(),this.setupPositionAttribute(),this.setupUniforms(),this.setUniformValues(this.providedUniforms),this.setupResizeObserver(),visualViewport?.addEventListener("resize",this.handleVisualViewportChange),this.setupIntersectionObserver(),this.setSpeed(s),this.parentElement.setAttribute("data-paper-shader",""),this.parentElement.paperShaderMount=this,this.ownerDocument.addEventListener("visibilitychange",this.handleDocumentVisibilityChange)}};function xt(e,t,r){let i=e.createShader(t);return i?(e.shaderSource(i,r),e.compileShader(i),e.getShaderParameter(i,e.COMPILE_STATUS)?i:(console.error("An error occurred compiling the shaders: "+e.getShaderInfoLog(i)),e.deleteShader(i),null)):null}function er(e,t,r){let i=e.getShaderPrecisionFormat(e.FRAGMENT_SHADER,e.MEDIUM_FLOAT),n=i?i.precision:null;n&&n<23&&(t=t.replace(/precision\s+(lowp|mediump)\s+float;/g,"precision highp float;"),r=r.replace(/precision\s+(lowp|mediump)\s+float/g,"precision highp float").replace(/\b(uniform|varying|attribute)\s+(lowp|mediump)\s+(\w+)/g,"$1 highp $3"));let s=xt(e,e.VERTEX_SHADER,t),o=xt(e,e.FRAGMENT_SHADER,r);if(!s||!o)return null;let a=e.createProgram();return a?(e.attachShader(a,s),e.attachShader(a,o),e.linkProgram(a),e.getProgramParameter(a,e.LINK_STATUS)?(e.detachShader(a,s),e.detachShader(a,o),e.deleteShader(s),e.deleteShader(o),a):(console.error("Unable to initialize the shader program: "+e.getProgramInfoLog(a)),e.deleteProgram(a),e.deleteShader(s),e.deleteShader(o),null)):null}var tr=`@layer paper-shaders {
  :where([data-paper-shader]) {
    isolation: isolate;
    position: relative;

    & > canvas {
      contain: strict;
      display: block;
      position: absolute;
      inset: 0;
      z-index: -1;
      width: 100%;
      height: 100%;
      border-radius: inherit;
      corner-shape: inherit;
    }
  }
}`;function rr(){let e=navigator.userAgent.toLowerCase();return e.includes("safari")&&!e.includes("chrome")&&!e.includes("android")}function ir(e){let t=visualViewport?.scale??1,r=visualViewport?.width??window.innerWidth,i=window.innerWidth-e.documentElement.clientWidth,n=t*r+i,s=outerWidth/n,o=Math.round(100*s);return o%5===0?o/100:o===33?1/3:o===67?2/3:o===133?4/3:s}var Ee={fit:"contain",scale:1,rotation:0,offsetX:0,offsetY:0,originX:.5,originY:.5,worldWidth:0,worldHeight:0};var Re={none:0,contain:1,cover:2};var wt=`
#define TWO_PI 6.28318530718
#define PI 3.14159265358979323846
`,St=`
vec2 rotate(vec2 uv, float th) {
  return mat2(cos(th), sin(th), -sin(th), cos(th)) * uv;
}
`;var bt=`
  float hash21(vec2 p) {
    p = fract(p * vec2(0.3183099, 0.3678794)) + 0.1;
    p += dot(p, p + 19.19);
    return fract(p.x * p.y);
  }
`;var Ae={maxColorCount:10},Oe=`#version 300 es
precision mediump float;

uniform float u_time;

uniform vec4 u_colors[${Ae.maxColorCount}];
uniform float u_colorsCount;

uniform float u_distortion;
uniform float u_swirl;
uniform float u_grainMixer;
uniform float u_grainOverlay;

in vec2 v_objectUV;
out vec4 fragColor;

${wt}
${St}
${bt}

float valueNoise(vec2 st) {
  vec2 i = floor(st);
  vec2 f = fract(st);
  float a = hash21(i);
  float b = hash21(i + vec2(1.0, 0.0));
  float c = hash21(i + vec2(0.0, 1.0));
  float d = hash21(i + vec2(1.0, 1.0));
  vec2 u = f * f * (3.0 - 2.0 * f);
  float x1 = mix(a, b, u.x);
  float x2 = mix(c, d, u.x);
  return mix(x1, x2, u.y);
}

float noise(vec2 n, vec2 seedOffset) {
  return valueNoise(n + seedOffset);
}

vec2 getPosition(int i, float t) {
  float a = float(i) * .37;
  float b = .6 + fract(float(i) / 3.) * .9;
  float c = .8 + fract(float(i + 1) / 4.);

  float x = sin(t * b + a);
  float y = cos(t * c + a * 1.5);

  return .5 + .5 * vec2(x, y);
}

void main() {
  vec2 uv = v_objectUV;
  uv += .5;
  vec2 grainUV = uv * 1000.;

  float mixerGrain = 0.;
  if (u_grainMixer > 0.) {
    mixerGrain = .4 * u_grainMixer * (noise(grainUV, vec2(0.)) - .5);
  }

  const float firstFrameOffset = 41.5;
  float t = .5 * (u_time + firstFrameOffset);

  float radius = smoothstep(0., 1., length(uv - .5));
  float center = 1. - radius;
  for (float i = 1.; i <= 2.; i++) {
    uv.x += u_distortion * center / i * sin(t + i * .4 * smoothstep(.0, 1., uv.y)) * cos(.2 * t + i * 2.4 * smoothstep(.0, 1., uv.y));
    uv.y += u_distortion * center / i * cos(t + i * 2. * smoothstep(.0, 1., uv.x));
  }

  vec2 uvRotated = uv;
  uvRotated -= vec2(.5);
  float angle = 3. * u_swirl * radius;
  uvRotated = rotate(uvRotated, -angle);
  uvRotated += vec2(.5);

  vec3 color = vec3(0.);
  float opacity = 0.;
  float totalWeight = 0.;

  for (int i = 0; i < ${Ae.maxColorCount}; i++) {
    if (i >= int(u_colorsCount)) break;

    vec2 pos = getPosition(i, t) + mixerGrain;
    vec3 colorFraction = u_colors[i].rgb * u_colors[i].a;
    float opacityFraction = u_colors[i].a;

    float dist = length(uvRotated - pos);

    dist = pow(dist, 3.5);
    float weight = 1. / (dist + 1e-3);
    color += colorFraction * weight;
    opacity += opacityFraction * weight;
    totalWeight += weight;
  }

  color /= max(1e-4, totalWeight);
  opacity /= max(1e-4, totalWeight);

  if (u_grainOverlay > 0.) {
    float grainOverlay = valueNoise(rotate(grainUV, 1.) + vec2(3.));
    grainOverlay = mix(grainOverlay, valueNoise(rotate(grainUV, 2.) + vec2(-1.)), .5);
    grainOverlay = pow(grainOverlay, 1.3);

    float grainOverlayV = grainOverlay * 2. - 1.;
    vec3 grainOverlayColor = vec3(step(0., grainOverlayV));
    float grainOverlayStrength = (u_grainOverlay <= 1. ? u_grainOverlay : sqrt(u_grainOverlay)) * abs(grainOverlayV);
    grainOverlayStrength = pow(grainOverlayStrength, .8);
    color = mix(color, grainOverlayColor, min(1., .35 * grainOverlayStrength));

    opacity += .5 * grainOverlayStrength;
  }
  opacity = clamp(opacity, 0., 1.);

  fragColor = vec4(color, opacity);
}
`;function Ce(e){if(Array.isArray(e))return e.length===4?e:e.length===3?[...e,1]:D;if(typeof e!="string")return D;let t,r,i,n=1;if(e.startsWith("#"))[t,r,i,n]=or(e);else if(e.startsWith("rgb")){let s=nr(e);if(s===null)return D;[t,r,i,n]=s}else if(e.startsWith("hsl")){let s=ar(e);if(s===null)return D;[t,r,i,n]=sr(s)}else return console.error("Unsupported color format",e),D;return[ae(t,0,1),ae(r,0,1),ae(i,0,1),ae(n,0,1)]}function or(e){if(e=e.replace(/^#/,""),(e.length===3||e.length===4)&&(e=e.split("").map(s=>s+s).join("")),e.length===6&&(e=e+"ff"),!/^[0-9a-f]{8}$/i.test(e))return console.warn("Invalid hex color"),D;let t=parseInt(e.slice(0,2),16)/255,r=parseInt(e.slice(2,4),16)/255,i=parseInt(e.slice(4,6),16)/255,n=parseInt(e.slice(6,8),16)/255;return[t,r,i,n]}function nr(e){let t=e.match(/^rgba?\s*\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0")/255,parseInt(t[2]??"0")/255,parseInt(t[3]??"0")/255,t[4]===void 0?1:parseFloat(t[4])]:null}function ar(e){let t=e.match(/^hsla?\s*\(\s*(\d+)\s*,\s*(\d+)%\s*,\s*(\d+)%\s*(?:,\s*([0-9.]+))?\s*\)$/i);return t?[parseInt(t[1]??"0"),parseInt(t[2]??"0"),parseInt(t[3]??"0"),t[4]===void 0?1:parseFloat(t[4])]:null}function sr(e){let[t,r,i,n]=e,s=t/360,o=r/100,a=i/100,c,l,f;if(r===0)c=l=f=a;else{let u=(g,y,x)=>(x<0&&(x+=1),x>1&&(x-=1),x<.16666666666666666?g+(y-g)*6*x:x<.5?y:x<.6666666666666666?g+(y-g)*(.6666666666666666-x)*6:g),m=a<.5?a*(1+o):a+o-a*o,h=2*a-m;c=u(h,m,s+1/3),l=u(h,m,s),f=u(h,m,s-1/3)}return[c,l,f,n]}var ae=(e,t,r)=>Math.min(Math.max(e,t),r),D=[.5,.5,.5,1];var lr=.35,cr=.45,ur=0,dr=2.8,fr=.035,hr=4e5,mr=Oe.replace("pow(dist, 3.5)",`pow(dist, ${dr.toFixed(3)})`).replace("(dist + 1e-3)",`(dist + ${fr.toFixed(4)})`);function yt(e){let t=e.dataset.meshGradient.split(",").map(a=>a.trim()).filter(Boolean);if(!t.length)return null;let r=window.matchMedia("(prefers-reduced-motion: reduce)"),i=()=>r.matches?0:lr,n=Ee,s;try{s=new X(e,mr,{u_colors:t.map(Ce),u_colorsCount:t.length,u_distortion:cr,u_swirl:ur,u_grainMixer:0,u_grainOverlay:0,u_fit:Re.cover,u_scale:n.scale,u_rotation:n.rotation,u_offsetX:n.offsetX,u_offsetY:n.offsetY,u_originX:n.originX,u_originY:n.originY,u_worldWidth:n.worldWidth,u_worldHeight:n.worldHeight},void 0,i(),0,1,hr)}catch{return e.querySelector("canvas")?.remove(),null}let o=()=>s.setSpeed(i());return r.addEventListener("change",o),{dispose(){r.removeEventListener("change",o),s.dispose()}}}var _t={rootMargin:"300px 0px"};function Et(){document.querySelectorAll("[data-mesh-gradient]").forEach(e=>{let t=null,r=!1,i=new IntersectionObserver(([n])=>{if(!e.isConnected){t?.dispose(),i.disconnect();return}n.isIntersecting&&!r&&(r=!0,t=yt(e))},_t);i.observe(e)}),document.querySelectorAll("[data-dot-reveal]").forEach(e=>{let t=pt(e),r=e.parentElement,i=!1;new IntersectionObserver(([n])=>{if(!n.isIntersecting){t.stop();return}t.start(),i||(i=!0,_e(r))},_t).observe(e)})}ot();Te(()=>{document.documentElement.classList.add("js-ready"),document.querySelectorAll(".nav_ticker_track").forEach(e=>{let t=e.querySelector('[data-ticker-half="a"]'),r=e.querySelector('[data-ticker-half="b"]');t&&r&&r.replaceChildren(...t.cloneNode(!0).childNodes)}),mt(),Et(),document.querySelector("[data-anm-reveal]")&&Promise.resolve().then(()=>(ye(),be)).then(e=>e.initGradientReveals())});})();
