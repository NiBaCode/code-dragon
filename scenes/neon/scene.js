// NEON DRAGON: material and light direction. Motion lives in /dragon/flight.js, shape in /dragon/anatomy.js.
import * as THREE from 'three';
import { makeAccum, halton } from 'accum';
import * as M from '/dragon/flight.js';
import * as D from '/dragon/anatomy.js';
import { NL, COMMON } from '/lib/light.js';
import { world, ground, SIGNS, SLINES, BRACK } from './alley.js';
const A = makeAccum(document.getElementById('c')),
  R = A.renderer,
  W = 1080,
  H = 1920,
  { ss, mix, key, V } = M,
  TT = M.T;
const cam = new THREE.PerspectiveCamera(52, W / H, 0.08, 120),
  rcam = cam.clone();
const hash = (a, b = 0) => {
  const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const TONE = {
  scale: [1, 0.035, 0.012],
  belly: [1, 0.3, 0.02],
  fin: [1, 0.33, 0.02],
  naris: [1, 0.33, 0.02],
  mane: [0.0, 0.7, 0.5],
  whisk: [0.0, 0.7, 0.52],
  horn: [1, 0.46, 0.09],
  eye: [1, 0.86, 0.6],
  tooth: [0.8, 0.62, 0.44],
  tongue: [1, 0.1, 0.2],
  teal: [0.0, 0.66, 0.5],
  warm: [1, 0.62, 0.3],
  gold: [1, 0.42, 0.06],
  pink: [1, 0.12, 0.2],
};
const U = {
  LP: { value: Array.from({ length: NL }, () => new THREE.Vector4(0, -50, 0, 1)) },
  LC: { value: Array.from({ length: NL }, () => new THREE.Vector3()) },
  uT: { value: 0 },
  uFog: { value: 0.0028 },
  uSeed: { value: 0 },
  tP: { value: null },
  tR: { value: null },
  rVP: { value: new THREE.Matrix4() },
  uRain: { value: 0 },
  uRainV: { value: 1 },
  uRing: { value: new THREE.Vector4(0, 0, 0, 0) },
  uJ: { value: new THREE.Vector2() },
  uRes: { value: new THREE.Vector2(W, H) },
  uBlow: { value: new THREE.Vector4() },
  uAge: { value: 0 },
};
// ---- tubes: points in a texture, rings built in the vertex shader ----
const nD = D.LPT.length / 6,
  tubes = D.LINES.map((l) => ({ ...l, dragon: 1 }));
let nP = nD;
const stat = [];
for (const s of SLINES) {
  tubes.push({ tone: s.tone, r: s.r, start: nP, n: s.pts.length, sign: s.sign, id: tubes.length, m: 0 });
  for (const p of s.pts) stat.push(...p);
  nP += s.pts.length;
}
const TW = 512,
  TH = Math.ceil(nP / TW),
  pd = new Float32Array(TW * TH * 4);
for (let i = 0; i < stat.length / 3; i++) pd.set(stat.slice(i * 3, i * 3 + 3), (nD + i) * 4);
const pTex = new THREE.DataTexture(pd, TW, TH, THREE.RGBAFormat, THREE.FloatType);
U.tP.value = pTex;
const SEG = 12,
  a1 = [],
  a2 = [],
  a3 = [],
  tix = [];
for (const t of tubes) {
  const o = a1.length / 4,
    rows = t.n + 2;
  for (let i = 0; i < rows; i++)
    for (let j = 0; j <= SEG; j++) {
      a1.push(t.start + Math.min(t.n - 1, Math.max(0, i - 1)), t.start, t.start + t.n - 1, i === 0 || i === rows - 1 ? 0 : 1);
      a2.push(
        (j / SEG) * 6.283185,
        t.r * mix(1, D.TAPER[t.part] ?? 1, Math.min(1, Math.max(0, i - 1) / (t.n - 1)) ** 1.5),
        hash(t.id, 3),
      );
      a3.push(...TONE[t.tone]);
    }
  for (let i = 0; i < rows - 1; i++)
    for (let j = 0; j < SEG; j++) {
      const a = o + i * (SEG + 1) + j;
      tix.push(a, a + SEG + 1, a + 1, a + 1, a + SEG + 1, a + SEG + 2);
    }
}
const tg = new THREE.BufferGeometry();
tg.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((a1.length / 4) * 3), 3));
tg.setAttribute('a1', new THREE.Float32BufferAttribute(a1, 4));
tg.setAttribute('a2', new THREE.Float32BufferAttribute(a2, 3));
tg.setAttribute('a3', new THREE.Float32BufferAttribute(a3, 3));
tg.setIndex(tix);
const tubeMat = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: U,
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `precision highp float; uniform sampler2D tP; in vec4 a1; in vec3 a2, a3; out vec3 vP, vN, vC; out vec4 vQ;
  vec4 g(float i){ int k=int(i+.5); return texelFetch(tP, ivec2(k%${TW}, k/${TW}), 0); }
  void main(){ vec4 p=g(a1.x), a=g(max(a1.x-1.,a1.y)), b=g(min(a1.x+1.,a1.z)); vec3 T=normalize(b.xyz-a.xyz+1e-6), v=normalize(cameraPosition-p.xyz), N=normalize(cross(T,v)+1e-5), B=cross(N,T); float c=cos(a2.x), s=sin(a2.x); vec3 n=N*c+B*s; vP=p.xyz+n*a2.y*a1.w; vN=a1.w>.5?n:(a1.x<a1.y+.5?-T:T); vC=a3; vQ=vec4(p.w, min(a1.x-a1.y,a1.z-a1.x), a2.z, a1.x+a2.x*.3); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }`,
  fragmentShader:
    COMMON +
    /* glsl */ `in vec3 vP, vN, vC; in vec4 vQ; out vec4 o;
  void main(){ vec3 v=normalize(cameraPosition-vP), n=normalize(vN); if(dot(n,v)<0.) n=-n; float near=smoothstep(4.,1.2,distance(cameraPosition,vP)); vec2 bp=vec2(vQ.w*5.,vQ.w*1.7+n.x*4.); n=normalize(n+near*.12*(vec3(vn(bp*3.),vn(bp*3.+7.),vn(bp*3.+13.))-.5));
    float nv=max(dot(n,v),0.), r2=1.-nv*nv, ch=sqrt(max(0.,.80-r2)), pw=vQ.x, F=.04+.96*pow(1.-nv,5.); float end=smoothstep(.05,.55,vQ.y);
    vec3 em=vC*(.45+1.5*ch)*pw*2.1 + mix(vC,vec3(1.,.9,.8),.55)*pow(ch,4.)*pw*1.5; em*=mix(.05,1.,end);
    vec3 off=mix(vec3(.055,.055,.052),vC*.05,.3); vec3 g=shade(vP,n,v,off*.35,.12,.05,0.)+F*vec3(.01,.02,.022); g=mix(vec3(0.),g,end*.8+.2);
    o=vec4(fogged(em+min(g,vec3(1.6)),vP),1.); }`,
});
const tubeMesh = new THREE.Mesh(tg, tubeMat);
tubeMesh.frustumCulled = false;
// ---- skin: black lacquered sheet metal with embossed scales, lit by the tubes it carries ----
const sg = new THREE.BufferGeometry(),
  sPos = new Float32Array(D.SURF.n * 3),
  sLit = new Float32Array(D.SURF.n);
sg.setAttribute('position', new THREE.BufferAttribute(sPos, 3));
sg.setAttribute('aS', new THREE.BufferAttribute(D.SURF.attr, 3));
sg.setAttribute('aL', new THREE.BufferAttribute(sLit, 1));
sg.setIndex(new THREE.BufferAttribute(D.SURF.index, 1));
// light of the tubes on the head, baked once at rest: every skin point sums the pieces of tube near it, in their colour
{
  const n = D.SURF.n,
    P = D.SURF.pts,
    Q = D.LPT,
    col = new Float32Array(n * 3),
    rest = new Float32Array(n * 3),
    g = new THREE.BufferGeometry();
  for (let i = 0; i < n; i++) rest.set([P[i * 6 + 1], P[i * 6 + 2], P[i * 6 + 3]], i * 3);
  g.setAttribute('position', new THREE.BufferAttribute(rest, 3));
  g.setIndex(sg.index);
  g.computeVertexNormals();
  const N = g.attributes.normal.array,
    src = { 1: [], 2: [] };
  for (const l of D.LINES)
    for (let i = 0; i < l.n - 1; i++) {
      const o = (l.start + i) * 6,
        k = Q[o];
      if (k !== 1 && k !== 2) continue;
      const len = Math.hypot(Q[o + 7] - Q[o + 1], Q[o + 8] - Q[o + 2], Q[o + 9] - Q[o + 3]);
      src[k].push([(Q[o + 1] + Q[o + 7]) / 2, (Q[o + 2] + Q[o + 8]) / 2, (Q[o + 3] + Q[o + 9]) / 2, len * l.r, TONE[l.tone]]);
    }
  for (let i = 0; i < n; i++) {
    const S = src[P[i * 6]];
    if (!S) continue;
    const j = i * 3;
    for (const [x, y, z, k, c] of S) {
      const dx = x - rest[j],
        dy = y - rest[j + 1],
        dz = z - rest[j + 2],
        d2 = dx * dx + dy * dy + dz * dz;
      if (d2 > 0.16) continue;
      const co = Math.abs(dx * N[j] + dy * N[j + 1] + dz * N[j + 2]) / Math.sqrt(d2 + 1e-6),
        e = (k * (0.25 + 0.75 * co)) / (d2 + 0.0009);
      for (let h = 0; h < 3; h++) col[j + h] += c[h] * e;
    }
  }
  sg.setAttribute('aG', new THREE.BufferAttribute(col, 3));
}
const skinMat = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: U,
  side: THREE.DoubleSide,
  vertexShader: `in vec3 aS, aG; in float aL; out vec3 vP, vN, vS, vG; out float vL; void main(){ vG=aG; vP=position; vN=normal; vS=aS; vL=aL; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
  fragmentShader:
    COMMON +
    /* glsl */ `in vec3 vP, vN, vS, vG; in float vL; out vec4 o;
  vec2 scl(vec2 g){ float best=9., hh=0.; for(int k=0;k<2;k++){ float r=floor(g.x)-float(k); float ox=mod(r,2.)*.5; vec2 c=vec2(r, floor(g.y-ox)+.5+ox); vec2 d=g-c; float e=length(vec2(max(d.x-.35,0.)*1.15,d.y*1.55)); if(e<.98&&best>8.){ best=e; hh=1.-.55*d.x*.7-.35*e*e; } } return vec2(hh,best); }
  void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP); if(dot(n,v)<0.) n=-n;
    if(vS.x>2.5){ // enamel teeth and tongue
      bool den=vS.x<3.5; float nv=max(dot(n,v),0.); vec3 al=den?mix(vec3(.30,.13,.06),vec3(.62,.52,.40),smoothstep(.0,.4,vS.y)):vec3(.26,.02,.05)*(.75+.5*vn(vec2(vS.y*90.,vS.z*60.)));
      vec3 c=min(shade(vP,n,v,al,den?.16:.2,.06,0.),vec3(2.)); c+=al*vL*(den?.16+.5*nv*nv:.2+.3*nv)+al*vG*vL*.22+vec3(1.,.6,.4)*pow(1.-nv,3.)*vL*.06; o=vec4(fogged(c,vP),1.); return; }
    vec2 g; float bel=0.; if(vS.x<.5){ g=vec2(vS.y/.1075, vS.z*360./24.); float a=abs(vS.z-.5)*2.; bel=smoothstep(.34,.28,a); } else if(vS.x<1.5) g=vec2(vS.y/.043+20., vS.z*52.); else g=vec2(vS.y*7., vS.z*9.);
    vec2 s0=scl(g); if(vS.x>.5&&vS.x<1.5) s0=mix(s0,vec2(.6,.5),smoothstep(1.30,1.37,vS.y)); vec3 dx=dFdx(vP), dy=dFdy(vP); float hx=dFdx(s0.x), hy=dFdy(s0.x); vec3 r1=cross(dy,n), r2=cross(n,dx); float det=dot(dx,r1); vec3 gr=sign(det)*(clamp(hx,-.5,.5)*r1+clamp(hy,-.5,.5)*r2); if(bel<.5) n=normalize(abs(det)*n-gr*.02+n*1e-9);
    float edge=smoothstep(.62,.95,s0.y), nv=max(dot(n,v),0.), F=pow(1.-nv,3.); vec3 al=mix(vec3(.03,.012,.01),vec3(.06,.03,.012),bel);
    vec3 c=min(shade(vP,n,v,al*.35,.24,.09,0.),vec3(2.5)); vec3 own=mix(vec3(1.,.05,.018),vec3(1.,.33,.05),bel); c+=own*vL*(.055+.20*edge*(1.-bel)+.16*F+.05*bel); if(vS.x>.5&&vS.x<1.5){ float a=abs(vS.z-.5)*2., fl=vS.x<1.1?smoothstep(.34,.26,a):smoothstep(.62,.72,a); // palate and gums
      vec3 lac=vG*(.05+.22*s0.x*s0.x+.25*F+.12*edge)*(.6+.4*nv), car=vec3(.30,.015,.03)*(.35+.65*pow(.5+.5*sin(vS.y*95.),2.))*(.35+length(vG)*.5)*(.5+.5*nv);
      c=mix(c+lac*vL,c*.5+car*vL,fl); } o=vec4(fogged(c,vP),1.); }`,
});
const skin = new THREE.Mesh(sg, skinMat);
skin.frustumCulled = false;
// ---- eyes ----
const eyeMat = new THREE.ShaderMaterial({
  glslVersion: THREE.GLSL3,
  uniforms: { ...U, pw: { value: 0 }, sd: { value: 1 } },
  vertexShader: `out vec3 vP,vN,vO; void main(){ vO=position; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }`,
  fragmentShader:
    COMMON +
    /* glsl */ `uniform float pw, sd; in vec3 vP,vN,vO; out vec4 o; void main(){ vec3 n=normalize(vN), v=normalize(cameraPosition-vP), q=normalize(vO); float r=length(q.xy*vec2(1.,1.)), sl=smoothstep(.10,.17,abs(q.x)/(1.02-min(abs(q.y)*1.15,1.))); float a=atan(q.y,q.x); float fib=.7+.5*vn(vec2(a*9.,r*3.)); vec3 ir=mix(vec3(1.,.72,.2),vec3(1.,.12,.02),smoothstep(.25,.95,r))*fib; float N=sd*q.x, cc=clamp(N*.77,-1.,1.), ey=q.y+.40*N, top=ey>0.?.58:.80, e=abs(ey)/(top*sqrt(1.-cc*cc+1e-4)*(1.-.3*abs(cc))+1e-3), lid=smoothstep(1.,.9,e); if(lid<.02) discard; ir*=mix(vec3(1.),vec3(.85,.3,.12),smoothstep(.15,.55,ey)); ir*=.75+.5*vn(vec2(a*26.,r*5.)); float hl=smoothstep(.16,.05,length(q.xy-vec2(-.22,.2))); vec3 c=ir*sl*lid*pw*4.2+vec3(1.,.85,.7)*hl*lid*pw*2.+vec3(.10,.006,.003)*(1.-lid)*pw+shade(vP,n,v,vec3(.01),.06,.06,0.); o=vec4(fogged(min(c,vec3(9.)),vP),1.); }`,
});
const eyeM = [-1, 1].map((d) => {
  const m = eyeMat.clone();
  m.uniforms = { ...U, pw: eyeMat.uniforms.pw, sd: { value: d } };
  return m;
});
const eyes = [0, 1].map((i) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 32, 20), eyeM[i]);
  m.frustumCulled = false;
  m.matrixAutoUpdate = false;
  return m;
});
// ---- rain, splashes: instanced segments in the vertex shader ----
const quad = (n, at, vs, fs, un = U) => {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
  g.setIndex([0, 1, 2, 1, 3, 2]);
  for (const k in at) g.setAttribute(k, at[k]);
  g.instanceCount = n;
  const m = new THREE.Mesh(
    g,
    new THREE.ShaderMaterial({
      glslVersion: THREE.GLSL3,
      uniforms: un,
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneFactor,
      blendDst: THREE.OneFactor,
      vertexShader: vs,
      fragmentShader: fs,
    }),
  );
  m.frustumCulled = false;
  return m;
};
const SEGV = /* glsl */ `uniform vec2 uRes; out vec2 vq; out vec3 vc; out float vr; void seg(vec3 a, vec3 b, float r, vec3 col){ vec4 A=projectionMatrix*viewMatrix*vec4(a,1.), B=projectionMatrix*viewMatrix*vec4(b,1.); if(A.w<.15||B.w<.15){ gl_Position=vec4(9.); return; } vec2 pa=A.xy/A.w*uRes*.5, pb=B.xy/B.w*uRes*.5, d=pb-pa; float l=length(d); vec2 e=l>.01?d/l:vec2(0.,1.), n=vec2(-e.y,e.x); float rp=r*projectionMatrix[1][1]*uRes.y*.5/A.w, w=max(rp,.75); vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1); vq=c*2.-1.; vc=col*min(rp/w,1.); vr=0.; vec4 P=mix(A,B,c.y); vec2 o=(n*vq.x*w*1.6+e*vq.y*w)/(uRes*.5); gl_Position=P+vec4(o*P.w,0.,0.); }`;
const SEGF = `precision highp float; in vec2 vq; in vec3 vc; in float vr; out vec4 o; void main(){ if(vr>.02){ float d=length(vq*vec2(1.6,1.15)); float b=smoothstep(1.,.75,d)*(.35+.9*d*d)+1.8*exp(-dot(vq-vec2(-.25,.35),vq-vec2(-.25,.35))*22.); o=vec4(vc*mix(exp(-vq.x*vq.x*2.6),b,vr),1.); return; } float k=exp(-vq.x*vq.x*2.6)*(1.-vq.y*vq.y*vq.y*vq.y); o=vec4(vc*k,1.); }`;
const LITV = `vec3 lit(vec3 p){ vec3 c=vec3(.004,.008,.009), v=normalize(p-cameraPosition); for(int i=0;i<NL;i++){ vec3 l=LP[i].xyz-p; float d2=dot(l,l); float f=max(dot(v,l)/sqrt(d2),0.); c+=LC[i]/(d2+.5+LP[i].w)*(.12+1.1*f*f*f*f); } return c; }`;
const NR = 11000,
  rs = new Float32Array(NR * 4);
for (let i = 0; i < NR; i++) {
  const near = i < 2600;
  rs[i * 4] = (D.rnd() * 2 - 1) * (near ? 1.7 : 3.2);
  rs[i * 4 + 1] = D.rnd();
  rs[i * 4 + 2] = near ? 7.6 - 5 * D.rnd() : 5 - 22 * D.rnd();
  rs[i * 4 + 3] = D.rnd();
}
const rain = quad(
  NR,
  { aR: new THREE.InstancedBufferAttribute(rs, 4) },
  COMMON +
    SEGV +
    LITV +
    /* glsl */ `in vec4 aR; uniform float uRain, uRainV, uAge; uniform vec4 uBlow;
  vec3 pos(float tau, float age){ float sp=8.2+2.*aR.w; float y=mod(aR.y*13.-sp*tau,13.); vec3 p=vec3(aR.x+.035*(y-6.)+.02*sin(aR.w*90.),y,aR.z); if(age>0.){ vec3 d=p-uBlow.xyz; float l=length(d), a=max(age-l/17.,0.); p+=d/l*uBlow.w*(1.-exp(-a*5.5))*(1.9/(1.+l*.16))*(.6+.8*fract(aR.w*7.)); } return p; }
  void main(){ float dt=.0075; vec3 b=pos(uRain,uAge), a=pos(uRain-dt*uRainV,uAge-dt); if(abs(a.y-b.y)>3.) a=b+vec3(0.,.02,0.); float l=distance(a,b), mn=.016; if(l<mn){ vec3 c=(a+b)*.5; a=c+vec3(0.,mn*.5,0.); b=c-vec3(0.,mn*.5,0.); } float slow=1.-smoothstep(.02,.07,l); float r=mix(.0019,.0085,slow)*(.7+.6*aR.w); seg(a,b,r,lit(b)*mix(.62,2.2,slow)); vr=slow; }`,
  SEGF,
);
const NS = 2600,
  ps = new Float32Array(NS * 4);
for (let i = 0; i < NS; i++) {
  ps[i * 4] = (D.rnd() * 2 - 1) * 3;
  ps[i * 4 + 1] = 7 - 17 * D.rnd() ** 1.3;
  ps[i * 4 + 2] = D.rnd();
  ps[i * 4 + 3] = D.rnd();
}
const spl = quad(
  NS,
  { aR: new THREE.InstancedBufferAttribute(ps, 4) },
  COMMON +
    SEGV +
    LITV +
    /* glsl */ `in vec4 aR; uniform float uRain; vec3 q(float a, float k){ vec2 r=h22(aR.zw*91.+k); vec2 j=h22(vec2(k,aR.z*77.)); float an=r.x*6.283; return vec3(aR.x+j.x*.5+cos(an)*a*(.2+.5*r.y),max(a*(1.1+1.2*r.y)-4.9*a*a,0.),aR.y+j.y*.5+sin(an)*a*(.2+.5*r.y)); } void main(){ float ph=uRain/.34+aR.w*7., k=floor(ph), a=fract(ph)*.34; vec3 b=q(a,k), c=q(max(a-.01,0.),k); if(b.y<=.001){ gl_Position=vec4(9.); return; } seg(c,b+vec3(0.,.004,0.),.0035,lit(b)*1.1); }`,
  SEGF,
);
// ---- sparks and arcs: computed on the CPU ----
const NK = 1500,
  kA = new Float32Array(NK * 3),
  kB = new Float32Array(NK * 3),
  kC = new Float32Array(NK * 4),
  kat = {
    iA: new THREE.InstancedBufferAttribute(kA, 3),
    iB: new THREE.InstancedBufferAttribute(kB, 3),
    iC: new THREE.InstancedBufferAttribute(kC, 4),
  };
const sparks = quad(
  NK,
  kat,
  'precision highp float;' +
    SEGV +
    `in vec3 iA,iB; in vec4 iC; void main(){ if(iC.w<=0.){ gl_Position=vec4(9.); return; } seg(iA,iB,iC.w,iC.rgb); }`,
  SEGF,
);
const SK = []; // sparks: each bracket throws a bunch when the neck of the dragon tears away from it
{
  const tOf = (u) => {
    for (let t = TT.RELEASE; t < 3.4; t += 0.02) if (M.adv(t) > (M.L - u) * 0.0 + 0.25 + (M.L - u) * 0.25) return t;
    return 3;
  };
  BRACK.forEach((b, i) => {
    const t0 = tOf(b[3]) + 0.05 * hash(i, 9),
      n = b[3] > M.L - 3 ? 42 : 17;
    for (let k = 0; k < n; k++) {
      const a = 6.283 * D.rnd(),
        s = 0.8 + 3.8 * D.rnd() ** 2;
      SK.push({
        t0: t0 + 0.09 * D.rnd(),
        p: [b[0], b[1], b[2] + 0.1],
        v: [Math.cos(a) * s, Math.sin(a) * s * 0.8 + 0.9, 0.6 + 2.6 * D.rnd()],
        l: 0.45 + 0.8 * D.rnd(),
      });
    }
  });
}
const sparkPos = (s, a) => {
  const g = 9.8,
    y0 = s.p[1],
    vy = s.v[1],
    th = (vy + Math.sqrt(vy * vy + 2 * g * y0)) / g,
    k = (1 - Math.exp(-0.7 * a)) / 0.7;
  let y;
  if (a < th) y = y0 + vy * a - 4.9 * a * a;
  else {
    const b = a - th,
      v1 = (g * th - vy) * 0.28;
    y = Math.max(0.01, v1 * b - 4.9 * b * b);
  }
  return [s.p[0] + s.v[0] * k, y, s.p[2] + s.v[2] * k];
};
let kn = 0;
const pushSeg = (a, b, c, r) => {
  if (kn >= NK) return;
  kA.set(a, kn * 3);
  kB.set(b, kn * 3);
  kC.set([...c, r], kn * 4);
  kn++;
};
function doSparks(t, po) {
  kn = 0;
  let glow = 0;
  for (const s of SK) {
    const a = t - s.t0;
    if (a <= 0 || a > s.l) continue;
    const p = sparkPos(s, a),
      q = sparkPos(s, Math.max(0, a - 0.012)),
      f = (1 - a / s.l) ** 1.4;
    glow += f;
    pushSeg(q, p, [9 * f + 1.5, 4.2 * f * f + 0.3, 1.3 * f * f * f], 0.0055);
  }
  // electric arcs between the brackets and the body as it lifts
  const fr = Math.floor(t * 30);
  if (t > 1.0 && t < 2.5)
    for (let i = 0; i < 9; i++) {
      if (hash(fr, i) < 0.42) continue;
      const b = BRACK[Math.floor(hash(fr, i + 20) * BRACK.length)],
        m = M.L - b[3] + M.adv(t);
      if (m > M.L || m < -0.2) continue;
      const c = po.fr(m).C,
        d = V.add(c, b, -1),
        l = Math.hypot(...d);
      if (l > 1.7) continue;
      const pw = 1 - 0.6 * ss(1.6, 2.5, t);
      let p = b.slice(0, 3);
      for (let k = 1; k <= 9; k++) {
        const f = k / 9,
          w = 0.16 * Math.sin(f * 3.14) + 0.02,
          q = [0, 1, 2].map((e) => b[e] + d[e] * f + (hash(fr * 7 + i, k * 3 + e) - 0.5) * w * 2.2);
        pushSeg(p, q, [5 * pw, 8 * pw, 9 * pw], 0.0075);
        p = q;
      }
      glow += 6;
    }
  for (let i = kn; i < NK; i++) kC[i * 4 + 3] = 0;
  for (const k in kat) kat[k].needsUpdate = true;
  return glow;
}
// ---- sky ----
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(70, 24, 16),
  new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    uniforms: U,
    side: THREE.BackSide,
    depthWrite: false,
    vertexShader: `out vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }`,
    fragmentShader:
      COMMON +
      `in vec3 vP; out vec4 o; void main(){ vec3 d=normalize(vP-cameraPosition); vec3 c=mix(vec3(.022,.035,.036),vec3(.006,.013,.017),smoothstep(0.,.9,d.y))*(.7+.6*fbm(d.xy*5.+vec2(uT*.03,0.))); o=vec4(c+air(cameraPosition,cameraPosition+d*40.),1.); }`,
  }),
);
sky.frustumCulled = false;
const main = new THREE.Scene(),
  gr = ground(U);
main.add(sky, world(U), gr, skin, tubeMesh, ...eyes, rain, spl, sparks);
// ---- rain time: slows down in the breath ----
const rv = (t) =>
    key(t, [
      [-1, 1],
      [2.6, 1],
      [3.15, 0.045],
      [3.62, 0.03],
      [3.75, 0.12],
      [4.5, 0.75],
      [5, 0.9],
    ]),
  RT = [0];
for (let i = 1; i <= 1100; i++) RT.push(RT[i - 1] + rv(-0.5 + i * 0.005) * 0.005);
const rainT = (t) => {
  const x = (t + 0.5) / 0.005,
    i = Math.max(0, Math.min(1099, Math.floor(x)));
  return 3 + mix(RT[i], RT[i + 1], x - i);
};
// ---- current ----
const strike = (t, T0, id) => {
  const a = t - T0;
  if (a < 0) return 0;
  const f = Math.floor(t * 60);
  if (a < 0.17) return hash(f, id) > 0.5 ? 1.5 : 0.06;
  return 1 + 1.6 * Math.exp(-(a - 0.17) * 8);
};
const ignT = (m) => mix(0.93, -0.75, Math.min(1, m / M.L));
const level = (t) =>
  key(t, [
    [-1, 1],
    [1.0, 1],
    [1.13, 2.3],
    [1.35, 1.1],
    [2.6, 1.25],
    [3.1, 0.9],
    [3.42, 0.5],
    [3.58, 0.7],
    [3.68, 2.6],
    [3.95, 1.5],
    [4.4, 1.3],
    [5, 1.35],
  ]);
const pulse = (t, m) => {
  const c = key(t, [
    [3.2, M.L + 3],
    [3.64, -0.3],
    [3.7, -3],
  ]);
  return t > 3.2 && t < 3.72 ? 4.5 * Math.exp(-(((m - c) / 1.1) ** 2)) : 0;
};
const runner = (t, m) => 1 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(m * 1.5 + t * 17), 6);
const signOff = SIGNS.map((s, i) => (s.frame ? 1.55 : 1.25 + 0.16 * i)),
  signOn = SIGNS.map((s) => TT.ROAR + 0.06 + Math.max(0, 1.5 - s.p[2]) * 0.017);
const signP = (t, i) => {
  const f = Math.floor(t * 30),
    o = signOff[i];
  if (t < o) return 1 * (hash(f, i + 50) > 0.985 ? 0.4 : 1);
  if (t < o + 0.28) return hash(f, i + 70) > 0.5 ? 1.25 : 0.05;
  if (t < signOn[i]) return 0.0;
  return strike(t, signOn[i], i + 90) * 1.25;
};
const RD = 26,
  c3 = new THREE.Color();
let cur = null;
function update(t) {
  const po = M.pose(t);
  cur = po;
  U.uT.value = t;
  D.evalPoints(D.LPT, po, pd, 4);
  D.smoothLines(pd, 4);
  const lv = level(t),
    sgp = SIGNS.map((_, i) => signP(t, i));
  for (const b of tubes) {
    let p,
      late = b.part === 'occhio' ? 0.16 : b.part === 'corna' ? 0.07 : 0;
    if (b.dragon) p = strike(t, ignT(b.m) + 0.12 * hash(b.id, 1) + late, b.id) * lv;
    else p = sgp[b.sign];
    for (let i = 0; i < b.n; i++) {
      const m = b.dragon ? (b.part === 'criniera' || b.part === 'baffi' ? i * 0.05 : b.m) : 0;
      pd[(b.start + i) * 4 + 3] = b.dragon
        ? p *
          (runner(t, m) + pulse(t, m)) *
          (b.tone === 'mane' || b.tone === 'whisk'
            ? 0.72
            : b.part === 'squame-testa'
              ? 0.7
              : b.tone === 'tooth'
                ? 0.5
                : b.tone === 'scale'
                  ? 1
                  : 0.85)
        : p * 0.85;
    }
  }
  pTex.needsUpdate = true;
  D.evalPoints(D.SURF.pts, po, sPos);
  sg.attributes.position.needsUpdate = true;
  sg.computeVertexNormals();
  const bodyL = (m) => strike(t, ignT(m) + 0.1, Math.floor(m * 3)) * lv * (1 + pulse(t, m));
  {
    const at = D.SURF.attr,
      bl = [];
    for (let i = 0; i <= 80; i++) bl.push(bodyL((i / 80) * M.L));
    for (let i = 0; i < D.SURF.n; i++) {
      const k = at[i * 3],
        tb = D.SURF.pts[i * 6];
      const m = k < 0.5 ? at[i * 3 + 1] : k < 1.5 || k > 2.5 ? 0 : tb >= 16 ? M.L * 0.6 : 2.15;
      sLit[i] = bl[Math.max(0, Math.min(80, Math.round((m / M.L) * 80)))];
    }
    sg.attributes.aL.needsUpdate = true;
  }
  // eyes
  const ep =
    (1 - 0.45 * ss(4.3, 4.9, t)) * strike(t, 1.0, 7) * (0.8 + 0.5 * lv) * (1 + 0.8 * Math.exp(-(((t - 3.42) / 0.12) ** 2)));
  eyeMat.uniforms.pw.value = ep;
  D.EYES.forEach((e, i) => {
    const c = D.headPoint(po, ...e),
      n0 = V.norm([0.7, 0.16, 0.7 * Math.sign(e[2])]),
      h = po.head,
      n = V.norm([0, 1, 2].map((j) => h.T[j] * n0[0] + h.U[j] * n0[1] + h.B[j] * n0[2])),
      x = V.norm(V.cross(h.U, n)),
      y = V.cross(n, x),
      r = 0.092 * D.HS;
    eyes[i].matrix.set(
      x[0] * r * 1.25,
      y[0] * r * 0.95,
      n[0] * r * 0.62,
      c[0],
      x[1] * r * 1.25,
      y[1] * r * 0.95,
      n[1] * r * 0.62,
      c[1],
      x[2] * r * 1.25,
      y[2] * r * 0.95,
      n[2] * r * 0.62,
      c[2],
      0,
      0,
      0,
      1,
    );
    eyes[i].matrixWorldNeedsUpdate = true;
  });
  const glow = doSparks(t, po);
  // lights: RD along the body + signs + head + sparks
  let k = 0;
  const LP = U.LP.value,
    LC = U.LC.value,
    put = (p, soft, c, I) => {
      LP[k].set(p[0], p[1], p[2], soft);
      LC[k].set(c[0] * I, c[1] * I, c[2] * I);
      k++;
    };
  for (let i = 0; i < RD; i++) {
    const m = ((i + ujit) / RD) * M.L,
      f = po.fr(m);
    put(f.C, 0.22, [1, 0.17, 0.07], 0.5 * bodyL(m) * runner(t, m) * (0.35 + 0.65 * Math.min(1, D.R(m) / 0.35)));
  }
  const hd = strike(t, 0.95, 3) * lv * (1 + pulse(t, 0));
  put(V.add(V.add(po.head.C, po.head.T, 0.9), po.head.U, 0.7), 0.3, [1, 0.42, 0.12], 0.9 * hd);
  put(V.add(po.head.C, po.head.T, -0.5), 0.5, [0.05, 0.75, 0.6], 1.3 * hd);
  const MO = D.headPoint(po, 0.9, -0.15, 0, 0),
    roar = t > TT.ROAR ? 9 * Math.exp(-(t - TT.ROAR) * 5) : 0;
  put(V.add(MO, po.head.T, 0.5), 0.6, [1, 0.6, 0.3], roar);
  SIGNS.forEach((s, i) => put(s.p, s.frame ? 1.5 : 0.3, TONE[s.tone], sgp[i] * (s.frame ? 1.6 : 1.5)));
  put([1.2, 6.9, -5.4], 0.5, [1, 0.6, 0.3], Math.min(5, glow * 0.045));
  while (k < NL) put([0, -50, 0], 1, [0, 0, 0], 0);
  // roar
  const br = M.pose(TT.ROAR + 0.05, 1),
    bm = blowC || (blowC = D.headPoint(br, 1.0, -0.1, 0, 0));
  U.uBlow.value.set(bm[0], bm[1], bm[2], 1);
  U.uAge.value = t - TT.ROAR;
  const ra = t - TT.ROAR;
  U.uRing.value.set(bm[0], bm[2], ra > 0 ? 0.3 + 9.5 * ra : 0, ra > 0 ? 0.13 * Math.exp(-ra * 1.7) * ss(0, 0.06, ra) : 0);
  U.uRain.value = rainT(t);
  U.uRainV.value = Math.max(0.05, rv(t));
  const q = M.orbit(t);
  cam.up.set(Math.sin(q.roll), Math.cos(q.roll), 0);
  cam.position.set(...q.pos);
  cam.fov = q.fov;
  cam.lookAt(...q.look);
  focus = Math.max(
    1.2,
    -new THREE.Vector3(...V.add(po.head.C, po.head.T, 0.7)).applyMatrix4(cam.matrixWorldInverse.copy(cam.matrixWorld).invert()).z,
  );
  if (t < 1.2) focus = mix(11.5, focus, ss(0.9, 1.2, t));
}
const exposure = (t) =>
  key(t, [
    [-1, 1.25],
    [1, 1.1],
    [3.0, 1.15],
    [3.6, 1.1],
    [4.3, 1.0],
    [5, 0.72],
  ]);
let ujit = 0.5,
  blowC = null,
  focus = 8;
const RR = new THREE.WebGLRenderTarget(W * 0.6, H * 0.6, {
  type: THREE.HalfFloatType,
  minFilter: THREE.LinearFilter,
  magFilter: THREE.LinearFilter,
});
U.tR.value = RR.texture;
const tmp = new THREE.Vector3(),
  lk = new THREE.Vector3();
function draw(target, i, N, h) {
  U.uJ.value.set(halton(i, 2), halton(i, 3)); // mirror: camera under the ground
  cam.getWorldDirection(tmp);
  lk.copy(cam.position).add(tmp);
  rcam.position.set(cam.position.x, -cam.position.y, cam.position.z);
  rcam.up.set(cam.up.x, -cam.up.y, cam.up.z).negate();
  rcam.up.set(-cam.up.x, cam.up.y, -cam.up.z);
  rcam.fov = cam.fov + 6;
  rcam.aspect = W / H;
  rcam.updateProjectionMatrix();
  rcam.lookAt(lk.x, -lk.y, lk.z);
  rcam.updateMatrixWorld(true);
  U.rVP.value.copy(rcam.projectionMatrix).multiply(rcam.matrixWorldInverse);
  gr.visible = rain.visible = spl.visible = false;
  const tr = U.tR.value;
  U.tR.value = null;
  R.setRenderTarget(RR);
  R.render(main, rcam);
  U.tR.value = tr;
  gr.visible = rain.visible = spl.visible = true;
  R.setRenderTarget(target);
  R.render(main, cam);
}
window.renderFrame = (F, q = 1) => {
  const t = M.sceneTime(F), k = M.pace(F);
  if (M.SLOW) { M.film.F = F; M.film.t = t; }
  return A.frame(t, {
    seed: F,
    camera: cam,
    N: Math.max(6, Math.round(64 * q)),
    shutter: k * mix(1 / 58, 1 / 240, ss(4.6, 4.92, t)),
    aperture: 0.012,
    focus: () => focus,
    update,
    draw,
    jitter: (i) => {
      ujit = halton(i + 1, 3);
    },
    grade: {
      exposure: exposure(t),
      bloom: 0.04,
      threshold: 0.3,
      mode: 1,
      sat: 1.12,
      contrast: 1.05,
      vig: 0.24,
      grain: 0.022,
      ca: 0.0012,
    },
  });
};
window.ready = Promise.resolve();
console.log('tubes', tubes.length, 'points', nP, 'sparks', SK.length, 'lights', RD + 4 + SIGNS.length, '/', NL);
