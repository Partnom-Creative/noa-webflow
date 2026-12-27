import{a as Q,b as Wt}from"../chunks/chunk-ICBHVY3L.js";import{a as kt}from"../chunks/chunk-GUGLMDIO.js";import"../chunks/chunk-BURHCKVX.js";import{a as O,b as Ft,d as vt}from"../chunks/chunk-UJHYMUIR.js";import{a as Ot}from"../chunks/chunk-GLNDHQSG.js";import"../chunks/chunk-IHRIUEAN.js";var de=["#33452d","#8fa67a","#a8bb96","#c3d1b4","#dee1da","#f2f2ef"],me="#8fa67a",tt={warp:.8,bulge:1,rim:.3,grain:.35,shade:.5,soft:.3},jt=7,be=.35,xe=256,Nt=3,Ut=4,Bt=.3,Gt=.2,ve=.56,ge=6,_e=.22,ye=.25,qt=.1,Xt=[.06,-.32],we=.12,Ee=.9,Ae=.12,Te=.7,Me=.45,Re=.45,rt=3,Se=1.6,Vt=1.6,Pe=3,Le=.9,Ie=.03,Ce=1.5,ze=`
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
`,$e=`
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`,De=`
  precision highp float;
  uniform sampler2D uPaint;
  uniform float uTime, uPx, uStir, uWarp, uBulge, uGrain, uShade, uSoft, uRim;
  uniform vec4 uFrame;               // x zoom, y turn, zw offset
  uniform vec4 uRip[${rt}]; // xy origin, z age, w strength
  uniform vec3 uRimColor;
  varying vec2 vUv;
  ${ze}
  const float LIFE = ${Vt.toFixed(2)};
  const float REACH = ${Se.toFixed(2)};
  const float DAMP = ${Pe.toFixed(2)};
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
    for (int i = 0; i < ${rt}; i++) {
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
`;function Kt(n){let a=parseInt(n.replace("#",""),16);return[a>>16&255,a>>8&255,a&255]}function Jt(n){let a=n>>>0;return()=>{a=a+1831565813>>>0;let i=Math.imul(a^a>>>15,1|a);return i=i+Math.imul(i^i>>>7,61|i)^i,((i^i>>>14)>>>0)/4294967296}}function He(n,a){let i=Float32Array.from({length:a*a},n),l=y=>(y%a+a)%a;return(y,v)=>{let M=Math.floor(y),m=Math.floor(v),r=y-M,g=v-m,R=l(M),S=l(m),w=(R+1)%a,z=(S+1)%a,x=i[S*a+R],b=i[S*a+w],A=i[z*a+R],$=i[z*a+w],H=r*r*(3-2*r),k=g*g*(3-2*g);return x+(b-x)*H+(A-x)*k+(x-b-A+$)*H*k}}function gt(n){let a=[];for(let i=0;i<Ut;i++)a.push(He(n,Nt<<i));return(i,l)=>{let y=0,v=.5,M=0;for(let m=0;m<Ut;m++){let r=Nt<<m;y+=v*a[m](i*r,l*r),M+=v,v*=.5}return y/M}}var et=n=>n-Math.round(n);function Oe(n){let a=xe,i=document.createElement("canvas");i.width=i.height=a;let l=i.getContext("2d"),y=l.createImageData(a,a),v=Jt(jt),M=gt(v),m=gt(v),r=gt(v),g=n.map(Kt),R=g.length-1,S=new Float32Array(a*a);for(let x=0;x<a;x++)for(let b=0;b<a;b++){let A=b/a,$=x/a,H=x*a+b,k=M(A+Bt*(m(A,$)-.5),$+Bt*(r(A,$)-.5)),N=Math.min(Math.max((k-Gt)/(ve-Gt),0),1),q=N*N*(3-2*N),L=Math.min(Math.floor(q*R),R-1),j=q*R-L;S[H]=q;for(let D=0;D<3;D++)y.data[H*4+D]=g[L][D]+(g[L+1][D]-g[L][D])*j;y.data[H*4+3]=255}l.putImageData(y,0,0);let w=[];for(let x=0;x<24;x++)for(let b=0;b<24;b++){let A=(b+.5)/24,$=(x+.5)/24;w.push([S[Math.floor($*a)*a+Math.floor(A*a)],A,$])}w.sort((x,b)=>x[0]-b[0]);let z=[];return w.forEach(([,x,b])=>{z.length>=ge||z.every(A=>Math.hypot(et(x-A[0]),et(b-A[1]))>=_e)&&z.push([x,b])}),{canvas:i,pools:z}}function Fe(n,a){let i=Jt(jt+101),l=[],y=[0],v=n[0].slice();for(let M=0;M<a;M++){if(M>0){let m=[v[0]+Xt[0],v[1]+Xt[1]],r=-1,g=ye;n.forEach((R,S)=>{if(y.includes(S))return;let w=Math.hypot(et(R[0]-m[0]),et(R[1]-m[1]));w<g&&(g=w,r=S)}),v=r===-1?m:[m[0]+et(n[r][0]-m[0]),m[1]+et(n[r][1]-m[1])],r!==-1&&y.push(r),y.length>=n.length&&(y.length=0)}l.push([.7+.2*i(),(i()-.5)*.6,v[0]-.5+(i()-.5)*2*qt,v[1]-.5+(i()-.5)*2*qt])}return l}function Yt(n,a,i){let l=n.createShader(a);return n.shaderSource(l,i),n.compileShader(l),n.getShaderParameter(l,n.COMPILE_STATUS)?l:(console.warn("[noa] orb shader: "+n.getShaderInfoLog(l)),null)}function Zt(n,{steps:a=2,reduced:i=!1}={}){let l=n.querySelector("canvas"),y=Math.max(a,2),v=Array.from({length:rt},()=>({x:0,y:0,age:0,w:0})),M=new Float32Array(rt*4),m=new Float32Array(4),r=null,g=null,R=0,S=0,w=0,z=0,x=0,b=0,A=!1,$=!1,H=!0,k=0;function N(e){if(n.style.setProperty("--orb-c1",e[1]),n.style.setProperty("--orb-c2",e[0]),n.style.setProperty("--orb-c3",e[e.length-1]),!r)return;let _=Oe(e);g=Fe(_.pools,y),r.ctx.texImage2D(r.ctx.TEXTURE_2D,0,r.ctx.RGBA,r.ctx.RGBA,r.ctx.UNSIGNED_BYTE,_.canvas),L()}function q(){let e=l&&l.getContext("webgl",{alpha:!0,antialias:!1,premultipliedAlpha:!0,powerPreference:"low-power",failIfMajorPerformanceCaveat:!0});if(!e)return null;let _=Yt(e,e.VERTEX_SHADER,$e),E=Yt(e,e.FRAGMENT_SHADER,De);if(!_||!E)return null;let I=e.createProgram();if(e.attachShader(I,_),e.attachShader(I,E),e.linkProgram(I),!e.getProgramParameter(I,e.LINK_STATUS))return null;e.useProgram(I),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);let W=e.getAttribLocation(I,"aPos");e.enableVertexAttribArray(W),e.vertexAttribPointer(W,2,e.FLOAT,!1,0,0),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR);let C=K=>e.getUniformLocation(I,K);return e.uniform1f(C("uPx"),.01),e.uniform1f(C("uWarp"),tt.warp),e.uniform1f(C("uBulge"),tt.bulge),e.uniform1f(C("uRim"),tt.rim),e.uniform1f(C("uGrain"),tt.grain),e.uniform1f(C("uShade"),tt.shade),e.uniform1f(C("uSoft"),tt.soft),e.uniform3fv(C("uRimColor"),Kt(me).map(K=>K/255)),{ctx:e,uTime:C("uTime"),uFrame:C("uFrame"),uStir:C("uStir"),uPx:C("uPx"),uRip:C("uRip")}}function L(){if(!r||!g)return;H=!1;let e=Math.min(Math.max(S,0),y-1),_=Math.min(Math.floor(e),y-2);for(let E=0;E<4;E++)m[E]=g[_][E]+(g[_+1][E]-g[_][E])*(e-_);v.forEach((E,I)=>M.set([E.x,E.y,E.age,E.w],I*4)),r.ctx.uniform1f(r.uTime,z),r.ctx.uniform4fv(r.uFrame,m),r.ctx.uniform1f(r.uStir,w),r.ctx.uniform4fv(r.uRip,M),r.ctx.clearColor(0,0,0,0),r.ctx.clear(r.ctx.COLOR_BUFFER_BIT),r.ctx.drawArrays(r.ctx.TRIANGLE_STRIP,0,4)}function j(e){let _=Math.min(O.ticker.deltaRatio(60)/60,.1);z+=_*(we+x*Me),v.forEach(W=>{W.w&&(W.age+=_,W.age>Vt&&(W.w=0),H=!0)});let E=S;S+=(R-S)*(1-Math.exp(-_/be));let I=Math.max(x,Math.min(Math.abs(S-E)/Math.max(_,.001)*Ee,1));x*=Math.exp(-_/Re),w+=(I-w)*(1-Math.exp(-_/(I>w?Ae:Te))),(Math.abs(R-S)>5e-4||w>.002)&&(H=!0),!(!H&&e-k<Ie)&&(k=e,L())}function D(){let e=!!r&&!i&&$&&!document.hidden;e!==A&&(A=e,e?O.ticker.add(j):O.ticker.remove(j))}function at(e){if(R=e,!r){n.style.setProperty("--orb-turn",e*Le+"rad");return}A||(S=i?Math.round(e):e,w=0,L())}function V(e){A&&(x=Math.max(x,Math.min(e,1)))}function ot(){if(!r||!l.clientWidth)return;let e=Math.round(l.clientWidth*Math.min(window.devicePixelRatio||1,Ce));l.width!==e&&(l.width=l.height=e,r.ctx.viewport(0,0,e,e),r.ctx.uniform1f(r.uPx,2/e)),L()}return n.addEventListener("click",e=>{let _=n.getBoundingClientRect(),E=((e.clientX-_.left)/_.width-.5)*2,I=-((e.clientY-_.top)/_.height-.5)*2;!A||E*E+I*I>1||(Object.assign(v[b],{x:E,y:I,age:0,w:1}),b=(b+1)%rt)}),l&&l.addEventListener("webglcontextlost",e=>{e.preventDefault(),r=null,D(),n.classList.remove("is-gl"),at(R)}),document.addEventListener("visibilitychange",D),new IntersectionObserver(e=>{$=e[e.length-1].isIntersecting,D()},{rootMargin:"200px 0px"}).observe(n),r=q(),n.classList.toggle("is-gl",!!r),N(de),ot(),{roll:at,agitate:V,resize:ot,setPalette:N}}var ke=992,We=.5,Ne=.6,st=24,_t=.9,Ue=.35,Qt=5,Be=1.2,te=26,Ge=.45,ee=.9,qe=.5,Xe=.7,Y=1,Ye=.2,it="noaAboutInOut",ae="noaAboutOut",pt=["0","1","2","3","4","5","6","7","8","9","X",""],oe=pt.length-1,wt=n=>Math.min(1,Math.max(0,n)),B=(n,a,i)=>n+(a-n)*i,G=(n,a,i)=>{let l=wt((i-n)/(a-n));return l*l*(3-2*l)},je=(n,a)=>(n%a+a)%a,yt=n=>n?n.textContent.replace(/\s+/g," ").trim():"";function F(n,a,i){let l=document.createElement(n);return a&&(l.className=a),i!=null&&(l.textContent=i),l}function Ve(n){let a=n.match(/^(\D*?)([\dX]+)(?:\.([\dX]))?(.*)$/);return a?{before:a[1],whole:a[2],tenth:a[3]||"0",after:a[4]}:{before:"$",whole:"X",tenth:"X",after:"tn"}}function ne(n){if(!O||n.dataset.abReady)return null;let a=t=>n.querySelector(t),i=t=>Array.from(n.querySelectorAll(t)),l=a(".ab_stage"),y=i(".ab_step");if(!l||!y.length||!a(".ab_orb")||!a(".ab_story"))return null;n.dataset.abReady="true",vt.create(it,"M0,0 C0.7,0 0.16,1 1,1"),vt.create(ae,"M0,0 C0.3,0.9 0.1,1 1,1");let v=window.matchMedia("(prefers-reduced-motion: reduce)").matches,M=t=>v?0:t,m=y.map(t=>{let o=yt(t.querySelector(".ab_step_figure"));return{name:yt(t.querySelector(".ab_step_name")),text:o,figure:Ve(o)}}),r=m.length,g=i(".ab_heading .ab_line_part"),R=a(".ab_story"),S=i(".ab_line").map(t=>Array.from(t.querySelectorAll(".ab_line_part")).map(yt)),w=[],z=a(".ab_orb:not(.is-marker)");z.setAttribute("aria-hidden","true"),z.innerHTML='<div class="ab_orb_ball"><span></span><span></span><span></span></div><canvas class="ab_orb_canvas"></canvas>';let x=a(".ab_panel"),b=a(".ab_top"),A=a(".ab_title"),$=i(".ab_tab"),H=F("span","ab_tab_pill");a(".ab_tabs").prepend(H);let k=a(".ab_detail");k.setAttribute("aria-hidden","true");let N=a(".ab_name");N.textContent="";let q=m.map(t=>N.appendChild(F("span","ab_name_text",t.name))),L=a(".ab_figure");L.textContent="";let j=a(".ab_ring"),D=a(".ab_ring_line"),at=(t,o)=>{t.setAttribute("role","button"),t.setAttribute("draggable","false"),t.addEventListener("click",s=>{s.preventDefault(),o()}),t.addEventListener("keydown",s=>{s.key===" "&&(s.preventDefault(),o())})},V=y.map((t,o)=>{let s=m[o];return t.setAttribute("aria-label",`${s.name}, ${s.text.includes("X")?"figure to come":s.text}`),at(t,()=>ht(o)),{el:t,label:t.querySelector(".ab_step_label"),dot:t.querySelector(".ab_step_dot"),wipes:[".ab_step_num",".ab_step_name"].map(p=>t.querySelector(p)).filter(Boolean).map(p=>Q(p,{duration:Y}))}}),ot=Math.max(...m.map(t=>t.figure.whole.length)),e=()=>{let t=L.appendChild(F("span","ab_digit")),o=t.appendChild(F("span","ab_reel"));return pt.forEach(s=>o.appendChild(F("span","ab_face",s))),{digit:t,reel:o}};L.appendChild(F("span","",m[0].figure.before));let _=Array.from({length:ot},e);L.appendChild(F("span","",".")),_.push(e()),L.appendChild(F("span","",m[0].figure.after));let E=({figure:t})=>(t.whole.padStart(ot," ")+t.tenth).split("").map(o=>o===" "?oe:pt.indexOf(o)),I=Q(A),W=Q(a(".ab_tabs"),{mask:!0,duration:Y}),C=q.map(t=>Q(t,{duration:Y})),K=Q(L,{mask:!0,duration:Y}),re=getComputedStyle(L).color,ut=!1,Et=!1;a(".ab_tabs").style.pointerEvents="none";function se(t){if(t!==ut){if(ut=t,a(".ab_tabs").style.pointerEvents=t?"":"none",!t){[I,W,C[Z],K].forEach(o=>o.hide());return}I.show(),W.show(.3),C[Z].show(.3),K.show(.5),v||O.fromTo(L.children,{color:kt.color},{color:re,duration:Y*.7,delay:.5+Y*.25,ease:"sine.inOut",stagger:Y*.4/L.children.length,overwrite:"auto",clearProps:"color"})}}function ie(t){t!==Et&&(Et=t,V.forEach((o,s)=>o.wipes.forEach(p=>t?p.show(s*.05):p.hide())))}let J=Zt(z,{steps:Qt+r,reduced:v}),ct={p:0},At={pos:0},ft=0,Z=0,c=null,Tt=0;function ce(t,o){R.textContent="";let s=(f,T)=>{let h=R.appendChild(F("span","ab_line"));return{parts:[f,T].filter(Boolean).map(xt=>{let nt=h.appendChild(F("span","ab_line_part",xt));return h.append(" "),nt})}};if(!t){w=S.map(([f,T])=>s(f,T));return}let p=R.appendChild(F("span","ab_line_part")),d=[],u="";S.flat().join(" ").split(" ").forEach(f=>{let T=u?`${u} ${f}`:f;p.textContent=T,u&&p.offsetWidth>o?(d.push(u),u=f):u=T}),d.push(u),R.textContent="",w=d.map(f=>s(f))}function Mt(){let t=l.clientWidth,o=l.clientHeight,s=t<ke;n.classList.toggle("is-small",s);let p=l.getBoundingClientRect().top,d=Array.from(document.querySelectorAll(".nav_bar, .nav_ticker_wrap")).map(P=>P.getBoundingClientRect()).filter(P=>P.width),u=d.length?{left:Math.min(...d.map(P=>P.left)),right:Math.max(...d.map(P=>P.right)),bottom:Math.min(130,Math.max(...d.map(P=>P.bottom))-Math.max(0,Math.min(...d.map(P=>P.top))-16))}:{left:0,right:0,bottom:0},f=s?{x:t/2,y:o*.52,d:Math.min(t*.56,o*.36)}:{x:t/2,y:o*.56,d:Math.min(t*.177,o*.315)},T=s?{x:t*.08,y:o*.52,d:Math.min(t*.5,o*.34)}:f;b.style.top="";let h={};if(s){b.style.top=`${u.bottom+24}px`;let P=b.offsetTop+b.offsetHeight+16,X=k.offsetTop-16;h.r=Math.max(70,Math.min((t-32)/2-34,(X-P)/2-34)),h.x=t/2,h.y=(P+X)/2}else{b.offsetLeft+A.offsetWidth>u.left-16&&u.right&&(b.style.top=`${Math.max(o*.056,u.bottom+24)}px`),h.x=t*.682,h.y=o*.5,h.r=Math.min(t*.2117,o*.3763);let X=46+te,Ht=(h.x-48<u.right&&h.x+48>u.left?u.bottom+8:24)+X,he=o-24-X;h.r=Math.min(h.r,(he-Ht)/2),h.y=Math.max(h.y,Ht+h.r)}h.d=h.r*2*.525;let U=Math.max(f.d,h.d);z.style.width=z.style.height=`${U}px`,j.style.transform=`translate(${h.x}px, ${h.y}px)`,D.style.width=D.style.height=`${h.r*2}px`;let xt=T.x+T.d/2+st;ce(s,t-16-xt),w.forEach(P=>{P.w=P.parts.map(X=>X.offsetWidth)});let nt=w[0].parts[0].offsetHeight,pe=g.map(P=>P.offsetWidth),ue=g[0].offsetHeight,fe=nt*.22,zt=f.y+o*Ne,$t=zt+w.length*nt-(T.y-T.d/2)+st,Dt=$t+o*(_t+Ue);c={W:t,H:o,small:s,hero:f,side:T,end:h,max:U,lineH:nt,headW:pe,headH:ue,space:fe,storyStart:zt,moveAt:$t,total:Dt,stageTop:p},n.style.height=`${Math.round(Dt+o)}px`,Lt(!1)}function Rt(t,o,s){let p=s.d/2+st,d=Math.max(0,Math.abs(t-s.y)-o);return d<p?Math.sqrt(p*p-d*d):0}function St(t,o,s,p,d){let u=s<-c.lineH||s>c.H+c.lineH;if(t.forEach(U=>{U.style.visibility=u?"hidden":"inherit"}),u)return;if(t.length===1){let U=Rt(s,c.lineH*.3,p);t[0].style.transform=`translate(${U?Math.max(16,p.x+U):16}px, ${s}px) translateY(-50%)`;return}let f=Math.max(Rt(s,c.lineH*.3,p),c.space/2,d||0),T=wt(f/(p.d/2+st)),h=B(c.W/2+(o[0]-o[1])/2,c.W/2,T);t[0].style.transform=`translate(${h-f-o[0]}px, ${s}px) translateY(-50%)`,t[1].style.transform=`translate(${h+f}px, ${s}px) translateY(-50%)`}function lt(){if(!c)return;let t=ct.p*c.total,o=wt((t-c.moveAt)/(c.H*_t)),s=G(0,.8,o),p=c.small?G(0,c.H*.45,t):1,d={x:B(c.hero.x,c.side.x,p),y:c.hero.y,d:B(c.hero.d,c.side.d,p)},u={x:B(d.x,c.end.x,s),y:B(d.y,c.end.y,s),d:B(d.d,c.end.d,s)};if(z.style.transform=`translate(${u.x-c.max/2}px, ${u.y-c.max/2}px) scale(${u.d/c.max})`,c.small){let f=c.hero.d/2+st+c.headH/2;g.forEach((T,h)=>{T.style.transform=`translate(${(c.W-c.headW[h])/2}px, ${c.hero.y+(h?f:-f)-t}px) translateY(-50%)`}),g[1].style.opacity=1-G(0,60,t)}else{g[1].style.opacity="";let f=B(c.W*.189,0,G(0,c.H*.45,t));St(g,c.headW,c.hero.y-t,u,f)}w.forEach((f,T)=>St(f.parts,f.w,c.storyStart+(T+.5)*c.lineH-t,u)),D.style.opacity=G(.45,.8,o),D.style.transform=`translate(-50%, -50%) scale(${B(.8,1,G(.45,.9,o))})`,V.forEach((f,T)=>{let h=G(.6+T*.025,.78+T*.025,o);f.dot.style.opacity=h,f.el.style.pointerEvents=h?"":"none"}),se(o>=qe),ie(o>=Xe),x.style.visibility=o>.1?"visible":"hidden",J.roll(G(0,1,t/(c.moveAt+c.H*_t))*Qt+Z),Pt()}function Pt(){V.forEach((t,o)=>{let s=(o-At.pos)*2*Math.PI/r-Math.PI/2,p=Math.cos(s),d=Math.sin(s),u=c.small?12:te;t.el.style.transform=`translate(${p*c.end.r}px, ${d*c.end.r}px)`,t.label.style.transform=`translate(${p*u}px, ${d*u}px) translate(${-50+50*p}%, ${-50+50*d}%)`})}function le(t,o){E(m[t]).forEach((s,p)=>{let{reel:d,digit:u}=_[p],f={yPercent:-100*s/pt.length,duration:o?0:M(ee),delay:o?0:M(p*.06),ease:it,overwrite:!0};O.to(d,f),O.to(u,{width:s===oe?0:s===10?"0.66em":"0.56em",duration:f.duration,ease:it,overwrite:!0})})}function ht(t,o){if(t===Z&&!o)return;let s=Z,p=je(t-ft,r);p>r/2&&(p-=r),ft+=p,Z=t,O.to(At,{pos:ft,duration:o?0:M(ee),ease:it,overwrite:!0,onUpdate:Pt}),V.forEach((d,u)=>{d.el.classList.toggle("is-active",u===t),d.el.setAttribute("aria-pressed",String(u===t)),O.to(d.label,{opacity:u===t?1:Ge,duration:o?0:M(.5),ease:ae,overwrite:!0})}),ut&&s!==t&&(C[s].hide(),C[t].show(Ye)),le(t,o),c&&lt()}let dt=0;function Lt(t){let o=$[dt];O.to(H,{x:o.offsetLeft,width:o.offsetWidth,duration:t?M(.5):0,ease:it,overwrite:!0})}function mt(t,o){dt=t,$.forEach((s,p)=>{s.classList.toggle("is-active",p===t),s.setAttribute("aria-pressed",String(p===t))}),Lt(!o),o||n.dispatchEvent(new CustomEvent("noa:about-tab",{bubbles:!0,detail:{index:t,orb:J}}))}$.forEach((t,o)=>at(t,()=>{o!==dt&&mt(o)})),mt(Math.max(0,$.findIndex(t=>t.classList.contains("is-active"))),!0),Mt(),ht(0,!0),J.resize(),lt(),Wt(g),O.to(ct,{p:1,ease:"none",onUpdate:()=>{let t=Math.max(O.ticker.deltaRatio(60)/60,.004);J.agitate(Math.abs(ct.p-Tt)*c.total/c.H/t/Be),Tt=ct.p,lt()},scrollTrigger:{trigger:n,start:"top top",end:"bottom bottom",scrub:v?!0:We}});let It=`${l.clientWidth}x${l.clientHeight}`,Ct=null;function bt(){Mt(),J.resize(),lt(),Ft.refresh()}return window.addEventListener("resize",()=>{clearTimeout(Ct),Ct=setTimeout(()=>{let t=`${l.clientWidth}x${l.clientHeight}`;t!==It&&(It=t,bt())},150)}),document.fonts&&(document.fonts.ready.then(bt),document.fonts.addEventListener("loadingdone",bt)),{choose:ht,setTab:mt,orb:J}}Ot(()=>{document.querySelectorAll("[data-anm-about-hero]").forEach(ne)});
