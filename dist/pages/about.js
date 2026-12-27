import{a as zt}from"../chunks/chunk-XUMFHBZU.js";import"../chunks/chunk-GUGLMDIO.js";import"../chunks/chunk-BURHCKVX.js";import{a as $,b as Ct,d as dt}from"../chunks/chunk-UJHYMUIR.js";import{a as It}from"../chunks/chunk-GLNDHQSG.js";import"../chunks/chunk-IHRIUEAN.js";var ae=["#33452d","#8fa67a","#a8bb96","#c3d1b4","#dee1da","#f2f2ef"],oe="#8fa67a",V={warp:.8,bulge:1,rim:.3,grain:.35,shade:.5,soft:.3},Wt=7,ne=.35,re=256,$t=3,Ht=4,Dt=.3,Ot=.2,se=.56,ie=6,ce=.22,le=.25,Ft=.1,kt=[.06,-.32],pe=.12,ue=.9,fe=.12,he=.7,de=.45,me=.45,et=3,be=1.6,Ut=1.6,xe=3,ve=.9,ge=.03,_e=1.5,ye=`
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
`,we=`
  attribute vec2 aPos;
  varying vec2 vUv;
  void main() { vUv = aPos * 0.5 + 0.5; gl_Position = vec4(aPos, 0.0, 1.0); }
`,Ee=`
  precision highp float;
  uniform sampler2D uPaint;
  uniform float uTime, uPx, uStir, uWarp, uBulge, uGrain, uShade, uSoft, uRim;
  uniform vec4 uFrame;               // x zoom, y turn, zw offset
  uniform vec4 uRip[${et}]; // xy origin, z age, w strength
  uniform vec3 uRimColor;
  varying vec2 vUv;
  ${ye}
  const float LIFE = ${Ut.toFixed(2)};
  const float REACH = ${be.toFixed(2)};
  const float DAMP = ${xe.toFixed(2)};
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
    for (int i = 0; i < ${et}; i++) {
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
`;function Bt(n){let a=parseInt(n.replace("#",""),16);return[a>>16&255,a>>8&255,a&255]}function Gt(n){let a=n>>>0;return()=>{a=a+1831565813>>>0;let i=Math.imul(a^a>>>15,1|a);return i=i+Math.imul(i^i>>>7,61|i)^i,((i^i>>>14)>>>0)/4294967296}}function Ae(n,a){let i=Float32Array.from({length:a*a},n),l=y=>(y%a+a)%a;return(y,w)=>{let E=Math.floor(y),d=Math.floor(w),r=y-E,g=w-d,R=l(E),P=l(d),A=(R+1)%a,I=(P+1)%a,v=i[P*a+R],m=i[P*a+A],S=i[I*a+R],C=i[I*a+A],O=r*r*(3-2*r),k=g*g*(3-2*g);return v+(m-v)*O+(S-v)*k+(v-m-S+C)*O*k}}function mt(n){let a=[];for(let i=0;i<Ht;i++)a.push(Ae(n,$t<<i));return(i,l)=>{let y=0,w=.5,E=0;for(let d=0;d<Ht;d++){let r=$t<<d;y+=w*a[d](i*r,l*r),E+=w,w*=.5}return y/E}}var K=n=>n-Math.round(n);function Me(n){let a=re,i=document.createElement("canvas");i.width=i.height=a;let l=i.getContext("2d"),y=l.createImageData(a,a),w=Gt(Wt),E=mt(w),d=mt(w),r=mt(w),g=n.map(Bt),R=g.length-1,P=new Float32Array(a*a);for(let v=0;v<a;v++)for(let m=0;m<a;m++){let S=m/a,C=v/a,O=v*a+m,k=E(S+Dt*(d(S,C)-.5),C+Dt*(r(S,C)-.5)),U=Math.min(Math.max((k-Ot)/(se-Ot),0),1),q=U*U*(3-2*U),H=Math.min(Math.floor(q*R),R-1),j=q*R-H;P[O]=q;for(let D=0;D<3;D++)y.data[O*4+D]=g[H][D]+(g[H+1][D]-g[H][D])*j;y.data[O*4+3]=255}l.putImageData(y,0,0);let A=[];for(let v=0;v<24;v++)for(let m=0;m<24;m++){let S=(m+.5)/24,C=(v+.5)/24;A.push([P[Math.floor(C*a)*a+Math.floor(S*a)],S,C])}A.sort((v,m)=>v[0]-m[0]);let I=[];return A.forEach(([,v,m])=>{I.length>=ie||I.every(S=>Math.hypot(K(v-S[0]),K(m-S[1]))>=ce)&&I.push([v,m])}),{canvas:i,pools:I}}function Te(n,a){let i=Gt(Wt+101),l=[],y=[0],w=n[0].slice();for(let E=0;E<a;E++){if(E>0){let d=[w[0]+kt[0],w[1]+kt[1]],r=-1,g=le;n.forEach((R,P)=>{if(y.includes(P))return;let A=Math.hypot(K(R[0]-d[0]),K(R[1]-d[1]));A<g&&(g=A,r=P)}),w=r===-1?d:[d[0]+K(n[r][0]-d[0]),d[1]+K(n[r][1]-d[1])],r!==-1&&y.push(r),y.length>=n.length&&(y.length=0)}l.push([.7+.2*i(),(i()-.5)*.6,w[0]-.5+(i()-.5)*2*Ft,w[1]-.5+(i()-.5)*2*Ft])}return l}function Nt(n,a,i){let l=n.createShader(a);return n.shaderSource(l,i),n.compileShader(l),n.getShaderParameter(l,n.COMPILE_STATUS)?l:(console.warn("[noa] orb shader: "+n.getShaderInfoLog(l)),null)}function qt(n,{steps:a=2,reduced:i=!1}={}){let l=n.querySelector("canvas"),y=Math.max(a,2),w=Array.from({length:et},()=>({x:0,y:0,age:0,w:0})),E=new Float32Array(et*4),d=new Float32Array(4),r=null,g=null,R=0,P=0,A=0,I=0,v=0,m=0,S=!1,C=!1,O=!0,k=0;function U(e){if(n.style.setProperty("--orb-c1",e[1]),n.style.setProperty("--orb-c2",e[0]),n.style.setProperty("--orb-c3",e[e.length-1]),!r)return;let _=Me(e);g=Te(_.pools,y),r.ctx.texImage2D(r.ctx.TEXTURE_2D,0,r.ctx.RGBA,r.ctx.RGBA,r.ctx.UNSIGNED_BYTE,_.canvas),H()}function q(){let e=l&&l.getContext("webgl",{alpha:!0,antialias:!1,premultipliedAlpha:!0,powerPreference:"low-power",failIfMajorPerformanceCaveat:!0});if(!e)return null;let _=Nt(e,e.VERTEX_SHADER,we),T=Nt(e,e.FRAGMENT_SHADER,Ee);if(!_||!T)return null;let M=e.createProgram();if(e.attachShader(M,_),e.attachShader(M,T),e.linkProgram(M),!e.getProgramParameter(M,e.LINK_STATUS))return null;e.useProgram(M),e.bindBuffer(e.ARRAY_BUFFER,e.createBuffer()),e.bufferData(e.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,1,1]),e.STATIC_DRAW);let F=e.getAttribLocation(M,"aPos");e.enableVertexAttribArray(F),e.vertexAttribPointer(F,2,e.FLOAT,!1,0,0),e.bindTexture(e.TEXTURE_2D,e.createTexture()),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MIN_FILTER,e.LINEAR),e.texParameteri(e.TEXTURE_2D,e.TEXTURE_MAG_FILTER,e.LINEAR);let z=X=>e.getUniformLocation(M,X);return e.uniform1f(z("uPx"),.01),e.uniform1f(z("uWarp"),V.warp),e.uniform1f(z("uBulge"),V.bulge),e.uniform1f(z("uRim"),V.rim),e.uniform1f(z("uGrain"),V.grain),e.uniform1f(z("uShade"),V.shade),e.uniform1f(z("uSoft"),V.soft),e.uniform3fv(z("uRimColor"),Bt(oe).map(X=>X/255)),{ctx:e,uTime:z("uTime"),uFrame:z("uFrame"),uStir:z("uStir"),uPx:z("uPx"),uRip:z("uRip")}}function H(){if(!r||!g)return;O=!1;let e=Math.min(Math.max(P,0),y-1),_=Math.min(Math.floor(e),y-2);for(let T=0;T<4;T++)d[T]=g[_][T]+(g[_+1][T]-g[_][T])*(e-_);w.forEach((T,M)=>E.set([T.x,T.y,T.age,T.w],M*4)),r.ctx.uniform1f(r.uTime,I),r.ctx.uniform4fv(r.uFrame,d),r.ctx.uniform1f(r.uStir,A),r.ctx.uniform4fv(r.uRip,E),r.ctx.clearColor(0,0,0,0),r.ctx.clear(r.ctx.COLOR_BUFFER_BIT),r.ctx.drawArrays(r.ctx.TRIANGLE_STRIP,0,4)}function j(e){let _=Math.min($.ticker.deltaRatio(60)/60,.1);I+=_*(pe+v*de),w.forEach(F=>{F.w&&(F.age+=_,F.age>Ut&&(F.w=0),O=!0)});let T=P;P+=(R-P)*(1-Math.exp(-_/ne));let M=Math.max(v,Math.min(Math.abs(P-T)/Math.max(_,.001)*ue,1));v*=Math.exp(-_/me),A+=(M-A)*(1-Math.exp(-_/(M>A?fe:he))),(Math.abs(R-P)>5e-4||A>.002)&&(O=!0),!(!O&&e-k<ge)&&(k=e,H())}function D(){let e=!!r&&!i&&C&&!document.hidden;e!==S&&(S=e,e?$.ticker.add(j):$.ticker.remove(j))}function J(e){if(R=e,!r){n.style.setProperty("--orb-turn",e*ve+"rad");return}S||(P=i?Math.round(e):e,A=0,H())}function Z(e){S&&(v=Math.max(v,Math.min(e,1)))}function Q(){if(!r||!l.clientWidth)return;let e=Math.round(l.clientWidth*Math.min(window.devicePixelRatio||1,_e));l.width!==e&&(l.width=l.height=e,r.ctx.viewport(0,0,e,e),r.ctx.uniform1f(r.uPx,2/e)),H()}return n.addEventListener("click",e=>{let _=n.getBoundingClientRect(),T=((e.clientX-_.left)/_.width-.5)*2,M=-((e.clientY-_.top)/_.height-.5)*2;!S||T*T+M*M>1||(Object.assign(w[m],{x:T,y:M,age:0,w:1}),m=(m+1)%et)}),l&&l.addEventListener("webglcontextlost",e=>{e.preventDefault(),r=null,D(),n.classList.remove("is-gl"),J(R)}),document.addEventListener("visibilitychange",D),new IntersectionObserver(e=>{C=e[e.length-1].isIntersecting,D()},{rootMargin:"200px 0px"}).observe(n),r=q(),n.classList.toggle("is-gl",!!r),U(ae),Q(),{roll:J,agitate:Z,resize:Q,setPalette:U}}var Re=992,Pe=.5,Se=.6,at=24,bt=.9,Le=.35,Xt=5,Ie=1.2,Yt=26,Ce=.45,ot=.9,nt="noaAboutInOut",it="noaAboutOut",ct=["0","1","2","3","4","5","6","7","8","9","X",""],jt=ct.length-1,vt=n=>Math.min(1,Math.max(0,n)),G=(n,a,i)=>n+(a-n)*i,B=(n,a,i)=>{let l=vt((i-n)/(a-n));return l*l*(3-2*l)},ze=(n,a)=>(n%a+a)%a,xt=n=>n?n.textContent.replace(/\s+/g," ").trim():"";function W(n,a,i){let l=document.createElement(n);return a&&(l.className=a),i!=null&&(l.textContent=i),l}function $e(n){let a=n.match(/^(\D*?)([\dX]+)(?:\.([\dX]))?(.*)$/);return a?{before:a[1],whole:a[2],tenth:a[3]||"0",after:a[4]}:{before:"$",whole:"X",tenth:"X",after:"tn"}}function Vt(n){if(!$||n.dataset.abReady)return null;let a=t=>n.querySelector(t),i=t=>Array.from(n.querySelectorAll(t)),l=a(".ab_stage"),y=i(".ab_step");if(!l||!y.length||!a(".ab_orb")||!a(".ab_story"))return null;n.dataset.abReady="true",dt.create(nt,"M0,0 C0.7,0 0.16,1 1,1"),dt.create(it,"M0,0 C0.3,0.9 0.1,1 1,1");let w=window.matchMedia("(prefers-reduced-motion: reduce)").matches,E=t=>w?0:t,d=y.map(t=>{let o=xt(t.querySelector(".ab_step_figure"));return{name:xt(t.querySelector(".ab_step_name")),text:o,figure:$e(o)}}),r=d.length,g=i(".ab_heading .ab_line_part"),R=a(".ab_story"),P=i(".ab_line").map(t=>Array.from(t.querySelectorAll(".ab_line_part")).map(xt)),A=[],I=a(".ab_orb:not(.is-marker)");I.setAttribute("aria-hidden","true"),I.innerHTML='<div class="ab_orb_ball"><span></span><span></span><span></span></div><canvas class="ab_orb_canvas"></canvas>';let v=a(".ab_panel"),m=a(".ab_top"),S=a(".ab_title"),C=i(".ab_tab"),O=W("span","ab_tab_pill");a(".ab_tabs").prepend(O);let k=a(".ab_detail");k.setAttribute("aria-hidden","true");let U=a(".ab_name");U.textContent="";let q=d.map(t=>U.appendChild(W("span","ab_name_text",t.name))),H=a(".ab_figure");H.textContent="";let j=a(".ab_ring"),D=a(".ab_ring_line"),J=(t,o)=>{t.setAttribute("role","button"),t.setAttribute("draggable","false"),t.addEventListener("click",s=>{s.preventDefault(),o()}),t.addEventListener("keydown",s=>{s.key===" "&&(s.preventDefault(),o())})},Z=y.map((t,o)=>{let s=d[o];return t.setAttribute("aria-label",`${s.name}, ${s.text.includes("X")?"figure to come":s.text}`),J(t,()=>lt(o)),{el:t,label:t.querySelector(".ab_step_label")}}),Q=Math.max(...d.map(t=>t.figure.whole.length)),e=()=>{let t=H.appendChild(W("span","ab_digit")),o=t.appendChild(W("span","ab_reel"));return ct.forEach(s=>o.appendChild(W("span","ab_face",s))),{digit:t,reel:o}};H.appendChild(W("span","",d[0].figure.before));let _=Array.from({length:Q},e);H.appendChild(W("span","",".")),_.push(e()),H.appendChild(W("span","",d[0].figure.after));let T=({figure:t})=>(t.whole.padStart(Q," ")+t.tenth).split("").map(o=>o===" "?jt:ct.indexOf(o)),M=qt(I,{steps:Xt+r,reduced:w}),F={p:0},z={pos:0},X=0,rt=0,c=null,gt=0;function Kt(t,o){R.textContent="";let s=(h,x)=>{let u=R.appendChild(W("span","ab_line"));return{parts:[h,x].filter(Boolean).map(ht=>{let tt=u.appendChild(W("span","ab_line_part",ht));return u.append(" "),tt})}};if(!t){A=P.map(([h,x])=>s(h,x));return}let f=R.appendChild(W("span","ab_line_part")),b=[],p="";P.flat().join(" ").split(" ").forEach(h=>{let x=p?`${p} ${h}`:h;f.textContent=x,p&&f.offsetWidth>o?(b.push(p),p=h):p=x}),b.push(p),R.textContent="",A=b.map(h=>s(h))}function _t(){let t=l.clientWidth,o=l.clientHeight,s=t<Re;n.classList.toggle("is-small",s);let f=l.getBoundingClientRect().top,b=Array.from(document.querySelectorAll(".nav_bar, .nav_ticker_wrap")).map(L=>L.getBoundingClientRect()).filter(L=>L.width),p=b.length?{left:Math.min(...b.map(L=>L.left)),right:Math.max(...b.map(L=>L.right)),bottom:Math.min(130,Math.max(...b.map(L=>L.bottom))-Math.max(0,Math.min(...b.map(L=>L.top))-16))}:{left:0,right:0,bottom:0},h=s?{x:t/2,y:o*.52,d:Math.min(t*.56,o*.36)}:{x:t/2,y:o*.56,d:Math.min(t*.177,o*.315)},x=s?{x:t*.08,y:o*.52,d:Math.min(t*.5,o*.34)}:h;m.style.top="";let u={};if(s){m.style.top=`${p.bottom+24}px`;let L=m.offsetTop+m.offsetHeight+16,Y=k.offsetTop-16;u.r=Math.max(70,Math.min((t-32)/2-34,(Y-L)/2-34)),u.x=t/2,u.y=(L+Y)/2}else{m.offsetLeft+S.offsetWidth>p.left-16&&p.right&&(m.style.top=`${Math.max(o*.056,p.bottom+24)}px`),u.x=t*.682,u.y=o*.5,u.r=Math.min(t*.2117,o*.3763);let Y=46+Yt,Lt=(u.x-48<p.right&&u.x+48>p.left?p.bottom+8:24)+Y,ee=o-24-Y;u.r=Math.min(u.r,(ee-Lt)/2),u.y=Math.max(u.y,Lt+u.r)}u.d=u.r*2*.525;let N=Math.max(h.d,u.d);I.style.width=I.style.height=`${N}px`,j.style.transform=`translate(${u.x}px, ${u.y}px)`,D.style.width=D.style.height=`${u.r*2}px`;let ht=x.x+x.d/2+at;Kt(s,t-16-ht),A.forEach(L=>{L.w=L.parts.map(Y=>Y.offsetWidth)});let tt=A[0].parts[0].offsetHeight,Zt=g.map(L=>L.offsetWidth),Qt=g[0].offsetHeight,te=tt*.22,Rt=h.y+o*Se,Pt=Rt+A.length*tt-(x.y-x.d/2)+at,St=Pt+o*(bt+Le);c={W:t,H:o,small:s,hero:h,side:x,end:u,max:N,lineH:tt,headW:Zt,headH:Qt,space:te,storyStart:Rt,moveAt:Pt,total:St,stageTop:f},n.style.height=`${Math.round(St+o)}px`,At(!1)}function yt(t,o,s){let f=s.d/2+at,b=Math.max(0,Math.abs(t-s.y)-o);return b<f?Math.sqrt(f*f-b*b):0}function wt(t,o,s,f,b){let p=s<-c.lineH||s>c.H+c.lineH;if(t.forEach(N=>{N.style.visibility=p?"hidden":"inherit"}),p)return;if(t.length===1){let N=yt(s,c.lineH*.3,f);t[0].style.transform=`translate(${N?Math.max(16,f.x+N):16}px, ${s}px) translateY(-50%)`;return}let h=Math.max(yt(s,c.lineH*.3,f),c.space/2,b||0),x=vt(h/(f.d/2+at)),u=G(c.W/2+(o[0]-o[1])/2,c.W/2,x);t[0].style.transform=`translate(${u-h-o[0]}px, ${s}px) translateY(-50%)`,t[1].style.transform=`translate(${u+h}px, ${s}px) translateY(-50%)`}function st(){if(!c)return;let t=F.p*c.total,o=vt((t-c.moveAt)/(c.H*bt)),s=B(0,.8,o),f=c.small?B(0,c.H*.45,t):1,b={x:G(c.hero.x,c.side.x,f),y:c.hero.y,d:G(c.hero.d,c.side.d,f)},p={x:G(b.x,c.end.x,s),y:G(b.y,c.end.y,s),d:G(b.d,c.end.d,s)};if(I.style.transform=`translate(${p.x-c.max/2}px, ${p.y-c.max/2}px) scale(${p.d/c.max})`,c.small){let x=c.hero.d/2+at+c.headH/2;g.forEach((u,N)=>{u.style.transform=`translate(${(c.W-c.headW[N])/2}px, ${c.hero.y+(N?x:-x)-t}px) translateY(-50%)`}),g[1].style.opacity=1-B(0,60,t)}else{g[1].style.opacity="";let x=G(c.W*.189,0,B(0,c.H*.45,t));wt(g,c.headW,c.hero.y-t,p,x)}A.forEach((x,u)=>wt(x.parts,x.w,c.storyStart+(u+.5)*c.lineH-t,p)),D.style.opacity=B(.45,.8,o),D.style.transform=`translate(-50%, -50%) scale(${G(.8,1,B(.45,.9,o))})`,Z.forEach((x,u)=>{x.el.style.opacity=B(.6+u*.025,.78+u*.025,o)});let h=B(.6,.9,o);[m,k].forEach(x=>{x.style.opacity=h,x.style.transform=`translateY(${(1-h)*24}px)`}),v.style.visibility=o>.45?"visible":"hidden",M.roll(B(0,1,t/(c.moveAt+c.H*bt))*Xt+rt),Et()}function Et(){Z.forEach((t,o)=>{let s=(o-z.pos)*2*Math.PI/r-Math.PI/2,f=Math.cos(s),b=Math.sin(s),p=c.small?12:Yt;t.el.style.transform=`translate(${f*c.end.r}px, ${b*c.end.r}px)`,t.label.style.transform=`translate(${f*p}px, ${b*p}px) translate(${-50+50*f}%, ${-50+50*b}%)`})}function Jt(t,o){T(d[t]).forEach((s,f)=>{let{reel:b,digit:p}=_[f],h={yPercent:-100*s/ct.length,duration:o?0:E(ot),delay:o?0:E(f*.06),ease:nt,overwrite:!0};$.to(b,h),$.to(p,{width:s===jt?0:s===10?"0.66em":"0.56em",duration:h.duration,ease:nt,overwrite:!0})})}function lt(t,o){if(t===rt&&!o)return;let s=rt,f=ze(t-X,r);f>r/2&&(f-=r),X+=f,rt=t;let b=f<0?-1:1;$.to(z,{pos:X,duration:o?0:E(ot),ease:nt,overwrite:!0,onUpdate:Et}),Z.forEach((p,h)=>{p.el.classList.toggle("is-active",h===t),p.el.setAttribute("aria-pressed",String(h===t)),$.to(p.label,{opacity:h===t?1:Ce,duration:o?0:E(.5),ease:it,overwrite:!0})}),q.forEach((p,h)=>{h===t?$.fromTo(p,{yPercent:110*b},{yPercent:0,duration:o?0:E(ot*.85),delay:o?0:E(ot*.2),ease:it,overwrite:!0}):h===s&&!o?$.to(p,{yPercent:-110*b,duration:E(ot*.4),ease:it,overwrite:!0}):$.set(p,{yPercent:110,overwrite:!0})}),Jt(t,o),c&&st()}let pt=0;function At(t){let o=C[pt];$.to(O,{x:o.offsetLeft,width:o.offsetWidth,duration:t?E(.5):0,ease:nt,overwrite:!0})}function ut(t,o){pt=t,C.forEach((s,f)=>{s.classList.toggle("is-active",f===t),s.setAttribute("aria-pressed",String(f===t))}),At(!o),o||n.dispatchEvent(new CustomEvent("noa:about-tab",{bubbles:!0,detail:{index:t,orb:M}}))}C.forEach((t,o)=>J(t,()=>{o!==pt&&ut(o)})),ut(Math.max(0,C.findIndex(t=>t.classList.contains("is-active"))),!0),_t(),lt(0,!0),M.resize(),st(),zt(g),$.to(F,{p:1,ease:"none",onUpdate:()=>{let t=Math.max($.ticker.deltaRatio(60)/60,.004);M.agitate(Math.abs(F.p-gt)*c.total/c.H/t/Ie),gt=F.p,st()},scrollTrigger:{trigger:n,start:"top top",end:"bottom bottom",scrub:w?!0:Pe}});let Mt=`${l.clientWidth}x${l.clientHeight}`,Tt=null;function ft(){_t(),M.resize(),st(),Ct.refresh()}return window.addEventListener("resize",()=>{clearTimeout(Tt),Tt=setTimeout(()=>{let t=`${l.clientWidth}x${l.clientHeight}`;t!==Mt&&(Mt=t,ft())},150)}),document.fonts&&(document.fonts.ready.then(ft),document.fonts.addEventListener("loadingdone",ft)),{choose:lt,setTab:ut,orb:M}}It(()=>{document.querySelectorAll("[data-anm-about-hero]").forEach(Vt)});
