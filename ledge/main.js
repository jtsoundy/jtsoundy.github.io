import * as T from './three-lite.js';
import { makePost, measure, governor, NAMES } from './post.js';

const $ = id => document.getElementById(id);
const store = {
  get(k) { try { return localStorage.getItem('ledge.' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('ledge.' + k, v); } catch { /* private mode */ } },
  del(k) { try { localStorage.removeItem('ledge.' + k); } catch { /* private mode */ } }
};

/* ---------- time of day ---------- */
const TIMES = {
  morning: { top: '#6f9fc4', low: '#f3d3b0', fog: '#dfe0dc', sea: '#5d8797', sun: '#ffe0b8', amb: '#b9c7d2', gnd: '#6b665c', si: 2.2, ai: 1.5, sunAt: [-0.93, 0.17, -0.36], shade: '#a9b4bf', key: [-.8, .5, .16], fill: .9, fogY: -7.5 },
  day: { top: '#3f7fb8', low: '#cfe0e6', fog: '#d8e2e6', sea: '#2f7690', sun: '#fff6e4', amb: '#cfdde6', gnd: '#7a7468', si: 2.6, ai: 1.7, sunAt: [0.5, 0.75, 0.3], shade: '#a3b7c4', key: [.55, .85, .4], fill: .7, fogY: -6 },
  evening: { top: '#4c5f86', low: '#f2ac66', fog: '#d9b697', sea: '#506a7c', sun: '#ffb765', amb: '#a9a3b4', gnd: '#6a5648', si: 2.6, ai: 1.3, sunAt: [0.7, 0.13, -0.7], shade: '#a37f74', key: [.85, .42, -.05], fill: .95, fogY: -5 },
  night: { top: '#0b1424', low: '#2c3d52', fog: '#33424f', sea: '#152936', sun: '#9db4d6', amb: '#54667f', gnd: '#23262c', si: 0.9, ai: 1.1, sunAt: [0.45, 0.5, -0.75], shade: '#1d2936', key: [.6, .7, .1], fill: .35, fogY: -4 },
  holiday: { top: '#3a83cc', low: '#d6e8f2', fog: '#e8eef0', sea: '#2c86a6', sun: '#fff0d2', amb: '#cfe0f0', gnd: '#8d8064', si: 3.3, ai: 1.65, sunAt: [-.86, .62, .5], shade: '#a9bfd0', key: [-.86, .72, .42], fill: .45, fogY: -8.2, deep: .9 } // spring break, whatever the clock says
};
const clockTime = () => { const h = new Date().getHours(); return h >= 5 && h < 9 ? 'morning' : h >= 9 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'evening' : 'night'; };

/* ---------- height fog, added to every material that takes fog ----------
   Thick below uFogY on the left and centre, clear over the beach on the right. */
const U = { fogY: { value: -6 }, time: { value: 0 } };
T.ShaderChunk.fog_pars_vertex = '#ifdef USE_FOG\nvarying float vFogDepth;varying vec3 vFogW;\n#endif';
T.ShaderChunk.fog_vertex = '#ifdef USE_FOG\nvFogDepth=-mvPosition.z;vFogW=(modelMatrix*vec4(transformed,1.0)).xyz;\n#endif';
T.ShaderChunk.fog_pars_fragment = '#ifdef USE_FOG\nuniform vec3 fogColor;uniform float fogDensity;uniform float uFogY;uniform float uFogT;varying float vFogDepth;varying vec3 vFogW;\n#endif';
T.ShaderChunk.fog_fragment = `#ifdef USE_FOG
float fd=1.0-exp(-fogDensity*fogDensity*vFogDepth*vFogDepth);
float side=1.0-smoothstep(6.0,34.0,vFogW.x-0.10*max(0.0,-vFogW.z-40.0));
float wob=.45*sin(vFogW.x*.55+uFogT*.4)+.4*sin(vFogW.z*.7-uFogT*.33+vFogW.x*.3);
float fh=smoothstep(uFogY+2.4,uFogY-1.,vFogW.y+wob)*side;
gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,max(fd,fh));
#endif`;
/* ---------- worn surfaces ----------
   Every lit material gets wear from one small tiling noise picture. wp is the surface point with the grain along x. */
U.noise = { value: null }; U.detail = { value: null }; U.fine = { value: 0 };
const WEAR = { // o is the colour; wG is the slope of the surface, used to catch the light
  wood: `vec3 q=vWp*vec3(.2,1.,1.);vec4 A=w4(q*2.6),B=w4(q*8.+.3);float f=grain(vWp*vec3(.45,2.2,2.2)),e=grain(vWp*vec3(.9,7.,7.)+.37);o*=(.82+.20*A.w+.18*B.w)*(.60+.50*f+.24*e);o*=mix(vec3(1.),vec3(.86,.80,.74),smoothstep(.42,.16,f)*.7);wG=vec3(.2,1.,1.)*(A.xyz*.006+B.xyz*.010);`,
  rock: `vec4 A=w4(vWp*.33),B=w4(vWp*1.1+.2),D=d4(vWp*.42+.1),E=d4(vWp*1.6+.4);float a=A.w,h=D.w,e=E.w;
    o*=.34+.55*a+.30*B.w+.42*h+.30*e;o*=mix(vec3(1.06,1.,.92),vec3(.88,.95,1.05),smoothstep(.35,.65,w3(vWp*.21+.7)));float mo=smoothstep(.50,.62,w3(vWp*.8+.6)+.22*(e-.5)+.12*vWn.y*0.);o=mix(o,vec3(.10,.125,.045)*(.45+1.1*e),mo*.55);float li=smoothstep(.66,.69,w3(vWp*2.3+.1)+.10*(e-.5));o=mix(o,vec3(.50,.49,.38)*(.6+.6*e),li*.55);o*=1.-.55*smoothstep(.26,.10,h);wG=A.xyz*.06+B.xyz*.06+D.xyz*.10+E.xyz*.055;`,
  paint: `vec4 A=w4(vWp*.36+.15),B=w4(vWp*1.5);float c=w3(vWp*6.5);o*=.90+.10*B.w+.08*c;o=mix(o,o*.86+.09,smoothstep(.4,.7,w3(vWp*.3+.4))*.35);vec4 D=d4(vWp*1.3+.2);float st=grain(vWp*vec3(.16,1.3,1.3)+.4),wr=w3(vWp*.52+.8);o*=mix(1.,.62+.62*st,.55*smoothstep(.30,.62,A.w));float ch=smoothstep(.76,.81,wr+.32*(.5-D.w));o=mix(o,o*.74+.05,smoothstep(.72,.76,wr+.32*(.5-D.w))*.5);o=mix(o,mix(vec3(.10,.045,.02),vec3(.24,.10,.035),D.w),ch*.9);o=mix(o,o*vec3(.78,.55,.38),smoothstep(.52,.75,st)*smoothstep(.55,.72,wr)*.5);wG=A.xyz*.014+B.xyz*.004+D.xyz*.03*ch;`,
  metal: `vec4 A=w4(vWp*1.3),B=w4(vWp*4.2+.2);float f=grain(vWp*vec3(.7,5.,5.)+.2);o*=.80+.18*A.w+.10*B.w+.14*f;o=mix(o,o*vec3(.80,.66,.54),smoothstep(.60,.78,A.w)*.28);wG=A.xyz*.003+B.xyz*.003;`,
  plastic: `float a=w3(vWp*2.1),b=w3(vWp*7.+.2);o*=.90+.14*a+.06*b;o+=(.006+o*.07)*smoothstep(.55,.8,a);`,
  glass: `o*=.94+.1*w3(vWp*.7);`,
  cloth: `o*=.86+.16*w3(vWp*4.)+.10*grain(vWp*vec3(6.,6.,6.));`,
  fur: `float f=grain(vWp*vec3(4.,13.,13.)),e=grain(vWp*vec3(9.,31.,31.)+.4);o*=.84+.16*f+.22*e;`,
  clean: `o*=.97+.05*w3(vWp*1.2);`,
  wire: `float a=w3(vWp*5.),b=w3(vWp*16.+.4);o*=.78+.26*a+.18*b;`,
  ground: `vec3 p=vWp,q=vec3(p.x*.8-p.z*.6,p.y,p.x*.6+p.z*.8);vec4 A=w4(q*.11+.3),B=w4(p*.43+.2),D=d4(q*.36+.3),E=d4(vec3(p.x*.5+p.z*.87,p.y,p.z*.5-p.x*.87)*1.15+.6),F=d4(q*3.1+.1);
    float h=D.w,e=E.w,f=F.w;o*=.26+.36*A.w+.26*B.w+.40*h+.32*e+.20*f;o*=mix(vec3(1.05,1.,.93),vec3(.90,.96,1.04),smoothstep(.35,.65,w3(q*.23+.7)));float ck=.60*smoothstep(.27,.09,h)+.25*smoothstep(.24,.10,e);
    float m=smoothstep(.50,.60,w3(q*.31+.55)+.30*(B.w-.5)+.20*(.5-h)+.16*(f-.5));o*=1.-ck*(1.-.75*m);o=mix(o,mix(vec3(.075,.10,.03),vec3(.20,.21,.075),B.w*.6+f*.5)*(.40+1.1*f),m*.82);
    float li=smoothstep(.665,.69,w3(p*1.7+.13)+.12*(f-.5))*(1.-m);o=mix(o,vec3(.52,.51,.42)*(.6+.6*f),li*.55);wG=A.xyz*.05+B.xyz*.05+D.xyz*.085*(1.-.8*m)+E.xyz*.05*(1.-.7*m)+F.xyz*(.014+.02*m);`,
  land: `vec4 A=w4(vWp*.0042),B=w4(vWp*.017+.3),D=d4(vWp*.011+.2),E=d4(vWp*.045+.5);float y=vFogW.y,n=normalize(vWn).y,h=D.w,e=E.w;
    vec3 rk=mix(vec3(.115,.105,.095),vec3(.23,.205,.175),.2+h*.3+e*.6)*(.55+.7*A.w);rk*=.86+.28*smoothstep(.35,.65,texture2D(wD,vec2(y*.035+B.w*.5,.3)).a);vec3 gr=mix(vec3(.075,.095,.035),vec3(.17,.175,.075),B.w*.7+e*.4);
    float g=smoothstep(.72,.90,n+.30*(B.w-.5)+.18*(h-.5))*smoothstep(38.,12.,y+16.*(A.w-.5));o=mix(rk,gr,g);o=mix(o,vec3(.62,.50,.33)*(.75+.35*e),smoothstep(-13.4,-14.8,y+2.*(B.w-.5)));
    float sn=smoothstep(.44,.56,smoothstep(20.,58.,y+22.*(A.w-.5))*.72+(n-.70)*.75+(.5-h)*.55+(B.w-.5)*.35);o=mix(o,vec3(.80,.84,.90)*(.86+.14*e),sn);wG=A.xyz*.10+B.xyz*.10+(D.xyz*.035+E.xyz*.12)*(1.-.65*sn);`
};
const withFog = (m, kind) => {
  m.onBeforeCompile = s => { s.uniforms.uFogY = U.fogY; s.uniforms.uFogT = U.time; if (!kind) return; s.uniforms.wN = U.noise; s.uniforms.wD = U.detail; s.uniforms.uFine = U.fine; const mir = MIRROR[kind]; if (mir) Object.assign(s.uniforms, { envTop: U.envTop, envLow: U.envLow, envGnd: U.envGnd, envK: U.env });
    s.vertexShader = 'attribute vec3 wp;attribute vec3 wn;varying vec3 vWp;varying vec3 vWn;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvWp=wp;vWn=wn;');
    if (mir) s.fragmentShader = 'uniform vec3 envTop,envLow,envGnd;uniform float envK;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `{vec3 v=normalize(vViewPosition),q=(vec4(reflect(-v,normal),0.)*viewMatrix).xyz;vec3 e=q.y>0.?mix(envLow,envTop,sqrt(q.y)):mix(envLow*.7,envGnd,smoothstep(0.,.35,-q.y));${kind === 'glass' ? 'float hill=w3(vec3(q.xz*.55+vWp.y*.03,.3))*.5-.04,cl=w3(vec3(q.x*1.6,q.y*4.+vWp.y*.12,q.z*1.6));e=mix(e*(.82+.6*smoothstep(.45,.75,cl)),envGnd*.42,smoothstep(.03,-.02,q.y-hill));e/=1.+3.*max(e.r-e.b,0.);' : ''}outgoingLight+=e*envK*(${mir[0].toFixed(3)}+${mir[1].toFixed(3)}*pow(1.-clamp(dot(v,normal),0.,1.),5.))*(.35+.65*clamp(dot(reflectedLight.indirectDiffuse+reflectedLight.directDiffuse,vec3(1.))/max(dot(diffuseColor.rgb,vec3(1.)),.01),0.,1.));}\n#include <opaque_fragment>`);
    s.fragmentShader = 'uniform sampler2D wN,wD;uniform float uFine;varying vec3 vWp;varying vec3 vWn;vec3 wG;vec4 d3(vec3 p){vec3 b=vWn*vWn;b*=b;b/=b.x+b.y+b.z+1e-4;vec3 X=texture2D(wD,p.yz).rgb,Y=texture2D(wD,p.zx).rgb,Z=texture2D(wD,p.xy).rgb;vec3 d=vec3(b.y*(Y.b-.5)+b.z*(Z.g-.5),b.x*(X.g-.5)+b.z*(Z.b-.5),b.x*(X.b-.5)+b.y*(Y.g-.5));return vec4(d*16.,b.x*X.r+b.y*Y.r+b.z*Z.r);}vec4 d4(vec3 p){vec4 a=d3(p);if(uFine>0.){vec4 b=d3(p*3.9+.23);a.xyz+=b.xyz*.55*uFine;a.w+=(b.w-.5)*.42*uFine;}return a;}float grain(vec3 p){vec3 b=vWn*vWn;b*=b;b/=b.x+b.y+b.z+1e-4;return b.x*texture2D(wD,p.yz).a+b.y*texture2D(wD,p.xz).a+b.z*texture2D(wD,p.xy).a;}vec4 w4(vec3 p){vec3 b=vWn*vWn;b*=b;b/=b.x+b.y+b.z+1e-4;vec3 X=texture2D(wN,p.yz).rgb,Y=texture2D(wN,p.zx).rgb,Z=texture2D(wN,p.xy).rgb;vec3 d=vec3(b.y*(Y.b-.5)+b.z*(Z.g-.5),b.x*(X.g-.5)+b.z*(Z.b-.5),b.x*(X.b-.5)+b.y*(Y.g-.5));return vec4(d*42.,b.x*X.r+b.y*Y.r+b.z*Z.r);}float w3(vec3 p){vec3 b=vWn*vWn;b*=b;b/=b.x+b.y+b.z+1e-4;return b.x*texture2D(wN,p.yz).r+b.y*texture2D(wN,p.zx).r+b.z*texture2D(wN,p.xy).r;}\n' + s.fragmentShader
      .replace('#include <color_fragment>', `#include <color_fragment>\n{vec3 o=diffuseColor.rgb;${WEAR[kind]}diffuseColor.rgb=max(o,0.);}`)
      .replace('#include <normal_fragment_maps>', '{vec3 P=-vViewPosition,px=dFdx(P),py=dFdy(P),r1=cross(py,normal),r2=cross(normal,px);float d=dot(px,r1)*faceDirection;vec3 g=sign(d)*(dot(wG,dFdx(vWp))*r1+dot(wG,dFdy(vWp))*r2);normal=normalize(abs(d)*normal-g);}'); };
  m.customProgramCacheKey = () => 'wear-' + (kind || 'none'); return m; };
// how each surface catches the light: [strength, tightness]. Anything not listed stays matt
U.envTop = { value: new T.Color() }; U.envLow = { value: new T.Color() }; U.envGnd = { value: new T.Color() }; U.env = { value: 1 };
// how much of the surroundings each surface mirrors: [face on, at a glancing angle]
const MIRROR = { metal: [.17, .55], plastic: [.022, .34], clean: [.02, .26], paint: [.045, .42], wire: [.02, .24], wood: [.006, .13], glass: [.27, .6] };
const SHINE = { glass: ['#c9d4da', 90], metal: ['#7d858c', 38], plastic: ['#43474d', 34], clean: ['#35332f', 26], paint: ['#1b1914', 30], wire: ['#5a5a58', 30], wood: ['#1d1813', 16] };
const lam = (color, { kind = 'plastic', ...o } = {}) => { const h = SHINE[kind]; return withFog(h ? new T.MeshPhongMaterial({ color, specular: h[0], shininess: h[1], ...o }) : new T.MeshLambertMaterial({ color, ...o }), kind); };
// gives each mesh its wear coordinates: longest side is the grain, and no two pieces match
function wearCoords(root) { root.traverse(m => { const g = m.geometry; if (!m.isMesh || !g.attributes.normal || g.attributes.wp) return; const P = g.attributes.position, N = g.attributes.normal, n = P.count, a = new Float32Array(n * 3), b = new Float32Array(n * 3); g.computeBoundingBox(); const z = g.boundingBox.getSize(new T.Vector3()).multiply(m.scale).toArray(), sc = m.scale.toArray(), L = m.userData.axis ?? z.indexOf(Math.max(...z)), x = m === W.landMesh ? 0 : 1, of = [rnd() * 7 * x, rnd() * 7 * x, rnd() * 7 * x];
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) { const j = (L + k) % 3; a[i * 3 + k] = P.array[i * 3 + j] * sc[j] + of[k]; b[i * 3 + k] = N.array[i * 3 + j]; } g.setAttribute('wp', new T.Float32BufferAttribute(a, 3)); g.setAttribute('wn', new T.Float32BufferAttribute(b, 3)); }); }
const flat = (color, o = {}) => withFog(new T.MeshBasicMaterial({ color, ...o }));

/* ---------- small helpers ---------- */
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const ease = t => { t = clamp(t); return t * t * (3 - 2 * t); };
const canvasTex = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; };
const box = (w, h, d, mat, x = 0, y = 0, z = 0, parent) => { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); parent && parent.add(m); return m; };
const cyl = (r1, r2, h, mat, x = 0, y = 0, z = 0, parent, n = 14) => { const m = new T.Mesh(new T.CylinderGeometry(r1, r2, h, n), mat); m.position.set(x, y, z); parent && parent.add(m); return m; };
const bundle = (pts, R, turns, rad, mats, parent, n = 120) => { const c = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'centripetal'), f = c.computeFrenetFrames(n, false); mats.forEach((m, j) => { const q = []; for (let i = 0; i <= n; i++) { const t = i / n, a = t * turns * 6.283 + j * 6.283 / mats.length + .5 * Math.sin(t * 23 + j * 2), k = R(t) * (1 + .22 * Math.sin(t * 31 + j * 1.7)); q.push(c.getPointAt(t).addScaledVector(f.normals[i], Math.cos(a) * k).addScaledVector(f.binormals[i], Math.sin(a) * k)); } parent.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(q), n * 2, rad, 6), m)); }); return c; };
const wire = (pts, r, mat, parent, n = 24) => { const m = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p))), n, r, 5), mat); parent && parent.add(m); return m; };
const between = (a, b, r, mat, parent) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = cyl(r, r, A.distanceTo(B), mat, 0, 0, 0, parent, r > .05 ? 18 : 10); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return m; };
// blends the shading across gentle edges, and keeps real corners crisp
function smooth(g, limit = .72) { const P = g.attributes.position, N = g.attributes.normal, at = {}, key = i => [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 2e3)).join(); for (let i = 0; i < P.count; i++) (at[key(i)] ??= []).push(i); const out = new Float32Array(P.count * 3), a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(); for (const l of Object.values(at)) for (const i of l) { a.fromBufferAttribute(N, i); c.set(0, 0, 0); for (const j of l) { b.fromBufferAttribute(N, j); if (a.dot(b) > limit) c.add(b); } c.normalize().toArray(out, i * 3); } g.setAttribute('normal', new T.Float32BufferAttribute(out, 3)); return g; }
// a turned shape, from [radius, height] points
const turned = (pts, mat, x = 0, y = 0, z = 0, parent, n = 40) => { const loop = [...pts, [0, pts.at(-1)[1]], [0, pts[0][1]]]; if (loop.reduce((s, [a, b], i) => { const [c, d] = loop[(i + 1) % loop.length]; return s + a * d - c * b; }, 0) < 0) pts = [...pts].reverse(); const g = smooth(new T.LatheGeometry(pts.map(([a, b]) => new T.Vector2(Math.max(a, 1e-4), b)), n), .8), m = new T.Mesh(g, mat); m.position.set(x, y, z); parent && parent.add(m); return m; };
// a squared timber from a to b
const timber = (a, b, w, mat, parent, e = .012) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = soft(w, A.distanceTo(B), w, e, mat, 0, 0, 0, parent); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); return m; };
// a box with softened edges
const soft = (w, h, d, e, mat, x = 0, y = 0, z = 0, parent, hole) => { const o = new T.Shape(), a = w / 2 - e, b = h / 2 - e; o.moveTo(-a, -b); o.lineTo(a, -b); o.lineTo(a, b); o.lineTo(-a, b); o.closePath(); if (e >= .02) { o.curves.length = 0; o.moveTo(-a + e, -b); o.lineTo(a - e, -b); o.quadraticCurveTo(a, -b, a, -b + e); o.lineTo(a, b - e); o.quadraticCurveTo(a, b, a - e, b); o.lineTo(-a + e, b); o.quadraticCurveTo(-a, b, -a, b - e); o.lineTo(-a, -b + e); o.quadraticCurveTo(-a, -b, -a + e, -b); } if (hole) { const [l, k, q, t] = hole, i = new T.Path(); i.moveTo(l - e, k - e); i.lineTo(l - e, t + e); i.lineTo(q + e, t + e); i.lineTo(q + e, k - e); i.closePath(); o.holes.push(i); } const g = new T.ExtrudeGeometry(o, { depth: d - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: e >= .02 ? 4 : 2, curveSegments: 5 }); if (e >= .02) smooth(g); g.translate(0, 0, e - d / 2); const m = new T.Mesh(g, mat); m.position.set(x, y, z); parent && parent.add(m); return m; };
// joins the still pieces of a group that share a material, so detail costs little to draw. Call after wearCoords.
function fuse(root, hit) { root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(); root.traverse(m => { if (m.isMesh && !Array.isArray(m.material) && (hit || !m.userData.hit) && !m.userData.moves && m.geometry.attributes.wp) by.set(m.material, [...(by.get(m.material) || []), m]); });
  for (const [mat, list] of by) { if (list.length < 2) continue; const out = {}, sizes = { position: 3, normal: 3, uv: 2, wp: 3, wn: 3 }; for (const k in sizes) out[k] = []; for (const m of list) { const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); g.applyMatrix4(inv.clone().multiply(m.matrixWorld)); for (const k in sizes) for (const v of g.attributes[k].array) out[k].push(v); m.removeFromParent(); }
    const g = new T.BufferGeometry(); for (const k in sizes) g.setAttribute(k, new T.Float32BufferAttribute(out[k], sizes[k])); const m = new T.Mesh(g, mat); if (hit) m.userData.hit = hit; root.add(m); } }
const rock = (sx, sy, sz, mat, x, y, z, parent, detail = 2) => {
  const g = new T.IcosahedronGeometry(1, detail), p = g.attributes.position, seen = {};
  for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(3)).join(); const f = seen[k] ??= .8 + rnd() * .36; p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); }
  g.computeVertexNormals(); const m = new T.Mesh(g, mat); m.scale.set(sx, sy, sz); m.position.set(x, y, z); parent.add(m); return m;
};
const glowTex = canvasTex(64, 64, (c, w) => { const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(0, 0, w, w); });
const glow = (color, size, x, y, z, parent, opacity = .8) => { const s = new T.Sprite(new T.SpriteMaterial({ map: glowTex, color, fog: false, transparent: true, opacity, depthWrite: false, blending: T.AdditiveBlending })); s.scale.setScalar(size); s.position.set(x, y, z); parent.add(s); return s; };

/* ---------- sound, all synthesised ---------- */
const snd = {
  on: true, ctx: null, vol: .2,
  start() {
    if (this.ctx) return; const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
    const c = this.ctx = new A(), lim = c.createDynamicsCompressor(); this.out = c.createGain(); this.out.gain.value = this.on ? this.vol : 0; this.meter = c.createAnalyser(); this.out.connect(lim); lim.connect(this.meter); this.meter.connect(c.destination); c.onstatechange = setSound;
    const n = c.createBuffer(1, c.sampleRate * 4, c.sampleRate), d = n.getChannelData(0); let l = 0; for (let i = 0; i < d.length; i++) { l = .96 * l + .28 * (Math.random() * 2 - 1); d[i] = clamp(l, -1, 1); } this.noise = n;
    this.world = c.createGain(); this.world.connect(this.out);
    this.bed('lowpass', 1100, .084, .067, .09); this.bed('lowpass', 700, .062, .045, .143);
    const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; this.motor = c.createGain(); this.motor.gain.value = 0; f.connect(this.motor); this.motor.connect(this.out);
    for (const [t, q, v] of [['triangle', 118, .6], ['triangle', 236.7, .4], ['sine', 354, .25]]) { const o = c.createOscillator(), g = c.createGain(); o.type = t; o.frequency.value = q; g.gain.value = v; o.connect(g); g.connect(f); o.start(); }
    this.pad = c.createGain(); this.pad.gain.value = 0; this.pad.connect(this.out); for (const q of [220, 329.6, 441, 554.4]) { const p = c.createOscillator(); p.frequency.value = q; p.connect(this.pad); p.start(); }
  },
  bed(type, freq, gain, depth, rate) { const c = this.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = this.noise; s.loop = true; f.type = type; f.frequency.value = freq; g.gain.value = gain; l.frequency.value = rate; lg.gain.value = depth; l.connect(lg); lg.connect(g.gain); s.connect(f); f.connect(g); g.connect(this.world); s.start(0, Math.random() * 3); l.start(); },
  to(node, v, t) { if (this.ctx) this[node].gain.setTargetAtTime(v, this.ctx.currentTime, t); },
  thump(freq = 90, len = .16, vol = .5) { if (!this.ctx) return; const c = this.ctx, t = c.currentTime; for (const [m, v] of [[1, 1], [2.6, .6], [4.3, .3]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(freq * m, t); o.frequency.exponentialRampToValueAtTime(freq * m * .6, t + len); g.gain.setValueAtTime(vol * v, t); g.gain.exponentialRampToValueAtTime(.001, t + len / Math.sqrt(m)); o.connect(g); g.connect(this.out); o.start(); o.stop(t + len); } const s = c.createBufferSource(), f = c.createBiquadFilter(), h = c.createGain(); s.buffer = this.noise; f.type = 'bandpass'; f.frequency.value = 1600; h.gain.setValueAtTime(vol * 2.2, t); h.gain.exponentialRampToValueAtTime(.001, t + .07); s.connect(f); f.connect(h); h.connect(this.out); s.start(t, 0, .09); },
  twang() { if (!this.ctx) return; const c = this.ctx, t = c.currentTime; for (const [m, v] of [[1, .3], [2.01, .16]]) { const o = c.createOscillator(), g = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(130 * m, t); o.frequency.exponentialRampToValueAtTime(260 * m, t + .32); g.gain.setValueAtTime(.001, t); g.gain.linearRampToValueAtTime(v, t + .06); g.gain.exponentialRampToValueAtTime(.001, t + 1.6); o.connect(g); g.connect(this.out); o.start(); o.stop(t + 1.7); } },
  mute(m) { this.on = !m; if (this.ctx) this.out.gain.setTargetAtTime(m ? 0 : this.vol, this.ctx.currentTime, .05); },
  level() { if (!this.meter) return 0; const b = new Float32Array(this.meter.fftSize); this.meter.getFloatTimeDomainData(b); return Math.sqrt(b.reduce((a, v) => a + v * v, 0) / b.length); }
};
// browsers can hold sound back until a click; any later click or key tries again
for (const e of ['pointerup', 'keydown']) addEventListener(e, () => { if (snd.ctx && snd.ctx.state !== 'running' && !$('world').hidden) snd.ctx.resume(); }, true);

/* ---------- the scene ---------- */
const ray = new T.Raycaster();
let R, S, C, W = {}, motion = !matchMedia('(prefers-reduced-motion:reduce)').matches, tod = clockTime();

// one finely drawn tile for stone and timber. red: cracked, layered rock; green and blue: its slope; alpha: grain lines along x
function detailTile() {
  const N = 512, lat = new Float32Array(4096), H = new Float32Array(N * N), px = new Uint8Array(N * N * 4); let k = 91; for (let i = 0; i < 4096; i++) lat[i] = (k = k * 16807 % 2147483647) / 2147483647;
  const n = (x, y, fx, fy, o) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, w = y - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const a = i % fx, b = (i + 1) % fx, c = (j % fy) * 67 + o, d = ((j + 1) % fy) * 67 + o; return (lat[(a + c) & 4095] * (1 - u) + lat[(b + c) & 4095] * u) * (1 - w) + (lat[(a + d) & 4095] * (1 - u) + lat[(b + d) & 4095] * u) * w; };
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, i = y * N + x; let h = 0, a = .5, s = 0; for (let o = 0, f = 5; o < 5; o++, f *= 2, a *= .55) { const r = 1 - Math.abs(2 * n(u * f, v * f, f, f, o * 311) - 1); h += a * r * r; s += a; } h /= s;
    const wx = u * 7 + 1.1 * n(u * 5, v * 5, 5, 5, 1700) + .3 * n(u * 24, v * 24, 24, 24, 3000), wy = v * 7 + 1.1 * n(u * 5, v * 5, 5, 5, 2100) + .3 * n(u * 24, v * 24, 24, 24, 3300), ci = Math.floor(wx), cj = Math.floor(wy); let d1 = 9, d2 = 9, id = 0; for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) { const A = (ci + p + 7) % 7, B = (cj + q + 7) % 7, z = A * 13 + B * 131, e = (ci + p + lat[z + 9] - wx) ** 2 + (cj + q + lat[z + 777] - wy) ** 2; if (e < d1) { d2 = d1; d1 = e; id = z; } else if (e < d2) d2 = e; }
    const c = Math.min(1, (Math.sqrt(d2) - Math.sqrt(d1)) * (6 + 16 * n(u * 5, v * 5, 5, 5, 2500))), crack = lat[id + 1500] > .5 ? c : .8 + .2 * c; H[i] = Math.max(0, Math.min(1, (.18 + h * .78 + (lat[id + 300] - .5) * .16) * (.25 + .75 * crack)));
    const w = v + .012 * n(u * 3, v * 8, 3, 8, 900) + .004 * n(u * 9, v * 30, 9, 30, 1200), g = .5 * n(u * 2, (w % 1) * 46, 2, 46, 400) + .32 * n(u * 3, (w % 1) * 118, 3, 118, 700) + .18 * n(u * 9, (w % 1) * 240, 9, 240, 60); px[i * 4 + 3] = Math.max(0, Math.min(1, (g - .22) * 1.8)) * 255; }
  const at = (x, y) => H[(y & 511) * N + (x & 511)]; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; px[i] = at(x, y) * 255; px[i + 1] = Math.max(0, Math.min(255, 127.5 + (at(x + 1, y) - at(x - 1, y)) * 510)); px[i + 2] = Math.max(0, Math.min(255, 127.5 + (at(x, y + 1) - at(x, y - 1)) * 510)); }
  const t = new T.DataTexture(px, N, N, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

// ridges and gullies for the far hills
const HL = Float32Array.from({ length: 1024 }, (_, i) => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5453; return v - Math.floor(v); });
const hn = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let u = x - i, w = y - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const L = (a, b) => HL[(a * 57 + b * 131) & 1023]; return (L(i, j) * (1 - u) + L(i + 1, j) * u) * (1 - w) + (L(i, j + 1) * (1 - u) + L(i + 1, j + 1) * u) * w; };
const crag = (x, z) => { let s = 0, a = 1, f = .013, k = 1; for (let o = 0; o < 5; o++, a *= .5, f *= 2.07) { const r = 1 - Math.abs(2 * hn(x * f + o * 17.3, z * f - o * 9.1) - 1), v = r * r * k; s += v * a; k = Math.min(1, v * 1.6 + .15); } return s; };
function island(x, z) { // height of the land above the sea at -16
  const coast = 34 + .10 * Math.max(0, -z - 40) * 1.6 + 7 * Math.sin(z * .022) + 3 * Math.sin(z * .06);
  const inl = coast - x; if (inl < -14) return -21;
  const n = (a, b, f) => Math.sin(a * f + 1.3 * Math.sin(b * f * .8)) * Math.cos(b * f * 1.1 + a * f * .3);
  let h = -16.4 + Math.min(inl, 16) * .11;
  const hill = ease((inl - 16) / 110), far = ease((-z - 70) / 160);
  h += hill * (4.4 + 4.4 * n(x, z, .045)) + hill * far * (34 + 34 * Math.abs(n(x + 40, z, .017)) + 8 * n(x, z, .05) + 34 * (crag(x, z) - .62)) + hill * 3.4 * (crag(x * 2, z * 2) - .6);
  return h;
}

function build() {
  R = new T.WebGLRenderer({ antialias: true, powerPreference: ['low', 'medium'].includes(gfx) ? 'low-power' : 'high-performance' }); $('stage').prepend(R.domElement); R.domElement.setAttribute('aria-hidden', 'true');
  R.shadowMap.enabled = true; R.shadowMap.type = T.PCFShadowMap; R.shadowMap.autoUpdate = false; S = new T.Scene(); S.fog = new T.FogExp2('#fff', .0034); C = new T.PerspectiveCamera(68, 1, .1, 1400);
  W.sun = new T.DirectionalLight('#fff', 2); W.hemi = new T.HemisphereLight('#fff', '#555', 1.4); W.fill = new T.DirectionalLight('#fff', .6); W.fill.position.set(-8, 14, 30); S.add(W.sun, W.sun.target, W.fill, W.hemi); W.sun.target.position.set(...(holiday ? [-7, -1, -5.5] : [-5, -1, -6.5])); { const k = W.sun.shadow, c = k.camera; W.sun.castShadow = true; k.mapSize.set(2048, 2048); c.right = c.top = holiday ? 12.5 : 11; c.left = c.bottom = -c.top; c.near = 5; c.far = 80; k.bias = -.0006; k.normalBias = .03; k.radius = 2.5; }
  const M = { rock: lam('#968b7d', { flatShading: true, kind: 'rock' }), dark: lam('#3b3a3a', { kind: 'metal' }), wood: lam('#7c5a3a', { kind: 'wood' }), pale: lam('#a88a62', { kind: 'wood' }), metal: lam('#8d949a', { kind: 'metal' }), rust: lam('#8a4630', { kind: 'clean' }), black: lam('#232529'), cream: lam('#e4dcc6', { kind: 'clean' }), yellow: lam('#dba520', { kind: 'paint' }), copper: lam('#b9753f', { kind: 'clean' }) };
  W.M = M;

  // sky
  W.sky = new T.Mesh(new T.SphereGeometry(1200, 24, 16), new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { a: { value: new T.Color() }, b: { value: new T.Color() }, s: { value: new T.Color() }, d: { value: new T.Vector3() }, n: { value: 0 }, w: U.noise, t: U.time },
    vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 v;uniform vec3 a,b,s,d;uniform float n,t;uniform sampler2D w;float h(vec3 p){return fract(sin(dot(p,vec3(12.9,78.2,37.7)))*43758.5);}
    void main(){vec3 q=normalize(v);float y=clamp(q.y,0.,1.);vec3 c=mix(b,a,pow(y,.55));float k=max(dot(q,normalize(d)),0.);
    vec3 e1=(viewMatrix*vec4(q,0.)).xyz,e2=(viewMatrix*vec4(normalize(d),0.)).xyz;float sd=e1.z<0.&&e2.z<0.?length(e1.xy/e1.z-e2.xy/e2.z):9.; // measured on the picture plane, so the disc stays round at the edge of the view
    vec2 u=q.xz/(max(q.y,0.)+.16);float w1=texture2D(w,u*vec2(.050,.085)+vec2(t*.00035,0.)).r,w2=texture2D(w,u.yx*vec2(.21,.12)+w1*.12+vec2(0.,t*.0006)).r,cl=smoothstep(.50,.86,w1*.68+w2*.42)*smoothstep(.02,.16,q.y)*(1.-.45*smoothstep(.45,1.,q.y)); // thin high cloud, lit toward the sun
    c=mix(c,mix(b,vec3(1.),.30-.26*n)+s*pow(k,5.)*.22,cl*(.62-.36*n));
    c+=s*(pow(k,24.)*.26+pow(k,220.)*.22);float mr=texture2D(w,(e1.xy/e1.z-e2.xy/e2.z)*3.1+.37).r*.7+texture2D(w,(e1.xy/e1.z-e2.xy/e2.z)*9.+.1).r*.3;c=mix(c,min(s+vec3(.25,.33,.20),1.)*mix(1.,.58+.50*smoothstep(.36,.80,mr),n),smoothstep(.058,.054,sd)*.96);if(n>0.){float bd=dot(q,normalize(vec3(.62,.38,.69))),m1=texture2D(w,q.xz*.55+q.y*.3).r,m2=texture2D(w,q.zy*1.7+m1*.2).r;c+=(1.-cl)*n*exp(-bd*bd*26.)*smoothstep(.05,.35,q.y)*(vec3(.055,.065,.095)*(.4+1.2*m2)+vec3(.035,.028,.03)*smoothstep(.5,.8,m1))*(1.-.75*smoothstep(.42,.60,m1*.55+m2*.45)*exp(-bd*bd*120.));}
    for(int J=0;J<2;J++){float sc=J==0?150.:310.;vec3 g=floor(q*sc),e=(g+.5)/sc;float r=h(g);c+=n*(1.-cl)*step(J==0?.991:.987,r)*step(abs(length(e)-1.),.33/sc)*smoothstep(.32/sc,.12/sc,distance(q,normalize(e)))*smoothstep(.05,.3,q.y)*(J==0?.35+70.*(r-.991):.22)*mix(vec3(1.,.90,.78),vec3(.80,.90,1.),fract(r*7919.));}gl_FragColor=vec4(c,1.);
    #include <colorspace_fragment>
    }` })); S.add(W.sky);

  // ocean: one flat plane, moving ripples, a painted sun path and a foam line, no reflections
  W.sea = new T.Mesh(new T.PlaneGeometry(3200, 3200), new T.ShaderMaterial({ uniforms: { fine: U.fine, t: U.time, n: U.noise, c: { value: new T.Color() }, l: { value: new T.Color() }, s: { value: new T.Color() }, d: { value: new T.Vector3() } },
    vertexShader: 'varying vec3 w;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}',
    fragmentShader: `varying vec3 w;uniform float t,fine;uniform vec3 c,l,s,d;uniform sampler2D n;
    void main(){float r=length(w.xz);vec2 p=w.xz,o=vec2(p.x*.8-p.y*.6,p.x*.6+p.y*.8);
    vec3 A=texture2D(n,o*.0045+vec2(t*.0016,-t*.001)).rgb,B=texture2D(n,p*vec2(.013,.021)+vec2(-t*.004,t*.003)).rgb,D=texture2D(n,o*vec2(.043,.062)+vec2(t*.010,t*.006)).rgb,E=texture2D(n,p*.15+vec2(-t*.022,t*.015)).rgb;
    float near=exp(-r*.006),h=(A.r-.5)*.5+(B.r-.5)*.6+(D.r-.5)*.45*near;vec2 g=(A.gb-.5)*.5+(B.gb-.5)*.9+(D.gb-.5)*1.1*near+(E.gb-.5)*.8*near*near; // four sizes of moving wave
    if(fine>0.){vec3 Q=texture2D(n,o*.41+vec2(t*.05,-t*.037)).rgb,R=texture2D(n,p*.97+vec2(-t*.08,-t*.06)).rgb;g+=fine*near*((Q.gb-.5)*.8+(R.gb-.5)*.55*near);h+=fine*near*((Q.r-.5)*.3+(R.r-.5)*.16);}
    vec3 V=normalize(cameraPosition-w),N=normalize(vec3(-g.x*.55,1.,-g.y*.55)),L=normalize(d);float F=pow(1.-max(dot(N,V),0.),4.);
    vec3 k=mix(c*.86,l,clamp(.62-.6*exp(-r*.0035)+F*.34,0.,1.));k*=1.+h*.42;k+=c*max(h,0.)*.25;
    vec2 q=normalize(p),e=normalize(d.xz);float path=pow(max(dot(q,e),0.),26.)*step(d.z,0.);k+=s*path*(.16+.5*smoothstep(.02,.34,h+g.y*.35)*(.35+.65*near)+.18*F);
    if(fine>0.){vec3 H=normalize(L+V),M=normalize(vec3(-g.x*.9,1.,-g.y*.9));float sp=pow(max(dot(M,H),0.),240.);k+=s*sp*fine*(.5+1.6*near);} // glints
    float z=w.z,co=34.+.16*max(0.,-z-40.)+7.*sin(z*.022)+3.*sin(z*.06);float x=w.x-co;float m=sin(t*.35+z*.03)*1.6,lace=smoothstep(.30,.62,D.r*.6+E.r*.4);
    k=mix(k,k*1.15+vec3(.02,.09,.08)*length(l),smoothstep(22.,2.,abs(x))*.6); // paler over the shallows
    k=mix(k,vec3(.93,.94,.92)*(.35+.65*length(l)),(smoothstep(3.8,1.2,abs(x+1.-m))*(.35+.4*lace)+smoothstep(2.2,.4,abs(x-7.-m*1.5+sin(z*.2)))*.5*lace+smoothstep(1.6,.3,abs(x-13.-m+2.*sin(z*.11+1.)))*.3*lace));
    gl_FragColor=vec4(k,1.);
    #include <colorspace_fragment>
    }` })); W.sea.rotation.x = -Math.PI / 2; W.sea.position.set(0, -16, 0); S.add(W.sea);

  // land
  { const g = new T.PlaneGeometry(520, 520, 190, 180); g.rotateX(-Math.PI / 2); g.translate(-170, 0, -248); const p = g.attributes.position; 
    for (let i = 0; i < p.count; i++) { const X = p.getX(i), k = clamp((X + 425) / 150), h = -24 + (island(X, p.getZ(i)) + 24) * k * k * (3 - 2 * k); p.setY(i, h); }
    for (let i = 131 * 121; i--;) rnd(); /* keeps everything after this in the places already checked */ g.computeVertexNormals(); S.add(W.landMesh = new T.Mesh(g, lam('#fff', { kind: 'land' }))); }

  // fog sea: one billowing sheet with painted-in light, one thin torn sheet above it, and a few drifting puffs
  const N = 256, val = []; { const lat = {}, L = (x, y, o) => lat[[x, y, o]] ??= rnd(), sm = f => f * f * (3 - 2 * f); // noise that tiles
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let v = 0, a = .5, f = 4; for (let o = 0; o < 5; o++, a *= .5, f *= 2) { const X = x / N * f, Y = y / N * f, i = Math.floor(X), j = Math.floor(Y), u = sm(X - i), w = sm(Y - j), i1 = (i + 1) % f, j1 = (j + 1) % f; v += a * ((L(i, j, o) * (1 - u) + L(i1, j, o) * u) * (1 - w) + (L(i, j1, o) * (1 - u) + L(i1, j1, o) * u) * w); } val.push(v); } }
  const px = new Uint8Array(N * N * 4), nv = val.map(v => clamp((v - .18) / .62)), nz = (x, y) => nv[((y + N) % N) * N + (x + N) % N]; // red: height, green and blue: its slope
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) px.set([nz(x, y) * 255, clamp(.5 + (nz(x + 1, y) - nz(x - 1, y)) * 3) * 255, clamp(.5 + (nz(x, y + 1) - nz(x, y - 1)) * 3) * 255, 255], (y * N + x) * 4);
  const noise = new T.DataTexture(px, N, N, T.RGBAFormat); noise.wrapS = noise.wrapT = T.RepeatWrapping; noise.magFilter = T.LinearFilter; noise.minFilter = T.LinearMipmapLinearFilter; noise.generateMipmaps = true; noise.anisotropy = 4; noise.needsUpdate = true; U.noise.value = noise; U.detail.value = detailTile();
  U.sunCol = { value: new T.Color() }; U.sunDir = { value: new T.Vector3() }; U.mistCol = { value: new T.Color() }; U.shade = { value: new T.Color() };
  // real billows: a sheet whose points crowd toward the ledge, pushed up into heaps by the noise
  const mist = (thin, order) => { const g = new T.PlaneGeometry(2, 2, 170, 170); { const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setXYZ(i, 225 * x * (.10 + .90 * Math.abs(x) ** 1.4), 0, 225 * y * (.10 + .90 * Math.abs(y) ** 1.4)); } }
    const lib = `uniform sampler2D n;uniform float t,thin,fine;
#ifdef VX
#define G(q) textureLod(n,q,3.).r
#else
#define G(q) texture2D(n,q).r
#endif
float B(vec2 p){p+=max(thin-1.,0.)*vec2(310.,170.);float a=G(p*.0062+vec2(-t*.0042,t*.001)),b=G(p*.019+vec2(-t*.0075,-t*.006));b=1.-abs(2.*b-1.);return a*.62+b*.38;}`;
    const m = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: !thin, side: T.DoubleSide, uniforms: { t: U.time, n: { value: noise }, c: U.mistCol, k: U.shade, s: U.sunCol, d: U.sunDir, thin: { value: thin }, fine: U.fine },
    vertexShader: '#define VX\n' + lib + `varying vec3 w;varying float vh;void main(){vec4 p=modelMatrix*vec4(position,1.);float r=length(p.xz);float h=B(p.xz);vh=h;p.y+=((h>.55?h-.55:(h-.55)*.35)*mix(1.6,9.,smoothstep(6.,70.,r))+2.2*smoothstep(30.,110.,r))*(1.-smoothstep(95.,165.,r));w=p.xyz;gl_Position=projectionMatrix*viewMatrix*p;}`,
    fragmentShader: lib + `varying vec3 w;varying float vh;uniform vec3 c,k,s,d;
    void main(){float r=length(w.xz-cameraPosition.xz);float soft=1.-smoothstep(40.,150.,r);vec2 p=w.xz,e=normalize(d.xz);
    float f=texture2D(n,p*.06+vec2(-t*.03,t*.008)).r*.6+texture2D(n,p*.17+vec2(-t*.07,-t*.03)).r*.4;if(fine>0.)f+=fine*soft*((texture2D(n,p*.41+f*.11+vec2(-t*.05,t*.04)).r-.5)*.5+(texture2D(n,p*1.05+f*.2+vec2(t*.05,-t*.07)).r-.5)*.26);float h=B(p);float l=clamp((h-B(p+e*5.))*2.6+.55+(f-.5)*(.45+.35*fine)*soft,0.,1.);
    float side=1.-smoothstep(-6.,36.,w.x-.10*max(0.,-w.z-40.)+(h-.5)*46.+(f-.5)*26.);
    vec3 o=mix(k,c,smoothstep(.15,.85,l*.55+smoothstep(.35,.72,h)*.5));o+=s*pow(max(dot(normalize(w-cameraPosition),normalize(d)),0.),5.)*.22;o=mix(o,c,smoothstep(60.,190.,r)*.7);
    float a=thin>.5?smoothstep(.52,.80,h*.6+f*.45)*.42*(1.-smoothstep(45.,110.,r))*smoothstep(3.,9.,r):1.;
    a*=side*(1.-smoothstep(130.,215.,r));if(a<.01)discard;gl_FragColor=vec4(o,a);
    #include <colorspace_fragment>
    }` })); m.frustumCulled = false; m.renderOrder = order; S.add(m); return m; };
  W.mist = mist(0, 2); W.mist2 = mist(1, 4); W.veils = [mist(1.27, 5), mist(1.61, 5)]; W.veils.forEach(o => { o.visible = false; }); // the two extra veils belong to the higher graphics levels
  const puffTex = canvasTex(128, 128, (c, w) => { const im = c.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const d = Math.hypot(x - 64, (y - 64) * 1.15) / 64, a = clamp(1 - d) * clamp((val[(y * 2 % N) * N + (x * 2 % N)] - .28) * 2.6); im.data.set([255, 255, 255, 255 * a * a * (3 - 2 * a)], (y * w + x) * 4); } c.putImageData(im, 0, 0); });
  W.puffs = [[-6, -8.5, 6], [-9.5, -9, 7], [-13, -10.5, 8], [-4.2, -11, 6], [-8, -14.5, 8], [-1, -13, 7], [-15, -15, 9], [-3, -19, 10], [-10.2, -10.2, 4.6, .9], [-12.6, -10.8, 5, 1.5], [-9.2, -13.4, 4.2, .6], [-2.3, -7.1, 3, 1], [-6.2, -11.9, 3.6, 1.2], [-1.6, -4.6, 2.6, -.2], [-4.6, -5.4, 3.4, .1]].map(([x, z, k, h = 0], i) => { const o = new T.Sprite(new T.SpriteMaterial({ map: puffTex, transparent: true, opacity: .5, depthWrite: false, fog: false, rotation: i * 1.3 })); o.scale.set(k, k * .5, 1); o.renderOrder = 3; o.userData = { x, z, i, h }; S.add(o); return o; });

  // specks drifting in the light, for the higher graphics levels
  { const g = new T.InstancedBufferGeometry(), q = new T.PlaneGeometry(1, 1), a = new Float32Array(420 * 4); g.index = q.index; g.setAttribute('position', q.attributes.position); { const keep = seed; seed = 5150; for (let i = 0; i < a.length; i++) a[i] = rnd(); seed = keep; } g.setAttribute('q', new T.InstancedBufferAttribute(a, 4)); g.instanceCount = 0;
    W.motes = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: T.AdditiveBlending, uniforms: { t: U.time, s: U.sunCol, d: U.sunDir }, vertexShader: 'attribute vec4 q;uniform float t;uniform vec3 d;varying vec2 u;varying float a;void main(){u=position.xy*2.;vec3 p=fract(q.xyz+t*vec3(.011,.0035,.006)*(.5+q.w)+.012*sin(t*.5*(q.w+.3)+q.zxy*30.));a=smoothstep(0.,.12,p.x)*smoothstep(1.,.88,p.x)*smoothstep(0.,.12,p.y)*smoothstep(1.,.8,p.y);p=vec3(-7.,-.3,-9.)+p*vec3(14.,5.,11.);vec4 m=viewMatrix*vec4(p,1.);a*=smoothstep(.5,1.6,-m.z)*(.25+.75*q.w)*(.30+.9*pow(max(dot(normalize(p-cameraPosition),d),0.),3.));m.xy+=position.xy*(.007+.012*q.w*q.w);gl_Position=projectionMatrix*m;}', fragmentShader: 'varying vec2 u;varying float a;uniform vec3 s;void main(){float r=max(0.,1.-length(u));gl_FragColor=vec4(s*r*r*a*.8,1.);}' })); W.motes.frustumCulled = false; W.motes.renderOrder = 6; W.motes.visible = false; S.add(W.motes); }

  // the ledge: one wide, nearly flat slab on a rock column
  { const N = 34, edge = []; for (let i = 0; i < N; i++) { const a = i / N * Math.PI * 2, d = Math.atan2(Math.sin(a - .62), Math.cos(a - .62)); edge.push(3.35 + 1.15 * Math.exp(-d * d / .35) - .95 * Math.exp(-((a - 2.3) ** 2) / .07) + (rnd() - .5) * .14); }
    const keep = seed; seed = 4242; const J = 168, lat = Array.from({ length: 64 * 64 }, rnd), nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), w = ease(y - j), L = (a, b) => lat[(b & 63) * 64 + (a & 63)]; return (L(i, j) * (1 - u) + L(i + 1, j) * u) * (1 - w) + (L(i, j + 1) * (1 - u) + L(i + 1, j + 1) * u) * w - .5; };
    // rings from the middle out over the lip and down the sides: [share of the radius, height, roughness across, roughness up]
    const rings = [[.14, 0], [.28, 0], [.42, 0], [.55, 0], [.66, 0], [.76, 0], [.84, 0], [.90, 0], [.945, -.004, .01, .02], [.975, -.02, .02, .04], [.995, -.06, .03, .06], [1.01, -.15, .06, .06], [1.0, -.32, .10, .08], [.965, -.56, .14, .1], [.92, -.9, .2, .12], [.80, -1.5, .24, .2], [.66, -2.5, .2, .2]], P = [.35, .012, -.2], I = [];
    rings.forEach(([f, y, a = 0, b = 0], q) => { for (let i = 0; i < J; i++) { const t = i / J * N, n = Math.floor(t), u = t - n, e = edge[n % N] * (1 - u) + edge[(n + 1) % N] * u + nz(i * .55, 3) * .10, an = i / J * Math.PI * 2, R = e * f * (1 + nz(i * .32 + q * 3.1, q * 1.7 + 9) * a), x = .35 + Math.cos(an) * R, z = -(.2 + Math.sin(an) * R); P.push(x, y + (q < 9 ? .030 * nz(x * 1.1 + 20, z * 1.1 + 20) + .016 * nz(x * 3 + 5, z * 3 + 40) : 0) + nz(i * .41 + 7, q * 2.3) * b, z); } });
    for (let i = 0; i < J; i++) { const n = (i + 1) % J; I.push(0, 1 + i, 1 + n); for (let q = 0; q < rings.length - 1; q++) { const a = 1 + q * J, b = a + J; I.push(a + i, b + i, b + n, a + i, b + n, a + n); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, lam('#a19684', { kind: 'ground' })); m.userData.axis = 0; S.add(W.ground = m); seed = keep; W.oldStem = rock(3.3, 7, 3.1, M.rock, .4, -9.2, -.2, S, 1); /* taken away again in build(): it only keeps the random numbers where they were */ }

  buildBus(M); buildBridge(M); buildCable(M); buildRig(M); wearCoords(S); W.oldStem.removeFromParent(); buildBacks(M); buildSeat();
  { const g = W.stones = new T.Group(), keep = seed; seed = 90; S.add(g); for (let i = 0; i < 400 && g.children.length < 60; i++) { const a = rnd() * 6.283, d = 1.6 + rnd() * 2.6, x = .35 + Math.cos(a) * d, z = -.2 - Math.sin(a) * d, k = .018 + rnd() ** 3 * .075; ray.set(new T.Vector3(x, 1, z), new T.Vector3(0, -1, 0)); const y = ray.intersectObject(W.ground)[0]?.point.y; if (!(y > -.05) || (x > -1.3 && x < 2.45 && z > -3.1 && z < 1) || Math.hypot(x + 1.78, z + 2.04) < 1.1) continue; const m = rock(k * (1 + rnd() * .6), k * .6, k, M.rock, x, y + k * .18, z, g, 1); m.rotation.y = rnd() * 6; } wearCoords(g); seed = keep; }
  { // grass in the cracks and along the lip, all one mesh. The tips lean with the wind
    const blades = W.blades = (from, count, bare, on = W.ground, clear = (x, z) => (x > -1.25 && x < 2.3 && z > -1.0 && z < .75) || Math.hypot(x + 1.78, z + 2.04) < .75) => { const keep = seed; seed = from; const mossy = (() => { const a = on.geometry.attributes.wp; return i => { const x = a.getX(i), y = a.getZ(i), u = (x * .8 - y * .6) * .31 + .55, w = (x * .6 + y * .8) * .31 + .55, k = (((u - Math.floor(u)) * N) | 0), j = (((w - Math.floor(w)) * N) | 0); return nv[k * N + j]; }; })(), P = [], NN = [], CC = [], K = [], c = new T.Color(), g = on.geometry.attributes.position, J = 168, v = new T.Vector3();
    for (let i = 0; i < count; i++) { const lip = i % 9 === 0, a = lip ? rnd() * J : rnd() * J, q = lip ? 8 + rnd() * 2.4 : 1 + Math.sqrt(rnd()) * 8.5, a0 = Math.floor(a) % J, q0 = Math.floor(q); v.fromBufferAttribute(g, 1 + q0 * J + a0).lerp(new T.Vector3().fromBufferAttribute(g, 1 + (q0 + 1) * J + (a0 + 1) % J), q - q0); const { x, y, z } = v; if (!lip && mossy(1 + q0 * J + a0) < .5 && rnd() > bare) continue;
      if (y < -.12 || clear(x, z)) continue; const under = x > -1.4 && x < 3 && z > -2.9 && z < .9, tall = (under ? .05 : .075) + rnd() ** 2 * (under ? .05 : .13), dry = rnd();
      for (let b = 0; b < 8; b++) { const t = rnd() * 6.283, w = .0035 + rnd() * .003, h = tall * (.55 + rnd() * .7), l = h * (.25 + rnd() * .75), bx = x + (rnd() - .5) * .05, bz = z + (rnd() - .5) * .05, dx = Math.cos(t), dz = Math.sin(t), sx = -dz * w, sz = dx * w, at = (k, e) => [bx + dx * l * k * k + sx * e, y - .012 + h * (k - .22 * k * k), bz + dz * l * k * k + sz * e]; c.setHSL(.20 - dry * .07 + rnd() * .03, .34 - dry * .06, .20 + rnd() * .13);
        for (const [k, e] of [[0, 1], [0, -1], [.55, .7], [0, -1], [.55, -.7], [.55, .7], [.55, .7], [.55, -.7], [1, 0]]) { P.push(...at(k, e)); NN.push(dx * .35, .93, dz * .35); const d = .38 + .75 * k; CC.push(c.r * d, c.g * d, c.b * d); K.push(k * k * h); } } }
    const q = new T.BufferGeometry(); for (const [k, a, n] of [['position', P, 3], ['normal', NN, 3], ['color', CC, 3], ['bend', K, 1]]) q.setAttribute(k, new T.Float32BufferAttribute(a, n)); const m = withFog(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide })), was = m.onBeforeCompile; m.onBeforeCompile = s => { was(s); s.uniforms.sway = U.time; s.vertexShader = 'attribute float bend;uniform float sway;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n{float g=sin(sway*1.3+position.x*1.7+position.z*1.1)*.5+sin(sway*2.9+position.x*5.+position.z*3.)*.22;transformed.xz+=vec2(.8,.35)*bend*(g*.45+.18);}'); s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal*=faceDirection;'); }; m.customProgramCacheKey = () => 'grass'; const o = new T.Mesh(q, m); o.position.copy(on.position); o.userData.thin = 1; S.add(o); seed = keep; return o; }; W.grass = blades(311, 2600, .12); W.extra = []; W.lowGrass = blades(977, 1500, .25, W.shelf, (x, z) => Math.hypot(x + .25, z - .4) < .55); }
  if (holiday) buildHoliday(M);
  for (const g of [W.stones, W.legs, W.vcr, W.battery, W.deck, W.pools]) fuse(g); fuse(W.bus, 'bus');
  for (const o of S.children) if (o !== W.sky && o !== W.sea && o !== W.mist && o !== W.mist2 && o !== W.landMesh && !W.veils.includes(o) && o !== W.motes && !o.userData.land) o.traverse(m => { if (m.isMesh && !m.userData.ghost && m.material.type !== 'MeshBasicMaterial' && m !== W.portal) m.castShadow = !m.userData.thin, m.receiveShadow = true; });
  W.hat.castShadow = false;

  // lights under the fog, night only
  W.under = new T.Group(); for (const [x, z, s] of [[-26, -52, 7], [-44, -70, 9], [-12, -74, 6], [-60, -48, 8], [-34, -98, 9]]) { const q = glow('#ffc070', s, x, -6.6, z, W.under, .85); q.scale.set(s * 1.7, s * .8, 1); q.renderOrder = 1; }; S.add(W.under);
}

function buildBus(M) {
  const g = W.bus = new T.Group(); g.position.set(-11, -2.2, -12.4); g.rotation.y = 1.02; S.add(g);
  { const q = new T.CylinderGeometry(1, 1, 11, 22, 20), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) - 5.5, a = Math.atan2(p.getZ(i), p.getX(i)), k = Math.hypot(p.getX(i), p.getZ(i)), n = .10 * Math.sin(a * 3 + y * .9) + .08 * Math.sin(a * 5 - y * 1.7 + 2) + .06 * Math.sin(a * 2 + y * 2.9) + .05 * Math.sin(a * 9 + y * 4.1);
      const r = k * (1.72 - .32 * ease(-y / 1.1) + 1.5 * ease((-y - .9) / 7)) * (1 + n), z = Math.sin(a) * r, lim = 1.02 + .5 * n; p.setXYZ(i, Math.cos(a) * r, y - .03, z > lim ? lim : z); } // one spire, level on top, with a sheer face where the bridge comes in
    q.computeVertexNormals(); g.add(W.spire = new T.Mesh(q, M.rock)); }
  const b = new T.Group(); g.add(b); // nose down, cut end up, its side towards us. Local x: -1.25 underside, +1.25 roof.
  const skin = back => canvasTex(1024, 2048, (c, w, h) => { c.fillStyle = '#d9a31f'; c.fillRect(0, 0, w, h); c.scale(4, 4);
    c.fillStyle = 'rgba(70,40,10,.35)'; for (const x of [50, 122, 230]) c.fillRect(x, 0, 1, 512); for (let y = 6; y < 512; y += 74) c.fillRect(0, y, 256, 1); c.fillStyle = 'rgba(60,34,10,.5)'; for (let y = 4; y < 512; y += 12) for (const x of [47, 125, 233]) c.fillRect(x, y, 1.6, 1.6); // seams and rivets
    c.fillStyle = '#26221c'; c.fillRect(62, 0, 9, 512); c.fillRect(98, 0, 9, 512);
    const sign = (t, x, y, px, w) => { c.save(); c.translate(x, y); c.rotate(Math.PI / 2); if (back) c.scale(-1, 1); c.font = `bold ${px}px Arial, Helvetica, sans-serif`; c.textBaseline = 'middle'; c.textAlign = 'center'; c.fillStyle = 'rgba(30,25,18,.92)'; c.fillText(t, 0, 1, w); c.restore(); }; // right way up when the bus is on its wheels
    sign('MALACANDRA COUNTY SCHOOLS', 84.5, 232, 21, 400); sign('42', 29, 372, 38);
    for (let i = 0; i < 5; i++) { const y = 16 + i * 74; c.fillStyle = '#4a4234'; c.fillRect(134, y - 4, 88, 64); c.fillStyle = '#171b1f'; c.fillRect(138, y, 80, 56); const g = c.createLinearGradient(138, y, 218, y + 56); g.addColorStop(0, 'rgba(185,210,220,.42)'); g.addColorStop(.45, 'rgba(120,140,150,.10)'); g.addColorStop(1, 'rgba(170,180,175,.20)'); c.fillStyle = g; c.fillRect(138, y, 80, 56); }
    for (let k = 0; k < 26; k++) { const y = 6 + 74 * Math.floor(rnd() * 7), x = [50, 122, 230][k % 3]; c.fillStyle = `rgba(120,58,22,${.12 + rnd() * .22})`; if (k % 2) c.fillRect(x - .6, rnd() * 500, 1.8, 3 + rnd() * 12); else c.fillRect(rnd() * 240, y - .6, 3 + rnd() * 12, 1.8); } }); // a few touches of rust, only along the seams
  const sm = lam('#fff', { map: skin(), kind: 'paint' }), smBack = lam('#fff', { map: own(6000, () => skin(true)), kind: 'paint' }), glass = lam('#182026', { kind: 'glass' }), alu = lam('#9aa0a3', { kind: 'metal' }), rubber = lam('#1d1f21');
  { // the shell: one skin, with softly rounded lower corners and a curved roof
    const q = []; const arc = (cx, cz, rx, rz, a, b, n) => { for (let i = 0; i <= n; i++) { const t = a + (b - a) * i / n; q.push([cx + rx * Math.sin(t), cz + rz * Math.cos(t)]); } }; const H = Math.PI / 2;
    arc(-1.13, 1.03, .12, .12, -H, 0, 6); for (let i = 1; i < 18; i++) q.push([-1.13 + 2.33 * i / 18, 1.15]); arc(1.2, 0, .36, 1.15, 0, Math.PI, 26); for (let i = 1; i < 6; i++) q.push([1.2 - 2.33 * i / 6, -1.15]); arc(-1.13, -1.03, .12, .12, Math.PI, Math.PI + H, 6); q.push(q[0]);
    const P = [], UV = [], I = [], rows = 34, D = [[-.8, .9, .5, .045], [-.9, -1.5, .4, .035], [.95, -1.0, .3, .025]], n = q.length; for (let k = 0; k <= rows; k++) for (const [x, z] of q) { const y = -2.2 + 4.4 * k / rows; let e = 0; if (z > 1.1) for (const [a, c, w, d] of D) e += d * ease(1 - Math.hypot(x - a, y - c) / w) * ease((1.1 - Math.abs(x)) / .2) * ease((2.2 - Math.abs(y)) / .2); P.push(x, y, z - e); UV.push(clamp((x + 1.25) / 2.5, .01, .985), (y + 2.2) / 4.4); }
    for (let k = 0; k < rows; k++) for (let i = 0; i < n - 1; i++) { const a = k * n + i, b = a + n; I.push(a, a + 1, b, a + 1, b + 1, b); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals(); const m = new T.Mesh(g, sm); m.position.y = 3.5; b.add(m); W.shell = m; m.userData.far = [smBack, I]; }
  for (const x of [-.6, -.25]) soft(.075, 4.36, .05, .018, rubber, x, 3.5, 1.155, b); // rub rails
  for (let i = 0; i < 5; i++) { const y = 5.322 - i * .636; soft(.9, .585, .07, .02, alu, .488, y, 1.165, b, [-.385, -.235, .385, .235]); if (i !== 2) box(.8, .5, .01, glass, .488, y, 1.152, b); soft(.022, .5, .03, .006, alu, .52, y, 1.17, b); soft(.06, .62, .03, .01, M.yellow, .985, y, 1.158, b); } // framed windows, each with a sash bar and a drip rail
  soft(1.5, 1.42, 1.9, .11, M.yellow, -.42, .69, 0, b); soft(1.3, .08, 1.94, .03, M.yellow, -.42, 1.28, 0, b); for (let i = 0; i < 6; i++) soft(.42, .028, .03, .008, rubber, -.36, .46 + i * .085, .952, b); // hood with louvres
  soft(1.72, .15, 2.16, .05, rubber, -.42, .02, 0, b); soft(.09, .17, 2.2, .03, alu, -1.2, .02, 0, b); // bumper
  { const w = soft(.5, .95, 2.02, .06, M.yellow, .6, 1.02, 0, b); w.rotation.z = -.55; const q = box(.02, .74, 1.7, glass, .845, 1.17, 0, b); q.rotation.z = -.55; const e = new T.Mesh(new T.PlaneGeometry(.30, .6), glass); e.position.set(.62, 1.05, 1.012); e.rotation.z = -.55; b.add(e); } // windscreen
  for (const z of [.72, -.72]) { turned([[0, .05], [.12, .04], [.18, 0], [.19, -.05]], flat('#e9e2c8'), -.35, -.09, z, b).rotation.x = Math.PI; turned([[.19, .02], [.22, .03], [.235, 0], [.23, -.06]], alu, -.35, -.05, z, b).rotation.x = Math.PI; }
  for (const [x, y, c] of [[-.42, 1.5, '#c9771f'], [1.02, 5.62, '#a2301f'], [-1.0, 5.5, '#a2301f']]) { soft(.12, .07, .03, .01, alu, x, y, 1.158, b); soft(.09, .045, .04, .012, lam(c, { kind: 'plastic' }), x, y, 1.166, b); } // small marker lenses
  for (const z of [1.02, -1.02]) { const w = new T.Group(); w.position.set(-1.3, 1.15, z * 1.25); w.rotation.x = z > 0 ? Math.PI / 2 : -Math.PI / 2; b.add(w); turned([[.27, -.13], [.36, -.17], [.44, -.17], [.485, -.14], [.5, -.09], [.5, .09], [.485, .14], [.44, .17], [.36, .17], [.27, .13]], rubber, 0, 0, 0, w, 48); turned([[.46, .172], [.40, .182], [.34, .172]], rubber, 0, 0, 0, w, 48); turned([[0, .06], [.1, .06], [.13, .035], [.19, .03], [.215, .1], [.255, .135], [.285, .13], [.285, -.12], [0, -.12]], alu, 0, 0, 0, w, 48); turned([[0, .125], [.045, .12], [.075, .09], [.08, .04]], alu, 0, 0, 0, w, 28);
    for (let i = 0; i < 6; i++) cyl(.014, .014, .03, M.dark, Math.cos(i * 1.047) * .105, .065, Math.sin(i * 1.047) * .105, w, 6); for (let i = 0; i < 8; i++) cyl(.026, .026, .012, rubber, Math.cos(i * .785 + .3) * .165, .032, Math.sin(i * .785 + .3) * .165, w, 14);
    for (let i = 0; i < 44; i++) for (const y of [-.055, .055]) { const a = (i + (y > 0 ? .5 : 0)) / 44 * Math.PI * 2, k = box(.018, .085, .034, rubber, Math.cos(a) * .502, y, Math.sin(a) * .502, w); k.rotation.y = -a; } // tread
    const o = new T.Shape(); o.absarc(0, 0, .66, -1.75, 1.5, false); o.absarc(0, 0, .57, 1.5, -1.75, true); o.closePath(); const f = new T.Mesh(smooth(new T.ExtrudeGeometry(o, { depth: .34, bevelEnabled: true, bevelSize: .02, bevelThickness: .02, bevelSegments: 3, curveSegments: 28 })), M.yellow); f.position.set(-1.3, 1.15, z > 0 ? .93 : -1.27); b.add(f); const k = new T.Shape(); k.absarc(0, 0, .57, -1.75, 1.5, false); const q = new T.Mesh(new T.ExtrudeGeometry(k, { depth: .003, bevelEnabled: false, curveSegments: 28 }), M.black); q.position.set(-1.3, 1.15, z > 0 ? 1.158 : -1.158); b.add(q); } // wheel arch
  soft(2.86, .13, 2.44, .03, alu, .14, 5.7, 0, b); soft(2.62, .06, 2.24, .012, M.pale, .12, 5.79, 0, b); for (let i = 0; i < 9; i++) for (const z of [1.222]) { const q = cyl(.02, .02, .014, M.dark, -1.15 + i * .32, 5.7, z, b, 8); q.rotation.x = Math.PI / 2; } // the cut end, trimmed, bolted and decked over
  // bifold bus door, hung upright in the side, with a porch light
  const d = new T.Group(); d.position.set(.45, .1, 1.17); b.add(d); soft(1.06, 2.06, .1, .022, M.dark, 0, .98, 0, d, [-.47, -.96, .47, .96]); box(.94, 1.92, .03, M.dark, 0, .98, 0, d);
  for (const x of [-.23, .23]) { soft(.44, 1.88, .05, .012, M.rust, x, .97, .03, d, [-.15, .05, .15, .82]); soft(.32, .6, .02, .006, M.rust, x, .5, .055, d, [-.13, -.27, .13, .27]); box(.3, .78, .01, glass, x, 1.405, .035, d); box(.27, .55, .012, glass, x, .5, .053, d); box(.008, .78, .02, M.rust, x, 1.405, .042, d); for (const y of [.28, 1.7]) cyl(.018, .018, .1, alu, x * 2.05, y, .062, d, 12); } wire([[-.045, .82, .06], [-.045, .84, .11], [-.045, 1.1, .11], [-.045, 1.12, .06]], .012, alu, d, 12);
  soft(1.28, .09, .62, .02, M.wood, 0, -.06, .3, d); W.porch = turned([[0, -.055], [.05, -.045], [.072, -.01], [.07, .05]], flat('#fff'), 0, 2.2, .16, d, 24); soft(.26, .04, .28, .012, M.dark, 0, 2.3, .13, d); wire([[0, 2.3, .02], [0, 2.4, .06], [0, 2.38, .14], [0, 2.32, .16]], .014, M.dark, d, 12); W.porchGlow = glow('#ffc98a', .55, 0, 2.13, .24, d, .55); W.porchLight = new T.PointLight('#ffb869', 0, 5, 1.7); W.porchLight.position.set(0, 1.95, .62); d.add(W.porchLight);
  // the one lit window
  const inside = canvasTex(128, 80, (c, w, h) => { const g = c.createLinearGradient(0, h, w, 0); g.addColorStop(0, '#8a6a48'); g.addColorStop(.55, '#fff0d0'); g.addColorStop(1, '#c9a878'); c.fillStyle = g; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(50,30,16,.75)'; c.fillRect(0, 0, 14, h); c.beginPath(); c.moveTo(14, 0); c.quadraticCurveTo(34, 30, 16, h); c.lineTo(14, h); c.fill(); c.fillRect(60, 0, 3, h); c.fillStyle = 'rgba(60,36,20,.6)'; c.fillRect(82, 46, 34, 34); c.beginPath(); c.arc(99, 46, 17, Math.PI, 0); c.fill(); }); // curtain, frame and the back of one seat
  W.lit = new T.Mesh(new T.PlaneGeometry(.78, .53), flat('#ffc56a', { map: inside })); W.lit.position.set(.5, 4.05, 1.165); b.add(W.lit); W.litGlow = glow('#ffb04f', 1.15, .5, 4.05, 1.22, b, .3);
  // telescope, far too big
  const t = new T.Group(); t.position.set(.1, 5.7, 0); t.rotation.set(.35, 0, .62); b.add(t); turned([[.42, -.05], [.42, 1.66], [.44, 1.68], [.44, 1.74], [.52, 1.78], [.52, 3.2]], M.cream, 0, 0, 0, t, 56); turned([[.5, 3.18], [.575, 3.2], [.59, 3.23], [.59, 3.36], [.575, 3.39], [.47, 3.39], [.46, 3.34], [.46, 3.1]], M.copper, 0, 0, 0, t, 56); cyl(.465, .465, .02, glass, 0, 3.2, 0, t, 40);
  for (const y of [.35, 1.2]) turned([[.42, y - .045], [.446, y - .035], [.446, y + .035], [.42, y + .045]], alu, 0, 0, 0, t, 56); for (const y of [2.05, 2.95]) turned([[.52, y - .03], [.538, y - .022], [.538, y + .022], [.52, y + .03]], alu, 0, 0, 0, t, 56); // bands
  turned([[0, .74], [.06, .745], [.075, .76], [.075, .9], [.06, .93], [.06, 1.6], [.09, 1.68], [.095, 1.9], [.08, 1.9], [.075, 1.86], [0, 1.86]], alu, .56, 0, 0, t, 28); for (const y of [1.05, 1.5]) soft(.14, .05, .06, .012, M.dark, .47, y, 0, t); // finder scope on its brackets
  // squared timber props, bolted through steel plates to the shell
  for (const [foot, head] of [[[-5.425, -10, 2.04], [-1.116, 4.2, .6]], [[5.075, -10, 1.7], [1.044, 4.2, .5]], [[-1.1, -10, -5.1], [-.86, 4.2, -1]]]) timber(foot, head, .21, M.wood, g, .02);
  for (const [x, y, z, a] of [[-1.27, 3.76, .645, 0], [1.525, 2.54, .64, -.206], [-.86, 3.68, -1.17, -Math.PI / 2]]) { const q = new T.Group(); q.position.set(x, y, z); q.rotation.y = a; g.add(q); soft(.05, .62, .44, .012, M.dark, 0, 0, 0, q); const f = Math.sign(x); for (const u of [-.25, .25]) for (const v of [-.165, .165]) { const n = cyl(.032, .032, .03, alu, f * .035, u, v, q, 6); n.rotation.z = Math.PI / 2; const w = cyl(.044, .044, .01, M.metal, f * .026, u, v, q, 18); w.rotation.z = Math.PI / 2; } for (const v of [-.125, .125]) { const e = soft(.34, .3, .022, .006, M.dark, f * .16, -.1, v, q); e.rotation.z = f * .3; const n = cyl(.026, .026, .03, alu, f * .2, -.14, v + Math.sign(v) * .012, q, 6); n.rotation.x = Math.PI / 2; } } // plate, cheeks and bolts
  g.traverse(o => { if (o.isMesh) o.userData.hit = 'bus'; });
}

// a rope bridge from the edge of the ledge to the bus door: two foot ropes under the planks, two hand ropes, and hangers between them. It hangs from a pair of posts at each end and from nothing else
function buildBridge(M) {
  for (let i = 0; i < 133; i++) rnd(); // the plank steps that used to be here took this many random numbers, and the rest of the scene keeps its places
  own(6010, () => {
    const g = W.bridge = new T.Group(), A = [-1.72, .03, -1.96], B = [-9.17, -2.17, -11.80], dx = B[0] - A[0], dz = B[2] - A[2], L = Math.hypot(dx, dz), hx = dx / L, hz = dz / L, turn = Math.atan2(hx, hz), SAG = 1.05, UP = .92; S.add(g);
    const at = (t, side, up = 0) => { const k = 4 * t * (1 - t); return [A[0] + dx * t + hz * side, A[1] + (B[1] - A[1]) * t - SAG * k + up, A[2] + dz * t - hx * side]; }; // side: + is the left of someone walking to the bus
    const rope = (side, up, r, dip, ends) => { const p = [ends[0]]; for (let i = 0; i <= 30; i++) { const t = i / 30; p.push(at(t, side, up - dip * 4 * t * (1 - t))); } p.push(ends[1]); wire(p, r, M.pale, g, 150); };
    const bus = (x, y, z) => { const c = Math.cos(1.02), n = Math.sin(1.02); return [-11 + x * c + z * n, -2.2 + y, -12.4 - x * n + z * c]; };
    for (const k of [-1, 1]) {
      const a = at(-.028, k * .70), b = k > 0 ? bus(-.36, 0, 1.06) : bus(1.24, 0, 1.06); // the feet of the posts: in the rock at the edge, and in the bus rock on each side of the door
      timber([a[0] + hx * .1, -.7, a[2] + hz * .1], [a[0] - hx * .06, 1.06, a[2] - hz * .06], .13, M.wood, g, .012); timber([b[0], b[1] - .9, b[2]], [b[0], b[1] + 1.08, b[2]], .13, M.wood, g, .012);
      const A1 = [a[0], .93, a[2]], A0 = [a[0], .02, a[2]], B1 = [b[0], b[1] + .95, b[2]], B0 = [b[0], b[1] - .06, b[2]];
      rope(k * .56, UP, .021, .12, [A1, B1]); rope(k * .47, -.05, .024, 0, [A0, B0]); rope(k * .52, UP * .5, .012, .06, [[a[0], .47, a[2]], [b[0], b[1] + .44, b[2]]]);
      for (const p of [A1, A0, B1, B0]) for (const y of [-.03, 0, .03]) { const o = new T.Mesh(new T.TorusGeometry(.088, .017, 6, 20), M.pale); o.rotation.x = Math.PI / 2; o.position.set(p[0], p[1] + y, p[2]); g.add(o); } // rope wound round the post
    }
    const n = 41, slope = t => Math.atan2((B[1] - A[1]) - SAG * 4 * (1 - 2 * t), L);
    for (let i = 0; i < n; i++) {
      const t = (i + .5) / n, w = 1.08 + rnd() * .10, m = soft(w, .042, .215 + rnd() * .03, .006, i % 3 ? M.pale : M.wood, ...at(t, (rnd() - .5) * .04), g); m.rotation.order = 'YXZ'; m.rotation.set(-slope(t) + (rnd() - .5) * .05, turn + (rnd() - .5) * .05, (rnd() - .5) * .025);
      for (const k of [-1, 1]) { const e = soft(.03, .066, .262, .008, M.pale, ...at(t, k * .47), g); e.rotation.order = 'YXZ'; e.rotation.set(-slope(t), turn, 0); // the lashing round each plank
        if (i % 2 === 0) { const q = 4 * t * (1 - t); between(at(t, k * .48, -.05), at(t, k * .56, UP - .12 * q), .0095, M.pale, g); const o = new T.Mesh(new T.TorusGeometry(.024, .011, 5, 12), M.pale); o.position.set(...at(t, k * .56, UP - .12 * q)); o.rotation.y = turn; g.add(o); } } // a hanger, knotted to the hand rope
    }
    wearCoords(g); fuse(g); });
}

function buildCable(M) {
  const P = [[-.62, 1.52, -2.36], [-2.5, 2.66, -7.6], [-6.5, 2.06, -12.6], [-9.42, 1.75, -12.62]];
  between([-.62, .6, -2.36], [-.62, 1.56, -2.36], .02, M.metal, S);
  for (const p of P.slice(1, 3)) { between([p[0] + .12, -10, p[2]], [p[0], p[1] - .17, p[2]], .1, M.wood, S); cyl(.06, .08, .16, M.cream, p[0], p[1] - .09, p[2], S, 8); }
  W.spans = P.slice(0, -1).map((a, i) => { const g = new T.TubeGeometry(new T.LineCurve3(new T.Vector3(...a), new T.Vector3(...P[i + 1])), 22, .022, 5); const p = g.attributes.position, base = Float32Array.from(p.array), A = new T.Vector3(...a), L = new T.Vector3(...P[i + 1]).sub(A), k = []; for (let j = 0; j < p.count; j++) { const t = clamp(new T.Vector3(base[j * 3], base[j * 3 + 1], base[j * 3 + 2]).sub(A).dot(L) / L.lengthSq()); k.push(4 * t * (1 - t)); } S.add(new T.Mesh(g, M.black)); return { g, base, k }; });
  cyl(.07, .07, .16, M.cream, ...P[3], S, 8);
  wire([[-.62, 1.52, -2.36], [-.72, 1.3, -2.34], [-.7, 1.05, -2.3]], .014, M.black, S);
  setSag(1);
}
/* ---------- small things made of many pieces ----------
   A Kit collects simple shapes and joins them into one mesh per kind of surface, coloured by vertex, so that a crate or a cat costs a few draws.
   It takes the same calls as the 720 house's Builder (at, box, cyl, sphere, lathe, torus, tube, label), so furniture can be carried over from there. */
const KINDS = { plain: 'clean', gloss: 'plastic', wood: 'wood', cloth: 'cloth', fur: 'fur', brass: 'metal', plate: 'metal', steel: 'metal', emit: null }, kitMats = {};
const kitMat = k => kitMats[k] ??= KINDS[k] ? lam('#fff', { kind: KINDS[k], vertexColors: true }) : flat('#fff', { vertexColors: true });
const Mat4 = new T.Group().matrix.constructor;
class Kit {
  constructor(root, m = new Mat4()) { this.root = root; this.m = m.clone(); this.base = m.clone().invert(); this.by = {}; this.st = []; }
  at(p, r, fn) { this.st.push(this.m); this.m = this.m.clone().multiply(mat4(p, Array.isArray(r) ? r : [0, r, 0])); fn(this); this.m = this.st.pop(); }
  add(k, g, p = [0, 0, 0], o = {}) {
    const M = this.base.clone().multiply(this.m).multiply(mat4(p, o.rot, o.scale)), N = new T.Mesh().normalMatrix.getNormalMatrix(M), P = g.attributes.position, Q = g.attributes.normal, b = this.by[k] ??= { position: [], normal: [], color: [], wp: [], wn: [] }, c = new T.Color(o.color ?? { brass: 0xc09a50, steel: 0x7c858c }[k] ?? 0xffffff).multiplyScalar(o.gain ?? 1), v = new T.Vector3();
    g.computeBoundingBox(); const s = g.boundingBox.getSize(v).multiply(new T.Vector3(...(o.scale || [1, 1, 1]))).toArray(), L = o.axis ?? s.indexOf(Math.max(...s)), of = [rnd() * 7, rnd() * 7, rnd() * 7], sc = o.scale || [1, 1, 1], n = g.index ? g.index.count : P.count;
    for (let j = 0; j < n; j++) { const i = g.index ? g.index.getX(j) : j; b.position.push(...v.fromBufferAttribute(P, i).applyMatrix4(M).toArray()); b.normal.push(...v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize().toArray()); b.color.push(c.r, c.g, c.b); for (let q = 0; q < 3; q++) { const e = (L + q) % 3; b.wp.push(P.array[i * 3 + e] * sc[e] + of[q]); b.wn.push(Q.array[i * 3 + e]); } }
  }
  box(k, [w, h, d], p, o = {}) { const e = Math.min(o.bevel ?? .006, w * .3, h * .3, d * .3); this.add(k, e > .0008 ? soft(w, h, d, Math.min(e, .0199), null).geometry : new T.BoxGeometry(w, h, d), p, o); }
  cyl(k, r, h, p, o = {}) { this.add(k, new T.CylinderGeometry(o.top ?? r, r, h, o.seg ?? 18), p, o); }
  sphere(k, r, p, o = {}) { this.add(k, new T.SphereGeometry(r, o.seg ?? 18, o.seg2 ?? 12), p, o); }
  lathe(k, pts, p, o = {}) { this.add(k, new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), o.seg ?? 28), p, o); }
  torus(k, r, t, p, o = {}) { this.add(k, new T.TorusGeometry(r, t, o.seg2 ?? 8, o.seg ?? 28, o.arc ?? Math.PI * 2), p, o); }
  tube(k, pts, r, o = {}) { this.add(k, new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), false, 'centripetal'), o.n ?? 16, r, o.seg ?? 8), [0, 0, 0], o); }
  label([w, h], px, draw, p, o = {}) { const m = new T.Mesh(new T.PlaneGeometry(w, h), withFog(new T.MeshLambertMaterial({ map: canvasTex(px, Math.round(px * h / w), draw), side: T.DoubleSide }))); m.applyMatrix4(this.base.clone().multiply(this.m).multiply(mat4(p, o.rot))); m.receiveShadow = true; this.root.add(m); return m; }
  // a part that moves: its own group, turning about p
  loose(p, fn) { const g = new T.Group(), M = this.m.clone().multiply(mat4(p)); g.applyMatrix4(this.base.clone().multiply(M)); this.root.add(g); const k = new Kit(g, M); k.m = this.m.clone(); fn(k); k.done(); return g; }
  done(hit) { for (const k in this.by) { const g = new T.BufferGeometry(), b = this.by[k]; for (const a in b) g.setAttribute(a, new T.Float32BufferAttribute(b[a], 3)); const m = new T.Mesh(g, kitMat(k)); m.castShadow = m.receiveShadow = k !== 'emit'; this.root.add(m); } this.by = {}; if (hit) this.root.traverse(o => { o.userData.hit = hit; }); return this.root; }
}
const mat4 = (p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { const o = new T.Group(); o.position.set(...p); o.rotation.set(...r); o.scale.set(...s); o.updateMatrix(); return o.matrix.clone(); };
const own = (s, fn) => { const keep = seed; seed = s; const r = fn(); seed = keep; return r; }; // its own random numbers, so that nothing else in the scene changes place

/* ---------- the sides nobody sees from the desk ---------- */
const LOW = { x: -13.3, y: -3.5, z: -9.1, turn: 1.02, a: 3.1, b: 2.05 }; // the low shelf beside the bus rock: centre, direction of its long side, half its length and width
// a rock slab, from rings of [share of the radius, height, roughness across, roughness up]; the same layout as the ledge, so blades() can grow grass on it
function slab(edge, rings, top) { const J = 168, P = [0, .012, 0], I = [], lat = Array.from({ length: 4096 }, rnd), nz = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = ease(x - i), w = ease(y - j), L = (a, b) => lat[(b & 63) * 64 + (a & 63)]; return (L(i, j) * (1 - u) + L(i + 1, j) * u) * (1 - w) + (L(i, j + 1) * (1 - u) + L(i + 1, j + 1) * u) * w - .5; };
  rings.forEach(([f, y, a = 0, b = 0], q) => { for (let i = 0; i < J; i++) { const an = i / J * Math.PI * 2, wr = i > J - 12 ? (i - J + 12) / 12 : 0, N = (s, o) => nz(i * s, o) * (1 - wr) + nz((i - J) * s, o) * wr, r = (edge(an) + N(.55, 3) * .14) * f * (1 + N(.32, q * 1.7 + 9) * a), x = Math.cos(an) * r, z = -Math.sin(an) * r; P.push(x, y + (q < top ? .05 * nz(x * 1.1 + 20, z * 1.1 + 20) + .02 * nz(x * 3 + 5, z * 3 + 40) : 0) + N(.41, q * 2.3) * b, z); } });
  for (let i = 0; i < J; i++) { const n = (i + 1) % J; if (top) I.push(0, 1 + i, 1 + n); for (let q = 0; q < rings.length - 1; q++) { const a = 1 + q * J, b = a + J; I.push(a + i, b + i, b + n, a + i, b + n, a + n); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g; }
function buildBacks(M) {
  own(6001, () => { // the rock under the ledge, down into the sea
    const g = slab(a => 3.35 + 1.1 * Math.exp(-(Math.atan2(Math.sin(a - .62), Math.cos(a - .62)) ** 2) / .35), [[.5, -1.9], [.62, -2.25, .04, .1], [.665, -2.7, .10, .2], [.63, -3.4, .14, .2], [.56, -4.3, .16, .25], [.52, -5.3, .18, .3], [.55, -6.5, .14, .3], [.62, -8, .10, .3], [.70, -10, .10, .4], [.8, -13, .1, .4], [.95, -17, .1, 0]], 0);
    const m = W.stem = new T.Mesh(g, W.ground.material); m.position.set(.35, 0, -.2); m.userData.axis = 0; S.add(m); wearCoords(m); });
  own(6002, () => { // the low shelf, longer than it is wide, leaning on the bus rock
    const g = slab(an => { const f = an - LOW.turn; return LOW.a * LOW.b / Math.hypot(LOW.b * Math.cos(f), LOW.a * Math.sin(f)) * (1 + .05 * Math.sin(an * 3 + 1)); }, [[.14, 0], [.28, 0], [.42, 0], [.55, 0], [.66, 0], [.76, 0], [.84, 0], [.90, 0], [.945, -.004, .01, .02], [.975, -.03, .03, .05], [.995, -.09, .05, .08], [1.005, -.22, .08, .08], [.99, -.45, .12, .1], [.95, -.8, .16, .14], [.87, -1.3, .2, .2], [.80, -2.1, .2, .25], [.78, -3.2, .2, .3], [.84, -5, .2, .3], [1.0, -8, .22, .3], [1.35, -14, .22, 0]], 9);
    const m = W.shelf = new T.Mesh(g, W.ground.material); m.position.set(LOW.x, LOW.y, LOW.z); m.userData.axis = 0; m.userData.hit = 'shelf'; S.add(m); wearCoords(m);
    const q = new T.Group(); S.add(q); for (const [x, y, z, a, b, c] of [[-12.0, -3.35, -11.2, .75, .62, .6], [-12.55, -3.5, -11.35, .5, .42, .5], [-11.5, -3.4, -10.75, .42, .36, .4], [-14.5, -3.6, -9.9, .34, .3, .4], [-14.75, -3.62, -9.45, .22, .16, .2]]) rock(a, b, c, M.rock, x, y, z, q, 1); wearCoords(q); fuse(q); }); // fallen blocks, like steps up to the bus rock
  { // the far half of the shell gets lettering that reads the right way round
    const m = W.shell, [far, I] = m.userData.far, P = m.geometry.attributes.position, A = [], B = []; for (let i = 0; i < I.length; i += 3) (P.getZ(I[i]) + P.getZ(I[i + 1]) + P.getZ(I[i + 2]) < -.001 ? B : A).push(I[i], I[i + 1], I[i + 2]); const q = m.geometry.clone(); q.setIndex(B); m.geometry.setIndex(A); const e = new T.Mesh(q, far); e.position.copy(m.position); m.parent.add(e); }
  own(6003, () => { // the far side and the underside of the bus
    const b = new T.Group(); W.bus.add(b); const alu = lam('#9aa0a3', { kind: 'metal' }), rubber = lam('#1d1f21'), glass = lam('#182026', { kind: 'glass' }), frame = lam('#33383b', { kind: 'metal' }), pan = lam('#5a5f5e', { kind: 'metal' }), tank = lam('#777c7a', { kind: 'metal' }), pipe = lam('#7d5a44', { kind: 'metal' });
    for (const x of [-.6, -.25]) soft(.075, 4.36, .05, .018, rubber, x, 3.5, -1.155, b);
    for (let i = 0; i < 5; i++) { const y = 5.322 - i * .636; soft(.9, .585, .07, .02, alu, .488, y, -1.165, b, [-.385, -.235, .385, .235]); box(.8, .5, .01, glass, .488, y, -1.154, b); soft(.022, .5, .03, .006, alu, .52, y, -1.17, b); soft(.06, .62, .03, .01, M.yellow, .985, y, -1.158, b); }
    soft(.72, .8, .05, .018, alu, .56, 2.0, -1.165, b, [-.29, -.33, .29, .33]); box(.62, .7, .01, glass, .56, 2.0, -1.154, b); // the driver's window
    for (const [x, y, c] of [[-.42, 1.5, '#c9771f'], [1.02, 5.62, '#a2301f'], [-1.0, 5.5, '#a2301f']]) { soft(.12, .07, .03, .01, alu, x, y, -1.158, b); soft(.09, .045, .04, .012, lam(c, { kind: 'plastic' }), x, y, -1.166, b); }
    { const e = new T.Mesh(new T.PlaneGeometry(.30, .6), glass); e.position.set(.62, 1.05, -1.012); e.rotation.set(0, Math.PI, .55); b.add(e); }
    for (let i = 0; i < 9; i++) { const q = cyl(.02, .02, .014, M.dark, -1.15 + i * .32, 5.7, -1.222, b, 8); q.rotation.x = Math.PI / 2; }
    // floor pan, frame rails, cross members, tank, exhaust, springs and axle. Rails and cross members read as a ladder, so nothing runs up the middle
    soft(.05, 4.3, 2.16, .012, pan, -1.262, 3.5, 0, b); for (let i = 0; i < 9; i++) soft(.05, .07, 2.12, .012, pan, -1.30, 1.56 + i * .5, 0, b); for (const z of [-.42, .42]) { soft(.17, 4.9, .075, .008, frame, -1.38, 3.2, z, b); for (let i = 0; i < 12; i++) { const n = cyl(.013, .013, .02, alu, -1.40, 1.2 + i * .39, z + Math.sign(z) * .045, b, 6); n.rotation.x = Math.PI / 2; } }
    for (const y of [1.35, 2.35, 3.3, 4.2, 5.1]) soft(.11, .08, .8, .008, frame, -1.38, y, 0, b);
    soft(.36, .95, .46, .07, tank, -1.47, 4.78, .74, b); for (const y of [4.51, 5.06]) soft(.40, .05, .50, .012, frame, -1.47, y, .74, b); turned([[0, .05], [.05, .045], [.055, 0]], alu, -1.5, 5.26, .74, b, 18); // the fuel tank, above the timber prop and its plate, clear of both
    wire([[-1.24, 1.72, -.75], [-1.38, 1.82, -.75], [-1.45, 2.05, -.75], [-1.45, 3.2, -.75]], .035, pipe, b, 30); { const q = turned([[.035, 0], [.12, .05], [.13, .1], [.13, .85], [.12, .9], [.035, .95]], pipe, -1.47, 3.2, -.75, b, 28); q.scale.z = 1.25; } wire([[-1.45, 4.1, -.75], [-1.45, 4.9, -.75], [-1.44, 5.5, -.78]], .035, pipe, b, 20); for (const y of [4.4, 5.2]) soft(.12, .03, .05, .006, frame, -1.38, y, -.75, b);
    { const a = cyl(.055, .055, 2.1, frame, -1.42, 1.15, 0, b, 18); a.rotation.x = Math.PI / 2; } for (const z of [-.62, .62]) for (let i = 0; i < 4; i++) soft(.022, 1.2 - i * .24, .07, .005, frame, -1.36 - i * .024, 1.15, z, b); for (const y of [1.05, 1.25]) for (const z of [-.62, .62]) soft(.16, .025, .1, .006, alu, -1.42, y, z, b);
    b.traverse(o => { if (o.isMesh) o.userData.hit = 'bus'; }); wearCoords(b); });
  own(6004, () => { // the backs of the tape deck and the player: vents, a maker's plate, sockets
    const b = new T.Group(); W.rig.add(b); const plate = lam('#4c5352', { kind: 'metal' }), alu = lam('#9aa0a3', { kind: 'metal' }), dark = lam('#15181a');
    soft(.60, .62, .012, .003, plate, -.36, .95, -2.357, b); for (const y of [1.12, 1.06]) for (let i = 0; i < 13; i++) soft(.012, .044, .006, .002, dark, -.56 + i * .034, y, -2.364, b); for (const x of [-.63, -.09]) for (const y of [.67, 1.23]) { const q = cyl(.009, .009, .006, alu, x, y, -2.365, b, 10); q.rotation.x = Math.PI / 2; }
    { const q = cyl(.072, .072, .004, dark, -.24, .84, -2.364, b, 28); q.rotation.x = Math.PI / 2; for (let i = 0; i < 5; i++) { const r = new T.Mesh(new T.TorusGeometry(.018 + i * .015, .0022, 6, 32), alu); r.position.set(-.24, .84, -2.368); b.add(r); } } // the fan and its guard
    { const t = canvasTex(256, 110, (c, w, h) => { c.fillStyle = '#b9bdb6'; c.fillRect(0, 0, w, h); c.strokeStyle = '#2a2d2c'; c.lineWidth = 4; c.strokeRect(6, 6, w - 12, h - 12); c.fillStyle = '#2a2d2c'; c.textAlign = 'center'; c.font = 'bold 30px Arial, sans-serif'; c.fillText('MODEL 720', w / 2, 46); c.font = '20px Arial, sans-serif'; c.fillText('THIS SIDE BACK', w / 2, 82); }), q = new T.Mesh(new T.PlaneGeometry(.16, .069), withFog(new T.MeshLambertMaterial({ map: t }))); q.position.set(-.50, .84, -2.3645); q.rotation.y = Math.PI; b.add(q); }
    for (const x of [.0, .05, .1]) { const q = cyl(.012, .012, .02, x ? alu : M.copper, x, .69, -2.296, b, 14); q.rotation.x = Math.PI / 2; } for (let i = 0; i < 8; i++) box(.008, .05, .003, dark, .25 + i * .02, .69, -2.2915, b);
    wearCoords(b); });
  { const s = W.notYet, q = new T.Mesh(new T.PlaneGeometry(.27, .16), withFog(new T.MeshLambertMaterial({ color: '#b08c5e' }))); s.material.side = T.FrontSide; q.rotation.y = Math.PI; q.position.z = -.001; q.userData.hit = 'switch'; s.add(q); } // the sign's bare back
}

// the lawn chair. It stands there from the first day, for anyone who looks left
const SEAT = { x: LOW.x - .25, y: LOW.y + .02, z: LOW.z + .40, turn: -2.177 };
const spotAt = (x, y, z) => { const c = Math.cos(SEAT.turn), s = Math.sin(SEAT.turn); return [SEAT.x + x * c + z * s, SEAT.y + y, SEAT.z - x * s + z * c]; }; // from the chair's own directions: right, up, back
const ground = (x, z) => { const p = spotAt(x, 0, z); ray.set(new T.Vector3(p[0], LOW.y + 2, p[2]), new T.Vector3(0, -1, 0)); W.shelf.updateMatrixWorld(); return (ray.intersectObject(W.shelf)[0]?.point.y ?? LOW.y) - SEAT.y; };
function buildSeat() { own(6100, () => {
  const g = W.seat = new T.Group(); g.position.set(SEAT.x, SEAT.y, SEAT.z); g.rotation.y = SEAT.turn; S.add(g); const b = new Kit(g), w = 0xb08c62;
  for (const s of [-1, 1]) { b.box('wood', [.034, 1.35, .05], [s * .3, .56, .1], { rot: [.72, 0, 0], color: w }); b.box('wood', [.034, 1.1, .05], [s * .26, .33, -.12], { rot: [-.98, 0, 0], color: w }); b.cyl('brass', .012, .1, [s * .282, .42, -.02], { rot: [0, 0, Math.PI / 2] }); b.box('wood', [.05, .024, .56], [s * .325, .835, -.02], { color: w }); b.box('wood', [.03, .33, .035], [s * .325, .67, -.22], { rot: [.12, 0, 0], color: w }); }
  for (const [y, z] of [[1.05, .53], [.62, -.52], [.05, -.34], [.05, .34]]) b.cyl('wood', .017, .64, [0, y, z], { rot: [0, 0, Math.PI / 2], color: w });
  { // the sling, one piece of striped canvas that sags in the middle
    const Z = [[1.066, .555], [1.075, .52], [1.0, .455], [.86, .36], [.68, .22], [.555, .08], [.50, -.08], [.51, -.24], [.565, -.4], [.635, -.505], [.628, -.545]], c = new T.CatmullRomCurve3(Z.map(([y, z]) => new T.Vector3(0, y, z)), false, 'centripetal'), n = 60, q = 14, P = [], UV = [], I = [];
    for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), k = Math.sin(Math.PI * i / n) ** .8; for (let j = 0; j <= q; j++) { const u = j / q * 2 - 1; P.push(u * .272, p.y - .028 * k * (1 - u * u), p.z - .012 * k * (1 - u * u)); UV.push(j / q, i / n); } } for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const a = i * (q + 1) + j, e = a + q + 1; I.push(a, a + 1, e, a + 1, e + 1, e); }
    const t = canvasTex(512, 1024, (c, W1, H1) => { for (let i = 0; i < 9; i++) { c.fillStyle = i % 2 ? '#efe5cb' : '#2f7486'; c.fillRect(i * W1 / 9, 0, W1 / 9 + 1, H1); } for (let y = 0; y < H1; y += 3) { c.fillStyle = `rgba(20,24,20,${.05 + .06 * rnd()})`; c.fillRect(0, y, W1, 1); } for (let x = 0; x < W1; x += 3) { c.fillStyle = `rgba(255,250,235,${.03 + .06 * rnd()})`; c.fillRect(x, 0, 1, H1); } for (const y of [22, 30, H1 - 30, H1 - 22]) { c.fillStyle = 'rgba(240,235,215,.8)'; for (let x = 0; x < W1; x += 9) c.fillRect(x, y, 5, 1.6); } });
    const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); e.setIndex(I); e.computeVertexNormals(); const m = new T.Mesh(e, withFog(new T.MeshLambertMaterial({ map: t, side: T.DoubleSide }))); m.castShadow = m.receiveShadow = true; g.add(m); }
  { // the towel over its arm
    const P = [], UV = [], I = [], n = 40, q = 12, pr = [[.385, .33], [.378, .60], [.366, .83], [.345, .852], [.31, .852], [.286, .83], [.276, .64]], c = new T.CatmullRomCurve3(pr.map(([x, y]) => new T.Vector3(x, y, 0)), false, 'centripetal'); for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), out = i < n * .5 ? 1 - i / (n * .5) : 0; for (let j = 0; j <= q; j++) { const v = j / q; P.push(p.x + .012 * out * Math.sin(v * 13 + 1), p.y, -.16 + v * .30 + .012 * out * Math.sin(i * .12)); UV.push(i / n, v); } } for (let i = 0; i < n; i++) for (let j = 0; j < q; j++) { const a = i * (q + 1) + j, e = a + q + 1; I.push(a, a + 1, e, a + 1, e + 1, e); }
    const t = canvasTex(512, 256, (c, a, h) => { for (let i = 0; i < 11; i++) { c.fillStyle = i % 2 ? '#d2553d' : '#f3ead4'; c.fillRect(i * a / 11, 0, a / 11 + 1, h); } for (let i = 0; i < 5000; i++) { c.fillStyle = rnd() < .5 ? 'rgba(255,255,255,.10)' : 'rgba(60,30,20,.08)'; c.fillRect(rnd() * a, rnd() * h, 2, 2); } });
    const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); e.setIndex(I); e.computeVertexNormals(); const m = new T.Mesh(e, withFog(new T.MeshLambertMaterial({ map: t, side: T.DoubleSide }))); m.castShadow = m.receiveShadow = true; g.add(m); }
  b.done('seat'); }); }

function setSag(s) { for (const { g, base, k } of W.spans) { const p = g.attributes.position; for (let j = 0; j < k.length; j++) p.array[j * 3 + 1] = base[j * 3 + 1] - k[j] * s * .85; p.needsUpdate = true; } }

const label = (w, h, lines, bg = '#efe6cf') => canvasTex(w, h, (c) => { c.fillStyle = bg; c.fillRect(0, 0, w, h); c.fillStyle = '#1c1a1a'; c.textAlign = 'center'; c.textBaseline = 'middle'; for (const [t, y, s] of lines) { c.font = `${s}px Marker, "Comic Sans MS", cursive`; c.fillText(t, w / 2, y, w * .94); } });

function buildRig(M) {
  const g = W.rig = new T.Group(); S.add(g);
  // one desk, wrapping round to the right
  { const o = new T.Shape(); o.moveTo(-.95, 2.62); o.lineTo(.95, 2.62); o.quadraticCurveTo(1.8, 2.55, 2.0, 1.6); o.quadraticCurveTo(2.16, .6, 1.86, -.6); o.lineTo(1.19, -.6); o.quadraticCurveTo(1.42, .4, 1.3, .86); o.quadraticCurveTo(1.18, 1.3, .8, 1.3); o.lineTo(-.95, 1.3); o.closePath();
    const planks = canvasTex(2048, 2048, (c, w) => { c.scale(2, 2); w = 1024; for (let i = 0; i < 4; i++) { const y = i * 256, j = 120 + rnd() * 780; for (const [x0, x1] of [[0, j], [j, w]]) { c.save(); c.beginPath(); c.rect(x0, y, x1 - x0, 256); c.clip(); const v = rnd(); c.fillStyle = `hsl(${26 + v * 2},${36 + rnd() * 3}%,${39 + v * 3.5}%)`; c.fillRect(x0, y, x1 - x0, 256);
        for (let k = 0; k < 110; k++) { const gy = y + rnd() * 256, a = rnd() * 9, f = .004 + rnd() * .006; c.strokeStyle = rnd() < .7 ? `rgba(52,30,15,${.04 + rnd() * .11})` : `rgba(225,185,135,${.03 + rnd() * .07})`; c.lineWidth = .8 + rnd() * 2.6; c.beginPath(); for (let x = x0; x <= x1 + 30; x += 30) c.lineTo(x, gy + a * Math.sin(x * f + k)); c.stroke(); }
        for (let k = 0; k < 2; k++) { const kx = x0 + rnd() * (x1 - x0), ky = y + 40 + rnd() * 176; for (let q = 7; q > 0; q--) { c.strokeStyle = `rgba(52,29,14,${.36 - q * .042})`; c.lineWidth = 2.4; c.beginPath(); c.ellipse(kx, ky, q * 5.5, q * 3, 0, 0, 7); c.stroke(); } c.fillStyle = 'rgba(48,26,13,.7)'; c.beginPath(); c.ellipse(kx, ky, 7, 4.5, 0, 0, 7); c.fill(); }
        for (const nx of [x0 + 16, x1 - 16]) for (const ny of [y + 40, y + 216]) { c.fillStyle = '#2a2320'; c.beginPath(); c.arc(nx, ny, 5, 0, 7); c.fill(); c.fillStyle = 'rgba(190,170,150,.5)'; c.fillRect(nx - 2, ny - 3, 2.5, 2.5); } c.restore(); }
      c.fillStyle = 'rgba(16,9,5,.92)'; c.fillRect(j - 2, y, 4, 256); c.fillRect(0, y, w, 7); c.fillStyle = 'rgba(230,200,150,.16)'; c.fillRect(0, y + 7, w, 3); } }); planks.anisotropy = 8; planks.wrapS = planks.wrapT = T.RepeatWrapping; planks.repeat.set(1, 1.25);
    const d = new T.Mesh(new T.ExtrudeGeometry(o, { depth: .046, bevelEnabled: true, bevelSize: .006, bevelThickness: .007, bevelSegments: 2, curveSegments: 14 }), [lam('#fff', { map: planks, kind: 'wood' }), M.wood]); d.userData.axis = 0; d.rotation.x = -Math.PI / 2; d.position.y = .537; g.add(d);
    // bolted timber trestles, each a cap and a foot joined by two posts and two braces
    const L = W.legs = new T.Group(); g.add(L); const bolt = (x, y, z, ax) => { const b = cyl(.013, .013, .014, M.dark, x, y, z, L, 8); b.rotation[ax] = Math.PI / 2; };
    const beam = (a, b, w) => { const A = new T.Vector3(...a), B = new T.Vector3(...b), m = soft(w, A.distanceTo(B), w * .62, .004, M.pale, 0, 0, 0, L); m.position.copy(A).add(B).multiplyScalar(.5); m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), B.sub(A).normalize()); };
    for (const x of [-.7, .66]) { soft(.09, .085, 1.06, .007, M.pale, x, .487, -1.96, L); soft(.11, .07, 1.1, .008, M.pale, x, .03, -1.96, L); for (const z of [-2.36, -1.56]) { soft(.085, .4, .085, .006, M.pale, x, .254, z, L); for (const y of [.10, .42]) for (const q of [-.045, .045]) bolt(x + q, y, z, 'z'); } for (const q of [-1, 1]) beam([x, .09, -1.96 + q * .06], [x, .42, -1.96 + q * .33], .06); }
    soft(1.28, .075, .04, .005, M.pale, -.02, .40, -1.505, L); for (const x of [-.7, .66]) bolt(x, .40, -1.482, 'x'); // rail joining the front pair
    for (const [z, x0, x1] of [[-1.02, 1.36, 2.0], [.36, 1.3, 1.86]]) { const c = (x0 + x1) / 2; soft(x1 - x0, .085, .09, .007, M.pale, c, .487, z, L); soft(x1 - x0 + .04, .07, .11, .008, M.pale, c, .03, z, L); for (const x of [x0 + .08, x1 - .08]) { soft(.085, .4, .085, .006, M.pale, x, .254, z, L); for (const y of [.10, .42]) for (const q of [-.045, .045]) bolt(x, y, z + q, 'x'); } beam([x0 + .12, .09, z], [x1 - .12, .42, z], .06); }
    soft(.04, .075, 1.42, .005, M.pale, 1.62, .40, -.33, L); }
  // VCR, a bit oversized so it reads on a phone
  const v = W.vcr = new T.Group(); v.position.set(.2, .69, -2.06); g.add(v); const shell = lam('#2a2c30', { kind: 'metal' }), face = lam('#3a3d42', { kind: 'metal' }), pit = lam('#0a0b0c'), key = lam('#b9bdbd', { kind: 'clean' });
  const gap = [-.286, -.001, .086, .059]; soft(.66, .19, .352, .004, shell, 0, .005, -.054, v); soft(.66, .19, .108, .004, shell, 0, .005, .176, v, gap); box(.38, .066, .002, pit, -.1, .029, .124, v); /* the front is hollow behind the slot */ for (const x of [-.27, .27]) for (const z of [-.17, .17]) cyl(.022, .026, .014, pit, x, -.094, z, v, 12); soft(.628, .158, .02, .004, face, 0, .003, .226, v, [gap[0], gap[1] - .003, gap[2], gap[3] - .003]);
  box(.606, .004, .004, M.metal, 0, -.022, .2365, v); box(.606, .004, .004, M.metal, 0, .073, .2365, v); // two trim lines
  soft(.394, .082, .012, .004, shell, -.1, .029, .234, v, [-.186, -.03, .186, .03]); W.flap = new T.Group(); W.flap.position.set(-.1, .058, .2375); v.add(W.flap); { const q = soft(.368, .057, .004, .0015, lam('#33363b', { kind: 'metal' }), 0, -.029, 0, W.flap), n = box(.30, .0022, .002, M.metal, 0, -.045, .0022, W.flap); q.userData.moves = n.userData.moves = true; } // slot and its hinged flap
  soft(.17, .078, .012, .004, shell, .19, .027, .234, v); // counter surround
  for (let i = 0; i < 5; i++) soft(.05, .026, .02, .004, key, -.257 + i * .058, -.05, .239, v); for (const x of [.12, .185]) { const k = cyl(.017, .019, .02, key, x, -.05, .243, v, 20); k.rotation.x = Math.PI / 2; const n = box(.003, .012, .002, pit, x, -.043, .2535, v); n.rotation.z = x > .15 ? -.5 : 0; } const lamp = cyl(.006, .006, .008, flat('#c8412f'), .262, -.05, .238, v, 10); lamp.rotation.x = Math.PI / 2;
  { const sym = canvasTex(580, 52, (c, w, h) => { c.clearRect(0, 0, w, h); c.fillStyle = '#24272b'; const tri = (x, d) => { c.beginPath(); c.moveTo(x - 8 * d, 16); c.lineTo(x + 9 * d, 26); c.lineTo(x - 8 * d, 36); c.fill(); }; tri(48, -1); tri(66, -1); tri(174, 1); tri(281, 1); tri(299, 1); c.fillRect(396, 17, 18, 18); c.beginPath(); c.arc(522, 26, 10, 0, 7); c.fill(); }); // back, play, forward, stop, record
    const q = new T.Mesh(new T.PlaneGeometry(.29, .026), withFog(new T.MeshLambertMaterial({ map: sym, transparent: true, depthWrite: false }))); q.position.set(-.141, -.05, .2496); v.add(q); }
  for (let i = 0; i < 9; i++) for (const x of [-.3305, .3305]) box(.002, .07, .008, pit, x, .01, -.16 + i * .022, v); // side vents
  W.count = new T.Mesh(new T.PlaneGeometry(.15, .065), new T.MeshBasicMaterial({ color: '#fff' })); W.count.position.set(.19, .027, .2412); v.add(W.count);
  // reel deck
  const k = W.deck = new T.Group(); k.position.set(-.36, .95, -2.3); g.add(k); const plate = lam('#59615f', { kind: 'metal' }), rim = lam('#3b4140', { kind: 'metal' }), oxide = lam('#4a3022'), lead = lam('#b9bdbd', { kind: 'metal' }); soft(.66, .68, .09, .006, rim, 0, 0, -.007, k); soft(.636, .656, .016, .004, plate, 0, 0, .044, k);
  for (const x of [-.29, .29]) for (const y of [-.3, .3]) { const q = cyl(.013, .014, .008, M.metal, x, y, .054, k, 14); q.rotation.x = Math.PI / 2; box(.017, .0028, .002, M.black, x, y, .0585, k).rotation.z = x * 3 + y; } // screws
  for (const x of [-.27, .27]) { const q = cyl(.02, .02, .036, lead, x, -.075, .068, k, 18); q.rotation.x = Math.PI / 2; const e = cyl(.026, .026, .004, lead, x, -.075, .087, k, 18); e.rotation.x = Math.PI / 2; } // guide rollers
  soft(.2, .072, .044, .006, rim, 0, -.118, .07, k); soft(.176, .02, .006, .002, lead, 0, -.137, .093, k); for (const x of [-.128, .128]) { const q = cyl(.009, .009, .034, lead, x, -.092, .067, k, 12); q.rotation.x = Math.PI / 2; } // head cover and pins
  { const rib = (a, b, c, d) => { const l = Math.hypot(c - a, d - b), m = box(.0022, l, .013, oxide, (a + c) / 2, (b + d) / 2, .078, k); m.rotation.z = Math.atan2(a - c, d - b); }; rib(-.306, .118, -.29, -.075); rib(-.27, -.096, -.128, -.102); rib(-.128, -.102, .128, -.102); rib(.128, -.102, .27, -.096); rib(.29, -.075, .316, .118); } // the tape, running from reel to reel
  { const dial = canvasTex(272, 160, (c, w, h) => { const f = c.createLinearGradient(0, 0, 0, h); f.addColorStop(0, '#e2d6ab'); f.addColorStop(1, '#c4b588'); c.fillStyle = f; c.fillRect(0, 0, w, h); c.lineWidth = 3; const arc = (a, b, col) => { c.strokeStyle = col; c.beginPath(); c.arc(w / 2, 172, 122, a, b); c.stroke(); }; arc(-2.35, -1.2, '#2a2620'); arc(-1.2, -.8, '#a33a2c'); for (let i = 0; i <= 10; i++) { const a = -2.35 + i * .155, l = i % 5 ? 9 : 16; c.strokeStyle = a > -1.22 ? '#a33a2c' : '#2a2620'; c.beginPath(); c.moveTo(w / 2 + 122 * Math.cos(a), 172 + 122 * Math.sin(a)); c.lineTo(w / 2 + (122 + l) * Math.cos(a), 172 + (122 + l) * Math.sin(a)); c.stroke(); } c.fillStyle = '#2a2620'; c.font = 'bold 30px Arial, Helvetica, sans-serif'; c.textAlign = 'center'; c.fillText('VU', w / 2, 112); });
    soft(.194, .124, .016, .005, M.black, .17, -.24, .056, k); const gl = new T.Mesh(new T.PlaneGeometry(.17, .1), flat('#fff', { map: dial })); gl.position.set(.17, -.24, .0645); k.add(gl); const nd = new T.Group(); nd.position.set(.17, -.293, .067); nd.rotation.z = .62; k.add(nd); W.needle = nd; box(.0028, .082, .002, M.black, 0, .043, 0, nd).userData.moves = true; soft(.05, .016, .008, .003, M.black, .17, -.292, .068, k);
    for (let i = 0; i < 3; i++) { const x = -.23 + i * .075, q = cyl(.021, .024, .026, M.black, x, -.245, .064, k, 24); q.rotation.x = Math.PI / 2; const e = cyl(.014, .014, .003, lead, x, -.245, .078, k, 20); e.rotation.x = Math.PI / 2; const n = box(.0026, .017, .002, M.cream, 0, 0, 0, k); n.position.set(x + .012 * Math.sin(i - .8), -.245 + .012 * Math.cos(i - .8), .0802); n.rotation.z = .8 - i; for (let a = 0; a < 7; a++) { const t = -2.2 + a * .733; box(.0018, .006, .001, M.cream, x + .032 * Math.sin(t), -.245 + .032 * Math.cos(t), .0526, k).rotation.z = -t; } } }
  W.reels = [[-.16, .15], [.17, .15]].map(([x, y]) => { const r = new T.Group(); r.position.set(x, y, .08); k.add(r); const a = cyl(.15, .15, .02, M.copper, 0, 0, 0, r, 48); a.rotation.x = Math.PI / 2; const e = cyl(.155, .155, .008, M.metal, 0, 0, .02, r, 48); e.rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) { const h = cyl(.042, .042, .01, M.black, Math.cos(i * 2.094) * .085, Math.sin(i * 2.094) * .085, .026, r, 24); h.rotation.x = Math.PI / 2; } const c = cyl(.022, .024, .02, M.dark, 0, 0, .03, r, 18); c.rotation.x = Math.PI / 2; for (let i = 0; i < 3; i++) box(.005, .02, .006, M.metal, Math.sin(i * 2.094) * .014, Math.cos(i * 2.094) * .014, .04, r).rotation.z = -i * 2.094; r.traverse(o => { o.userData.moves = true; }); return r; });
  // battery, set down crooked, wired straight into the reel deck
  const b = new T.Group(); b.position.set(-.76, .7, -1.7); b.rotation.y = .36; g.add(b); W.battery = b; { const red = lam('#a33a2c', { kind: 'clean' }), lead = lam('#a7abad', { kind: 'metal' }); soft(.296, .2, .196, .007, M.black, 0, -.002, 0, b); soft(.31, .034, .21, .007, red, 0, .108, 0, b); soft(.31, .02, .21, .005, M.black, 0, -.09, 0, b); soft(.2, .012, .042, .004, red, 0, .128, .066, b);
    for (let i = 0; i < 6; i++) { cyl(.0115, .0125, .01, M.black, -.08 + i * .032, .138, .066, b, 14); box(.014, .002, .003, red, -.08 + i * .032, .1435, .066, b); } for (const x of [-.09, .09]) cyl(.028, .032, .012, lead, x, .129, 0, b, 18); // filler caps and lead posts
    for (const z of [-.0985, .0985]) for (let i = 0; i < 17; i++) box(.007, .13, .006, M.black, -.128 + i * .016, .005, z, b); for (const x of [-.1485, .1485]) for (let i = 0; i < 7; i++) box(.006, .13, .007, M.black, x, .005, -.06 + i * .02, b);
    wire([[-.135, .125, -.075], [-.12, .15, -.082], [0, .16, -.085], [.12, .15, -.082], [.135, .125, -.075]], .0065, M.black, b, 16); // carrying strap
}
  // jumper clamps: two bent copper jaws with teeth, crossing at a bolt with a spring round it, and rubber grips; the cable goes into the end of one grip
  const red = lam('#b23527', { kind: 'wire' }), blackGrip = lam('#26282b', { kind: 'wire' }), brassy = lam('#c08a52', { kind: 'metal' }), steel = lam('#a9afb4', { kind: 'metal' }), ends = {};
  const strip = (pts, w, d, mat, parent) => { const c = new T.CatmullRomCurve3(pts.map(([x, y]) => new T.Vector3(x, y, 0))), n = 22, L = [], Q = []; for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n); L.push([p.x - t.y * w / 2, p.y + t.x * w / 2]); Q.unshift([p.x + t.y * w / 2, p.y - t.x * w / 2]); } const o = new T.Shape(); [...L, ...Q].forEach(([x, y], i) => i ? o.lineTo(x, y) : o.moveTo(x, y)); const e = .0008, g = smooth(new T.ExtrudeGeometry(o, { depth: d - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 1 })); g.translate(0, 0, e - d / 2); const m = new T.Mesh(g, mat); parent.add(m); return m; };
  const clip = (x, grip, side) => { const c = new T.Group(); c.position.x = x; c.rotation.z = side * .10; c.position.y = .15; b.add(c); cyl(.019, .022, .05, M.metal, x, .15, 0, b, 24);
    for (const s of [-1, 1]) { const q = turned([[0, -.041], [.0085, -.041], [.0098, -.037], [.0092, -.022], [.0100, 0], [.0094, .022], [.0106, .036], [.0088, .042], [0, .043]], grip, s * .0322, .15, 0, c, 28); q.rotation.z = -s * .27; q.scale.z = 1.85; } // these six pieces keep the wear of everything after them as it was
    const k = seed, p = new T.Group(); c.add(p); for (const s of [-1, 1]) { const J = [[.0205, -.008], [.031, -.002], [.0395, .016], [.039, .038], [.027, .058], [.0135, .078], [.018, .1], [.026, .125], [.033, .152]].map(([a, h]) => [s * a, h]); strip(J, .0034, .03, brassy, p);
      for (let i = 0; i < 6; i++) { const t = box(.0062, .0062, .0036, brassy, s * .0208, -.0075, -.0125 + i * .005, p); t.rotation.z = Math.PI / 4; }
      for (const z of [-.0162, .0162]) { const o = new T.Shape(); o.moveTo(s * .041, .018); o.quadraticCurveTo(s * .043, .046, s * .022, .066); o.lineTo(s * .009, .083); o.quadraticCurveTo(0, .09, -s * .008, .078); o.quadraticCurveTo(-s * .009, .064, s * .006, .058); o.quadraticCurveTo(s * .027, .044, s * .032, .018); o.closePath(); const m = new T.Mesh(new T.ExtrudeGeometry(o, { depth: .0014, bevelEnabled: true, bevelSize: .0005, bevelThickness: .0004, bevelSegments: 1, curveSegments: 8 }), brassy); m.position.z = z + (s > 0 ? .0008 : -.0014) - .0004; p.add(m); }
    }
    { const y = .074; const bolt = cyl(.0038, .0038, .043, steel, 0, y, 0, p, 14); bolt.rotation.x = Math.PI / 2; for (const z of [-1, 1]) { const h = cyl(.0078, .0078, .0042, steel, 0, y, z * .0205, p, z > 0 ? 24 : 6); h.rotation.x = Math.PI / 2; } box(.011, .0016, .001, M.black, 0, y, .0228, p).rotation.z = .5 + x * 9;
      const w = [[.026, y + .043, -.012], [.012, y + .012, -.0125]]; for (let i = 0; i <= 44; i++) { const a = i / 44 * Math.PI * 9 + .6; w.push([Math.cos(a) * .0088, y + Math.sin(a) * .0088, -.0118 + i * .000535]); } w.push([-.012, y + .012, .0125], [-.026, y + .043, .012]); wire(w, .0013, steel, p, 240); }
    const at = new T.Vector3(side * .0435, .191, 0); ends[x] = { c, at, out: new T.Vector3(side * .0605, .252, 0) }; { const boot = turned([[.0125, -.012], [.0185, -.004], [.0192, .004], [.0168, .022], [.0158, .024]], grip, side * .0445, .195, 0, p, 24); boot.rotation.z = -side * .27; } wearCoords(p); seed = k; };
  clip(-.09, red, -1); clip(.09, blackGrip, 1); b.updateMatrixWorld(true); const pole = (x, k = 'at') => ends[x].c.localToWorld(ends[x][k].clone()).toArray();
  const tape = [lam('#c9c2ae'), lam('#4c4f52'), M.copper];
  // jumper cables with plenty of slack. Red, with a thin copper wire beside it, hangs over the end of the desk outside the lamp; black lies on the desk inside it
  { const rp = pole(-.09), hang = [pole(-.09, 'out'), [-.955, 1.085, -1.715], [-1.0, .99, -1.78], [-.992, .70, -1.89], [-1.0, .575, -1.99], [-.996, .57, -2.09], [-.965, .66, -2.2], [-.87, .775, -2.28], [-.68, .82, -2.3]]; wire([rp, ...hang], .0155, red, g, 72); wire([rp, ...hang.map(([x, y, z], i) => i === hang.length - 1 ? [x, .765, z] : [x + .019, y - .021, z - .004])], .007, M.copper, g, 72);
    wire([pole(.09), pole(.09, 'out'), [-.622, 1.075, -1.80], [-.655, .95, -1.885], [-.70, .70, -1.945], [-.703, .609, -2.03], [-.712, .607, -2.13], [-.755, .632, -2.225], [-.765, .69, -2.29], [-.68, .72, -2.3]], .0155, M.black, g, 72);
    for (const y of [.82, .765, .72]) { const q = cyl(.022, .022, .018, M.metal, -.697, y, -2.3, g, 12); q.rotation.z = Math.PI / 2; } for (let i = 0; i < 55; i++) rnd(); } // sockets; the spare draws keep later random choices where they were
  // the same five colours as the ring: loose out of the back of the VCR, two messy loops on its lid, then one bundle into the side of the deck
  const cols = ['#26282b', '#b4693a', '#c9ccc8', '#a8392b', '#3f7050'].map(c => lam(c, { kind: 'wire' })); 
  { const pts = [[.4, .7, -2.26], [.41, .72, -2.38], [.42, .83, -2.4], [.4, .86, -2.3]]; for (let i = 0; i <= 14; i++) { const u = i / 14, a = -.75 + u * 10.4, k = 1 - .3 * u; pts.push([.23 + .235 * k * Math.cos(a) + .02 * Math.sin(i * 2.3), .826 + .055 * u + .012 * Math.sin(i * 1.9), -2.055 + .16 * k * Math.sin(a) + .012 * Math.sin(i * 3.1)]); }
    pts.push([.15, .95, -2.24], [.12, 1.03, -2.29], [.05, 1.04, -2.3], [-.06, 1.02, -2.3]);
    const c = bundle(pts, t => .015 + .03 * clamp(1 - t / .13) + .007 * Math.sin(t * 17) ** 2, 13, .0095, cols, g, 200);
    for (const [t, m] of [[.2, tape[0]], [.47, tape[1]], [.74, tape[0]], [.93, tape[1]]]) { const a = cyl(.031, .029, .05, m, 0, 0, 0, g, 9); a.position.copy(c.getPointAt(t)); a.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), c.getTangentAt(t)); }
    const q = cyl(.042, .042, .03, M.metal, -.02, 1.022, -2.3, g, 14); q.rotation.z = Math.PI / 2; }
  // breaker switch
  const s = new T.Group(); s.position.set(.74, 1.02, -2.1); g.add(s); soft(.09, .95, .06, .005, M.wood, 0, -.2, -.05, s); soft(.2, .34, .08, .007, M.metal, 0, .02, 0, s); soft(.176, .316, .008, .003, lam('#a3a9ae', { kind: 'metal' }), 0, .02, .041, s); soft(.076, .23, .014, .004, M.black, 0, .02, .044, s); for (const x of [-.07, .07]) for (const y of [-.115, .155]) { const q = cyl(.0085, .009, .006, M.metal, x, y, .047, s, 12); q.rotation.x = Math.PI / 2; box(.012, .002, .0015, M.black, x, y, .0505, s).rotation.z = x * 9 + y * 4; } W.lever = new T.Group(); W.lever.position.set(0, -.03, .06); s.add(W.lever); soft(.034, .25, .022, .005, M.metal, 0, .11, .02, W.lever); const kn = turned([[0, -.068], [.02, -.067], [.03, -.06], [.035, -.045], [.036, .045], [.03, .06], [.02, .067], [0, .068]], lam('#b0382b'), 0, .24, .03, W.lever); kn.rotation.z = Math.PI / 2;
  const nl = new T.Mesh(new T.PlaneGeometry(.27, .16), withFog(new T.MeshLambertMaterial({ map: label(256, 152, [['NOT', 46, 62], ['YET', 108, 62]], '#c9a878'), side: T.DoubleSide }))); nl.position.set(-.01, .37, .05); nl.rotation.z = .06; W.notYet = nl; s.add(nl); s.traverse(o => { o.userData.hit = 'switch'; });
  // shelf with dust outlines, and the tape
  const old = (x, y, z, a, m) => { const o = new T.Group(); o.position.set(x, y, z); o.rotation.y = a; g.add(o); soft(.36, .045, .205, .004, M.black, 0, 0, 0, o); box(.3, .002, .13, m, 0, .0235, 0, o); box(.24, .024, .002, m, 0, 0, .1035, o); }; // two worn, unlabelled tapes underneath
  old(-.34, .613, -1.62, .1, M.cream); old(-.33, .659, -1.63, -.13, lam('#b7a98c')); { const q = cyl(.05, .05, .045, lam('#8a8f93'), -.33, .705, -1.7, g, 20); cyl(.027, .027, .047, M.black, -.33, .705, -1.7, g, 14); }
  const sh = new T.Group(); sh.position.set(-.33, .722, -1.62); sh.rotation.set(.36, .05, 0); g.add(sh);
  const t = W.tape = new T.Group(); soft(.36, .045, .205, .004, M.black, 0, 0, 0, t); box(.3, .003, .003, lam('#3a3d42'), 0, -.004, .1015, t); const lb = new T.Mesh(new T.PlaneGeometry(.33, .175), withFog(new T.MeshLambertMaterial({ map: label(512, 272, [['720', 92, 156], ['Theory of', 186, 52], ['Computation', 236, 52]], '#d9d0ba') }))); lb.rotation.x = -Math.PI / 2; lb.position.y = .024; t.add(lb); S.add(t); t.traverse(o => { o.userData.hit = 'tape'; });
  sh.updateMatrixWorld(true); W.home = { p: sh.localToWorld(new T.Vector3(0, 0, 0)), q: sh.quaternion.clone() }; t.position.copy(W.home.p); t.quaternion.copy(W.home.q);
  { const m = new T.Group(); m.position.set(-.7, .607, -1.44); m.rotation.y = .34; g.add(m); const c = (a, b, l, mat, x) => { const q = cyl(a, b, l, mat, x, 0, 0, m, 14); q.rotation.z = Math.PI / 2; }; c(.016, .016, .115, lam('#cfd2cf', { kind: 'clean' }), .03); c(.0168, .0168, .075, M.black, -.062); c(.0145, .0145, .012, M.black, .092); box(.05, .004, .006, M.black, -.055, .018, 0, m); } // marker, cap on
  { const n = new T.Group(); n.position.set(.79, .592, -1.74); n.rotation.y = -.2; g.add(n); box(.34, .016, .44, M.cream, 0, .008, 0, n); const seed0 = seed, pg = canvasTex(1024, 1320, (c, w, h) => { c.scale(2, 2); w /= 2; h /= 2; c.fillStyle = '#efe5bd'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(90,130,170,.38)'; c.lineWidth = 2; for (let y = 96; y < h; y += 34) { c.beginPath(); c.moveTo(0, y); c.lineTo(w, y); c.stroke(); } c.strokeStyle = 'rgba(190,70,60,.45)'; c.beginPath(); c.moveTo(62, 0); c.lineTo(62, h); c.stroke(); c.fillStyle = '#5a3a2a'; c.fillRect(0, 0, w, 40);
      // pencil: drawn on its own sheet, then speckled so the paper shows through
      const sheet = document.createElement('canvas'); sheet.width = 1024; sheet.height = 1320; const k = sheet.getContext('2d'); k.scale(2, 2); k.strokeStyle = k.fillStyle = '#3d3d44'; k.lineCap = k.lineJoin = 'round';
      const line = (P, lw = 2.2) => { for (const q of [1, .55]) { k.globalAlpha = q; k.lineWidth = lw * q; k.beginPath(); P.forEach(([x, y], n) => k[n ? 'lineTo' : 'moveTo'](x + (rnd() - .5) * 1.8, y + (rnd() - .5) * 1.8)); k.stroke(); } k.globalAlpha = 1; };
      const SYM = { // each is drawn in a box one unit high: [width, strokes]
        iff: [1.0, [[[.1, -.3], [.9, -.3]], [[.27, -.45], [.1, -.3], [.27, -.15]], [[.73, -.45], [.9, -.3], [.73, -.15]]]], not: [.62, [[[.1, -.36], [.5, -.36], [.5, -.16]]]], ql: [.3, [[[.1, -.4], [.1, -.8], [.3, -.8]]]], qr: [.34, [[[.02, -.8], [.22, -.8], [.22, -.4]]]],
        then: [.95, [[[.1, -.37], [.76, -.37]], [[.1, -.23], [.76, -.23]], [[.64, -.5], [.86, -.3], [.64, -.1]]]], nprov: [.95, [[[.1, -.62], [.1, 0]], [[.1, -.31], [.82, -.31]], [[.3, -.06], [.64, -.56]]]], sub: [.8, [[[.66, -.6], [.34, -.6], [.16, -.48], [.14, -.34], [.2, -.22], [.36, -.13], [.66, -.13]], [[.14, .05], [.66, .05]]]] };
      const write = (x, y, z, ...T) => { for (const t of T) if (SYM[t]) { for (const P of SYM[t][1]) line(P.map(([a, b]) => [x + a * z, y + b * z]), z * .055); x += SYM[t][0] * z; } else { const up = t[0] === '^' ? .36 : t[0] === '_' ? -.16 : 0, q = up ? z * .68 : z, v = up ? t.slice(1) : t; k.font = `${q}px Pencil, cursive`; k.fillText(v, x, y - up * z); k.lineWidth = .5; k.strokeText(v, x, y - up * z); x += k.measureText(v).width; } return x; };
      write(82, 96, 50, 'Gödel'); line([[82, 106], [176, 103]]);
      write(100, 160, 46, 'G ', 'iff', ' ', 'not', 'Prov(', 'ql', 'G', 'qr', ')'); write(100, 218, 42, 'T consistent ', 'then', ' T ', 'nprov', ' G'); write(100, 270, 42, 'and T ', 'nprov', ' Con(T)');
      write(82, 344, 50, 'Toda'); line([[82, 354], [160, 351]]);
      const e = write(100, 416, 54, 'PH ', 'sub', ' P', '^#P'); k.save(); k.translate(e + 34, 414); k.rotate(-.06); write(0, -20, 42, 'game'); write(0, 20, 42, 'theory ?'); k.restore();
      // the levels of the hierarchy, stacked
      const lv = (n, y) => { write(150, y, 32, 'Σ', '_' + n); write(262, y, 32, 'Π', '_' + n); }; write(216, 638, 32, 'P'); lv(1, 582); lv(2, 520); for (const [a, b] of [[[212, 618], [184, 592]], [[236, 618], [260, 592]]]) line([a, b], 1.8);
      line([[166, 556], [166, 528]], 1.8); line([[278, 556], [278, 528]], 1.8); line([[184, 560], [256, 526]], 1.8); line([[256, 560], [184, 526]], 1.8); for (const y of [486, 474, 462]) { line([[222, y], [223, y + 1]], 3.4); }
      k.globalCompositeOperation = 'destination-out'; for (let n = 0; n < 16000; n++) { k.globalAlpha = .25 + rnd() * .5; k.fillRect(rnd() * w, 44 + rnd() * h, .5 + rnd() * .7, .5 + rnd() * .7); }
      c.drawImage(sheet, 0, 0, w, h); }); seed = seed0; for (let n = 0; n < 150; n++) rnd(); // keeps every later random choice where it was
    const pp = new T.Mesh(new T.PlaneGeometry(.335, .435), withFog(new T.MeshLambertMaterial({ map: pg }))); pp.rotation.x = -Math.PI / 2; pp.position.y = .0172; n.add(pp); n.traverse(o => { o.userData.hit = 'pad'; }); }
  // eject button: a small sloped box lying on the desk, two thin wires to the player
  { const n = new T.Group(); n.position.set(.4, .59, -1.6); n.rotation.y = .1; g.add(n); const W2 = .19, D = .19, lo = .022, hi = .062, e = .005, o = new T.Shape(); o.moveTo(-D / 2 + e, e); o.lineTo(D / 2 - e, e); o.lineTo(D / 2 - e, lo - e); o.lineTo(-D / 2 + e, hi - e); o.closePath(); const bg = new T.ExtrudeGeometry(o, { depth: W2 - 2 * e, bevelEnabled: true, bevelSize: e, bevelThickness: e, bevelSegments: 3 }); bg.translate(0, 0, e - W2 / 2); bg.rotateY(-Math.PI / 2); n.add(new T.Mesh(smooth(bg, .6), lam('#c9c3b2', { kind: 'clean' }))); for (const x of [-.082, .082]) for (const z of [-.082]) { const q = cyl(.005, .005, .003, M.metal, x, .0598, z, n, 12); q.rotation.x = .2; }
    const top = new T.Group(); top.position.set(0, (lo + hi) / 2, 0); top.rotation.x = Math.atan((hi - lo) / D); n.add(top); turned([[.036, .004], [.037, .011], [.041, .013], [.046, .011], [.049, .004], [.049, -.004]], M.metal, 0, 0, -.036, top); W.eject = turned([[0, .0135], [.012, .013], [.024, .0112], [.031, .0078], [.0345, .002], [.035, -.013]], lam('#2f6fc0', { kind: 'plastic' }), 0, .02, -.036, top);
    const strip = canvasTex(320, 120, (c, w, h) => { c.fillStyle = '#e6dcc0'; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(120,100,60,.10)'; for (let x = 0; x < w; x += 7) c.fillRect(x, 0, 2, h); c.fillStyle = '#1c1a1a'; c.font = '78px Marker, "Comic Sans MS", cursive'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('EJECT', w / 2, h / 2 + 5, w * .9); });
    const tp = new T.Mesh(new T.PlaneGeometry(.168, .063), withFog(new T.MeshLambertMaterial({ map: strip }))); tp.rotation.set(-Math.PI / 2, 0, .035); tp.position.set(0, .0015, .052); top.add(tp);
    const pad = box(.3, .14, .27, new T.MeshBasicMaterial({ visible: false }), 0, .05, 0, n); pad.userData.ghost = true; n.traverse(o => { o.userData.hit = 'eject'; }); // a larger unseen target, for fingers
    bundle([[.405, .612, -1.685], [.425, .603, -1.74], [.49, .603, -1.785], [.565, .603, -1.84], [.592, .604, -1.95], [.575, .625, -2.03], [.525, .648, -2.06]], () => .0056, 11, .0045, [lam('#2b2d30', { kind: 'wire' }), lam('#c9ccc8', { kind: 'wire' })], g, 90); } // one twisted pair, kept outside the player
  // soft shade where things meet the desk
  { const t = canvasTex(64, 64, (c, w) => { const im = c.createImageData(w, w); for (let y = 0; y < w; y++) for (let x = 0; x < w; x++) { const f = v => ease(Math.min(v, 63 - v) / 17); im.data.set([14, 8, 5, 255 * f(x) * f(y)], (y * w + x) * 4); } c.putImageData(im, 0, 0); }), m = flat('#fff', { map: t, transparent: true, opacity: .62, depthWrite: false }), q = W.pools = new T.Group(); g.add(q);
    for (const [x, z, w, d, a = 0] of [[.2, -2.06, .80, .60], [-.36, -2.3, .80, .25], [-.76, -1.7, .43, .32, .36], [-.335, -1.62, .47, .31, .02], [.4, -1.6, .26, .26, .1], [.79, -1.74, .42, .52, -.2], [-.84, -1.97, .26, .26], [.74, -2.15, .19, .16], [1.6, -.4, .34, .43, -1.22], [1.72, 0, .36, .16, -1.42], [-.70, -1.44, .20, .07, .34]]) { const o = new T.Mesh(new T.PlaneGeometry(w, d), m); o.rotation.set(-Math.PI / 2, 0, a); o.position.set(x, .5912, z); q.add(o); } }
  W.hint = glow('#ffcf74', .62, 0, 0, 0, S, .16); W.hint.material.depthTest = false;
  // work lamp, so the tape is readable at night
  { const base = [-.84, .6, -1.97], elbow = [-.93, 1.04, -1.98], head = new T.Vector3(-.66, 1.24, -1.78), dir = new T.Vector3(.1, .6, -1.55).sub(head).normalize(); cyl(.075, .085, .025, M.dark, base[0], .605, base[2], g); between(base, elbow, .014, M.metal, g); between(elbow, head.toArray(), .012, M.metal, g); cyl(.022, .022, .03, M.dark, ...elbow, g, 10);
    const hd = W.hat = turned([[0, .05], [.03, .045], [.058, .02], [.08, -.03], [.093, -.066], [.097, -.069], [.1, -.065], [.088, -.03], [.066, .02], [.05, .04], [.036, .05], [.03, .075], [0, .078]], M.dark, ...head.toArray(), g, 40); hd.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), dir); W.lamp = new T.SpotLight('#ffd49a', 0, 6, .78, .55, 1.4); W.lamp.position.copy(head).addScaledVector(dir, .05); W.lamp.target.position.copy(head).addScaledVector(dir, 1); W.lamp.castShadow = true; W.lamp.shadow.mapSize.set(1024, 1024); W.lamp.shadow.camera.near = .08; W.lamp.shadow.camera.far = 6; W.lamp.shadow.bias = -.002; W.lamp.shadow.normalBias = .01; W.lamp.shadow.radius = 3; g.add(W.lamp, W.lamp.target); W.bulb = cyl(.075, .075, .006, new T.MeshBasicMaterial({ color: '#fff', fog: false }), 0, -.044, 0, hd, 40); }
  { const f = new T.Group(); f.position.set(1.72, .59, .0); f.rotation.y = -1.42; g.add(f); const t = new T.Group(); t.rotation.x = -.2; f.add(t); // frame, tilted back on its stand
    const pic = new T.TextureLoader().load('macdonald.jpg'); pic.colorSpace = T.SRGBColorSpace; pic.anisotropy = 4;
    soft(.274, .334, .024, .007, lam('#6b4326', { kind: 'wood' }), 0, .165, -.002, t); box(.235, .295, .006, lam('#c9a24c'), 0, .165, .01, t); const m = new T.Mesh(new T.PlaneGeometry(.215, .27), new T.MeshBasicMaterial({ map: pic, color: '#d8d2c6', fog: false })); m.position.set(0, .165, .0145); t.add(m); W.photo = m; box(.05, .24, .01, M.dark, 0, .1, -.13, f).rotation.x = .38;
    const b = new T.Group(); b.position.set(1.6, .594, -.4); b.rotation.y = -1.22; g.add(b); const cover = canvasTex(256, 360, (c, w, h) => { c.fillStyle = '#23402f'; c.fillRect(0, 0, w, h); c.strokeStyle = c.fillStyle = '#d3ad5a'; c.lineWidth = 4; c.strokeRect(16, 16, w - 32, h - 32); c.lineWidth = 1.5; c.strokeRect(25, 25, w - 50, h - 50); c.textAlign = 'center'; c.font = 'bold 33px Georgia, serif'; c.fillText('PHANTASTES', 128, 104, 192); c.font = 'italic 21px Georgia, serif'; c.fillText('A Faerie Romance', 128, 138, 190); c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; c.moveTo(128, 212); c.quadraticCurveTo(128 + 44 * Math.cos(a + .5), 212 + 44 * Math.sin(a + .5), 128 + 40 * Math.cos(a), 212 + 40 * Math.sin(a)); } c.stroke(); c.font = '22px Georgia, serif'; c.fillText('George MacDonald', 128, 310, 190); });
    box(.25, .036, .345, M.cream, .004, .024, 0, b); box(.262, .007, .36, lam('#23402f'), 0, .003, 0, b); box(.262, .007, .36, lam('#23402f'), 0, .045, 0, b); box(.01, .048, .36, lam('#1c3326'), -.131, .024, 0, b); const cv = new T.Mesh(new T.PlaneGeometry(.26, .358), withFog(new T.MeshLambertMaterial({ map: cover }))); cv.rotation.x = -Math.PI / 2; cv.position.y = .0495; b.add(cv);
    for (const [q, h] of [[f, 'photo'], [b, 'book']]) q.traverse(o => { o.userData.hit = h; }); }
  // ring of twisted wire and the portal inside it
  const o = W.ring = new T.Group(); o.position.set(1.85, 1.28, -2.9); o.rotation.y = -.42; g.add(o);
  o.updateMatrixWorld(true); { const up = [[.052, -.84, .85], [.05, -.865, .52], [.05, -.865, .28], [.062, -.80, .07]], pts = [...up], N = 30, gap = .24; for (let i = 0; i <= N; i++) { const a = -Math.PI / 2 + gap + (Math.PI * 2 - gap * 2) * i / N, r = .72 + .007 * Math.sin(a * 3 + 1) + .004 * Math.sin(a * 7 + 2); pts.push([Math.cos(a) * r, Math.sin(a) * r, .01 * Math.sin(a * 4 + .7)]); } pts.push(...up.map(([x, y, z]) => [-x, y, z]).reverse());
    const c = bundle(pts, t => .034 + .003 * Math.sin(t * 19), 15, .0135, cols, o, 280), Y = new T.Vector3(0, 1, 0);
    const wrap = (t, len, rad, m) => { const a = cyl(rad, rad * .97, len, m, 0, 0, 0, o, 16); a.position.copy(c.getPointAt(t)); a.quaternion.setFromUnitVectors(Y, c.getTangentAt(t)); };
    for (const [t, l, q, m] of [[.2, .075, .052, 0], [.4, .06, .052, 1], [.6, .06, .052, 1], [.8, .075, .052, 0]]) wrap(t, l, q, tape[m]);
    for (const a of [3.93, 5.5]) { const q = box(.1, .13, .1, M.pale, Math.cos(a) * .72, Math.sin(a) * .72, 0, o); q.rotation.z = a; } // where the props hold it
    const tie = cyl(.062, .058, .05, tape[1], 0, -.835, .14, o, 12); tie.scale.set(1.75, 1, .8); tie.rotation.x = 1.1; // the two legs taped together
  }
  for (const x of [-1, 1]) { between([x * .62, -1.7, .1], [x * .5, -.5, 0], .032, M.wood, o); between([x * .5, -1.7, -.6], [x * .56, -.42, 0], .026, M.wood, o); }
  W.portal = new T.Mesh(new T.CircleGeometry(.7, 56), new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { m: { value: new T.TextureLoader().load('portal.jpg') }, t: U.time, k: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec2 u;uniform sampler2D m;uniform float t,k;void main(){vec2 p=u-.5;float r=length(p)*2.,a=atan(p.y,p.x);float edge=k*1.08+.02*sin(a*3.+t*.6);float in_=smoothstep(edge,edge-.16,r);float w=(1.-k)*.05+.006;
    vec2 q=u+w*vec2(sin(u.y*14.+t*.9),cos(u.x*12.+t*.7));vec3 c=texture2D(m,q).rgb;c=mix(vec3(.26,.33,.36),c,smoothstep(.35,1.,k));c+=vec3(.22,.26,.24)*smoothstep(edge-.3,edge,r)*.5;gl_FragColor=vec4(c,in_*step(.001,k));}` })); W.portal.position.copy(o.position); W.portal.rotation.copy(o.rotation); W.portal.userData.hit = 'portal'; g.add(W.portal);
}

/* ---------- corner shading (High and up), soft glow and sun rays (Extra high and up): see post.js ---------- */
let post = null; const near = [];
function buildPost() { post = makePost(T, R); const m = o => { o.traverse(q => { if (q.isMesh && !q.userData.ghost && !(Array.isArray(q.material) ? q.material[0] : q.material).transparent) near.push(q); }); }; for (const o of S.children) if (![W.sky, W.sea, W.mist, W.mist2, ...(W.veils || []), W.motes, W.landMesh].includes(o) && !o.userData.land) m(o); }
const GLOW = { morning: { strength: .16, from: .88, rays: .34, ray: .74 }, day: { strength: .12, from: .94, rays: .2, ray: .86 }, evening: { strength: .17, from: .86, rays: .34, ray: .72 }, night: { strength: .30, from: .74, rays: .10, ray: .5 }, holiday: { strength: .12, from: .94, rays: .15, ray: .86 } };
const sunRay = { dir: null, color: new T.Color(), power: 0 };
function draw(cam) {
  const q = LEVELS[level]; if (q.ao) post.occlude(S, cam, { samples: q.ao, scale: q.aoRes, moving: R.shadowMap.needsUpdate || spin > 0, mark: f => near.forEach(f) }); else post.plain();
  R.render(S, cam); if (q.glow && post.ok) { const g = GLOW[tod]; sunRay.dir = U.sunDir.value; sunRay.color.set(TIMES[tod].sun); sunRay.power = g.rays; sunRay.from = g.ray; post.glow(cam, { strength: g.strength * (1 + .25 * (q.glow - 1)), from: g.from, sun: sunRay }); }
}

/* ---------- graphics setting ---------- 
   px: most screen pixels per page pixel. over: draw finer than a coarse screen. ao: corner shading samples. fine: closer surface detail and livelier water and fog. grass: how many more blades. motes: specks in the air */
const LEVELS = {
  ultra: { px: 2, over: 1.5, env: 1, ao: 28, aoRes: 1, shadow: 6144, lamp: 2048, wisps: true, glow: 2, fine: 1, grass: 3, motes: 420 }, xhigh: { px: 2, over: 1, env: 1, ao: 20, aoRes: .75, shadow: 4096, lamp: 2048, wisps: true, glow: 1, fine: .7, grass: 1, motes: 160 },
  high: { px: 2, over: 1, env: 1, ao: 14, aoRes: .6, shadow: 3072, lamp: 1024, wisps: true }, medium: { px: 1.25, over: 1, env: 1, shadow: 2048, lamp: 1024, wisps: true }, low: { px: .85, over: 1, env: 0, shadow: 1024, lamp: 0, wisps: false } };
let gfx = LEVELS[store.get('graphics')] ? store.get('graphics') : 'auto', level = gfx === 'auto' ? 'high' : gfx, trim = 0;
function setLevel(v) { level = v; const q = LEVELS[v]; trim = 0; U.env.value = q.env; U.fine.value = q.fine || 0; W.grass.visible = W.lowGrass.visible = v !== 'low'; W.mist2.visible = q.wisps;
  while (W.extra.length < (q.grass || 0)) W.extra.push(W.blades(700 + W.extra.length * 37, 2600, .45)); W.extra.forEach((g, i) => { g.visible = i < (q.grass || 0); }); W.veils.forEach(o => { o.visible = !!q.fine; }); W.motes.visible = !!q.motes; W.motes.geometry.instanceCount = q.motes || 0;
  W.lamp.castShadow = !!q.lamp; for (const [k, n] of [[W.sun.shadow, Math.min(q.shadow, R.capabilities.maxTextureSize)], [W.lamp.shadow, q.lamp || 1024]]) if (k.mapSize.x !== n) { k.mapSize.set(n, n); k.map?.dispose(); k.map = null; } W.sun.shadow.radius = 2.5 * Math.sqrt(q.shadow / 3072); R.shadowMap.needsUpdate = true; size(); }
const gov = governor({ level: () => level, auto: () => gfx === 'auto', lower: v => { setLevel(v); tellLevel(); }, fewer: () => { if (LEVELS[level].px - trim > .5) { trim += .15; size(); } } });
// Auto times a few frames before the first picture is shown. Phones stay at High or below
function autoLevel() { const small = Math.min(innerWidth, innerHeight) < 500 || (navigator.deviceMemory || 8) <= 4; if (holiday) { hgo('stand', true); H.move.f(1); hframe(0); } else look(0); const got = measure(R, { set: setLevel, draw: () => { C.rotation.y += .0004; draw(C); }, top: small ? 'high' : 'ultra' }); W.auto = got; gov.fresh(); }
function tellLevel() { $('gfx').options[0].textContent = gfx === 'auto' && ready ? `Auto (${NAMES[level]})` : 'Auto'; }
function chooseLevel(v) { gfx = LEVELS[v] ? v : 'auto'; $('gfx').value = gfx; if (ready) { if (gfx === 'auto') autoLevel(); else setLevel(gfx); } else level = gfx === 'auto' ? 'high' : gfx; gov.fresh(); tellLevel(); }
// the 720 house inside the ring asks for the choice here, and says when it was changed there
let later = null; window.__graphics = v => { if (v === undefined) return gfx; if (v !== 'auto' && !LEVELS[v]) return gfx; store.set('graphics', v); later = v; return v; };
// and what Auto found out here, so that it needn't find out again there
window.__level = () => (ready ? level : null);
$('gfx').value = gfx; $('gfx').onchange = e => { store.set('graphics', e.target.value); chooseLevel(e.target.value); };

function setTime(name) {
  tod = name; const p = TIMES[name], night = name === 'night', dusk = name === 'evening'; U.fogY.value = p.fogY + (p.deep || 0); U.envTop.value.set(p.top); U.envLow.value.set(p.low); U.envGnd.value.set(p.gnd).multiplyScalar(night ? .5 : .75); S.fog.color.set(p.fog); S.fog.density = night ? .0042 : .0034; const d = new T.Vector3(...p.sunAt).normalize();
  const s = W.sky.material.uniforms; s.a.value.set(p.top); s.b.value.set(p.low); s.s.value.set(p.sun); s.d.value.copy(d); s.n.value = night ? 1 : 0; const e = W.sea.material.uniforms; e.c.value.set(p.sea); e.l.value.set(p.low); e.s.value.set(p.sun); e.d.value.copy(d);
  W.mist.position.set(0, p.fogY + .3, 0); W.mist2.position.set(0, p.fogY + 1.5, 0); W.veils.forEach((o, i) => o.position.set(0, p.fogY + [2.5, .8][i], 0)); U.mistCol.value.set(p.fog).lerp(new T.Color('#fff'), night ? .06 : .22); U.shade.value.set(p.shade); U.sunCol.value.set(p.sun).multiplyScalar(night ? .35 : 1); U.sunDir.value.copy(d); for (const o of W.puffs) { o.position.set(o.userData.x, p.fogY + 1.1 + (o.userData.i % 3) * .35 + o.userData.h, o.userData.z); o.material.color.copy(U.mistCol.value); o.material.opacity = night ? .32 : .5; } W.sun.color.set(p.sun); W.sun.intensity = p.si; W.sun.position.set(...p.key).normalize().multiplyScalar(40).add(W.sun.target.position); W.fill.color.set(p.amb); W.fill.intensity = p.fill; R.shadowMap.needsUpdate = true; W.hemi.color.set(p.amb); W.hemi.groundColor.set(p.gnd); W.hemi.intensity = p.ai;
  W.porch.material.color.set(night || dusk ? '#ffe2ae' : '#8d8a80'); W.porchGlow.visible = night || dusk; W.under.visible = night; W.lamp.intensity = night ? 5.5 : dusk ? 2.6 : 0; W.photo.material.color.set(night ? '#7f8794' : '#e2dccf'); W.bulb.material.color.set(night || dusk ? '#ffe6b8' : '#8f8b80'); W.porchLight.intensity = night ? 3.4 : dusk ? 2.2 : 0; W.litBase = night ? 1 : dusk ? .95 : 0; setLit(1);
}
function setLit(v) { const k = W.litBase ? v * W.litBase : (1 - v) * .9; W.lit.material.color.set('#3d464d').lerp(new T.Color('#ffc56a'), k); W.litGlow.material.opacity = k * (tod === 'night' ? .38 : .22); }
function drawCount(n) { const t = canvasTex(128, 56, (c) => { c.fillStyle = '#071410'; c.fillRect(0, 0, 128, 56); c.fillStyle = '#6fe3b0'; c.font = 'bold 44px ui-monospace,Menlo,Consolas,monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(String(n).padStart(4, '0'), 64, 30); }); W.count.material.map = t; W.count.material.needsUpdate = true; }

/* ---------- state and actions ---------- */
let state = 'idle', view = 0, yaw = 0, pitch = 0, yawTo = 0, pitchTo = 0, dolly = 0, spin = 0, litT = -1, leverT = -1, tl = null, visits = 0, running = false, ready = false;
const VIEWS = [['Look left', .74, .02], ['', 0, 0], ['Look right', -.9, -.1], ['The far end of the desk', -1.38, -.35], ['The notepad', -.36, -.66]]; // the notepad is reached by its own button, not by looking left or right
const say = (short, full) => { $('live').textContent = full || short; };
const TIMEWORD = { morning: 'Early morning. The fog sits low.', day: 'Daytime.', evening: 'Evening, in low golden light.', night: 'Night. A few dim lights glow under the fog, and the bus has its porch light on.' };
function describe() {
  if (view === -1) return say('Half a bus, on a rock no bus could reach.', `To the left, half a yellow school bus stands on its nose on a spire of rock, lettered Malacandra County Schools, number 42, ${W.litBase ? 'with one lit window and a lamp over its door' : 'all its windows dark'}. From the edge beside you, a rope bridge with wooden planks hangs over the fog and runs to the bus door. Mountains rise behind.`);
  if (view === 1) return say('A beach, and open ocean.', 'To the right, far below, a beach curves away and waves roll in from an open ocean.');
  if (view === 2) return say('George MacDonald, and an old book.', 'At the far end of the desk are a framed photograph of George MacDonald, an old man with a long white beard, and an old green book, Phantastes. You can read the book free at Project Gutenberg.');
  if (view === 3) return say('Somebody’s working notes.', 'A lined yellow notepad with notes in pencil. First, Gödel: G if and only if not provable G; if T is consistent then T does not prove G; and T does not prove Con of T. Below that, Toda: P H is contained in P to the sharp P, and next to it, game theory, with a question mark. At the bottom is a sketch of the polynomial hierarchy: P, then Sigma 1 and Pi 1, then Sigma 2 and Pi 2, then dots going up.');
  if (state === 'open') return say('The ring holds another place.', 'The ring holds another place: a small brick building on a wet street at night. A green door, one lamp.');
  say('A tape waits on the desk.', `You stand on a high rock ledge above fog and sea. ${TIMEWORD[tod]} In front of you is a machine wired together from junk, with a ring of twisted wire standing to its right. A cable runs left from it, over two bare poles that rise out of the fog, to half a yellow bus standing on its nose on a spire of rock, a huge telescope poking out of the cut end. A videotape on the desk is labelled 720, Theory of Computation. A marker lies in front of the battery, and by the switch is a notepad with pencil notes. A blue button labelled eject sits in front of the VCR, wired to it. The VCR counter reads ${visits}.`);
}
// these buttons are only for keyboards and screen readers: each stays out of sight until it has keyboard focus
function buttons() {
  const a = $('acts'), had = document.activeElement?.dataset?.k; a.textContent = ''; const add = (k, t, f) => { const b = document.createElement('button'); b.textContent = t; b.dataset.k = k; b.onclick = f; a.append(b); };
  if (state === 'open') add('go', 'Step through', () => act('portal')); else if (state === 'idle') add('go', 'Play the 720 tape', () => act('tape'));
  if (state === 'open') add('eject', 'Eject the tape', () => act('eject'));
  if (view === 3) add('left', 'Look up', () => look(0)); else if (view > -1) add('left', view === 1 ? 'Look ahead' : view === 2 ? 'Look back' : 'Look left', () => look(view - 1)); if (view < 2) add('right', view === -1 ? 'Look ahead' : view === 1 ? 'Look at the end of the desk' : 'Look right', () => look(view + 1));
  if (view === 2) { const l = document.createElement('a'); l.href = 'https://www.gutenberg.org/ebooks/325'; l.target = '_blank'; l.rel = 'noopener'; l.textContent = 'Read Phantastes on Project Gutenberg'; l.dataset.k = 'book'; a.append(l); }
  if (view === 0 && state !== 'playing') { add('pad', 'Look at the notepad', () => look(3)); add('switch', 'Pull the switch marked “Not yet”', () => act('switch')); }
  (document.querySelector(`#acts [data-k="${had}"]`) || (had && a.querySelector('button')))?.focus?.({ preventScroll: true });
}
let zoom = 1, zoomTo = 1, lean = 0, leanTo = 0; // lean moves the head over the notepad
let from = 0; // where to go back to after leaning in
function look(v) { if (v > 1 && view < 2) from = view; view = v; zoomTo = v === 2 ? 2.3 : v === 3 ? (C.aspect < .9 ? 2.1 : 2.5) : 1; leanTo = v === 3 ? 1 : 0; [, yawTo, pitchTo] = VIEWS[v + 1]; describe(); buttons(); }
function act(what) {
  if (what === 'tape') { if (state === 'idle') play(); }
  else if (what === 'switch') { if (leverT < 0) { leverT = 0; tween(1.1, t => { W.lever.rotation.x = t < .3 ? ease(t / .3) * .75 : t < .45 ? .75 : .75 * (1 - ease((t - .45) / .55)); }, () => { leverT = -1; W.lever.rotation.x = 0; }); setTimeout(() => { snd.thump(70, .22, .6); dim(); }, 330); say('Clunk. Not yet.', 'The handle moves a little way, clunks and springs back. Across the gap, ' + flick()); } }
  else if (what === 'bus') { dim(); const t = flick(); say(t[0].toUpperCase() + t.slice(1)); }
  else if (what === 'book' && view === 2) $('acts').querySelector('[data-k=book]')?.click();
  else if (what === 'book' || what === 'photo') look(2);
  else if (what === 'pad' && state !== 'playing') look(view === 3 ? 0 : 3);
  else if (what === 'eject') { if (state === 'playing' || state === 'closing' || state === 'going') return; snd.thump(210, .07, .3); tween(.3, t => { W.eject.position.y = .02 - .011 * Math.sin(Math.PI * t); R.shadowMap.needsUpdate = true; }, () => { W.eject.position.y = .02; }); if (state === 'open') eject(); else say('Click. No tape is in the player.'); }
  else if (what === 'portal' && state === 'open') step();
}
const flick = () => W.litBase ? 'the light in the bus window dims, then returns.' : 'a light comes on in the bus window, then goes out.';
function dim() { if (litT >= 0) return; litT = 0; tween(3.2, t => setLit(1 - .85 * Math.sin(Math.PI * ease(t))), () => { litT = -1; setLit(1); }, true); }

const tweens = new Set();
function tween(sec, f, done, soft) { const s = !motion && !soft ? .01 : sec; const o = { t: 0, s, f, done }; tweens.add(o); return o; }

function play() {
  state = 'playing'; if (view) look(0); buttons(); 
  say('…', 'The tape lifts off the desk, floats to the VCR and slides in with a clunk. A motor hums, the reels spin up and the cable pulls tight.');
  const marks = [[1.55, () => { snd.thump(95, .18, .6); snd.to('world', .3, .5); }], [1.95, () => snd.to('motor', .15, .25)], [2.6, () => { snd.twang(); if (C.aspect < 1.2) yawTo = -.52; }], [2.8, () => snd.to('pad', .042, .6)]]; tl = { t: 0, k: motion ? 1 : .12, marks };
}
const slot = new T.Vector3(.1, .7195, -1.62), inside = new T.Vector3(.1, .7195, -2.042), flatQ = new T.Mesh().quaternion.clone(), mid = new T.Vector3(.04, .98, -1.42);
// the flap follows the tape: pushed in by its front edge, dropping shut once it has passed
function setFlap() { const z = W.tape.position.z, on = Math.abs(W.tape.position.x - .1) < .01 && Math.abs(W.tape.position.y - slot.y) < .01; W.flap.rotation.x = on && z < slot.z - .001 ? 1.5 * ease(Math.min((-1.72 - z) / .05, (z + 2.035) / .05)) : 0; }
function timeline(dt) {
  if (!tl) return; tl.t += dt / tl.k; const u = tl.t, t = u < 1.2 ? u : u < 1.9 ? 1.2 + (u - 1.2) / 2 : u - .35; /* the tape takes twice as long through the slot */ while (tl.marks.length && t >= tl.marks[0][0]) tl.marks.shift()[1]();
  if (t < .7) { W.tape.position.lerpVectors(W.home.p, mid, ease(t / .7)); W.tape.quaternion.slerpQuaternions(W.home.q, flatQ, ease(t / .7)); } else if (t < 1.2) { W.tape.position.lerpVectors(mid, slot, ease((t - .7) / .5)); W.tape.quaternion.copy(flatQ); } else { W.tape.position.lerpVectors(slot, inside, ease((t - 1.2) / .35)); W.tape.visible = t < 1.55; }
  setFlap(); R.shadowMap.needsUpdate = true; spin = ease((t - 1.95) / 1.1); setSag(1 - .93 * ease((t - 2.55) / .35) + (t > 2.9 && t < 3.6 ? .05 * Math.sin((t - 2.9) * 14) * (1 - (t - 2.9) / .7) : 0)); W.portal.material.uniforms.k.value = ease((t - 2.8) / 1.4);
  if (t >= 4.2) { tl = null; setSag(.07); state = 'open'; describe(); buttons(); }
}
function eject() {
  if (state !== 'open') return; state = 'closing'; snd.to('motor', 0, .4); snd.to('pad', 0, .4); snd.to('world', 1, .6); say('The ring empties.', 'The ring empties. The reels slow, the cable sags and the tape comes back out.');
  tween(1.1, t => { W.portal.material.uniforms.k.value = 1 - ease(t); spin = 1 - ease(t); setSag(.07 + .93 * ease(t)); }, () => { snd.thump(120, .1, .35); W.tape.visible = true; tween(1.7, t => { t = t * 1.7 - .4; if (t < .4) W.tape.position.lerpVectors(inside, slot, ease((t + .4) / .8)); else if (t < .75) W.tape.position.lerpVectors(slot, mid, ease((t - .4) / .35)); else { W.tape.position.lerpVectors(mid, W.home.p, ease((t - .75) / .55)); W.tape.quaternion.slerpQuaternions(flatQ, W.home.q, ease((t - .75) / .55)); } setFlap(); R.shadowMap.needsUpdate = true; }, home); }); buttons();
}
function home() { R.shadowMap.needsUpdate = true; state = 'idle'; if (view === 0) yawTo = pitchTo = 0; spin = 0; setSag(1); W.portal.material.uniforms.k.value = 0; W.tape.visible = true; W.tape.position.copy(W.home.p); W.tape.quaternion.copy(W.home.q); setFlap(); buttons(); }

/* ---------- through the portal: a dim haze, never white ---------- */
// fetch the house's page ahead of time, so that stepping through never waits for the network
function fetchHouse() { if (navigator.connection?.saveData) return; const l = document.createElement('link'); l.rel = 'prefetch'; l.href = '720.html'; document.head.append(l); }
function step() {
  state = 'going'; buttons(); say('You step into the ring. Everything dims to haze.'); view = 0; zoomTo = 1; leanTo = 0; yawTo = -.52; pitchTo = 0; tween(1, t => { dolly = ease(t); }); $('haze').classList.add('on'); snd.to('motor', 0, .3); snd.to('pad', 0, .8); snd.to('world', 0, .5);
  setTimeout(() => {
    const w = $('inside'), f = document.createElement('iframe'); f.title = 'The CSC 720 building'; f.allow = 'autoplay'; f.src = '720.html#gate'; w.hidden = false; w.prepend(f); running = false; $('back').focus();
    f.onload = () => { try { f.contentWindow.__up = true; const st = f.contentDocument.createElement('style'); st.textContent = '#leave{position:relative;top:-4px;left:166px}@media(max-width:760px){#leave{top:50px;left:-4px}}'; f.contentDocument.head.append(st); const q = i => f.contentDocument.getElementById(i), is = i => q(i).getAttribute('aria-pressed') === 'true'; if (is('sound') !== snd.on) q('sound').click(); if (is('motion') !== motion) q('motion').click(); f.contentDocument.addEventListener('click', e => { if (/^Leave 3D/.test(e.target.closest?.('button')?.textContent || '')) { e.preventDefault(); e.stopPropagation(); back(); } }, true); } catch { /* the Back button still works */ } w.classList.add('on'); }; // it opens on a sign of its own in the same colour as the haze, with a bar that shows how far it is
  }, motion ? 950 : 50);
}
addEventListener('message', e => { if (e.data?.ledge === 'away' && e.source === $('inside').querySelector('iframe')?.contentWindow) $('back').hidden = e.data.on; }); // the house has gone to spring break, which has a way back of its own
function back() { const w = $('inside'); try { const b = w.querySelector('iframe').contentDocument.getElementById('sound'), on = b.getAttribute('aria-pressed') === 'true'; if (b.getClientRects().length && on !== snd.on) { snd.mute(!on); setSound(); } } catch { /* keep as it was */ } w.classList.remove('on'); setTimeout(() => { w.querySelector('iframe')?.remove(); w.hidden = true; tweens.clear(); litT = leverT = -1; W.lever.rotation.x = 0; setLit(1); dolly = 0; home(); snd.to('world', 1, .8); if (later && later !== gfx) chooseLevel(later); later = null; start(); $('haze').classList.remove('on'); say('You are back on the ledge. The tape has ejected itself.'); buttons(); $('acts').querySelector('button')?.focus(); }, motion ? 800 : 0); }

/* ---------- spring break: index.html#break ----------
   The same ledge, seen from the lawn chair on the low shelf, always on a sunny morning. Choosing spring break on the 720 board leads here.
   It talks to the house with messages: see HANDOFF.md, "Spring break". */
const holiday = location.hash === '#break';
const HARDY = 'N. P. Hardy', NOTE = 'Dear whoever finds my notes,\nI took the number 42 bus to get away from the house. Don’t panic, I brought a towel. It dropped me right back where I started.\nI can see the desk from here, and the ring I walked through. I waved at the ring. I’m fairly sure it waved back.\nWish you were here. Oh. You are.';
const ABOUT = '42, “Don’t panic” and the towel are all from The Hitchhiker’s Guide to the Galaxy, a comic science fiction story by Douglas Adams. A towel is the most useful thing a traveler can carry, and 42 is the answer to life, the universe and everything. Nobody knows the question.';
const EXTRAS = null; // no list until there are real links; the book, the film reel and the radio are then only scenery. With links: { title, intro, parts: [[heading, 'watch' | 'read' | 'listen', [[words before, link text, address]]]], end }
const H = { at: 'stand', back: 'stand', p: new T.Vector3(), yaw: 0, pitch: 0, fov: 60, cats: [], t: 0, house: false };

const wave = (t, every, len, off = 0) => { const u = ((t + off) % every) / len; return u < 1 ? Math.sin(Math.PI * u) : 0; }, blink = (t, off) => 1 - .95 * wave(t, 5.3, .32, off);
// the cats are the house's own, from 720-building/src/rooms/animals.js, with fur for daylight
function catHead(b, p, k, fur, pale, open) {
  let ears, eyes = null; const h = b.loose(p, b => b.at(p, 0, () => { b.sphere('fur', .052 * k, [0, 0, 0], { color: fur, scale: [1.08, .92, .95], seg: 28, seg2: 20 }); b.sphere('fur', .024 * k, [0, -.016 * k, .042 * k], { color: pale, scale: [1.2, .75, .8] }); b.sphere('plain', .006 * k, [0, -.008 * k, .061 * k], { color: 0xa8706a, seg: 10, seg2: 8 });
    for (const s of [-1, 1]) for (const q of [-1, 0, 1]) b.cyl('plain', .0005 * k, .05 * k, [s * .042 * k, (-.018 + q * .005) * k, .05 * k], { rot: [0, s * -.4, Math.PI / 2 + s * q * .16], color: 0xd8d2c8, seg: 4 }); if (!open) for (const s of [-1, 1]) b.torus('plain', .011 * k, .0015 * k, [s * .021 * k, .009 * k, .044 * k], { rot: [0, s * .4, Math.PI], arc: Math.PI, color: 0x0c0a09, seg: 10, seg2: 5 });
    ears = [-1, 1].map(s => b.loose([s * .031 * k, .034 * k, 0], b => b.at([s * .031 * k, .034 * k, 0], [0, s * .3, s * -.22], () => { b.cyl('fur', .021 * k, .046 * k, [0, .02 * k, 0], { top: .002, seg: 14, color: fur }); b.cyl('plain', .012 * k, .034 * k, [0, .016 * k, .0095 * k], { top: .001, seg: 10, color: 0xa87a70 }); })));
    if (open) eyes = b.loose([0, .008 * k, 0], b => { for (const s of [-1, 1]) b.at([s * .021 * k, .008 * k, .041 * k], [0, s * .35, 0], () => { const r = .0115 * k; b.sphere('gloss', r, [0, 0, 0], { color: 0xb8c040, scale: [1, .8, .45] }); b.sphere('gloss', r * .9, [0, 0, r * .12], { color: 0x050505, scale: [.22, .75, .42], seg: 12, seg2: 8 }); }); }); })); return { h, ears, eyes };
}
function sleeper(b, p, ry, k, fur, pale) { let body, H2, tail; b.at(p, ry, () => {
  body = b.loose([0, 0, 0], b => { for (const [r, x, y, z, s] of [[.15, 0, .072, -.01, [1.18, .56, .86]], [.09, .1, .07, .01, [.95, .75, 1.05]], [.07, -.1, .066, .03, [1, .8, 1]]]) b.sphere('fur', r * k, [x * k, y * k, z * k], { color: fur, scale: s, seg: 30, seg2: 20 }); for (const z of [.075, .1]) b.sphere('fur', .026 * k, [(-.03 + z * .2) * k, .02 * k, z * 1.05 * k], { color: pale, scale: [1.9, .7, .8] }); });
  b.at([-.1 * k, .085 * k, .098 * k], [.22, -.2, .14], () => { H2 = catHead(b, [0, 0, 0], 1.22 * k, fur, pale, false); }); const Q = []; for (let i = 0; i <= 8; i++) { const a = -.5 + i * .3; Q.push([Math.cos(a) * .17 * k, .024 * k, Math.sin(a) * .135 * k]); } b.tube('fur', Q, .017 * k, { color: fur, n: 26, seg: 12 }); const e = Q[8], f = [e[0] - .075 * k, e[1] + .004, e[2] - .02 * k]; tail = b.loose(e, b => { b.tube('fur', [e, [e[0] - .035 * k, e[1] + .002, e[2] - .004 * k], f], .016 * k, { color: fur, n: 8, seg: 12 }); b.sphere('fur', .016 * k, f, { color: fur }); }); });
  return t => { body.scale.y = 1 + .035 * Math.sin(t * 1.5); H2.ears[1].rotation.x = -.5 * wave(t, 11, .5) - .35 * wave(t, 11, .35, 10.2); tail.rotation.y = .35 * wave(t, 8.5, 1.6) - .2 * wave(t, 8.5, 1.1, 6.8); }; }
function sitter(b, p, ry, k, fur, pale) { let H2, tail; b.at(p, ry, () => {
  b.lathe('fur', [[0, 0], [.085, .004], [.1, .04], [.094, .1], [.074, .16], [.058, .195], [.044, .225], [.036, .25], [0, .26]].map(q => q.map(v => v * k)), [0, 0, -.015 * k], { color: fur, seg: 36 }); b.sphere('fur', .056 * k, [0, .15 * k, .026 * k], { color: pale, scale: [1.0, 1.3, .92] }); b.sphere('fur', .043 * k, [0, .208 * k, .012 * k], { color: fur, scale: [1.05, 1.1, 1] });
  for (const s of [-1, 1]) { b.sphere('fur', .027 * k, [s * .031 * k, .155 * k, .052 * k], { color: fur, scale: [1, 1.3, 1] }); b.cyl('fur', .021 * k, .15 * k, [s * .03 * k, .085 * k, .062 * k], { top: .024 * k, rot: [-.1, 0, 0], color: fur, seg: 14 }); b.sphere('fur', .023 * k, [s * .03 * k, .014 * k, .082 * k], { color: pale, scale: [1, .65, 1.35] }); b.sphere('fur', .055 * k, [s * .06 * k, .045 * k, 0], { color: fur, scale: [.8, .85, 1.2] }); }
  b.at([0, .252 * k, .022 * k], 0, () => { H2 = catHead(b, [0, 0, 0], k, fur, pale, true); }); const Q = [[.03, .02, -.1], [.1, .016, -.06], [.12, .016, .03], [.07, .016, .1]].map(q => q.map(v => v * k)), e = Q[3], f = [e[0] - .07 * k, e[1], e[2] + .025 * k]; b.tube('fur', Q, .016 * k, { color: fur, n: 18, seg: 12 }); tail = b.loose(e, b => { b.tube('fur', [e, [e[0] - .035 * k, e[1], e[2] + .02 * k], f], .015 * k, { color: fur, n: 8, seg: 12 }); b.sphere('fur', .015 * k, f, { color: fur }); }); });
  return t => { H2.h.rotation.y = .32 * (ease(wave(t, 17, 6)) - ease(wave(t, 17, 4, 8))); H2.ears[0].rotation.x = -.45 * wave(t, 9, .4); H2.ears[1].rotation.x = -.45 * wave(t, 13, .4, 3); H2.eyes.scale.y = blink(t); tail.rotation.y = .4 * wave(t, 6.5, 1.4); }; }

function crate(b, w, h, d) { b.box('wood', [w - .02, h - .02, d - .02], [0, h / 2, 0], { color: 0x4a3828 }); const n = Math.round(h / .1); for (let i = 0; i < n; i++) { const y = (i + .5) * h / n; for (const s of [-1, 1]) { b.box('wood', [w, h / n - .012, .014], [0, y, s * d / 2], { color: 0xa8845c }); b.box('wood', [.014, h / n - .012, d], [s * w / 2, y, 0], { color: 0x9c7850 }); } } for (const x of [-1, 1]) for (const z of [-1, 1]) b.box('wood', [.045, h, .02], [x * (w / 2 - .03), h / 2, z * (d / 2 + .013)], { color: 0x8a6844 }); const m = Math.max(2, Math.round(d / .12)); for (let i = 0; i < m; i++) b.box('wood', [w + .02, .014, d / m - .006], [0, h + .001, -d / 2 + (i + .5) * d / m], { color: i % 2 ? 0xb08c62 : 0xa07c54 }); }
function postcard(b) { b.box('plain', [.306, .212, .002], [0, 0, -.0015], { color: 0xf0e6cc, bevel: 0 });
  b.label([.30, .206], 1500, (c, w, h) => { c.fillStyle = '#f0e6cc'; c.fillRect(0, 0, w, h); for (let i = 0; i < 2600; i++) { c.fillStyle = rnd() < .5 ? 'rgba(120,90,50,.05)' : 'rgba(255,255,255,.12)'; c.fillRect(rnd() * w, rnd() * h, 3, 2); } const D = w * .66; c.fillStyle = '#8a7a58'; c.fillRect(D, h * .06, 2, h * .88);
    const wrapT = (t, m) => t.split('\n').flatMap(p => { const o = []; let l = ''; for (const q of p.split(' ')) { if (l && c.measureText(l + ' ' + q).width > m) { o.push(l); l = q; } else l = l ? l + ' ' + q : q; } return [...o, l]; }); let s = 80, L; for (;; s *= .97) { c.font = `600 ${s}px Pencil, "Comic Sans MS", cursive`; L = wrapT(NOTE + '\n– ' + HARDY, D - w * .055); if (L.length * s * .98 < h * .92) break; } c.fillStyle = '#26304a'; c.textBaseline = 'alphabetic'; L.forEach((l, i) => { c.save(); c.translate(w * .03 + (l[0] === '–' ? w * .3 : 0), h * .035 + (i + .8) * s * .98); c.rotate(-.006 + (i % 3) * .004); c.fillText(l, 0, 0); c.restore(); });
    const X = w * .84, Y = h * .08, A = w * .115, B = h * .25; c.fillStyle = '#fbf4e0'; c.fillRect(X - 7, Y - 7, A + 14, B + 14); c.fillStyle = '#2d6f92'; c.fillRect(X, Y, A, B); c.fillStyle = '#ffe08a'; c.beginPath(); c.arc(X + A * .72, Y + B * .24, A * .13, 0, 7); c.fill(); c.fillStyle = '#e0ab28'; c.fillRect(X + A * .16, Y + B * .52, A * .68, B * .24); c.fillStyle = '#1b2226'; for (let i = 0; i < 4; i++) c.fillRect(X + A * (.21 + i * .15), Y + B * .56, A * .1, B * .08); for (const k of [.32, .7]) { c.beginPath(); c.arc(X + A * k, Y + B * .78, A * .08, 0, 7); c.fill(); }
    c.strokeStyle = 'rgba(40,30,30,.6)'; c.lineWidth = 3; for (const r of [.066, .05]) { c.beginPath(); c.arc(w * .775, h * .27, w * r, 0, 7); c.stroke(); } for (let i = 0; i < 4; i++) { c.beginPath(); for (let k = 0; k <= 24; k++) c.lineTo(w * (.83 + k * .006), h * (.2 + i * .035) + Math.sin(k * .8) * 5); c.stroke(); } c.fillStyle = '#3a3030'; c.textAlign = 'center'; c.font = `bold ${h * .075}px Arial, sans-serif`; c.fillText('42', w * .775, h * .295); c.textAlign = 'left';
    c.strokeStyle = '#8a7a58'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(w * .69, h * (.58 + i * .11)); c.lineTo(w * .96, h * (.58 + i * .11)); c.stroke(); } c.fillStyle = '#26304a'; ['Whoever', 'is next,', 'the lawn chair', 'below the ledge'].forEach((t, i) => { let z = h * .10; do c.font = `600 ${z *= .97}px Pencil, cursive`; while (c.measureText(t).width > w * .26); c.fillText(t, w * .695, h * (.565 + i * .11)); }); }, [0, 0, .0006]); }
// the three things that open the list, as in the house's rooms (720-building/src/rooms/finer.js)
const bookAt = b => b.at([0, .002, -.01], [-.14, 0, 0], () => { const c = 0x7a2622, g = (w, h, x, y) => b.box('brass', [w, h, .0016], [x, y, .0045], { bevel: 0 }); b.box('plain', [.186, .256, .036], [.004, .135, -.02], { color: 0xe0d4b0, bevel: 0 }); for (const z of [.001, -.041]) b.box('gloss', [.2, .27, .006], [0, .135, z], { color: c, bevel: .002 }); b.cyl('gloss', .0235, .27, [-.1, .135, -.02], { color: c }); for (const y of [.03, .085, .185, .24]) b.torus('gloss', .0235, .003, [-.1, y, -.02], { rot: [Math.PI / 2, 0, 0], color: c }); for (const s of [-1, 1]) { g(.16, .002, .006, .135 + s * .115); g(.002, .23, .006 + s * .08, .135); } b.torus('brass', .034, .0014, [.006, .15, .0045], { seg: 32, seg2: 5 }); for (let i = 0; i < 8; i++) b.sphere('brass', .008, [.006 + Math.cos(i * Math.PI / 4) * .019, .15 + Math.sin(i * Math.PI / 4) * .019, .004], { scale: [1, 1, .25] }); g(.07, .003, .006, .075); g(.045, .002, .006, .064); });
const reelAt = b => b.at([0, .152, 0], [-.1, 0, 0], () => { b.cyl('gloss', .118, .022, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], color: 0x2a201b, seg: 40 }); for (let i = 0; i < 4; i++) b.torus('gloss', .07 + i * .013, .0012, [0, 0, .011], { color: 0x5a4638, seg: 40, seg2: 4 }); const M = { color: 0xb4bcc0 }; for (const z of [-.015, .015]) { b.torus('plate', .144, .006, [0, 0, z], { ...M, seg: 48 }); b.torus('plate', .127, .003, [0, 0, z], { ...M, seg: 48, seg2: 6 }); for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4 + .3; b.box('plate', [.034, .1, .004], [Math.sin(a) * .087, Math.cos(a) * .087, z], { rot: [0, 0, -a], ...M, bevel: .0012 }); } b.cyl('plate', .044, .005, [0, 0, z], { rot: [Math.PI / 2, 0, 0], ...M, seg: 32 }); } b.cyl('brass', .017, .044, [0, 0, 0], { rot: [Math.PI / 2, 0, 0], seg: 20 }); b.box('gloss', [.008, .008, .003], [0, 0, .0215], { color: 0x0c0a08, bevel: 0 }); });
const radioAt = b => { b.box('wood', [.32, .2, .13], [0, .11, 0], { color: 0xa06a40, bevel: .019 }); b.box('wood', [.335, .014, .145], [0, .012, 0], { color: 0x5a4030, bevel: .004 }); b.cyl('cloth', .067, .006, [-.07, .115, .064], { rot: [Math.PI / 2, 0, 0], color: 0xb09868, seg: 32 }); b.torus('brass', .069, .004, [-.07, .115, .066], { seg: 40 }); for (let i = -3; i <= 3; i++) b.box('wood', [.006, 2 * Math.sqrt(.066 ** 2 - (i * .018) ** 2), .006], [-.07 + i * .018, .115, .069], { color: 0x6a4630, bevel: .0015 }); b.box('brass', [.114, .064, .006], [.078, .15, .064]); b.box('plain', [.1, .05, .004], [.078, .15, .067], { color: 0xf6dfae, bevel: 0 }); for (let i = 0; i < 9; i++) b.box('gloss', [.0014, i % 2 ? .01 : .018, .002], [.036 + i * .0105, .157, .0695], { color: 0x3a1c10, bevel: 0 }); b.box('gloss', [.0022, .044, .003], [.092, .15, .07], { color: 0xa02a1c, bevel: 0 }); for (const x of [.048, .108]) b.cyl('gloss', .017, .016, [x, .072, .072], { rot: [Math.PI / 2, 0, 0], top: .014, color: 0x2a1a12, seg: 20 }); wire2(b); };
const wire2 = b => b.cyl('steel', .0022, .34, [.13, .36, -.04], { rot: [0, 0, -.28], seg: 8 }); // its aerial

function buildHoliday(M) { own(6200, () => {
  const g = W.break = new T.Group(); g.position.copy(W.seat.position); g.rotation.copy(W.seat.rotation); S.add(g); g.updateMatrixWorld(true);
  const part = (x, z, ry, hit, fn, y = 0) => { const q = new T.Group(); q.position.set(x, y || ground(x, z), z); q.rotation.y = ry; g.add(q); const b = new Kit(q); fn(b); b.done(hit); return q; };
  // a crate with a mug on a chain, and the postcard
  part(.80, -.42, -.12, 'crate', b => { crate(b, .46, .42, .38); b.lathe('gloss', [[0, 0], [.044, 0], [.048, .1], [.042, .1], [.04, .085], [0, .085]], [.15, .43, -.10], { color: 0xf2ede0 }); b.cyl('gloss', .04, .002, [.15, .517, -.10], { color: 0x5a2c12, seg: 24 }); b.torus('gloss', .028, .007, [.202, .482, -.085], { color: 0xf2ede0, rot: [0, -.3, 0] }); for (let i = 0; i < 16; i++) { const u = i / 15; b.torus('brass', .013, .0032, [.225 + .018 * Math.sin(u * 3), .46 - .28 * u, -.08 + u * .07], { rot: [i % 2 ? 1.4 : 0, i % 2 ? .3 : .9, .6], seg: 12, seg2: 5 }); } b.torus('steel', .03, .008, [.245, .17, 0], { rot: [0, Math.PI / 2, 0], color: 0x4a4843, seg: 18 }); });
  H.card = part(.74, -.36, .10, 'note', b => b.at([0, 0, 0], [-Math.PI / 2 + .02, 0, 0], () => postcard(b)), 0); H.card.position.y = ground(.80, -.42) + .4335;
  // the book, the film reel and the radio, on a longer crate. The small sun has nine planets, like every orrery in the house
  { const x = 1.12, z = -1.22, r = -.50, y = ground(x, z) - .01, c = Math.cos(r), s = Math.sin(r), on = (u, v = 0) => [x + u * c + v * s, z - u * s + v * c]; part(x, z, r, 'crate', b => crate(b, 1.24, .40, .42), y); for (const [u, a, k, f] of [[-.42, .1, 'read', bookAt], [-.08, 0, 'watch', reelAt], [.32, -.1, 'listen', radioAt]]) part(...on(u, .02), r + a, EXTRAS ? k : 'crate', f, y + .409);
    const q = part(...on(-.25, .15), r, 'sun', b => { b.cyl('brass', .034, .010, [0, .005, 0], { seg: 28 }); b.cyl('brass', .004, .085, [0, .05, 0]); b.sphere('brass', .018, [0, .095, 0], { color: 0xf0c860 }); }, y + .409); H.arms = []; const b = new Kit(q), PL = [0x5a7cff, 0x58c070, 0xe8a040, 0xb070e0, 0xe06048, 0xd8dcd0]; for (let i = 0; i < 9; i++) { const e = .032 + .0125 * i, a = b.loose([0, .088 - i * .004, 0], b => { b.cyl('brass', .0011, e, [e / 2, .088 - i * .004, 0], { rot: [0, 0, Math.PI / 2], seg: 6 }); b.sphere('gloss', .0055 + (i * 5 % 3) * .0014, [e, .094 - i * .004, 0], { color: PL[i % 6] }); }); H.arms.push(a); } q.traverse(o => { o.userData.hit = 'sun'; }); }
  // the cats: one on a warm rock, three kittens about
  const stone = new T.Group(); g.add(stone); const sy = ground(-.62, -1.5); rock(.36, .26, .30, M.rock, -.62, sy + .10, -1.5, stone, 2); rock(.40, .17, .24, M.rock, .16, ground(.16, -1.45) + .05, -1.45, stone, 2); wearCoords(stone); g.updateMatrixWorld(true); const topOf = (x, z) => { const p = g.localToWorld(new T.Vector3(x, 3, z)); ray.set(p, new T.Vector3(0, -1, 0)); return g.worldToLocal(ray.intersectObjects([stone, W.shelf], true)[0].point.clone()).y; };
  const cat = (f, x, z, ry, k, c, d) => { const q = new T.Group(); q.position.set(x, topOf(x, z) - .012, z); g.add(q); const b = new Kit(q); H.cats.push(f(b, [0, 0, 0], ry, k, c, d)); b.done('cat'); };
  cat(sitter, -.62, -1.48, .35, 1.2, 0x4a4442, 0x6a625e); cat(sleeper, .02, -1.42, .5, .68, 0xc49a6c, 0xeadcc4); cat(sitter, .33, -1.46, -.25, .66, 0x8a8480, 0xe4ded4); cat(sitter, -.92, -.62, 1.0, .58, 0xc8874c, 0xf0e2cc);
  // land behind the desk, which nobody could see before, and mist round the foot of the rocks
  { const q = new T.PlaneGeometry(520, 260, 130, 70); q.rotateX(-Math.PI / 2); q.translate(-170, 0, 142); const p = q.attributes.position; for (let i = 0; i < p.count; i++) { const X = p.getX(i), k = clamp((X + 425) / 150), z = p.getZ(i), e = clamp((272 - z) / 60); p.setY(i, -24 + (island(X, z) + 24) * k * k * (3 - 2 * k) * e); } q.computeVertexNormals(); const m = new T.Mesh(q, W.landMesh.material); m.userData.land = true; S.add(m); wearCoords(m); }
  W.puffs.forEach((o, i) => { const [x, z, k, h] = [[-.6, -3.4, 7, .3], [-3.2, -1.8, 7, .2], [2.5, -4.5, 7, .3], [-2.4, .6, 6, .5], [-4, 3, 8, 0], [4, 1, 7, 0], [-7, -4, 7, -.6], [-9, 0, 8, -.6], [-1.8, -2.4, 5, .9]][i] || [0, 0, 0, 0]; Object.assign(o.userData, { x, z, h }); o.visible = k > 0; o.scale.set(k || 1, (k || 1) * .5, 1); });
  Object.assign(H, { views: views() }); }); }
const aim = (p, to, fov) => { const [x, y, z] = p, [a, b, c] = to; return { p: new T.Vector3(...p), yaw: Math.atan2(x - a, z - c), pitch: Math.atan2(b - y, Math.hypot(a - x, c - z)), fov }; };
function views() { const n = [H.card.position.x, H.card.position.y, H.card.position.z], flat1 = Math.sin(.10) * .09, tall = [0, .2, -.6]; return {
  stand: aim(spotAt(.92, 1.66, 1.62), spotAt(-.12, 1.12, -4), 62), sit: aim(spotAt(0, 1.13, .22), spotAt(.02, .74, -4), 62), up: aim(spotAt(0, 1.13, .22), tall, 19), note: aim(spotAt(n[0] + flat1, n[1] + .40, n[2] + .13), spotAt(n[0], n[1], n[2]), 34) }; }

const HSAY = {
  stand: () => ['Spring break.', 'Spring break, on a bright, sunny morning. You are standing on a low shelf of rock beside the half bus, number 42, that you could see from the desk on your first day. A striped lawn chair with a towel over its arm faces the way you came. Across the fog and above you is the ledge itself: the desk, the machine and the ring of wire, seen from behind, with a rope bridge hanging between it and the bus. A tea mug is chained to a crate beside the chair, with a postcard next to it. A book, a film reel and a radio sit on a longer crate, and beside them a tiny brass sun turns with nine planets. A cat sits on a warm rock and three kittens keep it company. There is nothing you have to do.'],
  sit: () => ['You sit in the lawn chair.', 'You lean back in the lawn chair and look up at the ledge. From down here it is a tall pillar of rock in the sun, with fog around its foot and the desk and the ring small on top.'],
  up: () => ['The ledge, from the other side.', 'A closer look at the ledge: the back of the tape machine, the battery and the lamp on the desk, the ring standing on its props, and the rope bridge tied to its edge.'],
  note: () => ['A postcard from ' + HARDY + '.', `A postcard on the crate, with a stamp of a yellow bus and a postmark that says 42. It is addressed to whoever is next, the lawn chair below the ledge. It says: “${NOTE.replaceAll('\n', ' ')}” It is signed ${HARDY}.`] };
function hbuttons() { const a = $('acts'), had = $('read').contains(document.activeElement) ? 'note' : document.activeElement?.dataset?.k; a.textContent = ''; const add = (k, t, f) => { const b = document.createElement('button'); b.textContent = t; b.dataset.k = k; b.onclick = f; a.append(b); };
  const n = H.at === 'note'; $('read').hidden = !n; if (!n) { if (H.at === 'stand') add('seat', 'Sit in the lawn chair', () => hgo('sit')); if (H.at === 'up') add('seat', 'Look at the whole view again', () => hgo('sit')); if (H.at === 'sit') { add('up', 'Look closer at the ledge', () => hgo('up')); add('stand', 'Get up from the chair', () => hgo('stand')); } add('note', 'Read the postcard on the crate', () => hact('note')); if (EXTRAS) add('read', 'Open the list of extras', () => hact('read')); add('cat', 'Say hello to the cats', () => hact('cat')); }
  const k = a.querySelector(`[data-k="${had}"]`) || (had && a.querySelector('button')); k?.focus?.({ preventScroll: true }); }
function hgo(at, first) { const v = H.views[at], a = { p: H.p.clone(), yaw: H.yaw, pitch: H.pitch, fov: H.fov }; if (at === 'note' && H.at !== 'note') H.back = H.at; H.at = at; const da = Math.atan2(Math.sin(v.yaw - a.yaw), Math.cos(v.yaw - a.yaw)); tweens.delete(H.move); drag = null;
  H.move = tween(first ? .01 : at === 'up' || H.at === 'up' ? 1 : 1.3, t => { t = ease(t); H.p.lerpVectors(a.p, v.p, t); H.yaw = a.yaw + da * t; H.pitch = a.pitch + (v.pitch - a.pitch) * t; H.fov = a.fov + (v.fov - a.fov) * t; }, () => { H.move = null; }); say(...HSAY[at]()); hbuttons(); if (at === 'note' && !first && document.activeElement?.closest?.('#acts, body') && H.keys) $('unread').focus(); }
function hact(k) {
  if (H.at === 'note') return k === 'note' || H.move ? undefined : hgo(H.back);
  if (k === 'seat') hgo(H.at === 'stand' ? 'sit' : 'stand'); else if (k === 'ledge') hgo(H.at === 'up' ? 'sit' : 'up'); else if (k === 'note') hgo('note'); else if (['read', 'watch', 'listen'].includes(k)) sheet(k); else if (k === 'cat') { H.t = Math.ceil(H.t / 17) * 17; say('The cats look pleased.'); } else if (H.at === 'up') hgo('sit'); else if (k === 'shelf' && H.at === 'sit') hgo('stand');
}
const el = (t, o = {}, ...k) => { const e = document.createElement(t); for (const a in o) e.setAttribute(a, o[a]); e.append(...k); return e; };
// a sheet of paper over the scene. Inside the house the outermost page shows it, because a link in a page within a page may be blocked
function paper(title, nodes, close = 'Close') { H.asked = document.activeElement; if (H.house && H.lifts) return parent.postMessage({ ledge: 'paper', title, html: el('div', {}, ...nodes).innerHTML }, '*'); const d = $('card'), h = el('h2', { id: 'card-title', tabindex: '-1' }, title); d.querySelector('.sheet').replaceChildren(h, ...nodes); $('card-close').textContent = close; d.showModal(); h.focus(); }
function sheet(first) { const ps = [...EXTRAS.parts].sort((a, b) => (b[1] === first) - (a[1] === first)); /* what you clicked comes first */ paper(EXTRAS.title, [el('p', {}, EXTRAS.intro), ...ps.flatMap(([t, , l]) => [el('h3', {}, t), el('ol', {}, ...l.map(([w, n, u]) => el('li', {}, w + ' ', el('a', { href: u, target: '_blank', rel: 'noopener' }, n), '.')))]), el('p', {}, EXTRAS.end)], 'Close the list'); }
// back to the 720 board. The house, if this page is inside it, takes it from here; otherwise open the house at the board
function goHome() { if (H.house) { parent.postMessage({ ledge: 'board', week: 'break' }, '*'); return; } $('dark').classList.add('on'); snd.to('world', 0, .3); setTimeout(() => { location.href = '720.html#spring-break'; }, motion ? 700 : 0); }
// the plain text page of 720 is one press away here too
function goPlain() { if (H.house) parent.postMessage({ ledge: 'plain', week: 'break' }, '*'); else location.href = '720.html'; }
function hframe(dt) { if (motion) { H.t += dt; H.cats.forEach((f, i) => f(H.t + i * 3.7)); } H.arms.forEach((a, i) => { a.rotation.y = i * 2.4 + H.t * .9 / (1 + i * .55); });
  C.position.copy(H.p); C.rotation.set(H.pitch, H.yaw, 0, 'YXZ'); const f = H.at === 'note' ? Math.max(H.fov, Math.atan(.42 / C.aspect) * 114.6) : H.fov + (C.aspect < .9 && H.at !== 'up' ? 14 : 0); /* a narrow screen still shows the whole postcard */ if (Math.abs(C.fov - f) > .01) { C.fov = f; C.updateProjectionMatrix(); } }
let ledgeParts = null; const onLedge = o => { if (!ledgeParts) { ledgeParts = new Set([W.ground, W.stem]); W.rig.traverse(q => ledgeParts.add(q)); } return ledgeParts.has(o); };
const hpick = () => [W.break, W.seat, W.rig, W.ground, W.stem, W.shelf, W.bus];
function hinput(e, pick) { let d = null; const lim = v => { const c = H.views[H.at], n = H.at === 'up' ? .3 : 1; H.yaw = clamp(v[0], c.yaw - 1.9 * n, c.yaw + 1.9 * n); H.pitch = clamp(v[1], c.pitch - .7 * n, c.pitch + .75 * n); };
  e.addEventListener('pointerdown', p => { H.keys = false; d = { x: p.clientX, y: p.clientY, yaw: H.yaw, pitch: H.pitch }; e.setPointerCapture(p.pointerId); }); e.addEventListener('pointermove', p => { if (!d) return; const dx = p.clientX - d.x, dy = p.clientY - d.y; if (Math.hypot(dx, dy) > 9) d.moved = true; if (d.moved && !H.move && H.at !== 'note') { const k = H.fov / 62; lim([d.yaw + dx * .004 * k, d.pitch + dy * .003 * k]); } });
  const up = p => { const m = d; d = null; if (!m || m.moved || p.type === 'pointercancel' || H.move) return; hact(pick(p)); }; e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up);
  addEventListener('keydown', k => { if (!running || k.target.closest?.('select, dialog')) return; H.keys = true; if (k.key === 'Escape') { if (H.at === 'note') hgo(H.back); else if (H.at === 'up') hgo('sit'); else if (H.at === 'sit') hgo('stand'); return; } const q = { ArrowLeft: [.3, 0], ArrowRight: [-.3, 0], ArrowUp: [0, .15], ArrowDown: [0, -.15] }[k.key]; if (!q || H.move || H.at === 'note') return; k.preventDefault(); const y = H.yaw, i = H.pitch; H.move = tween(.25, t => lim([y + q[0] * ease(t), i + q[1] * ease(t)]), () => { H.move = null; }); }); }
if (holiday) {
  $('ways').hidden = false; $('plain').onclick = goPlain; $('leave').hidden = $('reset').hidden = $('todl').hidden = true; $('home').onclick = goHome; $('unread').onclick = () => hgo(H.back); $('why').onclick = () => paper('What’s this about?', [el('p', {}, ABOUT)]); $('card-close').onclick = () => $('card').close(); $('card').addEventListener('click', e => { if (e.target === $('card')) $('card').close(); }); $('card').addEventListener('close', () => H.asked?.focus?.());
  addEventListener('message', e => { if (e.source !== parent || parent === window) return; const m = e.data || {}; if (m.ledge === 'house') { H.house = true; H.lifts = !!m.paper; if (ready) { if (typeof m.sound === 'boolean' && m.sound !== snd.on) $('sound').click(); if (typeof m.motion === 'boolean' && m.motion !== motion) $('motion').click(); } } else if (m.ledge === 'paper-closed') H.asked?.focus?.(); });
}

/* ---------- frame loop: capped at 30 a second, stops when hidden ---------- */
let last = 0;
function size() { const s = $('stage'), w = s.clientWidth, h = s.clientHeight; if (!w || !h) return; { const q = LEVELS[level], d = devicePixelRatio || 1; R.setPixelRatio(Math.min(Math.max(d, Math.min(d * q.over, 2)), q.px) - trim); } R.setSize(w, h, false); C.aspect = w / h; C.fov = C.aspect < .9 ? 80 : clamp(Math.atan(1.3 / C.aspect) * 114.6, 60, 74); C.updateProjectionMatrix(); }
function frame(now) {
  if (!running) return; requestAnimationFrame(frame); const gap = now - last; if (!gov.due(gap)) return; last = now; const dt = Math.min(gap / 1000, .1);
  gov.count(now);
  if (motion) { U.time.value += dt; for (const o of W.puffs) { const { x, i } = o.userData; o.position.x = x + Math.sin(U.time.value * .13 + i * 1.9) * 2.6; o.material.rotation = i * 1.3 + Math.sin(U.time.value * .07 + i) * .16; } }
  for (const o of [...tweens]) { o.t += dt; o.f(clamp(o.t / o.s)); if (o.t >= o.s) { tweens.delete(o); o.done && o.done(); } } timeline(dt);
  const f = motion ? 1 - Math.exp(-dt * 5) : 1; if (!drag) { yaw += (yawTo - yaw) * f; pitch += (pitchTo - pitch) * f; }
  if (Math.abs(zoom - zoomTo) > .002) { zoom += (zoomTo - zoom) * f; C.zoom = zoom; C.updateProjectionMatrix(); }
  lean = Math.abs(leanTo - lean) > .001 ? lean + (leanTo - lean) * f : leanTo;
  if (holiday) { hframe(dt); W.hint.visible = false; draw(C); return; }
  const P = C.aspect < .9; C.position.set(.06 + dolly * 1.58 + lean * .44, 1.66 - dolly * .37 - lean * .16, .12 - dolly * 2.68 - lean * 1.1); C.rotation.set((P ? -.12 : -.15) * (1 - dolly) + pitch, yaw, 0, 'YXZ');
  if (motion && spin > 0) { for (const r of W.reels) r.rotation.z -= dt * 2.2 * spin; }
  const h = state === 'idle' && view === 0; W.hint.visible = h; if (h) W.hint.position.copy(W.home.p); draw(C);
}
function start() { if (running) return; running = true; last = performance.now(); gov.rest(2500); size(); requestAnimationFrame(frame); }

/* ---------- input ---------- */
let drag = null;
function wireInput() {
  const e = R.domElement, pick = p => { const r = e.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((p.clientX - r.left) / r.width * 2 - 1, 1 - (p.clientY - r.top) / r.height * 2), C); for (const h of ray.intersectObjects(holiday ? hpick() : [W.rig, W.tape, W.bus], true)) { const k = holiday && onLedge(h.object) ? 'ledge' : h.object.userData.hit; if (!h.object.isMesh || !h.object.visible || (holiday && h.object === W.portal) || (k === 'portal' && state !== 'open')) continue; return k; } };
  let hovered = 0; e.addEventListener('pointermove', p => { if (drag || p.pointerType !== 'mouse' || p.timeStamp - hovered < 90) return; hovered = p.timeStamp; e.style.cursor = pick(p) ? 'pointer' : ''; }); // a hand over anything that does something
  if (holiday) { hinput(e, pick); watchPage(); return; }
  addEventListener('keydown', k => { if (!running || k.target.closest?.('select')) return; const d = { ArrowLeft: -1, ArrowRight: 1 }[k.key]; if (view > 1 && (d || k.key === 'Escape')) look(from); else if (d && Math.abs(view + d) < 2) look(view + d); });
  e.addEventListener('pointerdown', p => { drag = { x: p.clientX, y: p.clientY, yaw, pitch, moved: false }; e.setPointerCapture(p.pointerId); });
  e.addEventListener('pointermove', p => { if (!drag) return; const dx = p.clientX - drag.x, dy = p.clientY - drag.y; if (Math.hypot(dx, dy) > 9) drag.moved = true; if (drag.moved) { zoomTo = 1; leanTo = 0; yaw = clamp(drag.yaw + dx * .004, -1.8, 1.6); pitch = clamp(drag.pitch + dy * .003, -.5, .5); } });
  const up = p => { if (!drag) return; const m = drag.moved; drag = null; if (m) { yawTo = yaw; pitchTo = pitch; const v = yaw > .5 ? -1 : yaw < -1.15 ? 2 : yaw < -.5 ? 1 : 0; if (v !== view) { view = v; describe(); buttons(); } return; } if (p.type === 'pointercancel') return; const k = pick(p); if (k) act(k); else if (view > 1) look(from); }; // a click on nothing leans back out
  e.addEventListener('pointerup', up); e.addEventListener('pointercancel', up); watchPage();
}
function watchPage() {
  new ResizeObserver(size).observe($('stage'));
  document.addEventListener('visibilitychange', () => { if (!ready || $('world').hidden || !$('inside').hidden) return; if (document.hidden) { running = false; snd.ctx?.suspend(); } else { snd.ctx?.resume(); start(); } });
}
function setSound() { const ok = !snd.ctx || snd.ctx.state === 'running'; $('sound').textContent = !snd.on ? 'Sound off' : ok ? 'Sound on' : 'Sound blocked'; $('sound').setAttribute('aria-pressed', snd.on); }
const setMotion = () => { $('motion').textContent = motion ? 'Motion on' : 'Motion off'; $('motion').setAttribute('aria-pressed', motion); };
$('motion').onclick = () => { motion = !motion; setMotion(); }; $('sound').onclick = () => { snd.mute(snd.on); setSound(); };
$('leave').onclick = () => { running = false; $('world').hidden = true; $('start').hidden = false; snd.ctx?.suspend(); $('enter').focus(); };
$('back').onclick = back; $('tod').onchange = e => { setTime(e.target.value || clockTime()); describe(); };
$('reset').onclick = () => { store.del('visits'); visits = 1; store.set('visits', 1); drawCount(1); tl = null; tweens.clear(); litT = leverT = -1; W.lever.rotation.x = 0; setLit(1); if (state !== 'idle') { snd.to('motor', 0, .2); snd.to('pad', 0, .2); snd.to('world', 1, .3); } home(); look(0); };
let entering = false;
$('enter').onclick = async () => {
  if (entering && !ready) return; entering = true; // a second click while it is still being built
  snd.start(); snd.ctx?.resume(); $('start').hidden = true; $('world').hidden = false; setMotion(); setSound();
  try { if (!ready) { await Promise.race([Promise.all([document.fonts.load('40px Marker'), document.fonts.load('40px Pencil', 'Gödel ΣΠ')]), new Promise(r => setTimeout(r, 1500))]); build(); visits = (+store.get('visits') || 0) + (holiday ? 0 : 1); if (!holiday) store.set('visits', visits); drawCount(visits); setTime(holiday ? 'holiday' : clockTime()); wireInput(); buildPost(); ready = true; if (gfx === 'auto') autoLevel(); else setLevel(level); tellLevel(); if (!holiday) setTimeout(fetchHouse, 3000); } }
  catch (err) { console.error(err); $('world').hidden = true; entering = false; $('start').hidden = false; $('fail').hidden = false; if (holiday) { document.documentElement.classList.remove('brk'); $('dark').classList.remove('on'); if (parent !== window) parent.postMessage({ ledge: 'break-fail' }, '*'); } return; }
  if (holiday) { hgo('stand', true); size(); start(); requestAnimationFrame(() => requestAnimationFrame(() => { $('dark').classList.remove('on'); if (parent !== window) parent.postMessage({ ledge: 'break-ready' }, '*'); })); return; }
  start(); look(0); $('acts').querySelector('button')?.focus();
};
if (holiday) $('enter').click();
