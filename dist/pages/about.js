import{a as at,b as Yt}from"../chunks/chunk-ICBHVY3L.js";import{a as jt}from"../chunks/chunk-GUGLMDIO.js";import"../chunks/chunk-BURHCKVX.js";import{a as W,b as Xt,d as wt}from"../chunks/chunk-UJHYMUIR.js";import{a as qt}from"../chunks/chunk-GLNDHQSG.js";import"../chunks/chunk-IHRIUEAN.js";var Se=["#33452d","#8fa67a","#a8bb96","#c3d1b4","#dee1da","#f2f2ef"],$e="#8fa67a",ot={warp:.8,bulge:1,rim:.3,grain:.35,shade:.5,soft:.3},ae=7,Pe=.35,Le=256,Vt=3,Zt=4,Kt=.3,Jt=.2,Ie=.56,Ce=6,ke=.22,Oe=.25,Qt=.1,te=[.06,-.32],ze=.12,He=.9,De=.12,Fe=.7,We=.45,Ne=.45,ct=3,Ue=1.6,oe=1.6,Ge=3,Be=.9,qe=.03,Xe=1.5,je=`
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
`,Ye=`
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`,Ve=`
  precision highp float;
  uniform sampler2D uPaint;
  uniform float uTime, uPx, uStir, uWarp, uBulge, uGrain, uShade, uSoft, uRim;
  uniform vec4 uFrame;               // x zoom, y turn, zw offset
  uniform vec4 uRip[${ct}]; // xy origin, z age, w strength
  uniform vec3 uRimColor;
  varying vec2 vUv;
  ${je}
  const float LIFE = ${oe.toFixed(2)};
  const float REACH = ${Ue.toFixed(2)};
  const float DAMP = ${Ge.toFixed(2)};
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
`;function ne(n){let a=parseInt(n.replace("#",""),16);return[a>>16&255,a>>8&255,a&255]}function re(n){let a=n>>>0;return()=>{a=a+1831565813>>>0;let r=Math.imul(a^a>>>15,1|a);return r=r+Math.imul(r^r>>>7,61|r)^r,((r^r>>>14)>>>0)/4294967296}}function Ze(n,a){let r=Float32Array.from({length:a*a},n),c=L=>(L%a+a)%a;return(L,E)=>{let R=Math.floor(L),u=Math.floor(E),i=L-R,T=E-u,_=c(R),b=c(u),S=(_+1)%a,l=(b+1)%a,x=r[b*a+_],$=r[b*a+S],w=r[l*a+_],I=r[l*a+S],P=i*i*(3-2*i),f=T*T*(3-2*T);return x+($-x)*P+(w-x)*f+(x-$-w+I)*P*f}}function Et(n){let a=[];for(let r=0;r<Zt;r++)a.push(Ze(n,Vt<<r));return(r,c)=>{let L=0,E=.5,R=0;for(let u=0;u<Zt;u++){let i=Vt<<u;L+=E*a[u](r*i,c*i),R+=E,E*=.5}return L/R}}var nt=n=>n-Math.round(n);function Ke(n){let a=Le,r=document.createElement("canvas");r.width=r.height=a;let c=r.getContext("2d"),L=c.createImageData(a,a),E=re(ae),R=Et(E),u=Et(E),i=Et(E),T=n.map(ne),_=T.length-1,b=new Float32Array(a*a);for(let x=0;x<a;x++)for(let $=0;$<a;$++){let w=$/a,I=x/a,P=x*a+$,f=R(w+Kt*(u(w,I)-.5),I+Kt*(i(w,I)-.5)),v=Math.min(Math.max((f-Jt)/(Ie-Jt),0),1),C=v*v*(3-2*v),m=Math.min(Math.floor(C*_),_-1),z=C*_-m;b[P]=C;for(let A=0;A<3;A++)L.data[P*4+A]=T[m][A]+(T[m+1][A]-T[m][A])*z;L.data[P*4+3]=255}c.putImageData(L,0,0);let S=[];for(let x=0;x<24;x++)for(let $=0;$<24;$++){let w=($+.5)/24,I=(x+.5)/24;S.push([b[Math.floor(I*a)*a+Math.floor(w*a)],w,I])}S.sort((x,$)=>x[0]-$[0]);let l=[];return S.forEach(([,x,$])=>{l.length>=Ce||l.every(w=>Math.hypot(nt(x-w[0]),nt($-w[1]))>=ke)&&l.push([x,$])}),{canvas:r,pools:l}}function Je(n,a){let r=re(ae+101),c=[],L=[0],E=n[0].slice();for(let R=0;R<a;R++){if(R>0){let u=[E[0]+te[0],E[1]+te[1]],i=-1,T=Oe;n.forEach((_,b)=>{if(L.includes(b))return;let S=Math.hypot(nt(_[0]-u[0]),nt(_[1]-u[1]));S<T&&(T=S,i=b)}),E=i===-1?u:[u[0]+nt(n[i][0]-u[0]),u[1]+nt(n[i][1]-u[1])],i!==-1&&L.push(i),L.length>=n.length&&(L.length=0)}c.push([.7+.2*r(),(r()-.5)*.6,E[0]-.5+(r()-.5)*2*Qt,E[1]-.5+(r()-.5)*2*Qt])}return c}function ee(n,a,r){let c=n.createShader(a);return n.shaderSource(c,r),n.compileShader(c),n.getShaderParameter(c,n.COMPILE_STATUS)?c:(console.warn("[noa] orb shader: "+n.getShaderInfoLog(c)),null)}function se(n,{steps:a=2,reduced:r=!1}={}){let c=n.querySelector("canvas"),L=Math.max(a,2),E=Array.from({length:ct},()=>({x:0,y:0,age:0,w:0})),R=new Float32Array(ct*4),u=new Float32Array(4),i=null,T=null,_=0,b=0,S=0,l=0,x=0,$=0,w=!1,I=!1,P=!0,f=0;function v(o){if(n.style.setProperty("--orb-c1",o[1]),n.style.setProperty("--orb-c2",o[0]),n.style.setProperty("--orb-c3",o[o.length-1]),!i)return;let k=Ke(o);T=Je(k.pools,L),i.ctx.texImage2D(i.ctx.TEXTURE_2D,0,i.ctx.RGBA,i.ctx.RGBA,i.ctx.UNSIGNED_BYTE,k.canvas),m()}function C(){let o=c&&c.getContext("webgl",{alpha:!0,antialias:!1,premultipliedAlpha:!0,powerPreference:"low-power",failIfMajorPerformanceCaveat:!0});if(!o)return null;let k=ee(o,o.VERTEX_SHADER,Ye),O=ee(o,o.FRAGMENT_SHADER,Ve);if(!k||!O)return null;let N=o.createProgram();if(o.attachShader(N,k),o.attachShader(N,O),o.linkProgram(N),!o.getProgramParameter(N,o.LINK_STATUS))return null;o.useProgram(N),o.bindBuffer(o.ARRAY_BUFFER,o.createBuffer()),o.bufferData(o.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),o.STATIC_DRAW);let j=o.getAttribLocation(N,"aPos");o.enableVertexAttribArray(j),o.vertexAttribPointer(j,2,o.FLOAT,!1,0,0),o.bindTexture(o.TEXTURE_2D,o.createTexture()),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MIN_FILTER,o.LINEAR),o.texParameteri(o.TEXTURE_2D,o.TEXTURE_MAG_FILTER,o.LINEAR);let G=rt=>o.getUniformLocation(N,rt);return o.uniform1f(G("uPx"),.01),o.uniform1f(G("uWarp"),ot.warp),o.uniform1f(G("uBulge"),ot.bulge),o.uniform1f(G("uRim"),ot.rim),o.uniform1f(G("uGrain"),ot.grain),o.uniform1f(G("uShade"),ot.shade),o.uniform1f(G("uSoft"),ot.soft),o.uniform3fv(G("uRimColor"),ne($e).map(rt=>rt/255)),{ctx:o,uTime:G("uTime"),uFrame:G("uFrame"),uStir:G("uStir"),uPx:G("uPx"),uRip:G("uRip")}}function m(){if(!i||!T)return;P=!1;let o=Math.min(Math.max(b,0),L-1),k=Math.min(Math.floor(o),L-2);for(let O=0;O<4;O++)u[O]=T[k][O]+(T[k+1][O]-T[k][O])*(o-k);E.forEach((O,N)=>R.set([O.x,O.y,O.age,O.w],N*4)),i.ctx.uniform1f(i.uTime,l),i.ctx.uniform4fv(i.uFrame,u),i.ctx.uniform1f(i.uStir,S),i.ctx.uniform4fv(i.uRip,R),i.ctx.clearColor(0,0,0,0),i.ctx.clear(i.ctx.COLOR_BUFFER_BIT),i.ctx.drawArrays(i.ctx.TRIANGLE_STRIP,0,4)}function z(o){let k=Math.min(W.ticker.deltaRatio(60)/60,.1);l+=k*(ze+x*We),E.forEach(j=>{j.w&&(j.age+=k,j.age>oe&&(j.w=0),P=!0)});let O=b;b+=(_-b)*(1-Math.exp(-k/Pe));let N=Math.max(x,Math.min(Math.abs(b-O)/Math.max(k,.001)*He,1));x*=Math.exp(-k/Ne),S+=(N-S)*(1-Math.exp(-k/(N>S?De:Fe))),(Math.abs(_-b)>5e-4||S>.002)&&(P=!0),!(!P&&o-f<qe)&&(f=o,m())}function A(){let o=!!i&&!r&&I&&!document.hidden;o!==w&&(w=o,o?W.ticker.add(z):W.ticker.remove(z))}function D(o){if(_=o,!i){n.style.setProperty("--orb-turn",o*Be+"rad");return}w||(b=r?Math.round(o):o,S=0,m())}function B(o){w&&(x=Math.max(x,Math.min(o,1)))}function J(){if(!i||!c.clientWidth)return;let o=Math.round(c.clientWidth*Math.min(window.devicePixelRatio||1,Xe));c.width!==o&&(c.width=c.height=o,i.ctx.viewport(0,0,o,o),i.ctx.uniform1f(i.uPx,2/o)),m()}return n.addEventListener("click",o=>{let k=n.getBoundingClientRect(),O=((o.clientX-k.left)/k.width-.5)*2,N=-((o.clientY-k.top)/k.height-.5)*2;!w||O*O+N*N>1||(Object.assign(E[$],{x:O,y:N,age:0,w:1}),$=($+1)%ct)}),c&&c.addEventListener("webglcontextlost",o=>{o.preventDefault(),i=null,A(),n.classList.remove("is-gl"),D(_)}),document.addEventListener("visibilitychange",A),new IntersectionObserver(o=>{I=o[o.length-1].isIntersecting,A()},{rootMargin:"200px 0px"}).observe(n),i=C(),n.classList.toggle("is-gl",!!i),v(Se),J(),{roll:D,agitate:B,resize:J,setPalette:v}}var Qe=[{first:0,dot:.3848,neck:.25,links:["05","06","12","23","34"]},{first:-90,dot:.3848,neck:.25,links:["01","04","12","16","23","56"]},{first:0,dot:.3848,neck:.25,links:["01","04","03","06","12","45"]},{first:-90,dot:.3434,neck:.16,links:["01","04","03","05","23","56"]}],ta=2.77,ea=.2,ie=1.3,ht=.5,Mt=.95,aa=.035,oa=.6,ce=[2.05,2.45],na=1.92,le=(n,a,r)=>n+(a-n)*r,ra=(n,a,r)=>{let c=Math.min(1,Math.max(0,(r-n)/(a-n)));return c*c*(3-2*c)},U=n=>n.toFixed(2);function sa(n,a,r,c,L){let E=a.x-n.x,R=a.y-n.y,u=Math.hypot(E,R)/2;if(u<r*.02||L<=0)return"";let i=u<r?Math.sqrt(r*r-u*u):0,T=le(u<r?i:r-u,i+(r-i)*c,L),_=(u*u-r*r+T*T)/(2*(r-T)),b=_+T;if(!(_>.01)||b<0)return"";let S=E/(2*u),l=R/(2*u),x=(n.x+a.x)/2,$=(n.y+a.y)/2,w=(C,m)=>`${U(x+S*C-l*m)} ${U($+l*C+S*m)}`,I=u-r*u/(r+_),P=r*b/(r+_),f=`A${U(_)} ${U(_)} 0 0 1 `;if(T>0)return`M${w(-I,P)}${f}${w(I,P)}L${w(I,-P)}${f}${w(-I,-P)}Z`;let v=Math.sqrt(Math.max(0,_*_-b*b));return`M${w(-I,P)}${f}${w(-v,0)}${f}${w(-I,-P)}ZM${w(I,-P)}${f}${w(v,0)}${f}${w(I,P)}Z`}function pe(n){let a="http://www.w3.org/2000/svg",r=document.createElementNS(a,"svg");r.setAttribute("class","ab_goo"),r.setAttribute("aria-hidden","true");let c=r.appendChild(document.createElementNS(a,"path"));n.appendChild(r);let L=window.matchMedia("(prefers-reduced-motion: reduce)").matches,E=Array.from({length:7},()=>({far:0,angle:0})),R={dot:0,neck:.25},u={};for(let f=0;f<7;f++)for(let v=f+1;v<7;v++)u[`${f}${v}`]={i:f,j:v,on:0};let i=Object.values(u),T=100,_=-1,b=0,S=0,l=null;function x(){let f=R.dot*T;if(f<.1){c.setAttribute("d","");return}let v=E.map(m=>{let z=m.angle*Math.PI/180;return{x:Math.cos(z)*m.far*T,y:Math.sin(z)*m.far*T}}),C="";v.forEach(m=>{C+=`M${U(m.x+f)} ${U(m.y)}a${U(f)} ${U(f)} 0 1 0 ${U(-2*f)} 0a${U(f)} ${U(f)} 0 1 0 ${U(2*f)} 0Z`}),i.forEach(m=>{let z=Math.hypot(v[m.i].x-v[m.j].x,v[m.i].y-v[m.j].y)/f,A=Math.max(m.on,1-ra(ce[0],ce[1],z));C+=sa(v[m.i],v[m.j],f,R.neck,A)});for(let m=1;m<7;m++){let z=v[0],A=v[m%6+1],D=v[m];Math.max(Math.hypot(z.x-A.x,z.y-A.y),Math.hypot(A.x-D.x,A.y-D.y),Math.hypot(D.x-z.x,D.y-z.y))<f*na&&(C+=`M${U(z.x)} ${U(z.y)}L${U(A.x)} ${U(A.y)}L${U(D.x)} ${U(D.y)}Z`)}c.setAttribute("d",C)}let $=f=>f?(f-1+S)%6+1:0,w=(f,v)=>{let C=[$(v.i),$(v.j)].sort();return f.links.includes(C.join(""))};function I(f){if(f===_)return;let v=_,C=Qe[f];_=f;let m=b;for(b+=60;((b-C.first)%60+60)%60;)b+=30;S=(Math.round((b-C.first)/60)%6+6)%6,l&&l.kill(),l=W.timeline({onUpdate:x});let z=v<0?.25:ht*.55;v<0?(R.dot<.01&&E.forEach((A,D)=>{A.far=0,A.angle=m+(D-1)*60}),l.to(R,{dot:C.dot*ie,neck:C.neck,duration:.45,ease:"power2.out"},0),l.to(i,{on:0,duration:.2,ease:"none"},0)):(l.to(i,{on:0,duration:ht*.7,ease:"power2.in"},0),l.to(R,{dot:C.dot*ie,neck:C.neck,duration:ht,ease:"sine.inOut"},0),l.to(E.slice(1),{far:ea,angle:A=>le(m,b,.4)+A*60,duration:ht,ease:"power2.inOut"},0)),E.slice(1).forEach((A,D)=>{l.to(A,{far:1,angle:b+D*60,duration:Mt,ease:"noaAboutInOut"},z+D*aa)}),l.to(R,{dot:C.dot,duration:Mt,ease:"noaAboutInOut"},z+.08),l.to(i.filter(A=>w(C,A)),{on:1,duration:oa,ease:"sine.inOut"},z+Mt*.45),L&&l.progress(1)}function P(){_<0||(_=-1,l&&l.kill(),l=W.timeline({onUpdate:x}),l.to(i,{on:0,duration:.3,ease:"power2.in"},0),l.to(E.slice(1),{far:0,duration:.4,ease:"power2.inOut"},0),l.to(R,{dot:0,duration:.3,ease:"power2.in"},.22),L&&l.progress(1))}return{show:I,hide:P,resize:f=>{T=f/ta,x()}}}var ia=992,ca=.5,la=.6,lt=24,At=.9,pa=.35,ue=5,ua=1.2,fe=26,fa=.45,he=.9,ha=.5,da=.7,K=1,de=.3,dt=.2,ma=.8,ba=1.1,xa=.5,pt="noaAboutInOut",me="noaAboutOut",mt=["0","1","2","3","4","5","6","7","8","9","X",""],be=mt.length-1,Rt=n=>Math.min(1,Math.max(0,n)),Y=(n,a,r)=>n+(a-n)*r,V=(n,a,r)=>{let c=Rt((r-n)/(a-n));return c*c*(3-2*c)},va=(n,a)=>(n%a+a)%a,Tt=n=>n?n.textContent.replace(/\s+/g," ").trim():"";function X(n,a,r){let c=document.createElement(n);return a&&(c.className=a),r!=null&&(c.textContent=r),c}function ga(n){let a=n.match(/^(\D*?)([\dX]+)(?:\.([\dX]))?(.*)$/);return a?{before:a[1],whole:a[2],tenth:a[3]||"0",after:a[4]}:{before:"$",whole:"X",tenth:"X",after:"tn"}}function xe(n){if(!W||n.dataset.abReady)return null;let a=t=>n.querySelector(t),r=t=>Array.from(n.querySelectorAll(t)),c=a(".ab_stage"),L=r(".ab_step:not(.is-vertical)"),E=r(".ab_step.is-vertical");if(!c||!L.length||!a(".ab_orb")||!a(".ab_story"))return null;n.dataset.abReady="true",wt.create(pt,"M0,0 C0.7,0 0.16,1 1,1"),wt.create(me,"M0,0 C0.3,0.9 0.1,1 1,1");let R=window.matchMedia("(prefers-reduced-motion: reduce)").matches,u=t=>R?0:t,i=t=>t.map(e=>{let s=Tt(e.querySelector(".ab_step_figure"));return{name:Tt(e.querySelector(".ab_step_name")),text:s,figure:s?ga(s):null}}),T=t=>({layers:t,items:i(t),n:t.length,pos:0,target:0,active:0,dots:0,labelsIn:!1}),_=T(L),b=E.length?T(E):null,S=[_,b].filter(Boolean),l=_,x=r(".ab_heading .ab_line_part"),$=a(".ab_story"),w=r(".ab_line").map(t=>Array.from(t.querySelectorAll(".ab_line_part")).map(Tt)),I=[],P=a(".ab_orb:not(.is-marker)");P.setAttribute("aria-hidden","true"),P.innerHTML='<div class="ab_orb_ball"><span></span><span></span><span></span></div><canvas class="ab_orb_canvas"></canvas>';let f=a(".ab_panel"),v=a(".ab_top"),C=a(".ab_title"),m=r(".ab_tab"),z=X("span","ab_tab_pill");a(".ab_tabs").prepend(z);let A=a(".ab_detail");A.setAttribute("aria-hidden","true");let D=a(".ab_name");D.textContent="",S.forEach(t=>{t.nameWipes=t.items.map(e=>{let s=D.appendChild(X("span",`ab_name_text${e.figure?"":" is-alone"}`,e.name));return at(s,{duration:K})})});let B=a(".ab_figure");B.textContent="";let J=a(".ab_ring"),o=a(".ab_ring_line"),k=(t,e)=>{t.setAttribute("role","button"),t.setAttribute("draggable","false"),t.addEventListener("click",s=>{s.preventDefault(),e()}),t.addEventListener("keydown",s=>{s.key===" "&&(s.preventDefault(),e())})};b&&J.append(...E),S.forEach(t=>{t.steps=t.layers.map((e,s)=>{let d=t.items[s];return e.setAttribute("aria-label",d.figure?`${d.name}, ${d.text.includes("X")?"figure to come":d.text}`:d.name),k(e,()=>xt(t,s)),{el:e,label:e.querySelector(".ab_step_label"),dot:e.querySelector(".ab_step_dot"),wipes:[".ab_step_num",".ab_step_name"].map(y=>e.querySelector(y)).filter(Boolean).map(y=>at(y,{duration:K}))}})});let O=S.flatMap(t=>t.items).map(t=>t.figure).filter(Boolean),N=Math.max(...O.map(t=>t.whole.length)),j=()=>{let t=B.appendChild(X("span","ab_digit")),e=t.appendChild(X("span","ab_reel"));return mt.forEach(s=>e.appendChild(X("span","ab_face",s))),{digit:t,reel:e}};B.appendChild(X("span","",O[0].before));let G=Array.from({length:N},j);B.appendChild(X("span","",".")),G.push(j()),B.appendChild(X("span","",O[0].after));let rt=({figure:t})=>(t.whole.padStart(N," ")+t.tenth).split("").map(e=>e===" "?be:mt.indexOf(e)),St=at(C),$t=at(a(".ab_tabs"),{mask:!0,duration:K}),Pt=at(B,{mask:!0,duration:K}),ve=getComputedStyle(B).color,st=!1,Lt=!1;a(".ab_tabs").style.pointerEvents="none";function ge(t){if(t!==st){if(st=t,a(".ab_tabs").style.pointerEvents=t?"":"none",!t){[St,$t,l.nameWipes[l.active]].forEach(e=>e.hide()),ut();return}St.show(),$t.show(.3),l.nameWipes[l.active].show(.3),ut(.5)}}function ut(t){let e=st&&!!l.items[l.active].figure;if(e!==Lt){if(Lt=e,!e){Pt.hide();return}Pt.show(t),R||W.fromTo(B.children,{color:jt.color},{color:ve,duration:K*.7,delay:t+K*.25,ease:"sine.inOut",stagger:K*.4/B.children.length,overwrite:"auto",clearProps:"color"})}}function _e(t,e,s=0){e!==t.labelsIn&&(t.labelsIn=e,t.steps.forEach((d,y)=>d.wipes.forEach(g=>e?g.show(s+y*.05):g.hide())))}let Q=se(P,{steps:ue+_.n,reduced:R}),tt=b?pe(J):null,bt=!1;function ye(t){t!==bt&&(bt=t,W.to(P,{autoAlpha:t?0:1,duration:u(xa),delay:t?0:u(.15),ease:"sine.inOut",overwrite:"auto"}),t?tt.show(b.active):tt.hide())}let ft={p:0},p=null,It=0;function we(t,e){$.textContent="";let s=(h,H)=>{let M=$.appendChild(X("span","ab_line"));return{parts:[h,H].filter(Boolean).map(yt=>{let it=M.appendChild(X("span","ab_line_part",yt));return M.append(" "),it})}};if(!t){I=w.map(([h,H])=>s(h,H));return}let d=$.appendChild(X("span","ab_line_part")),y=[],g="";w.flat().join(" ").split(" ").forEach(h=>{let H=g?`${g} ${h}`:h;d.textContent=H,g&&d.offsetWidth>e?(y.push(g),g=h):g=H}),y.push(g),$.textContent="",I=y.map(h=>s(h))}function Ct(){let t=c.clientWidth,e=c.clientHeight,s=t<ia;n.classList.toggle("is-small",s);let d=c.getBoundingClientRect().top,y=Array.from(document.querySelectorAll(".nav_bar, .nav_ticker_wrap")).map(F=>F.getBoundingClientRect()).filter(F=>F.width),g=y.length?{left:Math.min(...y.map(F=>F.left)),right:Math.max(...y.map(F=>F.right)),bottom:Math.min(130,Math.max(...y.map(F=>F.bottom))-Math.max(0,Math.min(...y.map(F=>F.top))-16))}:{left:0,right:0,bottom:0},h=s?{x:t/2,y:e*.52,d:Math.min(t*.56,e*.36)}:{x:t/2,y:e*.56,d:Math.min(t*.177,e*.315)},H=s?{x:t*.08,y:e*.52,d:Math.min(t*.5,e*.34)}:h;D.style.setProperty("--ab-figure-h",`${A.offsetHeight-D.offsetTop-D.offsetHeight}px`),v.style.top="";let M={};if(s){v.style.top=`${g.bottom+24}px`;let F=v.offsetTop+v.offsetHeight+16,Z=A.offsetTop-16;M.r=Math.max(70,Math.min((t-32)/2-34,(Z-F)/2-34)),M.x=t/2,M.y=(F+Z)/2}else{v.offsetLeft+C.offsetWidth>g.left-16&&g.right&&(v.style.top=`${Math.max(e*.056,g.bottom+24)}px`),M.x=t*.682,M.y=e*.5,M.r=Math.min(t*.2117,e*.3763);let Z=46+fe,Bt=(M.x-48<g.right&&M.x+48>g.left?g.bottom+8:24)+Z,Re=e-24-Z;M.r=Math.min(M.r,(Re-Bt)/2),M.y=Math.max(M.y,Bt+M.r)}M.d=M.r*2*.525;let q=Math.max(h.d,M.d);P.style.width=P.style.height=`${q}px`,J.style.transform=`translate(${M.x}px, ${M.y}px)`,o.style.width=o.style.height=`${M.r*2}px`;let yt=H.x+H.d/2+lt;we(s,t-16-yt),I.forEach(F=>{F.w=F.parts.map(Z=>Z.offsetWidth)});let it=I[0].parts[0].offsetHeight,Me=x.map(F=>F.offsetWidth),Ae=x[0].offsetHeight,Te=it*.22,Nt=h.y+e*la,Ut=Nt+I.length*it-(H.y-H.d/2)+lt,Gt=Ut+e*(At+pa);p={W:t,H:e,small:s,hero:h,side:H,end:M,max:q,lineH:it,headW:Me,headH:Ae,space:Te,storyStart:Nt,moveAt:Ut,total:Gt,stageTop:d},n.style.height=`${Math.round(Gt+e)}px`,tt&&tt.resize(M.d*ba),Dt(!1)}function kt(t,e,s){let d=s.d/2+lt,y=Math.max(0,Math.abs(t-s.y)-e);return y<d?Math.sqrt(d*d-y*y):0}function Ot(t,e,s,d,y){let g=s<-p.lineH||s>p.H+p.lineH;if(t.forEach(q=>{q.style.visibility=g?"hidden":"inherit"}),g)return;if(t.length===1){let q=kt(s,p.lineH*.3,d);t[0].style.transform=`translate(${q?Math.max(16,d.x+q):16}px, ${s}px) translateY(-50%)`;return}let h=Math.max(kt(s,p.lineH*.3,d),p.space/2,y||0),H=Rt(h/(d.d/2+lt)),M=Y(p.W/2+(e[0]-e[1])/2,p.W/2,H);t[0].style.transform=`translate(${M-h-e[0]}px, ${s}px) translateY(-50%)`,t[1].style.transform=`translate(${M+h}px, ${s}px) translateY(-50%)`}function et(){if(!p)return;let t=ft.p*p.total,e=Rt((t-p.moveAt)/(p.H*At)),s=V(0,.8,e),d=p.small?V(0,p.H*.45,t):1,y={x:Y(p.hero.x,p.side.x,d),y:p.hero.y,d:Y(p.hero.d,p.side.d,d)},g={x:Y(y.x,p.end.x,s),y:Y(y.y,p.end.y,s),d:Y(y.d,p.end.d,s)};if(P.style.transform=`translate(${g.x-p.max/2}px, ${g.y-p.max/2}px) scale(${g.d/p.max})`,p.small){let h=p.hero.d/2+lt+p.headH/2;x.forEach((H,M)=>{H.style.transform=`translate(${(p.W-p.headW[M])/2}px, ${p.hero.y+(M?h:-h)-t}px) translateY(-50%)`}),x[1].style.opacity=1-V(0,60,t)}else{x[1].style.opacity="";let h=Y(p.W*.189,0,V(0,p.H*.45,t));Ot(x,p.headW,p.hero.y-t,g,h)}I.forEach((h,H)=>Ot(h.parts,h.w,p.storyStart+(H+.5)*p.lineH-t,g)),o.style.opacity=V(.45,.8,e),o.style.transform=`translate(-50%, -50%) scale(${Y(.8,1,V(.45,.9,e))})`,S.forEach(h=>{h.steps.forEach((H,M)=>{let q=V(.6+M*.025,.78+M*.025,e)*h.dots;H.dot.style.opacity=q,H.el.style.visibility=q?"inherit":"hidden",H.el.style.pointerEvents=q&&h===l?"":"none"}),_e(h,h===l&&e>=da,h===l&&h.dots<1?de:0)}),ge(e>=ha),tt&&ye(l===b&&e>=ma),f.style.visibility=e>.1?"visible":"hidden",Q.roll(V(0,1,t/(p.moveAt+p.H*At))*ue+_.active),zt()}function zt(){S.forEach(t=>t.steps.forEach((e,s)=>{let d=(s-t.pos)*2*Math.PI/t.n-Math.PI/2,y=Math.cos(d),g=Math.sin(d),h=p.small?12:fe;e.el.style.transform=`translate(${y*p.end.r}px, ${g*p.end.r}px)`,e.label.style.transform=`translate(${y*h}px, ${g*h}px) translate(${-50+50*y}%, ${-50+50*g}%)`}))}function Ht(t,e){t.figure&&rt(t).forEach((s,d)=>{let{reel:y,digit:g}=G[d],h={yPercent:-100*s/mt.length,duration:e?0:u(he),delay:e?0:u(d*.06),ease:pt,overwrite:!0};W.to(y,h),W.to(g,{width:s===be?0:s===10?"0.66em":"0.56em",duration:h.duration,ease:pt,overwrite:"auto"})})}function xt(t,e,s){if(e===t.active&&!s)return;let d=t.active,y=va(e-t.target,t.n);y>t.n/2&&(y-=t.n),t.target+=y,t.active=e,W.to(t,{pos:t.target,duration:s?0:u(he),ease:pt,overwrite:"auto",onUpdate:zt}),t.steps.forEach((g,h)=>{g.el.classList.toggle("is-active",h===e),g.el.setAttribute("aria-pressed",String(h===e)),W.to(g.label,{opacity:h===e?1:fa,duration:s?0:u(.5),ease:me,overwrite:!0})}),t===l&&(st&&d!==e&&(t.nameWipes[d].hide(),t.nameWipes[e].show(dt),ut(dt)),Ht(t.items[e],s)),bt&&t===b&&tt.show(e),p&&et()}function Ee(t,e){if(!t||t===l&&!e)return;let s=l;l=t,S.forEach(d=>{W.killTweensOf(d,"dots"),W.to(d,{dots:d===t?1:0,duration:e?0:u(.4),delay:e||d!==t?0:u(de),ease:"sine.inOut",onUpdate:et})}),st&&s!==t&&(s.nameWipes[s.active].hide(),t.nameWipes[t.active].show(dt),ut(dt)),Ht(t.items[t.active],e),p&&et()}let vt=0;function Dt(t){let e=m[vt];W.to(z,{x:e.offsetLeft,width:e.offsetWidth,duration:t?u(.5):0,ease:pt,overwrite:!0})}function gt(t,e){vt=t,m.forEach((s,d)=>{s.classList.toggle("is-active",d===t),s.setAttribute("aria-pressed",String(d===t))}),Dt(!e),Ee(t===0&&b?b:_,e),e||n.dispatchEvent(new CustomEvent("noa:about-tab",{bubbles:!0,detail:{index:t,orb:Q}}))}m.forEach((t,e)=>k(t,()=>{e!==vt&&gt(e)})),gt(Math.max(0,m.findIndex(t=>t.classList.contains("is-active"))),!0),Ct(),S.forEach(t=>xt(t,0,!0)),Q.resize(),et(),Yt(x),W.to(ft,{p:1,ease:"none",onUpdate:()=>{let t=Math.max(W.ticker.deltaRatio(60)/60,.004);Q.agitate(Math.abs(ft.p-It)*p.total/p.H/t/ua),It=ft.p,et()},scrollTrigger:{trigger:n,start:"top top",end:"bottom bottom",scrub:R?!0:ca}});let Ft=`${c.clientWidth}x${c.clientHeight}`,Wt=null;function _t(){Ct(),Q.resize(),et(),Xt.refresh()}return window.addEventListener("resize",()=>{clearTimeout(Wt),Wt=setTimeout(()=>{let t=`${c.clientWidth}x${c.clientHeight}`;t!==Ft&&(Ft=t,_t())},150)}),document.fonts&&(document.fonts.ready.then(_t),document.fonts.addEventListener("loadingdone",_t)),{choose:t=>xt(l,t),setTab:gt,orb:Q}}qt(()=>{document.querySelectorAll("[data-anm-about-hero]").forEach(xe)});
