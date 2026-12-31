// Extras for the higher graphics levels, used by both the 720 building and the ledge (pub.sh copies this file there as post.js).
// Everything works on the finished picture, so nothing that is already on screen changes colour: corner shading is multiplied in before
// anything see-through is drawn, and soft glow and sun rays are laid over the top. T is three.js, R the renderer.
export function makePost(T, R) {
  const V = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', LAYER = 7, x = R.getContext(), ok = !!(x.getExtension('EXT_color_buffer_float') || x.getExtension('EXT_color_buffer_half_float'));
  const quad = (uniforms, fragmentShader, o = {}) => { const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms, vertexShader: V, fragmentShader, ...o })); m.frustumCulled = false; return m; };
  const cam = new T.Camera(), stage = new T.Scene(), pass = (m, to) => { stage.children.length = 0; stage.add(m); R.setRenderTarget(to); R.render(stage, cam); stage.remove(m); }, size = new T.Vector2();
  const half = (o = {}) => new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, depthBuffer: false, minFilter: T.LinearFilter, magFilter: T.LinearFilter, ...o });

  // ---- corner shading: draw shapes and depths once, find the spots that are hemmed in, smooth the result ----
  const A = { last: '' };
  function buildAO() {
    A.geo = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter }); A.out = new T.WebGLRenderTarget(4, 4, { depthBuffer: false });
    A.shape = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: 'varying vec3 n;varying float z;void main(){n=normalMatrix*normal;vec4 p=modelViewMatrix*vec4(position,1.);z=-p.z;gl_Position=projectionMatrix*p;}', fragmentShader: 'varying vec3 n;varying float z;void main(){vec3 m=normalize(n);gl_FragColor=vec4(gl_FrontFacing?m:-m,z);}' });
    A.work = quad({ g: { value: A.geo.texture }, k: { value: new T.Vector2() }, c: { value: 14 } }, `varying vec2 u;uniform sampler2D g;uniform vec2 k;uniform float c;vec3 at(vec2 q,float z){return vec3((q*2.-1.)/k*z,-z);}
    void main(){vec4 G=texture2D(g,u);if(G.a<.01){gl_FragColor=vec4(1.);return;}vec3 p=at(u,G.a);float r=mix(.17,.75,smoothstep(3.5,12.,G.a)),a=6.2832*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584)))),o=0.;vec2 s=min(r*k*.5/G.a,vec2(.16));
    for(int i=0;i<32;i++){if(float(i)>=c)break;float f=(float(i)+.5)/c,t=a+float(i)*2.4;vec2 q=u+vec2(cos(t),sin(t))*s*sqrt(f)*f;float z=texture2D(g,q).a;if(z<.01)continue;vec3 d=at(q,z)-p;float l=length(d)+1e-4;o+=max(dot(d,G.xyz)/l-.10,0.)*smoothstep(r,r*.35,l);}
    gl_FragColor=vec4(vec3(clamp(1.-o/c*2.1,0.,1.)),1.);}`);
    A.quad = quad({ g: { value: A.geo.texture }, o: { value: A.out.texture }, px: { value: new T.Vector2() }, s: { value: 1 }, fog: { value: 0 } }, `varying vec2 u;uniform sampler2D g,o;uniform vec2 px;uniform float s,fog;void main(){float z=texture2D(g,u).a;if(z<.01)discard;float v=0.,w=0.;for(int y=-2;y<2;y++)for(int x=-2;x<2;x++){vec2 q=u+(vec2(float(x),float(y))+.5)*px;float k=max(1e-3,1.-abs(texture2D(g,q).a-z)/(.025*z));v+=texture2D(o,q).r*k;w+=k;}gl_FragColor=vec4(mix(vec3(1.),mix(vec3(.10,.09,.11),vec3(1.),v/w),s*exp(-fog*fog*z*z)),1.);}`,
      { transparent: true, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor }); A.quad.renderOrder = -1; A.quad.visible = false;
  }
  // scene.add(shading) happens by itself. mark(add) hands every mesh that should count to `add`. moving: something changed since the last picture
  function occlude(scene, c, { samples = 14, scale = .6, strength = 1, fog = 0, moving = true, mark }) {
    if (!ok) return; if (!A.geo) buildAO(); if (A.quad.parent !== scene) scene.add(A.quad);
    const v = R.getDrawingBufferSize(size).floor(), aw = Math.ceil(v.x * scale), ah = Math.ceil(v.y * scale), sh = R.shadowMap.needsUpdate; c.updateMatrixWorld(); A.quad.visible = true; A.quad.material.uniforms.s.value = strength; A.quad.material.uniforms.fog.value = fog;
    const key = [...c.matrixWorld.elements, ...c.projectionMatrix.elements, v.x, v.y, samples, scale].map((n) => n.toFixed(4)).join(); if (key === A.last && !moving) return; A.last = key;
    mark?.((m) => m.layers.enable(LAYER)); A.geo.setSize(v.x, v.y); A.out.setSize(aw, ah); const e = c.projectionMatrix.elements, W = A.work.material.uniforms; W.k.value.set(e[0], e[5]); W.c.value = samples; A.quad.material.uniforms.px.value.set(1 / aw, 1 / ah);
    const was = c.layers.mask, bg = scene.background, col = R.getClearColor(new T.Color()).clone(), al = R.getClearAlpha(); R.shadowMap.needsUpdate = false; A.quad.visible = false; scene.background = null; scene.overrideMaterial = A.shape; c.layers.set(LAYER); R.setRenderTarget(A.geo); R.setClearColor(0, 0); R.clear(); R.render(scene, c);
    c.layers.mask = was; scene.overrideMaterial = null; scene.background = bg; R.setClearColor(col, al); pass(A.work, A.out); R.setRenderTarget(null); A.quad.visible = true; R.shadowMap.needsUpdate = sh;
  }
  const plain = () => { if (A.quad) A.quad.visible = false; };

  // ---- light in hazy air: walk along each line of sight and add up what up to two lamps light there, shadows included ----
  const H = {};
  function buildHaze() {
    H.out = half(); H.soft = half(); const one = () => ({ on: { value: 0 }, m: { value: null }, x: { value: new T.Matrix4() }, p: { value: new T.Vector3() }, d: { value: new T.Vector3() }, c: { value: new T.Color() }, a: { value: new T.Vector4() } }); H.L = [one(), one()];
    const U = { g: { value: A.geo.texture }, k: { value: new T.Vector2() }, w: { value: new T.Matrix4() }, n: { value: 20 }, far: { value: 30 }, time: { value: 0 } }; H.L.forEach((l, i) => { for (const q in l) U[q + i] = l[q]; });
    const lamp = (i) => `if(on${i}>0.){vec3 v=q-p${i};float l=length(v),e=dot(v/l,d${i});float s=smoothstep(a${i}.x,a${i}.y,e);if(s>0.){vec4 h=x${i}*vec4(q,1.);h.xyz/=h.w;s*=texture(m${i},vec3(h.xy,h.z-.0008));float f=a${i}.z>0.?pow(clamp(1.-pow(l/a${i}.z,4.),0.,1.),2.):1.;o+=c${i}*s*f/(pow(l,a${i}.w)+.35)*(.7+.9*pow(max(dot(r,-v/l),0.),6.));}}`;
    H.work = quad(U, `varying vec2 u;uniform sampler2D g;uniform vec2 k;uniform mat4 w;uniform float n,far,time;uniform highp sampler2DShadow m0,m1;uniform float on0,on1;uniform mat4 x0,x1;uniform vec3 p0,p1,d0,d1,c0,c1;uniform vec4 a0,a1;
    void main(){float z=texture2D(g,u).a;vec3 e=vec3((u*2.-1.)/k,-1.),o=vec3(0.);float L=length(e),D=min(z<.01?far:z*L,far);vec3 r=normalize((w*vec4(e,0.)).xyz),b=w[3].xyz;float j=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));
    for(int i=0;i<40;i++){if(float(i)>=n)break;float t=D*(float(i)+j)/n;vec3 q=b+r*t;${lamp(0)}${lamp(1)}}gl_FragColor=vec4(o*D/n,z);}`);
    H.blur = quad({ m: { value: null }, px: { value: new T.Vector2() } }, `varying vec2 u;uniform sampler2D m;uniform vec2 px;void main(){vec4 a=texture2D(m,u);vec3 o=vec3(0.);float w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec4 c=texture2D(m,u+vec2(float(x),float(y))*px);float k=exp(-float(x*x+y*y)*.22)*max(.02,1.-abs(c.a-a.a)/(.08*a.a+.1));o+=c.rgb*k;w+=k;}gl_FragColor=vec4(o/w,a.a);}`);
  }
  // after occlude, which leaves the depths behind. lamps: spotlights with shadows, strongest first
  function haze(c, lamps, { steps = 20, far = 30 } = {}) {
    H.lit = false; if (!ok || !A.geo) return; if (!H.work) buildHaze(); const v = R.getDrawingBufferSize(size).floor(), w = Math.ceil(v.x / 2), h = Math.ceil(v.y / 2), U = H.work.material.uniforms, e = c.projectionMatrix.elements; H.out.setSize(w, h); H.soft.setSize(w, h); U.k.value.set(e[0], e[5]); U.w.value.copy(c.matrixWorld); U.n.value = steps; U.far.value = far;
    H.L.forEach((q, i) => { const l = lamps[i], map = l?.shadow.map?.depthTexture; q.on.value = map ? 1 : 0; if (!map) { q.m.value = lamps[0]?.shadow.map?.depthTexture ?? null; return; } H.lit = true; q.m.value = map; q.x.value.copy(l.shadow.matrix); q.p.value.copy(l.position); q.d.value.copy(l.target.position).sub(l.position).normalize(); q.c.value.copy(l.color).multiplyScalar(l.intensity * (l.userData.haze ?? 1)); q.a.value.set(Math.cos(l.angle), Math.cos(l.angle * (1 - l.penumbra)), l.distance, l.decay); });
    if (!H.lit) return; const sh = R.shadowMap.needsUpdate; R.shadowMap.needsUpdate = false; pass(H.work, H.out); U.g.value = A.geo.texture; const B = H.blur.material.uniforms; B.m.value = H.out.texture; B.px.value.set(1 / w, 1 / h); pass(H.blur, H.soft); R.setRenderTarget(null); R.shadowMap.needsUpdate = sh;
  }

  // ---- soft glow and rays: copy the picture, keep what is bright, spread it at five sizes, lay it back over ----
  const B = {}, N = 5;
  function buildGlow() {
    B.down = [...Array(N)].map(() => half()); B.up = [...Array(N - 1)].map(() => half()); B.rays = half();
    B.pick = quad({ m: { value: null }, px: { value: new T.Vector2() }, lo: { value: .8 }, hi: { value: 1 } }, `varying vec2 u;uniform sampler2D m;uniform vec2 px;uniform float lo,hi;vec3 f(vec2 o){vec3 c=min(texture2D(m,u+o*px).rgb,1.);float l=max(c.r,max(c.g,c.b));return c*smoothstep(lo,hi,l)/(1.+l);}void main(){gl_FragColor=vec4((f(vec2(-1.,-1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.))+f(vec2(1.,1.)))*.5,1.);}`);
    B.halve = quad({ m: { value: null }, px: { value: new T.Vector2() } }, `varying vec2 u;uniform sampler2D m;uniform vec2 px;vec3 f(float x,float y){return texture2D(m,u+vec2(x,y)*px).rgb;}void main(){gl_FragColor=vec4(f(0.,0.)*.25+(f(-1.,-1.)+f(1.,-1.)+f(-1.,1.)+f(1.,1.))*.125+(f(-2.,0.)+f(2.,0.)+f(0.,-2.)+f(0.,2.))*.0625,1.);}`);
    B.grow = quad({ m: { value: null }, b: { value: null }, px: { value: new T.Vector2() }, k: { value: .8 } }, `varying vec2 u;uniform sampler2D m,b;uniform vec2 px;uniform float k;vec3 f(float x,float y){return texture2D(m,u+vec2(x,y)*px).rgb;}void main(){vec3 c=(f(0.,0.)*4.+(f(-1.,0.)+f(1.,0.)+f(0.,-1.)+f(0.,1.))*2.+f(-1.,-1.)+f(1.,-1.)+f(-1.,1.)+f(1.,1.))/16.;gl_FragColor=vec4(texture2D(b,u).rgb+c*k,1.);}`);
    B.ray = quad({ m: { value: null }, s: { value: new T.Vector2() }, a: { value: 1 }, lo: { value: .7 } }, `varying vec2 u;uniform sampler2D m;uniform vec2 s;uniform float a,lo;void main(){vec2 d=(s-u)*.92/36.;vec2 p=u+d*fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))));vec3 o=vec3(0.);float w=1.,t=0.;for(int i=0;i<36;i++){vec2 q=clamp(p,0.,1.);vec3 c=texture2D(m,q).rgb;vec2 e=(p-s)*vec2(a,1.);float l=max(c.r,max(c.g,c.b));o+=c*smoothstep(lo,lo+.22,l)*exp(-dot(e,e)*9.)*w;t+=w;w*=.965;p+=d;}gl_FragColor=vec4(o/t,1.);}`);
    B.lay = quad({ b: { value: null }, r: { value: null }, h: { value: null }, hk: { value: 0 }, k: { value: .5 }, q: { value: 0 }, tint: { value: new T.Color(1, 1, 1) } }, `varying vec2 u;uniform sampler2D b,r,h;uniform float k,q,hk;uniform vec3 tint;void main(){vec3 c=texture2D(b,u).rgb*k;if(hk>0.){vec3 z=texture2D(h,u).rgb*hk;c+=pow(z/(1.+z),vec3(.8));}if(q>0.)c+=texture2D(r,u).rgb*tint*q;c+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))-.5)/255.;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
      { transparent: true, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcColorFactor });
  }
  // sun: { dir: a unit Vector3 toward it, color, power }. Rays fade as it leaves the picture
  const P = new T.Vector3();
  function glow(c, { strength = .5, from = .8, to = 1, sun, air = 0 } = {}) {
    if (!ok) return; if (!B.pick) buildGlow(); const v = R.getDrawingBufferSize(size).floor(), auto = R.autoClear; if (B.w !== v.x || B.h !== v.y) { B.w = v.x; B.h = v.y; B.copy?.dispose(); B.copy = new T.FramebufferTexture(v.x, v.y); B.copy.minFilter = B.copy.magFilter = T.LinearFilter; B.down.forEach((t, i) => t.setSize(Math.max(2, v.x >> i + 1), Math.max(2, v.y >> i + 1))); B.up.forEach((t, i) => t.setSize(Math.max(2, v.x >> i + 1), Math.max(2, v.y >> i + 1))); B.rays.setSize(Math.max(2, v.x >> 2), Math.max(2, v.y >> 2)); }
    R.copyFramebufferToTexture(B.copy); R.autoClear = true; let U = B.pick.material.uniforms; U.m.value = B.copy; U.px.value.set(1 / v.x, 1 / v.y); U.lo.value = from; U.hi.value = to; pass(B.pick, B.down[0]);
    U = B.halve.material.uniforms; for (let i = 1; i < N; i++) { const s = B.down[i - 1]; U.m.value = s.texture; U.px.value.set(1 / s.width, 1 / s.height); pass(B.halve, B.down[i]); }
    U = B.grow.material.uniforms; for (let i = N - 2; i >= 0; i--) { const s = i === N - 2 ? B.down[N - 1] : B.up[i + 1]; U.m.value = s.texture; U.b.value = B.down[i].texture; U.px.value.set(1 / s.width, 1 / s.height); pass(B.grow, B.up[i]); }
    let q = 0; if (sun) { P.copy(sun.dir).transformDirection(c.matrixWorldInverse); if (P.z < -.05) { P.applyMatrix4(c.projectionMatrix); const off = Math.max(Math.abs(P.x), Math.abs(P.y)); q = sun.power * Math.max(0, Math.min(1, (1.5 - off) / .6)); if (q > 0) { U = B.ray.material.uniforms; U.m.value = B.copy; U.s.value.set(P.x * .5 + .5, P.y * .5 + .5); U.a.value = v.x / v.y; U.lo.value = sun.from ?? .7; pass(B.ray, B.rays); } } }
    U = B.lay.material.uniforms; U.b.value = B.up[0].texture; U.r.value = B.rays.texture; U.k.value = strength; U.q.value = q; U.hk.value = H.lit ? air : 0; U.h.value = H.soft?.texture ?? null; if (sun) U.tint.value.copy(sun.color); R.autoClear = false; pass(B.lay, null); R.autoClear = auto;
  }
  return { ok, occlude, plain, haze, glow, layer: LAYER };
}

/* ---- choosing a level ----
   LEVELS from low to ultra: px is the most screen pixels drawn per CSS pixel, over draws finer than the screen where it is coarse, fps the frame rate aimed for. */
export const ORDER = ['low', 'medium', 'high', 'xhigh', 'ultra'], NAMES = { low: 'Low', medium: 'Medium', high: 'High', xhigh: 'Extra high', ultra: 'Ultra' };
export const FPS = { low: 30, medium: 30, high: 30, xhigh: 60, ultra: 60 };
// Auto: times real frames at each level before anyone sees them. set(level) switches, draw() draws one frame. Returns the best level that leaves plenty of room.
export function measure(R, { set, draw, top = 'ultra', log }) {
  const g = R.getContext(), one = new Uint8Array(4), frame = () => { const t = performance.now(); draw(); g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, one); return performance.now() - t; }, note = {}; // reading a pixel back waits until the frame is really finished
  const time = (l) => { set(l); frame(); const a = frame(); if (a > 70) return note[l] = a; for (const end = performance.now() + 90; performance.now() < end;) frame(); /* lets a sleeping graphics chip wake up */ const t = [...Array(5)].map(frame).sort((p, q) => p - q); return note[l] = t[2]; };
  let best = top; const below = ORDER.indexOf(top) < 2, t = below ? 0 : time('high'), may = (l) => ORDER.indexOf(l) <= ORDER.indexOf(top);
  if (below) { if (top === 'medium' && time('medium') >= 26) best = 'low'; } // an earlier view already ruled High out
  else if (t > 24) best = t < 90 && time('medium') < 26 ? 'medium' : 'low'; else if (t < 7 && may('ultra') && time('ultra') < 11.5) best = 'ultra'; else if (t < 11 && may('xhigh') && time('xhigh') < 12) best = 'xhigh'; else best = 'high';
  log?.(best, note); set(best); return { level: best, note };
}
// While running: count frames, and give way when two seconds in a row are slow. First 60 frames a second becomes 30, then the level goes down, then fewer pixels.
// 60 is tried again after 15 seconds, and if that fails after 1 minute, then 4, then no more: one rough patch passes, and a slow computer isn't bothered.
export function governor({ level, auto, lower, fewer }) {
  let n = 0, at = 0, slow = 0, cap = 0, wait = 0, again = 0, tried = -1e9; const fps = () => Math.min(FPS[level()], cap || 99);
  return { get fps() { return fps(); }, rest(ms = 2000) { at = performance.now() + ms; n = 0; slow = 0; }, fresh() { cap = 0; tried = -1e9; this.rest(); },
    // true when it is time for another frame. gap: ms since the last one
    // Screens only draw on their own beat, so these sit between beats: too long a gap would halve a 75 Hz or a 40 Hz screen
    due: (gap) => gap >= (fps() > 30 ? 11.5 : 24.5),
    count(now) { if (now < at) { n = 0; return; } n++; const s = now - at; if (s < 1000) return; const f = n * 1000 / s; n = 0; at = now; if (s > 3000) { slow = 0; return; } /* the page was asleep */ if (f > fps() * .72) { slow = 0; if (cap && now >= again) { cap = 0; tried = now; } return; } if (++slow < (fps() > 30 ? 2 : 3)) return; slow = 0; if (fps() > 30) { cap = 30; wait = now - tried < 60e3 ? wait * 4 : 15e3; again = wait > 300e3 ? Infinity : now + wait; return; } if (!auto()) return; const i = ORDER.indexOf(level()); if (i > 0) lower(ORDER[i - 1]); else fewer(); this.rest(1500); } };
}
