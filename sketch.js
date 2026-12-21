/* ------------------------------------------------------------
   hyunchae.com — p5.js 스케치
   첫 화면: 무채색 마커로 이름을 칠합니다. 마우스를 대면 잉크가 번지며 그 글자가 커지고,
   잠시 머물면 캐릭터가 그 글자로 폴짝 뛰어옵니다.
   그 아래: 캐릭터가 묶은 머리로 제목에 밑줄을 긋습니다.
   아래 STYLE 값만 바꿔도 느낌이 크게 달라져요.
------------------------------------------------------------- */
const STYLE = {
  name: 'HYUNCHAE',   // 첫 화면의 큰 이름 (H Y U N C A E 글자를 쓸 수 있어요)
  seat: 2,            // 캐릭터가 처음 앉는 글자 (0부터 세어서 2 = U)
  hopEvery: 7,        // 가만히 두면 몇 초마다 다른 글자로 옮겨 앉을지 (0 = 안 옮김)
  hover: 'strands',   // 마우스 반응: 'strands' 결이 벌어짐, 'comb' 빗질하듯 쓸림, 'bleed' 번지며 커짐
  grow: 0.55,         // 마우스를 댄 글자가 커지는 정도 (0 = 끔)
  bleed: 1,           // 마우스를 댄 자리의 잉크가 번지는 정도 (0 = 끔)
  tones: [1.5, .62, 1.12, .42, 1.3, .74, .94, 1.75], // 글자마다의 잉크 농도 (클수록 진한 회색)
  face: 0.74,         // 캐릭터 크기 (1 = U 안에 꽉 참)
  wobble: 2.2,        // 캐릭터 선의 떨림 (0 = 반듯한 선)
  tallest: 1,      // 이름의 최대 높이 (이름 폭에 대한 비율). 휴대폰에서 글자가 너무 길쭉해지지 않게
  pen: 0.34,          // 펜 굵기 (글자 폭에 대한 비율)
  breathe: 0.008,     // 글자 폭이 숨 쉬듯 변하는 속도
  strokeFrames: 34,   // 한 획을 긋는 시간 (60 = 약 1초)
  hairSpring: 0.085, // 머리카락 탄력 (클수록 빨리 따라옴)
  hairDamp: 0.76,    // 1에 가까울수록 오래 출렁임
  paint: 0.017,       // 머리카락으로 제목을 칠하는 속도 (작을수록 천천히)
  auto: true,         // 휴대폰처럼 마우스가 없는 화면에서는 첫 화면이 저절로 움직입니다
  bounce: 1,          // 캐릭터가 통통 튀는 높이와 탄력 (0.5 = 얌전하게, 1.5 = 신나게)
  gaze: 1,            // 눈과 얼굴이 마우스를 따라가는 정도 (0 = 안 따라감)
  heart: '#ffc414',   // 오른쪽 아래 캐릭터에 마우스를 대면 머리끝에서 나오는 하트
  heartSize: 1        // 하트 크기
};

/* 글자의 뼈대: 폭 w, 높이 h 안에 선으로만 그립니다 */
const SHAPE = {
  H: (w, h) => [[[0, 0], [0, h]], [[w, 0], [w, h]], [[0, h * .5], [w, h * .5]]],
  Y: (w, h) => [[[0, 0], [w / 2, h * .52]], [[w, 0], [w / 2, h * .52]], [[w / 2, h * .52], [w / 2, h]]],
  N: (w, h) => [[[0, h], [0, 0], [w, h], [w, 0]]],
  A: (w, h) => [[[0, h], [w / 2, 0], [w, h]], [[w * .2, h * .64], [w * .8, h * .64]]],
  E: (w, h) => [[[w, 0], [0, 0], [0, h], [w, h]], [[0, h * .49], [w * .86, h * .49]]],
  U: (w, h) => { const q = Math.min(w / 2, h * .45), a = [[0, 0]]; for (let i = 0; i <= 20; i++) { const t = Math.PI * (1 - i / 20); a.push([w / 2 + w / 2 * Math.cos(t), h - q + q * Math.sin(t)]); } a.push([w, 0]); return [a]; },
  C: (w, h) => { const q = Math.min(w / 2, h * .45), a = []; for (let i = 0; i <= 18; i++) { const t = -.12 - (Math.PI - .12) * i / 18; a.push([w / 2 + w / 2 * Math.cos(t), q + q * Math.sin(t)]); } for (let i = 0; i <= 18; i++) { const t = Math.PI - (Math.PI - .12) * i / 18; a.push([w / 2 + w / 2 * Math.cos(t), h - q + q * Math.sin(t)]); } return [a]; }
};

/* ------------------------------------------------------------
   진짜 마커처럼 칠하는 잉크 (WebGL)
   굵은 획 하나를 펜촉 세 줄로 왕복해서 칠합니다. 줄이 겹친 곳은 진해지고,
   끝으로 갈수록 잉크가 마르며 갈라지고, 종이결을 따라 번집니다.
------------------------------------------------------------- */
function markerInk(host) {
  const cv = document.createElement('canvas'), gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'low-power' });
  if (!gl) return null;
  const VS = `#version 300 es
in vec2 pos; in vec3 uv; in vec4 info; in float ab; uniform vec2 size; out vec3 q; flat out vec4 I; flat out float A;
void main(){ q=uv; I=info; A=ab; vec2 c=pos/size*2.-1.; gl_Position=vec4(c.x,-c.y,0.,1.); }`;
  const FS = `#version 300 es
precision highp float;
in vec3 q; flat in vec4 I; flat in float A; out vec4 col;
uniform sampler2D tx; uniform vec2 size; uniform float dpr; uniform float time; uniform vec4 touch; // x, y, 세기, 반경
vec4 n(float x,float y){ return texture(tx,(vec2(x,y)+.5)/256.); }
float sm(float a,float b,float x){ return smoothstep(a,b,x); }
void main(){
  vec2 px=vec2(gl_FragCoord.x,size.y*dpr-gl_FragCoord.y)/dpr;
  float u=q.x, v=q.y, fan=q.z, L=I.x, S=I.y, go=I.z, aa=fwidth(v)*.8;
  float g1=n(px.x*1.15,px.y*1.15).r, g2=n(px.x*.42,px.y*.42).g, paper=g1*.55+g2*.45;          // 종이결
  float cloud=n(px.x*.07,px.y*.07).b*.6+n(px.x*.19+40.,px.y*.19).a*.4;                          // 번짐의 얼룩
  vec2 d0=px-touch.xy; float h=touch.z*exp(-dot(d0,d0)/(touch.w*touch.w)); h*=.65+.7*cloud;
  float m=0., sum=0.;
  for(int k=0;k<3;k++){
    float K=float(k); if(abs(v-(K-1.)*(.6+fan*.8))>.62+h*.5+abs(fan)*.3) continue;
    float s=S*7.31+K*23.7, dir=k==1?-1.:1.;
    float t=clamp(go*3.-K,0.,1.); if(t<=0.) continue;
    float c=(K-1.)*.585+(n(u*.6+s,s*1.7).r-.5)*.15+(n(u*.15+s,9.+s).g-.5)*.22;
    c+=(K-1.)*fan*.8+fan*.16*sin(u*1.7+K*2.4+time*2.2);                                         // 펜촉 세 줄이 벌어졌다 모입니다                  // 손으로 그은 줄의 흔들림
    float x=v-c, side=x<0.?0.:11.;
    float fib=n(x*17.+s*3.,u*.42+s).r, fine=n(x*46.+s,u*1.1+s*2.).g, lane=n(x*4.+s,u*.2+s).b; // 펜촉 섬유의 결
    float hw=.405+(n(u*1.3+s,side+s).a-.5)*.06+(n(u*7.+s,side+3.+s).r-.5)*.022+(paper-.5)*.05;
    hw*=1.-.14*abs(fan); hw+=h*(.13+.46*(cloud-.25));
    float soft=max(aa,.012)+h*.10, dv=abs(x);
    float a0=.02+.24*(n(s,5.5).r-.2)+x*.34+(fib-.5)*.05+(paper-.5)*.06, a1=L-.02-.24*(n(s,15.5).g-.2)+x*.34+(fib-.5)*.07+(paper-.5)*.06;
    a0-=h*.16; a1+=h*.16;
    float au=max(fwidth(u),.012)+h*.06;
    float cov=(1.-sm(hw-soft,hw+soft,dv))*sm(a0-au,a0+au,u)*(1.-sm(a1-au,a1+au,u));
    float tip=dir>0.?mix(a0-.1,a1+.1,t):mix(a1+.1,a0-.1,t); cov*=t>=1.?1.:(dir>0.?1.-sm(tip-.06,tip+.02,u):sm(tip-.02,tip+.06,u));
    if(cov<.003) continue;
    float w=dir>0.?u/L:1.-u/L, thirst=.35+.65*n(s*3.1,s+2.).r;
    float dry=sm(.34,1.02,w)*thirst*(1.-.85*min(1.,h));                                         // 끝으로 갈수록 마름
    float gap=fib*.55+fine*.22+paper*.34; 
    float ink=1.-sm(1.02-dry*.56,1.14-dry*.50,gap)*.92;
    float D=.82+.26*(lane-.5)+.15*(fib-.5)+.08*(fine-.5)+.20*(paper-.5)+.34*(cloud-.5)+.22*(n(u*.5+s,21.+s).b-.5);
    D+=.20*sm(hw-.13,hw-.01,dv)*lane;                                                     // 가장자리에 고인 잉크
    float st=dir>0.?u-a0:a1-u, en=dir>0.?a1-u:u-a0;
    D+=.24*exp(-max(st,0.)*3.2)+.16*exp(-max(en,0.)*5.);                                          // 펜을 댄 자리
    float o=cov*ink*max(D,.1); m=max(m,o); sum+=o;
  }
  float D=m+.27*(sum-m); D*=1.-.20*min(1.,h);
  col=vec4(vec3(exp(-A*D)),1.);
}`;
  const sh = (t, src) => { const o = gl.createShader(t); gl.shaderSource(o, src); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); return o; };
  let pr, uSize, uDpr, uTouch, uTime;
  const boot = () => {
    pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr); if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(pr));
    gl.useProgram(pr);
    let z = 7; const noise = Uint8Array.from({ length: 256 * 256 * 4 }, () => { z = (z * 1103515245 + 12345) & 0x7fffffff; return z >> 16 & 255; });
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 256, 256, 0, gl.RGBA, gl.UNSIGNED_BYTE, noise);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    [['pos', 2, 0], ['uv', 3, 8], ['info', 4, 20], ['ab', 1, 36]].forEach(([k, n, o]) => { const l = gl.getAttribLocation(pr, k); gl.enableVertexAttribArray(l); gl.vertexAttribPointer(l, n, gl.FLOAT, false, 40, o); });
    const U = k => gl.getUniformLocation(pr, k); uSize = U('size'); uDpr = U('dpr'); uTouch = U('touch'); uTime = U('time');
    gl.enable(gl.BLEND); gl.blendFunc(gl.DST_COLOR, gl.ZERO); // 겹친 잉크는 곱해져서 진해집니다
  };
  try { boot(); } catch (e) { console.warn(e); return null; }
  cv.setAttribute('aria-hidden', 'true'); cv.style.cssText = 'position:absolute;left:0;top:0;width:100%;height:100%'; host.prepend(cv);
  const rgb = (getComputedStyle(document.body).backgroundColor.match(/[\d.]+/g) || [252, 251, 248]).map(v => v / 255);
  let W = 1, H = 1, dpr = 1, lost = false, slow = 0, last = 0, q0 = 1, data = new Float32Array(90000);
  cv.addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; cv.style.display = 'none'; });
  cv.addEventListener('webglcontextrestored', () => { try { boot(); lost = false; cv.style.display = ''; self.size(W, H); } catch (e) { console.warn(e); } });
  const self = {
    get ok() { return !lost; },
    size(w, h) { W = w; H = h; dpr = Math.min(2, devicePixelRatio || 1, Math.sqrt(3.2e6 / (w * h))) * q0; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); dpr = cv.width / w; gl.viewport(0, 0, cv.width, cv.height); },
    /* list: { q: 뼈대 점들, pen, go: 0~1 진행, ab: 농도, seed } */
    draw(list, t) {
      const now = performance.now(), dt = now - last; last = now; // 느린 기기에서는 해상도를 스스로 낮춥니다
      if (dt < 2000) slow = dt > 30 ? slow + 1 : Math.max(0, slow - .5);
      if (slow > 24 && q0 > .5) { q0 *= .75; slow = 0; this.size(W, H); }
      let n = 0;
      for (const l of list) {
        if (l.go <= 0) continue;
        const q = l.q, R = l.pen / 2, N = q.length - 1, d = [0]; for (let i = 1; i <= N; i++) d.push(d[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
        const L = d[N] / l.pen, e = q.map((v, i) => { const a = q[Math.max(0, i - 1)], b = q[Math.min(N, i + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = i === 0 ? -.5 : i === N ? .5 : 0, tx = (b[0] - a[0]) / m, ty = (b[1] - a[1]) / m; 
          const z = l.fan ? l.fan[i] : 0, M = 1.5 + .8 * Math.min(1, Math.abs(z) * 1.6); // 벌어진 자리만 넓게
          let up = M, dn = M; // 굽은 안쪽은 접히지 않을 만큼만
          if (i > 1 && i < N - 1) { const A = q[i - 2], B = q[i + 2], t1 = Math.atan2(v[1] - A[1], v[0] - A[0]), t2 = Math.atan2(B[1] - v[1], B[0] - v[0]), g = Math.atan2(Math.sin(t2 - t1), Math.cos(t2 - t1)), rad = (Math.hypot(B[0] - v[0], B[1] - v[1]) + Math.hypot(v[0] - A[0], v[1] - A[1])) / 2 / Math.max(1e-4, Math.abs(g)), lim = Math.max(.3, rad * .96 / R); if (g > 0) up = Math.min(M, lim); else dn = Math.min(M, lim); }
          return [v[0] + tx * l.pen * k, v[1] + ty * l.pen * k, -ty * R, tx * R, d[i] / l.pen + k, z, up, dn]; });
        const put = (a, g) => { const s = g > 0 ? a[6] : -a[7]; data.set([a[0] + a[2] * s, a[1] + a[3] * s, a[4], s, a[5], L, l.seed, l.go, 0, l.ab], n); n += 10; };
        if (n + N * 60 > data.length) { const g = new Float32Array(data.length * 2); g.set(data); data = g; }
        for (let i = 0; i < N; i++) { put(e[i], 1); put(e[i], -1); put(e[i + 1], 1); put(e[i + 1], 1); put(e[i], -1); put(e[i + 1], -1); }
      }
      gl.clearColor(rgb[0], rgb[1], rgb[2], 1); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uSize, W, H); gl.uniform1f(uDpr, dpr); gl.uniform1f(uTime, (t.time || 0) % 1000); gl.uniform4f(uTouch, t.x, t.y, t.k, t.r);
      gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, n), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, n / 10);
    }
  };
  return self;
}

// true로 바꾸면 기기의 '동작 줄이기' 설정을 켠 사람에게는 움직임을 멈춥니다
const RESPECT_REDUCED_MOTION = false;
const CALM = RESPECT_REDUCED_MOTION && matchMedia('(prefers-reduced-motion: reduce)').matches;
const TOUCH = matchMedia('(hover: none)').matches;

/* 캐릭터 좌표계: 얼굴 중심이 (0,0), 얼굴 반지름이 약 72 */
const BASE = { x: 5, y: -88 };
const REST = { x: 163, y: -133 };

function character(host, opt = {}) {
  return new p5(p => {
    const guide = opt.guide, marks = guide ? document.getElementsByClassName('mark') : [];
    let job = null, hide = 1, jobAge = 0, duck = 1, calm = 0;
    const tag = guide ? null : document.querySelector('.hi');
    let gut, top, base, pen = 20, word = [], on = [], wide = [], heat = [], marker = null;
    const mode = () => window.HOVER || STYLE.hover;
    const lens = { x: 0, y: 0, k: 0, v: 0, r: 1, dx: 0, dy: 0, ax: 0, ay: 0, px: 0, py: 0 }; // 마우스를 따라다니는 번짐
    let seat = STYLE.seat, foot = STYLE.seat, hop = null, still = 0, squash = 0, jelly = 0, lean = 0, dent = [];
    let w, h, cx, cy, s;
    const tip = { x: 0, y: 0, vx: 0, vy: 0 };
    const mid = { x: 0, y: 0, vx: 0, vy: 0 };
    const look = { x: 0, y: 0 }, eyes = { x: 0, y: 0, near: 0 }; // look: 얼굴, eyes: 눈동자
    const seen = { x: 0, y: 0, rest: 9999, on: false };        // 화면 어디서든 마우스 자리
    const ghost = { x: 0, y: 0, k: 0, t: 0, row: 0 };           // 마우스가 없을 때 이름 위를 지나가는 보이지 않는 손
    const ptr = { x: 0, y: 0, rest: 9999, inside: false };
    let f = 0, lonely = 150, shutAt = 0, wink = 0, sway = 0, lastScroll = 0;

    const layout = () => {
      w = host.clientWidth; h = host.clientHeight;
      if (guide) { s = w < 700 ? .36 : w < 1000 ? .42 : .5; cx = w - 125 * s; cy = h - 118 * s; return; }
      gut = tag.offsetLeft; top = 18; base = tag.offsetTop - host.offsetTop - (w < 660 ? 22 : 30);
    };
    const world = q => ({ x: cx + q.x * s, y: cy + q.y * s });
    const spring = (a, tx, ty, k, d) => {
      a.vx = (a.vx + (tx - a.x) * k) * d; a.vy = (a.vy + (ty - a.y) * k) * d;
      a.x += a.vx; a.y += a.vy;
    };

    function step() {
      f++; ptr.rest++; wink = Math.max(0, wink - 1);
      let t;
      if (guide) {
        const v = scrollY - lastScroll; lastScroll = scrollY;
        sway += (Math.max(-60, Math.min(60, v)) - sway) * .15;
        hide += ((scrollY < Math.min(innerHeight, (document.getElementById('home') || host).offsetHeight || innerHeight) * .55 && !document.body.classList.contains('open') ? 1 : 0) - hide) * .12;   // 첫 화면에서는 숨어 있기
        cx = w - 125 * s + hide * 260 * s;
        if (STYLE.auto && (TOUCH || w < 700) && hide < .2 && !job && !queue && ++lonely > 330) { lonely = 0; calm = -70; queue = 3; } // 휴대폰에서는 가끔 혼자 올라와 하트를 보냅니다
        calm = job || queue ? Math.min(0, calm) : calm + 1;                                     // 할 일이 없으면 눈만 내놓고 쉬기
        duck += ((calm > 16 ? 1 : 0) - duck) * .1;
        cy = h - 118 * s + duck * (w < 700 ? 124 : 114) * s + Math.sin(f * .045) * 5 * s;
        t = world({ x: 70 - Math.abs(sway) * .5, y: -175 - sway * 2 + Math.sin(f * .03) * 6 });
        t = underline(t); love();
      } else {
        for (let i = 0; i < 8; i++) { on[i] = Math.min(9, on[i] + 1 / STYLE.strokeFrames); wide[i] = wide[i] + ((i === seat ? 1 : 0) - wide[i]) * .09; }
        shapeName(); wander(); sit();
        const M = mode(), soft = M === 'strands' ? [.045, .87] : [.05, .78];
        lens.v = (lens.v + ((ptr.inside ? 1 : ghost.k) - lens.k) * soft[0]) * soft[1]; lens.k += lens.v; if (M !== 'strands') lens.k = Math.max(0, lens.k);
        // 마우스가 지나간 방향과 빠르기: 빗질할 때 씁니다
        const mx = ptr.inside && ptr.was ? ptr.x - lens.px : 0, my = ptr.inside && ptr.was ? ptr.y - lens.py : 0; lens.px = ptr.x; lens.py = ptr.y; ptr.was = ptr.inside;
        const cap = v => Math.max(-70, Math.min(70, v));
        lens.ax = (lens.ax + cap(mx) * .17 - lens.dx * .03) * .935; lens.ay = (lens.ay + cap(my) * .1 - lens.dy * .03) * .935; lens.dx = Math.max(-120, Math.min(120, lens.dx + lens.ax)); lens.dy = Math.max(-60, Math.min(60, lens.dy + lens.ay));
        const src = !ptr.inside && ghost.k > .02 ? ghost : ptr, z = lens.k < .04 ? 1 : src === ghost ? .12 : .24; lens.x += (src.x - lens.x) * z; lens.y += (src.y - lens.y) * z;
        word.forEach((l, i) => { // 마우스에 가까운 글자일수록 커집니다
          const dx = Math.max(0, Math.abs(lens.x - l.x - l.w / 2) - l.w * .2) / (l.w * .8), dy = Math.max(0, l.y - lens.y, lens.y - l.y - l.h) / 60, want = lens.k * Math.exp(-dx * dx * 1.4 - dy * dy), a = heat[i];
          a.v = (a.v + (want - a.k) * .05) * .8; a.k += a.v;
        });
        t = world({ x: 62 + Math.sin(f * .02) * 5, y: -176 });
      }
      spring(tip, t.x, t.y, guide ? .13 : STYLE.hairSpring, STYLE.hairDamp);
      const b = world(BASE);
      spring(mid, b.x + (tip.x - b.x) * .62, b.y + (tip.y - b.y) * .62 - 46 * s, .05, .84);

      // 눈이 먼저 가고 얼굴이 천천히 따라 돕니다. 마우스가 없으면 가끔 두리번거립니다
      seen.rest++;
      const n = Math.floor(f / (TOUCH ? 95 : 150)), idle = n % 3 ? { x: cx + Math.sin(n * 2.4) * 220 * s, y: cy + Math.sin(n * 4.1) * 90 * s } : { x: cx, y: cy + 4 * s };
      const at = guide && job ? tip : seen.on && seen.rest < (TOUCH ? 90 : 420) ? seen : !guide && ghost.k > .3 ? ghost : idle, G = STYLE.gaze;
      const dx = at.x - cx, dy = at.y - cy, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / (190 * s)), gx = dx / d * k * G, gy = dy / d * k * G;
      if (at === seen && Math.hypot(gx - eyes.x, gy - eyes.y) > 1.1 && !shutAt) shutAt = 9;          // 시선이 크게 바뀔 때 깜빡
      if (shutAt) shutAt--;
      eyes.x += (gx - eyes.x) * .3; eyes.y += (gy - eyes.y) * .3; look.x += (gx - look.x) * .085; look.y += (gy - look.y) * .085;
      eyes.near += ((at === seen ? Math.max(0, 1 - d / (230 * s)) : 0) - eyes.near) * .16;             // 가까이 오면 눈이 커집니다
    }

    /* 글자 자리: 어떤 화면에서든 한 줄. 좁은 화면에서는 캐릭터가 앉은 글자를 더 넓혀 줍니다 */
    const ROOMY = { N: .24, A: .3, H: .06, E: -.12, C: -.04 }; // 좁은 화면에서 뭉치기 쉬운 글자에 자리를 더 줍니다
    function shapeName() {
      const N = STYLE.name, a = f * STYLE.breathe, room = w - 2 * gut, slim = Math.max(0, Math.min(1, (820 - w) / 400)), seatW = 1.5 + .45 * slim;
      const tall = Math.min(base - top, room * STYLE.tallest), v = [];
      pen = Math.min(room / (7.1 + seatW) * STYLE.pen * (1 - .26 * slim), tall * .16); const gap = pen * (.34 * slim - .1);
      for (let i = 0; i < 8; i++) v.push(((1 + (.2 - .1 * slim) * Math.sin(a - i * 1.9)) * (1 + slim * (ROOMY[N[i]] || 0)) * (1 - wide[i]) + seatW * wide[i]) * (1 + (mode() === 'bleed' ? STYLE.grow : mode() === 'strands' ? STYLE.grow * .55 : 0) * heat[i].k)); // 캐릭터가 앉은 글자와 마우스를 댄 글자는 넓어집니다
      const sum = v.reduce((x, y) => x + y, 0), free = room - gap * 7; let x = gut;
      v.forEach((m, i) => {
        const ww = m / sum * free, hh = tall * (.965 + .035 * Math.sin(a * 1.3 - i * 1.7)) * (1 - dent[i].k);
        word[i] = { c: N[i], x, w: ww, h: hh, y: base - hh }; x += ww + gap;
      });
      lens.r = Math.max(56, Math.min(tall * .34, room * .2));
      s = Math.max(.1, room / (7 + seatW) * seatW - 2 * pen) * Math.min(1, STYLE.face + .26 * slim) / 206;
    }
    /* 글자마다 앉는 자리: 가로선 위, 품 안, 두 다리 사이 */
    /* 캐릭터는 늘 이름의 획 위에 앉습니다 (뛰는 동안만 공중에). 세로줄 x에서 잉크가 있는 높이 중, 지금 높이에 가장 가까운 곳을 찾습니다 */
    let rails = null, railsAt = -1;
    function onInk(x, want) {
      if (railsAt !== f) { rails = word.map((_, i) => strokes(i)); railsAt = f; }
      const r = pen * .42; let best = null, gap = 1e9;
      word.forEach((l, i) => {
        if (x < l.x - pen || x > l.x + l.w + pen) return;
        for (const q of rails[i]) for (const [px, py] of q) {
          const dx = Math.abs(x - px); if (dx > r) continue;
          const hh = Math.sqrt(r * r - dx * dx), y = Math.max(py - hh, Math.min(py + hh, want)), d = Math.abs(y - want);
          if (d < gap) { gap = d; best = y; }
        }
      });
      return best === null ? want : best;
    }
    /* 글자마다 앉는 자리: 글자 가운데의 획 위 (H·A는 가로선, Y는 기둥, U는 바닥, N은 사선, E는 가운데 선) */
    function place(i) {
      const l = word[i], x = l.x + l.w / 2;
      return { x, y: onInk(x, l.y + l.h * .55) };
    }
    /* 이웃 글자를 하나씩 밟으며 통, 통, 통. 도착하면 제자리에서 두 번 더 튑니다 */
    function jump(i) {
      if (i === seat || i < 0) return;
      seat = i; still = 0; if (!hop || hop.to === hop.from) hop = leap();
    }
    function leap(again = 0) {
      const left = Math.abs(seat - foot), to = foot + Math.sign(seat - foot), a = place(foot), b = place(to), far = Math.hypot(a.x - b.x, a.y - b.y), B = STYLE.bounce;
      if (!left) return { from: foot, to: foot, t: 0, wait: 3, dir: 0, n: again === 2 ? 20 : 13, high: (again === 2 ? 52 : 20) * s * B + (again === 2 ? 8 : 3), again: again - 1 };
      return { from: foot, to, t: 0, wait: left > 3 ? 3 : 5, dir: Math.sign(b.x - a.x) || 1, n: Math.max(17, 27 - left * 1.6) + Math.min(14, far / 40), high: (105 * s + 34 + word[to].h * .14) * (.75 + .25 * B) * Math.max(.6, B) }; // 글자가 클수록 높이
    }
    const under = () => word.findIndex(l => ptr.x > l.x && ptr.x < l.x + l.w && ptr.y > l.y - 8 && ptr.y < l.y + l.h + 8);
    /* 낙서를 멈춘 자리로 뛰어가고, 아무도 없으면 가끔 혼자 옮겨 앉습니다 */
    function drift() {
      const want = STYLE.auto && (TOUCH || w < 700) && !ptr.inside && f > 60 + STYLE.strokeFrames * 4;
      ghost.k += ((want && ghost.t < 250 ? .95 : 0) - ghost.k) * .06;
      if (!want) return;
      const two = word[4] && word[4].y > word[0].y + word[0].h * .5, from = two && ghost.row ? 4 : 0, to = two ? from + 3 : 7, A = word[from], B = word[to];
      const t = Math.min(1, ghost.t / 250), e = t * t * (3 - 2 * t), back = ghost.row ? 1 - e : e;
      ghost.x = A.x + A.w * .3 + (B.x + B.w * .7 - A.x - A.w * .3) * back; ghost.y = A.y + A.h * (.5 + .26 * Math.sin(t * 5 + ghost.row * 2));
      if (ghost.t === 120 || ghost.t === 268) jump(word.findIndex(l => ghost.x >= l.x && ghost.x <= l.x + l.w && ghost.y > l.y - 9 && ghost.y < l.y + l.h + 9)); // 캐릭터가 손을 따라 통통
      if (++ghost.t > 330) { ghost.t = 0; ghost.row = 1 - ghost.row; }
    }
    function wander() {
      still++; drift();
      if (ptr.inside && ptr.rest === 40) jump(under());
      if (STYLE.hopEvery && still > STYLE.hopEvery * 60 && (ptr.rest > 240 || !ptr.inside)) {
        const near = [...Array(8).keys()].filter(i => i !== seat && Math.abs(i - seat) < 5);
        jump(near[Math.floor(Math.random() * near.length)]);
      }
    }
    function sit() {
      let q = place(foot), aim = 0; lean *= .8;
      for (let i = 0; i < 8; i++) { const d = dent[i]; d.v = (d.v - d.k * .16) * .84; d.k += d.v; } // 밟힌 글자는 살짝 눌렸다가 올라옵니다
      if (hop) {
        if (hop.wait > 0) { hop.wait--; aim = hop.dir ? .24 : .14; }       // 뛰기 전에 움츠리기
        else {
          const t = Math.min(1, ++hop.t / hop.n), a = place(hop.from), b = place(hop.to);
          q = { x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t - hop.high * 4 * t * (1 - t) }; // 높이 뛰어 다음 글자의 획 위로
          aim = -.2 * Math.abs(1 - 2 * t) * (hop.dir ? 1 : .6); lean = hop.dir * .26 * (1 - 1.5 * t); // 공중에서는 길쭉하게
          if (t === 1) {
            foot = hop.to; q = b; jelly += (hop.dir ? .085 : .05) * STYLE.bounce; dent[foot].v += (hop.dir ? .011 : .005) * STYLE.bounce;
            const more = hop.again;
            if (foot !== seat) hop = leap(); else if (hop.dir) { hop = leap(2); wink = 46; } else hop = more > 0 ? leap(more) : null;
          }
        }
      }
      jelly = (jelly + (aim * STYLE.bounce - squash) * .3) * .7; squash = Math.max(-.3, Math.min(.36, squash + jelly));
      cx = q.x; cy = Math.max(q.y, 150 * s);
    }

    const soften = q => [0, 0].reduce(o => [o[0], ...o.slice(1).flatMap((b, i) => { const a = o[i]; return [[a[0] * .75 + b[0] * .25, a[1] * .75 + b[1] * .25], [a[0] * .25 + b[0] * .75, a[1] * .25 + b[1] * .75]]; }), o[o.length - 1]], q);
    const even = (q, n = 120) => {
      const d = [0]; for (let i = 1; i < q.length; i++) d.push(d[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
      let g = 1; return Array.from({ length: n + 1 }, (_, i) => { const t = d[d.length - 1] * i / n; while (g < q.length - 1 && d[g] < t) g++; const m = (t - d[g - 1]) / (d[g] - d[g - 1] || 1); return [0, 1].map(k => q[g - 1][k] + (q[g][k] - q[g - 1][k]) * m); });
    };
    function strokes(i) {
      const l = word[i], m = pen / 2, out = [];
      for (const line of SHAPE[l.c](l.w - pen, l.h - pen)) {
        const q = line.map(([x, y]) => [l.x + m + x, l.y + m + y]);
        if (q.length > 8) out.push(even(soften(q))); // 곡선은 한 획으로
        else for (let n = 1; n < q.length; n++) { // 직선은 모서리마다 새로 긋고 조금 삐져나갑니다
          const u = q[n - 1], v = q[n], d = Math.hypot(v[0] - u[0], v[1] - u[1]) || 1, o = pen * .4, x = (v[0] - u[0]) / d * o, y = (v[1] - u[1]) / d * o;
          const bow = Math.sin(i * 5.1 + n * 2.3) * pen * .07, A = [u[0] - x, u[1] - y], B = [v[0] + x, v[1] + y];
          out.push(Array.from({ length: 33 }, (_, g) => { const t = g / 32, k = Math.sin(Math.PI * t) * bow; return [A[0] + (B[0] - A[0]) * t - y / pen * 2.5 * k, A[1] + (B[1] - A[1]) * t + x / pen * 2.5 * k]; }));
        }
      }
      return out;
    }
    function drawName() {
      const list = [], M = mode(), R = lens.r * (M === 'comb' ? 1.7 : 1.15);
        for (let i = 0; i < 8; i++) strokes(i).forEach((q, k) => {
          const g = q.map(v => Math.exp(-((v[0] - lens.x) ** 2 + (v[1] - lens.y) ** 2) / (R * R))); let fan = null;
          if (M === 'strands') { // 손가락을 넣은 머리카락처럼 양옆으로 비켜납니다
            fan = g.map(e => e * lens.k);
            q = q.map((v, n) => { const dx = v[0] - lens.x, d = Math.hypot(dx, v[1] - lens.y) || 1; return [v[0] + dx / d * fan[n] * Math.min(1, d / 40) * pen * .45, v[1]]; });
          } else if (M === 'comb') {
            const all = Math.hypot(lens.dx, lens.dy); q = q.map((v, n) => [v[0] + lens.dx * g[n], v[1] + lens.dy * g[n] * .6]);
            fan = g.map(e => e * Math.min(.55, all / 160));
          }
          const t = Math.max(0, Math.min(1, on[i] - k * .62)); list.push({ q, fan, pen, go: t, ab: STYLE.tones[i % 8], seed: i * 1.37 + k * .71 + 1 }); });
      if (marker && marker.ok) {
        marker.draw(list, { x: lens.x, y: lens.y, k: M === 'bleed' ? lens.k * STYLE.bleed : 0, r: lens.r, fan: M !== 'bleed', time: f / 60 }); return;
      }
      // WebGL을 못 쓰는 브라우저에서는 간단한 그림으로
      const c = p.drawingContext; c.save(); c.globalCompositeOperation = 'multiply';
      const full = pen; pen = full * .44;
      for (const l of list) {
        if (l.go <= 0) continue;
        const N = l.q.length - 1, ink = 'rgb(' + [0, 1, 2].map(() => Math.round(255 * Math.exp(-l.ab))) + ')';
        for (let K = -1; K < 2; K++) mark(c, l.q.map((v, n) => { const a = l.q[Math.max(0, n - 1)], b = l.q[Math.min(N, n + 1)], m = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, o = K * full * (.29 + .4 * (l.fan ? l.fan[n] : 0)); return [v[0] - (b[1] - a[1]) / m * o, v[1] + (b[0] - a[0]) / m * o]; }), 0, l.go, ink, l.seed * 5 + K);
      }
      pen = full;
      c.restore();
    }
    /* 마커 한 획: 넓게 한 번, 조금 어긋나게 한 번 더, 그리고 펜촉의 결 */
    function mark(c, q, a, z, col, seed) {
      const len = [0]; for (let i = 1; i < q.length; i++) len.push(len[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
      const all = len[len.length - 1], n = Math.max(3, Math.ceil(all * (z - a) / 9)), path = [];
      for (let i = 0, g = 1; i <= n; i++) {
        const t = all * (a + (z - a) * i / n); while (g < q.length - 1 && len[g] < t) g++;
        const m = (t - len[g - 1]) / (len[g] - len[g - 1] || 1), u = q[g - 1], v = q[g];
        path.push([u[0] + (v[0] - u[0]) * m, u[1] + (v[1] - u[1]) * m, t]);
      }
      const N = path.map((v, i) => { const A = path[Math.max(0, i - 1)], B = path[Math.min(n, i + 1)], d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1; return [-(B[1] - A[1]) / d, (B[0] - A[0]) / d]; });
      const band = (mid, size, color, alpha, sd, i0 = 0, i1 = n) => {
        c.globalAlpha = alpha; c.fillStyle = color; c.beginPath();
        const edge = (i, side) => {
          const [x, y, t] = path[i], [nx, ny] = N[i], nib = pen * (.9 + .12 * Math.abs(nx * .7 + ny * .7)), u = t / pen;
          const rough = (Math.sin(u * 2.3 + sd * 2.1 + side) * .016 + Math.sin(u * 7.1 + sd + side * 2) * .009), off = (mid + side * size / 2 + rough) * nib;
          const lean = (i === 0 ? -1 : i === n ? 1 : 0) * pen * .07 * side * (1 + Math.sin(sd));
          return [x + nx * off + ny * lean, y + ny * off - nx * lean];
        };
        for (let i = i0; i <= i1; i++) { const v = edge(i, 1); i === i0 ? c.moveTo(v[0], v[1]) : c.lineTo(v[0], v[1]); }
        for (let i = i1; i >= i0; i--) { const v = edge(i, -1); c.lineTo(v[0], v[1]); }
        c.closePath(); c.fill();
      };
      band(0, 1, col, .8, seed);
      band(.17 * (seed % 2 ? 1 : -1), .6, col, .26, seed + 5);
      c.globalCompositeOperation = 'source-atop'; // 마른 결은 밝게 남깁니다
      for (let k = 0; k < 7; k++) {
        const x = Math.abs(Math.sin(seed * 12.9 + k * 78.2)) % 1, y = Math.abs(Math.sin(seed * 4.1 + k * 37.7)) % 1, i0 = Math.floor(n * y * .7), i1 = Math.min(n, i0 + Math.ceil(n * (.2 + x * .5)));
        if (i1 - i0 > 1) band((x - .5) * .86, .012 + y * .022, '#ffffff', .16 + x * .16, seed + k, i0, i1);
      }
      c.globalCompositeOperation = 'multiply';
    }

    /* 캐릭터에 마우스를 대면 머리끝에서 노란 마커 하트가 뿅뿅뿅 */
    let poked = false, beat = 0, queue = 0, hearts = [];
    const over = e => hide < .25 && Math.abs(e.clientX - cx) < 112 * s && e.clientY > cy - 190 * s;
    function pop() {
      const n = beat++, side = n % 3 - 1;
      hearts.push({ x: tip.x, y: tip.y - 6 * s, vx: side * .8 - .5, vy: -2.9 - (n * 7 % 5) * .12, r: (n * 5 % 4 * 1.4 + 7) * STYLE.heartSize * (w < 700 ? .9 : 1), tilt: side * .22 - .06, seed: n, age: 0 });
      tip.vy += 5 * s; tip.vx += (n % 2 ? 4 : -4) * s; // 뿅 하고 나올 때마다 머리카락이 튕깁니다
    }
    function love() {
      if (queue > 0 && f % 13 === 0) { queue--; pop(); wink = Math.max(wink, 12); }
      for (const a of hearts) { a.age++; a.x += a.vx + Math.sin(a.age * .07 + a.seed * 2) * .5; a.y += a.vy; a.vy *= .988; }
      hearts = hearts.filter(a => a.age < 105);
    }
    function drawHearts() {
      const c = p.drawingContext, take = Math.floor(f / 13) % 3;
      for (const a of hearts) {
        const t = a.age / 11, grow = t < 1 ? 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2 : 1, out = Math.max(0, (a.age - 70) / 35), j = k => Math.sin(a.seed * 5.3 + k * 2.7 + take * 1.9) * .045;
        c.save(); c.translate(a.x, a.y); c.rotate(a.tilt + Math.sin(a.age * .06 + a.seed) * .1); c.scale(a.r * grow, a.r * grow); c.globalAlpha = 1 - out * out; c.fillStyle = STYLE.heart;
        const half = (k, d) => { c.beginPath(); c.moveTo(.02 * k, -.42 + j(d)); c.bezierCurveTo(.2 * k, -1.02 + j(d + 1), (1.02 + j(d + 2)) * k, -.9, (.98 + j(d + 3)) * k, -.22); c.bezierCurveTo((.92 + j(d + 4)) * k, .26, .38 * k, .62 + j(d + 5), -.07 * k, .98 + j(d + 6)); c.bezierCurveTo(-.16 * k, .5, -.1 * k, 0, .02 * k, -.42 + j(d)); c.fill(); };
        half(-1, 1); half(1, 8); // 양쪽을 한 획씩
        c.globalCompositeOperation = 'source-atop'; c.lineCap = 'round'; c.strokeStyle = '#f0a800'; c.globalAlpha *= .3; c.lineWidth = .3; // 마커가 겹친 자리
        c.beginPath(); c.moveTo(.3, -.55); c.quadraticCurveTo(.42, .1, -.02, .74); c.stroke();
        c.strokeStyle = '#fff'; c.globalAlpha = .55 * (1 - out); c.lineWidth = .055; c.beginPath(); c.moveTo(-.68, -.5 + j(3)); c.quadraticCurveTo(-.74, -.1, -.42, .22); c.stroke();
        c.restore();
      }
    }

    /* 화면에 들어온 제목을 찾아 머리카락 붓으로 밑줄을 긋습니다 */
    function underline(rest) {
      if (hide > .25) return rest;
      if (!job) {
        for (const m of marks) {
          const b = m.getBoundingClientRect();
          if (!b.width) continue;
          if (b.bottom < -60 || b.top > h + 60) { if (m.done || m.p) { m.done = false; m.p = 0; m.style.setProperty('--p', 0); } continue; } // 화면을 벗어나면 다음에 다시 칠합니다
          if (m.done) continue;
          if (b.bottom < 70) { m.done = true; m.style.setProperty('--p', 1); continue; } // 이미 지나간 제목
          if (b.top < h * .8 && Math.abs(sway) < 4) { job = m; m.p = 0; jobAge = 0; break; }
        }
      }
      if (job && !job.isConnected) job = null;
      if (!job) return rest;
      const b = job.getBoundingClientRect(), y = b.top + b.height * .55;
      jobAge++;
      const near = Math.hypot(tip.x - b.left, tip.y - y) < 22 || jobAge > 45;
      if (job.p > 0 || near) job.p = Math.min(1, job.p + STYLE.paint);
      const x = b.left + b.width * job.p;
      job.style.setProperty('--p', job.p ? Math.max(0, Math.min(1, (tip.x - b.left) / b.width), job.p - .12).toFixed(3) : 0);
      if (job.p >= 1 && (tip.x > b.right - 10 || jobAge > 170) || b.bottom < 40) {
        job.style.setProperty('--p', 1); job.done = true; job = null; wink = 30;
      }
      return { x, y };
    }

    /* 캐릭터: 붓펜으로 한 획씩. 세 장의 그림이 번갈아 나와 손그림 애니메이션처럼 살아 있습니다 */
    function drawByHand() {
      const c = p.drawingContext, take = CALM ? 0 : Math.floor(f / 13) % 3, K = '#161618';
      c.save();
      const big = guide ? 1 : 1 + (mode() === 'comb' ? 0 : .22) * Math.max(0, lens.k) * Math.exp(-((cx - lens.x) ** 2 + (cy - lens.y) ** 2) / (lens.r * lens.r)); // 얼굴에 대면 얼굴도 커집니다
      c.translate(cx, cy + 98 * s); c.scale(big, big); c.translate(0, -98 * s); c.translate(0, 98 * s); c.scale(s * (1 + squash * .7), s * (1 - squash)); c.translate(0, -98); c.rotate(look.x * .1 - .03 + lean);
      const wob = (t, sd) => (Math.sin(t * .034 + sd * 1.9 + take * 1.7) + .35 * Math.sin(t * .083 + sd * 3.1 + take * 2.9)) * STYLE.wobble;
      const cv = (a, b, d, e, n = 22) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [0, 1].map(j => u * u * u * a[j] + 3 * u * u * t * b[j] + 3 * u * t * t * d[j] + t * t * t * e[j]); });
      const wave = (q, sd, k = 1) => q.map((v, i) => [v[0] + k * wob(i * 9, sd), v[1] + k * wob(i * 9 + 40, sd + 5)]);
      const fill = (q, col, al = 1) => { c.globalAlpha = al; c.fillStyle = col; c.beginPath(); q.forEach((v, i) => i ? c.lineTo(v[0], v[1]) : c.moveTo(v[0], v[1])); c.closePath(); c.fill(); };
      const line = (q0, w, col, sd, { a = .55, z = .35, al = 1, k = 1 } = {}) => { // 눌러서 시작해 가볍게 빠지는 붓펜 획
        const q = wave(q0, sd, k), n = q.length - 1, L = [], R = [];
        q.forEach((v, i) => {
          const A = q[Math.max(0, i - 1)], B = q[Math.min(n, i + 1)], d = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, t = i / n;
          const end = Math.min(1, a + t * 6, z + (1 - t) * 5), h = w / 2 * end * (1 + .17 * Math.sin(t * 6 + sd) + .04 * Math.sin(i * 1.1 + sd * 2 + take));
          L.push([v[0] - (B[1] - A[1]) / d * h, v[1] + (B[0] - A[0]) / d * h]); R.unshift([v[0] + (B[1] - A[1]) / d * h, v[1] - (B[0] - A[0]) / d * h]);
        });
        fill([...L, ...R], col, al);
      };
      const mixq = (a, b, t) => a.map((v, i) => [v[0] + (b[i][0] - v[0]) * t, v[1] + (b[i][1] - v[1]) * t]);

      /* 묶은 머리: 여러 번 빗어 올린 획 */
      const T = [(tip.x - cx) / s, (tip.y - cy) / s], B0 = [4, -86];
      const far = Math.max(0, Math.min(1, (Math.hypot(T[0], T[1]) - 260) / 300)), M = [(mid.x - cx) / s, (mid.y - cy) / s]; // 길게 뻗으면 휘어집니다
      const bow = (v, dx, dy) => [v[0] + (M[0] + dx - v[0]) * far, v[1] + (M[1] + dy - v[1]) * far];
      const tailL = cv(B0, [-30, -128 - 90 * far], bow([T[0] - 46, T[1] - 14], -26, -30), T), tailR = cv(B0, [34, -112 - 90 * far], bow([T[0] + 8, T[1] + 34], 22, 30), T);
      fill(wave([...mixq(tailL, tailR, .14), ...mixq(tailL, tailR, .86).reverse()], 3), K, .93);
      [0, .24, .5, .76, 1].forEach((t, i) => line(mixq(tailL, tailR, t), 11 - i % 2 * 2, K, 20 + i, { a: .5, z: .1 + .5 * far }));
      if (guide && job) { // 제목을 칠할 때는 머리끝에 노란 잉크를 묻힙니다
        const end = (q, n) => q.slice(-n), n = Math.max(3, Math.round(22 * Math.min(.5, 95 / Math.max(95, Math.hypot(T[0] - 4, T[1] + 86)) + .06)));
        [.1, .5, .9].forEach((t, i) => line(end(mixq(tailL, tailR, t), n), 24 - i % 2 * 5, '#ffc414', 80 + i, { a: .3, z: .75 }));
      }

      /* 얼굴 종이, 귀, 턱선 */
      const jaw = [...cv([73, -8], [74, 48], [32, 91], [-13, 89]), ...cv([-13, 89], [-50, 88], [-75, 52], [-72, -12]).slice(1)];
      fill([...jaw, ...cv([-72, -12], [-66, -100], [66, -100], [73, -8])], '#ffffff');
      const ear = (x, sd, k) => { const q = cv([x - 4 * k, -10], [x + 24 * k, -22], [x + 22 * k, 42], [x - 8 * k, 33]); fill(q, '#ffffff'); line(q, 9.5, K, sd, { a: .7, z: .4 }); };
      ear(-74 - look.x * 7, 31, -1); ear(74 - look.x * 7, 32, 1);
      line(jaw, 10.5, K, 33, { a: .8, z: .45 });

      /* 앞머리: 가르마에서 양쪽으로 쓸어내린 획. 사이사이 종이가 비칩니다 */
      const P0 = [4 + look.x * 12, -88 + look.y * 3];
      const side = (inA, inB, inE, outA, outB, outE, sd) => {
        const a = cv(P0, inA, inB, inE), b = cv(P0, outA, outB, outE);
        fill(wave([...mixq(a, b, .1), ...mixq(a, b, .93).reverse()], sd), K, .9);
        [.06, .3, .55, .8, 1].forEach((t, i) => line(mixq(a, b, t), 13 - i, K, sd + i, { a: .6, z: .25 }));
      };
      side([-12 + look.x * 9, -46], [-40 + look.x * 5, -22], [-70, -4], [-36, -92], [-76, -60], [-74, 8], 41);
      side([20 + look.x * 9, -48], [44 + look.x * 5, -22], [70, 2], [42, -92], [78, -58], [75, 12], 51);

      const lx = look.x * (look.x < 0 ? 8 : 14), ly = look.y * 11, up = (wink ? -5 : look.y * 6) - eyes.near * 7, shut = f % 260 < 8 || shutAt > 1;
      const px = (eyes.x - look.x) * 8 + eyes.x * (eyes.x < 0 ? .5 : 2), py = (eyes.y - look.y) * 8 + eyes.y * 2, wideEye = 1 + eyes.near * .45, cross = eyes.near * eyes.near * 7; // 코앞에 오면 눈이 모입니다
      /* 눈썹은 노란 마커 */
      [0, 1].forEach(k => { line(cv([-57 + lx * .5, -11 + up], [-47 + lx * .5, -25 + up], [-34 + lx * .5, -25 + up], [-22 + lx * .5, -18 + up], 12), 12 - k * 5, '#ffc414', 61 + k, { a: .9, z: .7, al: k ? .5 : 1 }); line(cv([14 + lx * .5, -16 + up], [26 + lx * .5, -25 + up], [39 + lx * .5, -23 + up], [50 + lx * .5, -9 + up], 12), 12 - k * 5, '#ffc414', 64 + k, { a: .9, z: .7, al: k ? .5 : 1 }); });
      const eye2 = (x, y, closed, sd) => closed ? line(cv([x - 9, y + 2], [x - 4, y - 6], [x + 4, y - 6], [x + 9, y + 2], 8), 7, K, sd, { a: .6, z: .5, k: .3 }) : fill(Array.from({ length: 14 }, (_, i) => { const t = i / 14 * Math.PI * 2, q = 1 + .12 * Math.sin(t * 2 + sd + take); return [x + Math.cos(t) * 6.4 * q * wideEye, y + Math.sin(t) * 7.6 * q * wideEye]; }), K);
      eye2(-43 + lx + px + cross, -3 + ly + py, wink || shut, 71); eye2(23 + lx + px - cross, 0 + ly + py, shut, 72);
      line(cv([3 + lx * 1.3, -30 + ly * .8], [-1 + lx * 1.3, -14 + ly * .8], [-10 + lx * 1.3, 4 + ly * .8], [-15 + lx * 1.3, 22 + ly * .8], 12), 10, K, 73, { a: .65, z: .6, k: .6 });
      const g = wink ? 9 : 0;
      line(cv([-45 + lx * .85, 33 + ly * .6], [-35 + lx * .85, 57 + g + ly * .6], [4 + lx * .85, 60 + g + ly * .6], [18 + lx * .85, 32 + ly * .6], 18), 10.5, K, 74, { a: .6, z: .45, k: .45 });
      c.restore();
    }

    function paint() { p.clear(); if (guide) { drawByHand(); drawHearts(); } else { drawName(); drawByHand(); } }

    function reset() {
      layout();
      if (!guide) { if (marker) marker.size(w, h); f = 60; for (let i = 0; i < 8; i++) { on[i] = CALM ? 9 : .9 - i * .3; heat[i] = { k: 0, v: 0 }; dent[i] = { k: 0, v: 0 }; wide[i] = i === seat ? 1 : 0; } hop = null; foot = seat; shapeName(); sit(); }
      const r = world(guide ? REST : { x: 62, y: -176 }); Object.assign(tip, r, { vx: 0, vy: 0 });
      Object.assign(mid, world(guide ? { x: 100, y: -165 } : { x: 40, y: -190 }), { vx: 0, vy: 0 });
    }

    p.setup = () => {
      p.pixelDensity(Math.min(2, devicePixelRatio || 1));
      p.createCanvas(host.clientWidth, host.clientHeight);
      p.canvas.setAttribute('aria-hidden', 'true');
      if (!guide) { marker = markerInk(host); p.canvas.style.position = 'relative'; }
      if (guide) document.documentElement.classList.add('draws'); // 이제부터 밑줄은 캐릭터가 긋습니다
      lastScroll = scrollY; reset();
      if (CALM) { p.noLoop(); hide = 0; if (guide) { layout(); document.documentElement.classList.remove('draws'); } }

      const onSize = new ResizeObserver(() => {
        if (!host.clientWidth) return;
        if (host.clientWidth === w && host.clientHeight === h) return;
        const keep = host.clientWidth === w && !guide ? [...on] : null, at = f; p.resizeCanvas(host.clientWidth, host.clientHeight); reset(); if (keep) { keep.forEach((v, i) => on[i] = v); f = at; } paint();
      });
      onSize.observe(host);
      if (!CALM && !guide) { // 화면 밖에서는 쉬어서 배터리를 아낍니다
        const onView = new IntersectionObserver(([e]) => e.isIntersecting ? p.loop() : p.noLoop());
        onView.observe(host);
      }
      addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); seen.x = e.clientX - r.left; seen.y = e.clientY - r.top; seen.rest = 0; seen.on = true; }, { passive: true });
      addEventListener('pointerdown', e => { const r = host.getBoundingClientRect(); seen.x = e.clientX - r.left; seen.y = e.clientY - r.top; seen.rest = 0; seen.on = true; }, { passive: true });
      document.addEventListener('mouseleave', () => { seen.on = false; });
      const finger = e => { const q = e.touches[0]; if (!q) return; const r = host.getBoundingClientRect(); seen.x = q.clientX - r.left; seen.y = q.clientY - r.top; seen.rest = 0; seen.on = true; };
      addEventListener('touchstart', finger, { passive: true }); addEventListener('touchmove', finger, { passive: true });
      if (guide) {
        const root = document.documentElement.classList;
        addEventListener('pointermove', e => {
          if (e.pointerType !== 'mouse' || CALM) return;
          const now = over(e) && !e.target.closest('dialog,header'); if (now && !poked) queue = 3; // 뿅뿅뿅 하고 바로 내려갑니다
          poked = now; root.toggle('poke', now);
        });
        document.addEventListener('mouseleave', () => { poked = false; root.remove('poke'); });
        // 아이폰은 링크가 아닌 곳의 클릭을 알려주지 않아서, 손가락을 떼는 순간을 직접 봅니다
        let down = null, quiet = 0;
        addEventListener('touchstart', e => { const q = e.touches[0]; down = q && !CALM && !e.target.closest('dialog,header') && over(q) ? [q.clientX, q.clientY] : null; }, { passive: true });
        addEventListener('touchend', e => { const q = e.changedTouches[0]; if (down && q && Math.hypot(q.clientX - down[0], q.clientY - down[1]) < 14) { queue = 3; calm = 0; lonely = 0; quiet = performance.now(); } down = null; }, { passive: true });
        addEventListener('click', e => {
          if (performance.now() - quiet < 700) { e.preventDefault(); e.stopPropagation(); return; }
          if (CALM || !e.detail || e.target.closest('dialog,header') || !over(e)) return; // 뒤에 있는 링크 대신 캐릭터가 반응합니다
          e.preventDefault(); e.stopPropagation(); queue = 3;
        }, true);
      }
      if (!guide) {
        const area = host.parentElement;
        const move = e => {
          const r = host.getBoundingClientRect();
          ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; ptr.rest = 0; ptr.inside = true;
        };
        area.addEventListener('pointermove', e => { if (e.pointerType !== 'touch') move(e); });
        area.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') ptr.inside = false; });
        area.addEventListener('pointerdown', e => {
          if (e.target.closest('a,button,input,textarea')) return;
          if (e.pointerType !== 'touch') { move(e); jump(under()); } // 누르면 캐릭터가 바로 그 글자로
        });
        area.addEventListener('touchstart', e => { if (e.touches[0]) { move(e.touches[0]); jump(under()); } }, { passive: true });
        area.addEventListener('touchmove', e => { if (e.touches[0]) move(e.touches[0]); }, { passive: true });
        const off = () => setTimeout(() => { if (ptr.rest > 30) ptr.inside = false; }, 700); // 손가락을 떼면 천천히 돌아갑니다
        area.addEventListener('touchend', off); area.addEventListener('touchcancel', off);
      }
    };
    let was = 0;
    p.draw = () => { const now = performance.now(), n = Math.max(1, Math.min(3, Math.round((now - was) / 16.7))); was = now; if (!CALM) for (let i = 0; i < n; i++) step(); paint(); };
  }, host);
}

document.querySelectorAll('[data-character]').forEach(el =>
  character(el, { [el.dataset.character]: true }));
