import{a as at,b as jt}from"../chunks/chunk-ICBHVY3L.js";import{a as Xt}from"../chunks/chunk-GUGLMDIO.js";import"../chunks/chunk-BURHCKVX.js";import{a as F,b as qt,d as wt}from"../chunks/chunk-UJHYMUIR.js";import{a as Gt}from"../chunks/chunk-GLNDHQSG.js";import"../chunks/chunk-IHRIUEAN.js";var Te=["#33452d","#8fa67a","#a8bb96","#c3d1b4","#dee1da","#f2f2ef"],Se="#8fa67a",ot={warp:.8,bulge:1,rim:.3,grain:.35,shade:.5,soft:.3},ee=7,Re=.35,$e=256,Yt=3,Vt=4,Zt=.3,Kt=.2,Pe=.56,Le=6,Ie=.22,Ce=.25,Jt=.1,Qt=[.06,-.32],ke=.12,Oe=.9,ze=.12,Fe=.7,He=.45,De=.45,ct=3,We=1.6,ae=1.6,Ne=3,Ue=.9,Be=.03,Ge=1.5,qe=`
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(
              i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0))
            + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }
`,Xe=`
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`,je=`
  precision highp float;
  uniform sampler2D uPaint;
  uniform float uTime, uPx, uStir, uWarp, uBulge, uGrain, uShade, uSoft, uRim;
  uniform vec4 uFrame;               // x zoom, y turn, zw offset
  uniform vec4 uRip[${ct}]; // xy origin, z age, w strength
  uniform vec3 uRimColor;
  varying vec2 vUv;
  ${qe}
  const float LIFE = ${ae.toFixed(2)};
  const float REACH = ${We.toFixed(2)};
  const float DAMP = ${Ne.toFixed(2)};
  const vec3 SHADE_TINT = vec3(0.8, 0.83, 0.92);
  const vec2 LIGHT = vec2(0.57, 0.82);
  float hash2(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float fbm(vec3 p) {
    float sum = 0.0, amp = 0.5;
    for (int i = 0; i < 3; i++) { sum += amp * snoise(p); p = p * 2.03 + 11.7; amp *= 0.5; }
    return sum;
  }
  vec3 frame(vec4 fr, vec2 uv) {
    vec2 p = (uv - 0.5) / fr.x;
    float c = cos(fr.y), s = sin(fr.y);
    p = vec2(c * p.x - s * p.y, s * p.x + c * p.y);
    return texture2D(uPaint, p + 0.5 + fr.zw).rgb;
  }
  float travel(float a) { return (1.0 - exp(-DAMP * a)) / (1.0 - exp(-DAMP)) * REACH; }
  // distance over the ball's surface, so a ripple slows toward the rim
  float across(vec2 a, vec2 b) {
    vec3 pa = vec3(a, sqrt(max(1.0 - dot(a, a), 0.0)));
    vec3 pb = vec3(b, sqrt(max(1.0 - dot(b, b), 0.0)));
    float arc = acos(clamp(dot(pa, pb), -1.0, 1.0)) / 1.5707963;
    return mix(length(a - b), arc, clamp(uBulge, 0.0, 1.0));
  }
  vec3 overlay(vec3 a, vec3 b) { return mix(2.0 * a * b, 1.0 - 2.0 * (1.0 - a) * (1.0 - b), step(0.5, a)); }
  void main() {
    vec2 rim = (vUv - 0.5) * 2.0;
    float dist = length(rim);
    float depth = pow(sqrt(1.0 - clamp(dist * dist, 0.0, 1.0)), 1.1);
    depth = max(mix(1.0, depth, uBulge), 0.05);
    vec2 uv = rim / ((depth + 1.0) * 1.5) * 0.5 + 0.5;
    float glow = 0.0, slope = 0.0;
    for (int i = 0; i < ${ct}; i++) {
      vec4 rp = uRip[i];
      if (rp.w <= 0.0) continue;
      vec2 d = rim - rp.xy;
      float rd = max(across(rim, rp.xy), 0.001);
      float a = clamp(rp.z / LIFE, 0.0, 1.0);
      float radius = travel(a);
      float width = 0.12 * (1.0 + radius * 0.6);
      float fade = rp.w * 2.4 * exp(-2.0 * a) / sqrt(1.0 + radius) * (1.0 - smoothstep(0.85, 1.0, a)) * smoothstep(0.0, 0.15, rd);
      float band = (rd - radius) / width;
      float wave = band * exp(-band * band);
      uv += d / max(length(d), 0.001) * wave * 0.03 * fade;
      glow += max(wave, 0.0) * fade;
      slope += wave * fade;
    }
    float t = uTime;
    float twist = uStir * 0.7 * (1.0 - dist * dist);
    vec2 tc = uv - 0.5;
    uv = vec2(cos(twist) * tc.x - sin(twist) * tc.y, sin(twist) * tc.x + cos(twist) * tc.y) + 0.5;
    float stir = 1.0 + uStir * 1.2;
    vec2 w = uv * 1.1;
    vec2 q = vec2(fbm(vec3(w, t * 0.4)), fbm(vec3(w + vec2(5.2, 1.3), t * 0.4)));
    vec2 r = vec2(fbm(vec3(w + 1.6 * q + vec2(1.7, 9.2), t)), fbm(vec3(w + 1.6 * q + vec2(8.3, 2.8), t * 0.9)));
    float f = fbm(vec3(w + 1.6 * r, t * 0.5));
    uv += (rim * f * 0.12 + r * 0.07) * uWarp * stir;
    uv += vec2(snoise(vec3(vUv * 0.7, t * 0.6)), snoise(vec3(vUv * 0.7 + 54.0, t * 0.6))) * 0.05 * uWarp * stir;
    vec3 col = clamp(frame(uFrame, uv) * 1.06, 0.0, 1.0);
    col = mix(col, vec3(1.0), clamp(glow * 0.05, 0.0, 1.0));
    col *= 1.0 - clamp(slope, -1.0, 1.0) * 0.06;
    float shade = smoothstep(0.35, 1.05, dist) * (0.5 - 0.5 * dot(rim, LIGHT));
    col = mix(col, col * SHADE_TINT, shade * uShade);
    float rimMix = smoothstep(0.35, 1.0, dist);
    col = mix(col, uRimColor, rimMix * rimMix * uRim);
    float g = hash2(floor(gl_FragCoord.xy));
    col = mix(col, overlay(col, vec3(0.5 + (g - 0.5) * 0.28)), uGrain);
    float soft = max(uPx * 2.0, uSoft * 0.18);
    float alpha = 1.0 - smoothstep(1.0 - soft, 1.0 + uPx, dist);
    gl_FragColor = vec4(col * alpha, alpha);
  }
`;function oe(n){let a=parseInt(n.replace("#",""),16);return[a>>16&255,a>>8&255,a&255]}function ne(n){let a=n>>>0;return()=>{a=a+1831565813>>>0;let r=Math.imul(a^a>>>15,1|a);return r=r+Math.imul(r^r>>>7,61|r)^r,((r^r>>>14)>>>0)/4294967296}}function Ye(n,a){let r=Float32Array.from({length:a*a},n),l=$=>($%a+a)%a;return($,E)=>{let R=Math.floor($),u=Math.floor(E),c=$-R,A=E-u,_=l(R),f=l(u),T=(_+1)%a,S=(f+1)%a,v=r[f*a+_],P=r[f*a+T],i=r[S*a+_],p=r[S*a+T],g=c*c*(3-2*c),m=A*A*(3-2*A);return v+(P-v)*g+(i-v)*m+(v-P-i+p)*g*m}}function Et(n){let a=[];for(let r=0;r<Vt;r++)a.push(Ye(n,Yt<<r));return(r,l)=>{let $=0,E=.5,R=0;for(let u=0;u<Vt;u++){let c=Yt<<u;$+=E*a[u](r*c,l*c),R+=E,E*=.5}return $/R}}var nt=n=>n-Math.round(n);function Ve(n){let a=$e,r=document.createElement("canvas");r.width=r.height=a;let l=r.getContext("2d"),$=l.createImageData(a,a),E=ne(ee),R=Et(E),u=Et(E),c=Et(E),A=n.map(oe),_=A.length-1,f=new Float32Array(a*a);for(let v=0;v<a;v++)for(let P=0;P<a;P++){let i=P/a,p=v/a,g=v*a+P,m=R(i+Zt*(u(i,p)-.5),p+Zt*(c(i,p)-.5)),y=Math.min(Math.max((m-Kt)/(Pe-Kt),0),1),k=y*y*(3-2*y),I=Math.min(Math.floor(k*_),_-1),X=k*_-I;f[g]=k;for(let N=0;N<3;N++)$.data[g*4+N]=A[I][N]+(A[I+1][N]-A[I][N])*X;$.data[g*4+3]=255}l.putImageData($,0,0);let T=[];for(let v=0;v<24;v++)for(let P=0;P<24;P++){let i=(P+.5)/24,p=(v+.5)/24;T.push([f[Math.floor(p*a)*a+Math.floor(i*a)],i,p])}T.sort((v,P)=>v[0]-P[0]);let S=[];return T.forEach(([,v,P])=>{S.length>=Le||S.every(i=>Math.hypot(nt(v-i[0]),nt(P-i[1]))>=Ie)&&S.push([v,P])}),{canvas:r,pools:S}}function Ze(n,a){let r=ne(ee+101),l=[],$=[0],E=n[0].slice();for(let R=0;R<a;R++){if(R>0){let u=[E[0]+Qt[0],E[1]+Qt[1]],c=-1,A=Ce;n.forEach((_,f)=>{if($.includes(f))return;let T=Math.hypot(nt(_[0]-u[0]),nt(_[1]-u[1]));T<A&&(A=T,c=f)}),E=c===-1?u:[u[0]+nt(n[c][0]-u[0]),u[1]+nt(n[c][1]-u[1])],c!==-1&&$.push(c),$.length>=n.length&&($.length=0)}l.push([.7+.2*r(),(r()-.5)*.6,E[0]-.5+(r()-.5)*2*Jt,E[1]-.5+(r()-.5)*2*Jt])}return l}function te(n,a,r){let l=n.createShader(a);return n.shaderSource(l,r),n.compileShader(l),n.getShaderParameter(l,n.COMPILE_STATUS)?l:(console.warn("[noa] orb shader: "+n.getShaderInfoLog(l)),null)}function re(n,{steps:a=2,reduced:r=!1}={}){let l=n.querySelector("canvas"),$=Math.max(a,2),E=Array.from({length:ct},()=>({x:0,y:0,age:0,w:0})),R=new Float32Array(ct*4),u=new Float32Array(4),c=null,A=null,_=0,f=0,T=0,S=0,v=0,P=0,i=!1,p=!1,g=!0,m=0;function y(o){if(n.style.setProperty("--orb-c1",o[1]),n.style.setProperty("--orb-c2",o[0]),n.style.setProperty("--orb-c3",o[o.length-1]),!c)return;let L=Ve(o);A=Ze(L.pools,$),c.ctx.texImage2D(c.ctx.TEXTURE_2D,0,c.ctx.RGBA,c.ctx.RGBA,c.ctx.UNSIGNED_BYTE,L.canvas),I()}function k(){let o=l&&l.getContext("webgl",{alpha:!0,antialias:!1,premultipliedAlpha:!0,powerPreference:"low-power",failIfMajorPerformanceCaveat:!0});if(!o)return null;let L=te(o,o.VERTEX_SHADER,Xe),C=te(o,o.FRAGMENT_SHADER,je);if(!L||!C)return null;let H=o.createProgram();if(o.attachShader(H,L),o.attachShader(H,C),o.linkProgram(H),!o.getProgramParameter(H,o.LINK_STATUS))return null;o.useProgram(H),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),o.STATIC_DRAW);let q=o.getAttribLocation(H,"aPos");o.enableVertexAttribArray(q),o.vertexAttribPointer(q,2,o.FLOAT,!1,0,0),o.bindTexture(o.TEXTURE_2D,o.createTexture()),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,o.LINEAR);let W=rt=>o.getUniformLocation(H,rt);return o.uniform1f(W("uPx"),.01),o.uniform1f(W("uWarp"),ot.warp),o.uniform1f(W("uBulge"),ot.bulge),o.uniform1f(W("uRim"),ot.rim),o.uniform1f(W("uGrain"),ot.grain),o.uniform1f(W("uShade"),ot.shade),o.uniform1f(W("uSoft"),ot.soft),o.uniform3fv(W("uRimColor"),oe(Se).map(rt=>rt/255)),{ctx:o,uTime:W("uTime"),uFrame:W("uFrame"),uStir:W("uStir"),uPx:W("uPx"),uRip:W("uRip")}}function I(){if(!c||!A)return;g=!1;let o=Math.min(Math.max(f,0),$-1),L=Math.min(Math.floor(o),$-2);for(let C=0;C<4;C++)u[C]=A[L][C]+(A[L+1][C]-A[L][C])*(o-L);E.forEach((C,H)=>R.set([C.x,C.y,C.age,C.w],H*4)),c.ctx.uniform1f(c.uTime,S),c.ctx.uniform4fv(c.uFrame,u),c.ctx.uniform1f(c.uStir,T),c.ctx.uniform4fv(c.uRip,R),c.ctx.clearColor(0,0,0,0),c.ctx.clear(c.ctx.COLOR_BUFFER_BIT),c.ctx.drawArrays(c.ctx.TRIANGLE_STRIP,0,4)}function X(o){let L=Math.min(F.ticker.deltaRatio(60)/60,.1);S+=L*(ke+v*He),E.forEach(q=>{q.w&&(q.age+=L,q.age>ae&&(q.w=0),g=!0)});let C=f;f+=(_-f)*(1-Math.exp(-L/Re));let H=Math.max(v,Math.min(Math.abs(f-C)/Math.max(L,.001)*Oe,1));v*=Math.exp(-L/De),T+=(H-T)*(1-Math.exp(-L/(H>T?ze:Fe))),(Math.abs(_-f)>5e-4||T>.002)&&(g=!0),!(!g&&o-m<Be)&&(m=o,I())}function N(){let o=!!c&&!r&&p&&!document.hidden;o!==i&&(i=o,o?F.ticker.add(X):F.ticker.remove(X))}function j(o){if(_=o,!c){n.style.setProperty("--orb-turn",o*Ue+"rad");return}i||(f=r?Math.round(o):o,T=0,I())}function B(o){i&&(v=Math.max(v,Math.min(o,1)))}function J(){if(!c||!l.clientWidth)return;let o=Math.round(l.clientWidth*Math.min(window.devicePixelRatio||1,Ge));l.width!==o&&(l.width=l.height=o,c.ctx.viewport(0,0,o,o),c.ctx.uniform1f(c.uPx,2/o)),I()}return n.addEventListener("click",o=>{let L=n.getBoundingClientRect(),C=((o.clientX-L.left)/L.width-.5)*2,H=-((o.clientY-L.top)/L.height-.5)*2;!i||C*C+H*H>1||(Object.assign(E[P],{x:C,y:H,age:0,w:1}),P=(P+1)%ct)}),l&&l.addEventListener("webglcontextlost",o=>{o.preventDefault(),c=null,N(),n.classList.remove("is-gl"),j(_)}),document.addEventListener("visibilitychange",N),new IntersectionObserver(o=>{p=o[o.length-1].isIntersecting,N()},{rootMargin:"200px 0px"}).observe(n),c=k(),n.classList.toggle("is-gl",!!c),y(Te),J(),{roll:j,agitate:B,resize:J,setPalette:y}}var Ke=[{first:0,dot:.3848,neck:.25,links:["05","06","12","23","34"]},{first:-90,dot:.3848,neck:.25,links:["01","04","12","16","23","56"]},{first:0,dot:.3848,neck:.25,links:["01","04","03","06","12","45"]},{first:-90,dot:.3434,neck:.16,links:["01","04","03","05","23","56"]}],Je=2.77,Qe=1.35,ta=.5,se=.9,ie=[2.05,2.45],ea=1.92,aa=(n,a,r)=>n+(a-n)*r,oa=(n,a,r)=>{let l=Math.min(1,Math.max(0,(r-n)/(a-n)));return l*l*(3-2*l)},D=n=>n.toFixed(2);function na(n,a,r,l,$){let E=a.x-n.x,R=a.y-n.y,u=Math.hypot(E,R)/2;if(u<r*.02||$<=0)return"";let c=u<r?Math.sqrt(r*r-u*u):0,A=aa(u<r?c:r-u,c+(r-c)*l,$),_=(u*u-r*r+A*A)/(2*(r-A)),f=_+A;if(!(_>.01)||f<0)return"";let T=E/(2*u),S=R/(2*u),v=(n.x+a.x)/2,P=(n.y+a.y)/2,i=(k,I)=>`${D(v+T*k-S*I)} ${D(P+S*k+T*I)}`,p=u-r*u/(r+_),g=r*f/(r+_),m=`A${D(_)} ${D(_)} 0 0 1 `;if(A>0)return`M${i(-p,g)}${m}${i(p,g)}L${i(p,-g)}${m}${i(-p,-g)}Z`;let y=Math.sqrt(Math.max(0,_*_-f*f));return`M${i(-p,g)}${m}${i(-y,0)}${m}${i(-p,-g)}ZM${i(p,-g)}${m}${i(y,0)}${m}${i(p,g)}Z`}function ce(n){let a="http://www.w3.org/2000/svg",r=document.createElementNS(a,"svg");r.setAttribute("class","ab_goo"),r.setAttribute("aria-hidden","true");let l=r.appendChild(document.createElementNS(a,"path"));n.appendChild(r);let $=window.matchMedia("(prefers-reduced-motion: reduce)").matches,E=Array.from({length:7},()=>({far:0,angle:0})),R={dot:0,neck:.25},u={};for(let i=0;i<7;i++)for(let p=i+1;p<7;p++)u[`${i}${p}`]={i,j:p,on:0};let c=Object.values(u),A=100,_=-1,f=null;function T(){let i=R.dot*A;if(i<.1){l.setAttribute("d","");return}let p=E.map(m=>{let y=m.angle*Math.PI/180;return{x:Math.cos(y)*m.far*A,y:Math.sin(y)*m.far*A}}),g="";p.forEach(m=>{g+=`M${D(m.x+i)} ${D(m.y)}a${D(i)} ${D(i)} 0 1 0 ${D(-2*i)} 0a${D(i)} ${D(i)} 0 1 0 ${D(2*i)} 0Z`}),c.forEach(m=>{let y=Math.hypot(p[m.i].x-p[m.j].x,p[m.i].y-p[m.j].y)/i,k=Math.max(m.on,1-oa(ie[0],ie[1],y));g+=na(p[m.i],p[m.j],i,R.neck,k)});for(let m=1;m<7;m++){let y=p[0],k=p[m%6+1],I=p[m];Math.max(Math.hypot(y.x-k.x,y.y-k.y),Math.hypot(k.x-I.x,k.y-I.y),Math.hypot(I.x-y.x,I.y-y.y))<i*ea&&(g+=`M${D(y.x)} ${D(y.y)}L${D(k.x)} ${D(k.y)}L${D(I.x)} ${D(I.y)}Z`)}l.setAttribute("d",g)}function S(i,p){f.to(E,{far:0,duration:p,ease:"power2.inOut"},0),f.to(R,{dot:i,duration:p,ease:"power2.inOut"},0)}function v(i){if(i===_)return;_=i;let p=Ke[i],g=R.dot<.01,m=g?.4:ta;f&&f.kill(),f=F.timeline({onUpdate:T}),g&&E.forEach(y=>{y.far=0}),S(p.dot*Qe,m),f.add(()=>{E.forEach((y,k)=>{y.angle=p.first+(k-1)*60}),Object.keys(u).forEach(y=>{u[y].on=p.links.includes(y)?1:0}),R.neck=p.neck},m),f.to(E.slice(1),{far:1,duration:se,ease:"power2.inOut"},m),f.to(R,{dot:p.dot,duration:se,ease:"power2.inOut"},m),$&&f.progress(1)}function P(){_<0||(_=-1,f&&f.kill(),f=F.timeline({onUpdate:T}),f.to(E,{far:0,duration:.42,ease:"power2.inOut"},0),f.to(R,{dot:0,duration:.3,ease:"power2.in"},.24),$&&f.progress(1))}return{show:v,hide:P,resize:i=>{A=i/Je,T()}}}var ra=992,sa=.5,ia=.6,lt=24,Mt=.9,ca=.35,le=5,la=1.2,pe=26,pa=.45,ue=.9,ua=.5,fa=.7,K=1,fe=.3,ht=.2,ha=.8,da=.75,ma=.5,pt="noaAboutInOut",he="noaAboutOut",dt=["0","1","2","3","4","5","6","7","8","9","X",""],de=dt.length-1,Tt=n=>Math.min(1,Math.max(0,n)),Y=(n,a,r)=>n+(a-n)*r,V=(n,a,r)=>{let l=Tt((r-n)/(a-n));return l*l*(3-2*l)},ba=(n,a)=>(n%a+a)%a,At=n=>n?n.textContent.replace(/\s+/g," ").trim():"";function G(n,a,r){let l=document.createElement(n);return a&&(l.className=a),r!=null&&(l.textContent=r),l}function xa(n){let a=n.match(/^(\D*?)([\dX]+)(?:\.([\dX]))?(.*)$/);return a?{before:a[1],whole:a[2],tenth:a[3]||"0",after:a[4]}:{before:"$",whole:"X",tenth:"X",after:"tn"}}function me(n){if(!F||n.dataset.abReady)return null;let a=t=>n.querySelector(t),r=t=>Array.from(n.querySelectorAll(t)),l=a(".ab_stage"),$=r(".ab_step:not(.is-vertical)"),E=r(".ab_step.is-vertical");if(!l||!$.length||!a(".ab_orb")||!a(".ab_story"))return null;n.dataset.abReady="true",wt.create(pt,"M0,0 C0.7,0 0.16,1 1,1"),wt.create(he,"M0,0 C0.3,0.9 0.1,1 1,1");let R=window.matchMedia("(prefers-reduced-motion: reduce)").matches,u=t=>R?0:t,c=t=>t.map(e=>{let s=At(e.querySelector(".ab_step_figure"));return{name:At(e.querySelector(".ab_step_name")),text:s,figure:s?xa(s):null}}),A=t=>({layers:t,items:c(t),n:t.length,pos:0,target:0,active:0,dots:0,labelsIn:!1}),_=A($),f=E.length?A(E):null,T=[_,f].filter(Boolean),S=_,v=r(".ab_heading .ab_line_part"),P=a(".ab_story"),i=r(".ab_line").map(t=>Array.from(t.querySelectorAll(".ab_line_part")).map(At)),p=[],g=a(".ab_orb:not(.is-marker)");g.setAttribute("aria-hidden","true"),g.innerHTML='<div class="ab_orb_ball"><span></span><span></span><span></span></div><canvas class="ab_orb_canvas"></canvas>';let m=a(".ab_panel"),y=a(".ab_top"),k=a(".ab_title"),I=r(".ab_tab"),X=G("span","ab_tab_pill");a(".ab_tabs").prepend(X);let N=a(".ab_detail");N.setAttribute("aria-hidden","true");let j=a(".ab_name");j.textContent="",T.forEach(t=>{t.nameWipes=t.items.map(e=>{let s=j.appendChild(G("span",`ab_name_text${e.figure?"":" is-alone"}`,e.name));return at(s,{duration:K})})});let B=a(".ab_figure");B.textContent="";let J=a(".ab_ring"),o=a(".ab_ring_line"),L=(t,e)=>{t.setAttribute("role","button"),t.setAttribute("draggable","false"),t.addEventListener("click",s=>{s.preventDefault(),e()}),t.addEventListener("keydown",s=>{s.key===" "&&(s.preventDefault(),e())})};f&&J.append(...E),T.forEach(t=>{t.steps=t.layers.map((e,s)=>{let b=t.items[s];return e.setAttribute("aria-label",b.figure?`${b.name}, ${b.text.includes("X")?"figure to come":b.text}`:b.name),L(e,()=>xt(t,s)),{el:e,label:e.querySelector(".ab_step_label"),dot:e.querySelector(".ab_step_dot"),wipes:[".ab_step_num",".ab_step_name"].map(w=>e.querySelector(w)).filter(Boolean).map(w=>at(w,{duration:K}))}})});let C=T.flatMap(t=>t.items).map(t=>t.figure).filter(Boolean),H=Math.max(...C.map(t=>t.whole.length)),q=()=>{let t=B.appendChild(G("span","ab_digit")),e=t.appendChild(G("span","ab_reel"));return dt.forEach(s=>e.appendChild(G("span","ab_face",s))),{digit:t,reel:e}};B.appendChild(G("span","",C[0].before));let W=Array.from({length:H},q);B.appendChild(G("span","",".")),W.push(q()),B.appendChild(G("span","",C[0].after));let rt=({figure:t})=>(t.whole.padStart(H," ")+t.tenth).split("").map(e=>e===" "?de:dt.indexOf(e)),St=at(k),Rt=at(a(".ab_tabs"),{mask:!0,duration:K}),$t=at(B,{mask:!0,duration:K}),be=getComputedStyle(B).color,st=!1,Pt=!1,mt=null;a(".ab_tabs").style.pointerEvents="none";function xe(t){if(t!==st){if(st=t,a(".ab_tabs").style.pointerEvents=t?"":"none",!t){[St,Rt,S.nameWipes[S.active]].forEach(e=>e.hide()),ut();return}St.show(),Rt.show(.3),S.nameWipes[S.active].show(.3),ut(.5)}}function ut(t){let e=st&&!!S.items[S.active].figure;if(e!==Pt){if(Pt=e,!e){$t.hide();return}$t.show(t),R||F.fromTo(B.children,{color:Xt.color},{color:be,duration:K*.7,delay:t+K*.25,ease:"sine.inOut",stagger:K*.4/B.children.length,overwrite:"auto",clearProps:"color"})}}function ve(t,e,s=0){e!==t.labelsIn&&(t.labelsIn=e,t.steps.forEach((b,w)=>b.wipes.forEach(x=>e?x.show(s+w*.05):x.hide())))}let Q=re(g,{steps:le+_.n,reduced:R}),tt=f?ce(J):null,bt=!1;function ge(t){t!==bt&&(bt=t,mt&&mt.kill(),mt=F.to(g,{autoAlpha:t?0:1,duration:u(ma),delay:t?0:u(.15),ease:"sine.inOut"}),t?tt.show(f.active):tt.hide())}let ft={p:0},h=null,Lt=0;function _e(t,e){P.textContent="";let s=(d,O)=>{let M=P.appendChild(G("span","ab_line"));return{parts:[d,O].filter(Boolean).map(yt=>{let it=M.appendChild(G("span","ab_line_part",yt));return M.append(" "),it})}};if(!t){p=i.map(([d,O])=>s(d,O));return}let b=P.appendChild(G("span","ab_line_part")),w=[],x="";i.flat().join(" ").split(" ").forEach(d=>{let O=x?`${x} ${d}`:d;b.textContent=O,x&&b.offsetWidth>e?(w.push(x),x=d):x=O}),w.push(x),P.textContent="",p=w.map(d=>s(d))}function It(){let t=l.clientWidth,e=l.clientHeight,s=t<ra;n.classList.toggle("is-small",s);let b=l.getBoundingClientRect().top,w=Array.from(document.querySelectorAll(".nav_bar, .nav_ticker_wrap")).map(z=>z.getBoundingClientRect()).filter(z=>z.width),x=w.length?{left:Math.min(...w.map(z=>z.left)),right:Math.max(...w.map(z=>z.right)),bottom:Math.min(130,Math.max(...w.map(z=>z.bottom))-Math.max(0,Math.min(...w.map(z=>z.top))-16))}:{left:0,right:0,bottom:0},d=s?{x:t/2,y:e*.52,d:Math.min(t*.56,e*.36)}:{x:t/2,y:e*.56,d:Math.min(t*.177,e*.315)},O=s?{x:t*.08,y:e*.52,d:Math.min(t*.5,e*.34)}:d;j.style.setProperty("--ab-figure-h",`${N.offsetHeight-j.offsetTop-j.offsetHeight}px`),y.style.top="";let M={};if(s){y.style.top=`${x.bottom+24}px`;let z=y.offsetTop+y.offsetHeight+16,Z=N.offsetTop-16;M.r=Math.max(70,Math.min((t-32)/2-34,(Z-z)/2-34)),M.x=t/2,M.y=(z+Z)/2}else{y.offsetLeft+k.offsetWidth>x.left-16&&x.right&&(y.style.top=`${Math.max(e*.056,x.bottom+24)}px`),M.x=t*.682,M.y=e*.5,M.r=Math.min(t*.2117,e*.3763);let Z=46+pe,Bt=(M.x-48<x.right&&M.x+48>x.left?x.bottom+8:24)+Z,Ae=e-24-Z;M.r=Math.min(M.r,(Ae-Bt)/2),M.y=Math.max(M.y,Bt+M.r)}M.d=M.r*2*.525;let U=Math.max(d.d,M.d);g.style.width=g.style.height=`${U}px`,J.style.transform=`translate(${M.x}px, ${M.y}px)`,o.style.width=o.style.height=`${M.r*2}px`;let yt=O.x+O.d/2+lt;_e(s,t-16-yt),p.forEach(z=>{z.w=z.parts.map(Z=>Z.offsetWidth)});let it=p[0].parts[0].offsetHeight,we=v.map(z=>z.offsetWidth),Ee=v[0].offsetHeight,Me=it*.22,Wt=d.y+e*ia,Nt=Wt+p.length*it-(O.y-O.d/2)+lt,Ut=Nt+e*(Mt+ca);h={W:t,H:e,small:s,hero:d,side:O,end:M,max:U,lineH:it,headW:we,headH:Ee,space:Me,storyStart:Wt,moveAt:Nt,total:Ut,stageTop:b},n.style.height=`${Math.round(Ut+e)}px`,tt&&tt.resize(M.d*da),Ft(!1)}function Ct(t,e,s){let b=s.d/2+lt,w=Math.max(0,Math.abs(t-s.y)-e);return w<b?Math.sqrt(b*b-w*w):0}function kt(t,e,s,b,w){let x=s<-h.lineH||s>h.H+h.lineH;if(t.forEach(U=>{U.style.visibility=x?"hidden":"inherit"}),x)return;if(t.length===1){let U=Ct(s,h.lineH*.3,b);t[0].style.transform=`translate(${U?Math.max(16,b.x+U):16}px, ${s}px) translateY(-50%)`;return}let d=Math.max(Ct(s,h.lineH*.3,b),h.space/2,w||0),O=Tt(d/(b.d/2+lt)),M=Y(h.W/2+(e[0]-e[1])/2,h.W/2,O);t[0].style.transform=`translate(${M-d-e[0]}px, ${s}px) translateY(-50%)`,t[1].style.transform=`translate(${M+d}px, ${s}px) translateY(-50%)`}function et(){if(!h)return;let t=ft.p*h.total,e=Tt((t-h.moveAt)/(h.H*Mt)),s=V(0,.8,e),b=h.small?V(0,h.H*.45,t):1,w={x:Y(h.hero.x,h.side.x,b),y:h.hero.y,d:Y(h.hero.d,h.side.d,b)},x={x:Y(w.x,h.end.x,s),y:Y(w.y,h.end.y,s),d:Y(w.d,h.end.d,s)};if(g.style.transform=`translate(${x.x-h.max/2}px, ${x.y-h.max/2}px) scale(${x.d/h.max})`,h.small){let d=h.hero.d/2+lt+h.headH/2;v.forEach((O,M)=>{O.style.transform=`translate(${(h.W-h.headW[M])/2}px, ${h.hero.y+(M?d:-d)-t}px) translateY(-50%)`}),v[1].style.opacity=1-V(0,60,t)}else{v[1].style.opacity="";let d=Y(h.W*.189,0,V(0,h.H*.45,t));kt(v,h.headW,h.hero.y-t,x,d)}p.forEach((d,O)=>kt(d.parts,d.w,h.storyStart+(O+.5)*h.lineH-t,x)),o.style.opacity=V(.45,.8,e),o.style.transform=`translate(-50%, -50%) scale(${Y(.8,1,V(.45,.9,e))})`,T.forEach(d=>{d.steps.forEach((O,M)=>{let U=V(.6+M*.025,.78+M*.025,e)*d.dots;O.dot.style.opacity=U,O.el.style.visibility=U?"inherit":"hidden",O.el.style.pointerEvents=U&&d===S?"":"none"}),ve(d,d===S&&e>=fa,d===S&&d.dots<1?fe:0)}),xe(e>=ua),tt&&ge(S===f&&e>=ha),m.style.visibility=e>.1?"visible":"hidden",Q.roll(V(0,1,t/(h.moveAt+h.H*Mt))*le+_.active),Ot()}function Ot(){T.forEach(t=>t.steps.forEach((e,s)=>{let b=(s-t.pos)*2*Math.PI/t.n-Math.PI/2,w=Math.cos(b),x=Math.sin(b),d=h.small?12:pe;e.el.style.transform=`translate(${w*h.end.r}px, ${x*h.end.r}px)`,e.label.style.transform=`translate(${w*d}px, ${x*d}px) translate(${-50+50*w}%, ${-50+50*x}%)`}))}function zt(t,e){t.figure&&rt(t).forEach((s,b)=>{let{reel:w,digit:x}=W[b],d={yPercent:-100*s/dt.length,duration:e?0:u(ue),delay:e?0:u(b*.06),ease:pt,overwrite:!0};F.to(w,d),F.to(x,{width:s===de?0:s===10?"0.66em":"0.56em",duration:d.duration,ease:pt,overwrite:"auto"})})}function xt(t,e,s){if(e===t.active&&!s)return;let b=t.active,w=ba(e-t.target,t.n);w>t.n/2&&(w-=t.n),t.target+=w,t.active=e,F.to(t,{pos:t.target,duration:s?0:u(ue),ease:pt,overwrite:"auto",onUpdate:Ot}),t.steps.forEach((x,d)=>{x.el.classList.toggle("is-active",d===e),x.el.setAttribute("aria-pressed",String(d===e)),F.to(x.label,{opacity:d===e?1:pa,duration:s?0:u(.5),ease:he,overwrite:!0})}),t===S&&(st&&b!==e&&(t.nameWipes[b].hide(),t.nameWipes[e].show(ht),ut(ht)),zt(t.items[e],s)),bt&&t===f&&tt.show(e),h&&et()}function ye(t,e){if(!t||t===S&&!e)return;let s=S;S=t,T.forEach(b=>{F.killTweensOf(b,"dots"),F.to(b,{dots:b===t?1:0,duration:e?0:u(.4),delay:e||b!==t?0:u(fe),ease:"sine.inOut",onUpdate:et})}),st&&s!==t&&(s.nameWipes[s.active].hide(),t.nameWipes[t.active].show(ht),ut(ht)),zt(t.items[t.active],e),h&&et()}let vt=0;function Ft(t){let e=I[vt];F.to(X,{x:e.offsetLeft,width:e.offsetWidth,duration:t?u(.5):0,ease:pt,overwrite:!0})}function gt(t,e){vt=t,I.forEach((s,b)=>{s.classList.toggle("is-active",b===t),s.setAttribute("aria-pressed",String(b===t))}),Ft(!e),ye(t===0&&f?f:_,e),e||n.dispatchEvent(new CustomEvent("noa:about-tab",{bubbles:!0,detail:{index:t,orb:Q}}))}I.forEach((t,e)=>L(t,()=>{e!==vt&&gt(e)})),gt(Math.max(0,I.findIndex(t=>t.classList.contains("is-active"))),!0),It(),T.forEach(t=>xt(t,0,!0)),Q.resize(),et(),jt(v),F.to(ft,{p:1,ease:"none",onUpdate:()=>{let t=Math.max(F.ticker.deltaRatio(60)/60,.004);Q.agitate(Math.abs(ft.p-Lt)*h.total/h.H/t/la),Lt=ft.p,et()},scrollTrigger:{trigger:n,start:"top top",end:"bottom bottom",scrub:R?!0:sa}});let Ht=`${l.clientWidth}x${l.clientHeight}`,Dt=null;function _t(){It(),Q.resize(),et(),qt.refresh()}return window.addEventListener("resize",()=>{clearTimeout(Dt),Dt=setTimeout(()=>{let t=`${l.clientWidth}x${l.clientHeight}`;t!==Ht&&(Ht=t,_t())},150)}),document.fonts&&(document.fonts.ready.then(_t),document.fonts.addEventListener("loadingdone",_t)),{choose:t=>xt(S,t),setTab:gt,orb:Q}}Gt(()=>{document.querySelectorAll("[data-anm-about-hero]").forEach(me)});
