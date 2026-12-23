/* Assil Mode : décor « l'atelier hors du temps ».
   Un seul shader plein écran (WebGL 1, script classique, fonctionne en file://).
   Le décor est entièrement calculé : ciel, lune en bouton pression, dunes de maille
   bouclée, arches de terre cuite, brume. Rien n'est posé sur la photo du vêtement. */
(function () {
  'use strict';
  var root = document.documentElement;
  var cv = document.getElementById('monde');
  if (!cv) return;
  var gl = null;
  try {
    gl = cv.getContext('webgl', { antialias: false, alpha: false, depth: false, stencil: false,
      preserveDrawingBuffer: false, powerPreference: 'low-power' });
  } catch (e) { gl = null; }
  if (!gl) return;

  var VS = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision highp float;',
    'uniform vec2 R;uniform float T;uniform vec2 M;uniform float S;uniform float P;uniform vec2 O;',
    'uniform vec3 aT,aB,aS,a1,a2,aM,aP;uniform vec4 aF;',
    'uniform vec3 bT,bB,bS,b1,b2,bM,bP;uniform vec4 bF;',
    'float h1(float x){return fract(sin(x*127.1)*43758.5453);}',
    'float h2(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
    'float n1(float x){float i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(h1(i),h1(i+1.),f);}',
    'float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);',
    ' return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}',
    'float fb1(float x){return n1(x)*.56+n1(x*2.13+3.1)*.28+n1(x*4.71+7.3)*.16;}',
    'float fb2(vec2 p){float v=0.,a=.5;for(int i=0;i<3;i++){v+=a*n2(p);p=p*2.03+1.7;a*=.5;}return v*1.14;}',
    /* profil de dune : crête plus vive d'un côté, comme une dune réelle */
    'float dune(float x){float v=fb1(x);return v*v*(1.6-.6*v);}',
    'vec3 scene(vec2 uv,vec3 sT,vec3 sB,vec3 sS,vec3 g1,vec3 g2,vec3 mi,vec3 sp,vec4 fx){',
    ' float asp=R.x/R.y;',
    ' vec3 col=mix(sB,sT,smoothstep(-.05,1.05,uv.y));',
    /* poussière minérale dans le ciel de nuit */
    ' vec2 sc=floor(uv*190.);float st=step(.9965,h2(sc))*fx.x*smoothstep(.3,.95,uv.y);',
    ' col+=st*(.35+.35*sin(T*1.7+h2(sc)*40.));',
    /* lune : un bouton pression (anneaux concentriques, cuvette centrale) */
    ' vec2 c=vec2((sp.x-.5)*asp-M.x*.025,sp.y+S*.05-M.y*.012);',
    ' float d=length(uv-c);float r=sp.z;float q=d/r;',
    ' float disc=smoothstep(r,r-1.6/R.y,d);',
    ' float rings=.5+.5*cos(q*22.);',
    ' float lip=smoothstep(.56,.64,q)*smoothstep(.86,.74,q);',
    ' vec3 snap=sS*(.86+.1*rings)-.14*lip*sS+.16*smoothstep(.3,0.,q)-.12*smoothstep(.95,1.,q);',
    ' vec3 ecl=sT*.55+sS*.05*rings+.05*lip;',
    ' vec3 discCol=mix(snap,ecl,fx.x);',
    ' col+=sS*exp(-max(d-r,0.)*12.)*(.22+fx.x*.55);',
    ' col=mix(col,discCol,disc);',
    ' col+=sS*fx.x*smoothstep(3./R.y,0.,abs(d-r))*.9;',
    ' vec3 aerial=mix(sB,mi,.35);',
    ' for(int i=0;i<4;i++){',
    '  float fi=float(i);float dp=(fi+1.)/4.;',
    '  float par=M.x*.05*dp+S*.12*dp*dp;',
    '  float sx=1.7-fi*.28;',
    '  float x=uv.x*sx+fi*13.7+par+T*.003*(fi+1.);',
    '  float base=.47-fi*.115+S*.20*dp*dp;',
    '  float amp=.09+.045*fi;',
    '  float d0=dune(x);float hh=base+amp*d0;',
    '  float e=.006;',
    '  float sl=(dune(x+e)-d0)/e*amp*sx;',
    '  float side=sign(c.x-uv.x);',
    '  float lit=clamp(.55+.45*sl*side*1.6,0.,1.);',
    '  float t=hh-uv.y;if(t<-.01&&(i!=1||fx.y<.01))continue;',
    /* maille : côtes parallèles à la crête + bouclettes */
    '  float ribF=120.+170.*dp;',
    '  float rib=.5+.5*sin(t*ribF+x*3.);',
    '  vec2 bp=vec2(x*70.,t*70.)*(1.+dp*1.4);',
    '  float bl=n2(bp)*.6+n2(bp*2.3)*.4;',
    '  float tex=.82+.12*rib+.2*(bl-.5);',
    '  vec3 lc=mix(g1,g2,lit)*tex;',
    '  lc*=mix(1.,.72,smoothstep(0.,.28,t));',
    /* chiné : mouchetures sombres comme la maille écrue */
    '  if(fx.w>1.5){float fl=smoothstep(.8,.9,n2(bp*3.4+11.))*smoothstep(.3,.6,n2(bp*.7+4.));lc=mix(lc,lc*.5,fl*.7);}',
    '  lc+=step(.9975,h2(floor(bp*1.3)))*step(.5,fx.w)*step(fx.w,1.5)*.35;',
    '  lc=mix(lc,aerial,(1.-dp)*.62);',
    '  float m=smoothstep(hh+1.5/R.y,hh-1.5/R.y,uv.y);',
    '  col=mix(col,lc,m);',
    /* arches de terre cuite, posées sur la deuxième dune */
    '  if(i==1&&fx.y>.01){',
    '   float ax=uv.x*1.15+par*.9+.37;float cell=floor(ax/.62);float lx=(fract(ax/.62)-.5)*.62;',
    '   float on=step(.38,h1(cell+2.));',
    '   float w=.07+.04*h1(cell+3.);float ah=.17+.16*h1(cell+5.);',
    '   float bx=(cell+.5)*.62;float by=base+amp*dune(((bx-.37-par*.9)/1.15)*sx+fi*13.7+par+T*.003*(fi+1.))-.02;',
    '   float top=by+ah-w;',
    '   float outer=max(step(abs(lx),w)*step(uv.y,top),step(length(vec2(lx,uv.y-top)),w));',
    '   float wi=w*.52;float ti=top-w*.18;',
    '   float inner=max(step(abs(lx),wi)*step(uv.y,ti),step(length(vec2(lx,uv.y-ti)),wi));',
    '   float arch=outer*(1.-inner)*step(by,uv.y)*on*fx.y;',
    '   float al=.55+.45*clamp(-lx/w*side,-1.,1.);',
    '   float vr=.5+.5*sin(lx*420.);',
    '   vec3 acol=mix(g1,g2*1.08,al)*(.86+.1*vr+.12*(n2(vec2(lx,uv.y)*160.)-.5));',
    '   acol=mix(acol,aerial,.22);',
    '   col=mix(col,acol,arch);',
    '  }',
    ' }',
    ' float mist=fb2(vec2(uv.x*2.2+T*.015,uv.y*5.-T*.01));',
    ' col=mix(col,mi,fx.z*smoothstep(.75,.0,uv.y-S*.08)*smoothstep(.35,.85,mist)*.85);',
    ' return col;',
    '}',
    'void main(){',
    ' vec2 uv=vec2((gl_FragCoord.x-.5*R.x)/R.y,gl_FragCoord.y/R.y);',
    ' vec3 A=scene(uv,aT,aB,aS,a1,a2,aM,aP,aF);',
    ' vec3 col=A;',
    ' if(P>.001){',
    '  vec3 B=scene(uv,bT,bB,bS,b1,b2,bM,bP,bF);',
    '  vec2 f=gl_FragCoord.xy/R;',
    '  float n=fb2(uv*4.)*.5+length((f-O)*vec2(R.x/R.y,1.))*.8;',
    '  float edge=P*1.7;',
    '  float k=smoothstep(edge-.05,edge,n);',
    '  col=mix(B,A,k);',
    /* le fil : une lisière claire qui détricote l'ancien monde */
    '  col=mix(col,vec3(.96,.92,.84),smoothstep(.012,0.,abs(n-edge+.02))*.8*(1.-P));',
    ' }',
    ' vec2 v=gl_FragCoord.xy/R-.5;col*=1.-dot(v,v)*.45;',
    ' col+=(h2(gl_FragCoord.xy+fract(T)*61.)-.5)*.03;',
    ' gl_FragColor=vec4(col,1.);',
    '}'
  ].join('\n');

  function sh(type, src) {
    var s = gl.createShader(type);
    gl.shaderSource(s, src); gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) { throw new Error(gl.getShaderInfoLog(s)); }
    return s;
  }
  var pr;
  try {
    pr = gl.createProgram();
    gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS));
    gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(pr));
  } catch (err) {
    if (window.console) console.warn('Décor WebGL indisponible :', err.message);
    return;
  }
  gl.useProgram(pr);
  var buf = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  var loc = gl.getAttribLocation(pr, 'p');
  gl.enableVertexAttribArray(loc);
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
  var U = {};
  ['R', 'T', 'M', 'S', 'P', 'O', 'aT', 'aB', 'aS', 'a1', 'a2', 'aM', 'aP', 'aF',
    'bT', 'bB', 'bS', 'b1', 'b2', 'bM', 'bP', 'bF'].forEach(function (n) { U[n] = gl.getUniformLocation(pr, n); });

  function hex(h) { return [parseInt(h.substr(1, 2), 16) / 255, parseInt(h.substr(3, 2), 16) / 255, parseInt(h.substr(5, 2), 16) / 255]; }
  /* T ciel haut, B ciel bas, S astre, 1/2 dune ombre/lumière, M brume, P position x,y,rayon,
     F : éclipse, arches, brume, matière (1 nuit minérale, 2 chiné) */
  var MONDES = {
    noir: { T: '#040507', B: '#1b1c21', S: '#ece6d9', g1: '#060607', g2: '#3a3a40', M: '#2b2c31', P: [.74, .73, .105], F: [1, 0, .32, 1] },
    brique: { T: '#2c0f0a', B: '#c46a49', S: '#ffd29a', g1: '#3f150e', g2: '#b4553f', M: '#e3a07c', P: [.27, .5, .13], F: [0, 1, .14, 0] },
    ecru: { T: '#c9c6bb', B: '#f2f0e8', S: '#fbfaf4', g1: '#a9a497', g2: '#f1eee5', M: '#f7f5ef', P: [.7, .76, .1], F: [0, 0, .85, 2] }
  };
  function put(prefix, w) {
    gl.uniform3fv(U[prefix + 'T'], hex(w.T)); gl.uniform3fv(U[prefix + 'B'], hex(w.B));
    gl.uniform3fv(U[prefix + 'S'], hex(w.S)); gl.uniform3fv(U[prefix + '1'], hex(w.g1));
    gl.uniform3fv(U[prefix + '2'], hex(w.g2)); gl.uniform3fv(U[prefix + 'M'], hex(w.M));
    gl.uniform3fv(U[prefix + 'P'], w.P); gl.uniform4fv(U[prefix + 'F'], w.F);
  }

  var calm = window.matchMedia('(prefers-reduced-motion: reduce)');
  var cur = root.getAttribute('data-color') || 'noir';
  put('a', MONDES[cur] || MONDES.noir);
  var mouse = [0, 0], mTarget = [0, 0], scroll = 0, prog = 0, trans = null, origin = [.5, .5];
  var scale = 1, w = 0, h = 0, t0 = performance.now(), running = false, visible = true, dirty = true;
  var slowFrames = 0;

  function size() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var small = window.innerWidth < 760;
    /* pixels CSS : 0,75 sur téléphone, 0,55 sur ordinateur (au-delà, l'oeil ne voit pas la différence sur un décor doux) */
    var s = Math.min(small ? .75 : .55, .5 * dpr) * scale;
    w = Math.max(2, Math.round(window.innerWidth * s));
    h = Math.max(2, Math.round(window.innerHeight * s));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; gl.viewport(0, 0, w, h); }
    dirty = true;
  }
  function draw(now) {
    var t = calm.matches ? 12 : (now - t0) / 1000;
    mouse[0] += (mTarget[0] - mouse[0]) * .06; mouse[1] += (mTarget[1] - mouse[1]) * .06;
    if (trans) {
      var k = Math.min(1, (now - trans.start) / trans.dur);
      prog = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;
      if (k >= 1) { put('a', MONDES[trans.to]); cur = trans.to; trans = null; prog = 0; }
    }
    gl.uniform2f(U.R, w, h); gl.uniform1f(U.T, t);
    gl.uniform2f(U.M, calm.matches ? 0 : mouse[0], calm.matches ? 0 : mouse[1]);
    gl.uniform1f(U.S, calm.matches ? 0 : scroll); gl.uniform1f(U.P, prog);
    gl.uniform2f(U.O, origin[0], origin[1]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    dirty = false;
  }
  var last = 0, lastPaint = 0, slowSum = 0, slowN = 0;
  function loop(now) {
    if (!running) return;
    requestAnimationFrame(loop);
    var dt = now - last; last = now;
    var moving = Math.abs(mTarget[0] - mouse[0]) + Math.abs(mTarget[1] - mouse[1]) > .002;
    var busy = trans || dirty || (moving && !calm.matches);
    /* au repos : décor vivant à 12 images/s (dérive lente) ; en mouvement : chaque image */
    if (!busy) { if (calm.matches || now - lastPaint < 83) return; }
    lastPaint = now; draw(now);
    /* machine trop lente pendant un mouvement : on baisse la résolution du décor, jamais la photo */
    if (busy && dt < 200) {
      slowSum += dt; if (++slowN >= 30) {
        if (slowSum / slowN > 22 && scale > .5) { scale = Math.max(.5, scale * .8); size(); }
        slowSum = 0; slowN = 0;
      }
    }
  }
  function start() { if (!running && visible) { running = true; requestAnimationFrame(loop); } }
  function stop() { running = false; }

  window.addEventListener('resize', size);
  window.addEventListener('scroll', function () {
    var nv = Math.min(3, window.scrollY / Math.max(1, window.innerHeight));
    if (nv !== scroll) { scroll = nv; dirty = true; }
  }, { passive: true });
  window.addEventListener('pointermove', function (e) {
    if (e.pointerType !== 'mouse') return;
    mTarget[0] = e.clientX / window.innerWidth * 2 - 1; mTarget[1] = e.clientY / window.innerHeight * 2 - 1;
  }, { passive: true });
  document.addEventListener('visibilitychange', function () {
    visible = !document.hidden; if (visible) { dirty = true; start(); } else stop();
  });
  cv.addEventListener('webglcontextlost', function (e) { e.preventDefault(); stop(); root.classList.remove('gl'); });

  window.AssilMonde = {
    go: function (name, ox, oy) {
      if (!MONDES[name]) return;
      if (trans) { put('a', MONDES[trans.to]); cur = trans.to; trans = null; }
      if (name === cur) return;
      put('b', MONDES[name]);
      origin = [ox == null ? .5 : ox, oy == null ? .5 : 1 - oy];
      if (calm.matches) { put('a', MONDES[name]); cur = name; prog = 0; dirty = true; return; }
      trans = { to: name, start: performance.now(), dur: 800 };
    }
  };
  size();
  draw(performance.now());
  root.classList.add('gl');
  start();
})();
