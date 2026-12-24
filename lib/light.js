// Shared GLSL: noise, point lights, wet BRDF, light in the air (closed-form integral, idea from code-animation-kit, MIT)
export const NL = 42;
export const COMMON = /* glsl */ `
precision highp float; precision highp int;
#define NL ${NL}
uniform vec4 LP[NL]; uniform vec3 LC[NL]; uniform float uT, uFog, uSeed;
float h11(float p){ p=fract(p*.1031); p*=p+33.33; p*=p+p; return fract(p); }
float h21(vec2 p){ vec3 q=fract(vec3(p.xyx)*.1031); q+=dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
vec2 h22(vec2 p){ vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973)); q+=dot(q,q.yzx+33.33); return fract((q.xx+q.yz)*q.zy); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<4;i++){ s+=a*vn(p); p=p*2.03+17.1; a*=.5; } return s; }
vec3 shade(vec3 p, vec3 n, vec3 v, vec3 alb, float ro, float f0, float selfk){
  float a=ro*ro, a2=a*a, nv=max(dot(n,v),.03), k=(ro+1.)*(ro+1.)/8.; vec3 s=vec3(0.);
  for(int i=0;i<NL;i++){ vec3 l=LP[i].xyz-p; float d2=dot(l,l), soft=LP[i].w; vec3 L=l/sqrt(d2+1e-5); float at=1./(d2+soft); float nl=dot(n,L); float wrap=max(nl,0.);
    vec3 h=normalize(L+v); float nh=max(dot(n,h),0.), vh=max(dot(v,h),0.); float aa=clamp(a+.18*sqrt(soft)/sqrt(d2+.2),0.,1.); float b2=aa*aa, q=nh*nh*(b2-1.)+1.; float D=a2*0.+b2/(3.1416*q*q)*(a2/b2+.15); float F=f0+(1.-f0)*pow(1.-vh,5.); float G=1./((nv*(1.-k)+k)*(wrap*(1.-k)+k));
    s+=LC[i]*at*wrap*(alb+min(D*F*G*.25,24.)); }
  return s; }
vec3 air(vec3 ro, vec3 p){ vec3 d=p-ro; float tm=length(d); vec3 rd=d/tm; vec3 c=vec3(0.);
  vec3 m=ro+rd*min(tm,7.)*.7; float sm=.45+1.1*fbm(vec2(m.x*.55+m.z*.3+uT*.12, m.y*.5-uT*.22));
  for(int i=0;i<NL;i++){ vec3 q=ro-LP[i].xyz; float b=dot(rd,q), s=1./sqrt(max(dot(q,q)+LP[i].w+.12-b*b,1e-3)); c+=LC[i]*s*(atan((tm+b)*s)-atan(b*s)); }
  return c*uFog*sm; }
vec3 fogged(vec3 c, vec3 p){ float d=distance(cameraPosition,p); return mix(vec3(.008,.030,.036), c, exp(-d*.04))+air(cameraPosition,p); }
`;
