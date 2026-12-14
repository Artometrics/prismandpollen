const PALETTE = ["#110d23", "#1e1635", "#38264f", "#6e4369", "#b66a78", "#dab9b1"];
const OPTIONS = {
  palette: PALETTE,
  px: 1,
  scale: 2.4,
  spread: 0.7,
  contrast: 1.4,
  warp: 1.6,
  bias: -0.12,
  biasX: 0.7,
  seed: 5,
  speed: 0.07,
  t0: 0,
};

function hexToRgb(h: string): [number, number, number] {
  const clean = h.replace("#", "");
  return [0, 2, 4].map((i) => parseInt(clean.slice(i, i + 2), 16) / 255) as [number, number, number];
}

function canvasVisible(canvas: HTMLCanvasElement): boolean {
  const state = canvas as HTMLCanvasElement & { __ppVisible?: boolean };
  if (state.__ppVisible === undefined) {
    state.__ppVisible = true;
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(
        (entries) => {
          state.__ppVisible = entries[entries.length - 1]?.isIntersecting ?? false;
        },
        { rootMargin: "100px" },
      ).observe(canvas);
    }
  }
  return state.__ppVisible;
}

type GrainHandle = { stop: () => void };

export function startGrainHero(canvas: HTMLCanvasElement, motion: boolean): GrainHandle | null {
  const gl = canvas.getContext("webgl", { antialias: false, preserveDrawingBuffer: true });
  if (!gl) return null;

  const o = OPTIONS;
  const N = o.palette.length;
  const pick: string[] = [];
  for (let i = 1; i < N; i++) pick.push(`if(i0>${i - 0.5}) c=P[${i}];`);

  const fs = [
    "precision highp float;",
    `uniform vec2 R; uniform float T,PX,SC,WP,BI,BX,SP,SEED,CON; uniform vec3 P[${N}];`,
    "float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }",
    "float vn(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y); }",
    "float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<5;i++){ s+=a*vn(p); p=mat2(1.6,1.2,-1.2,1.6)*p+7.1; a*=.5; } return s; }",
    "void main(){",
    " vec2 cell=floor(gl_FragCoord.xy/PX); vec2 uv=(cell*PX)/R.y; float t=T; vec2 p=uv*SC+SEED;",
    " vec2 q=vec2(fbm(p+vec2(0.,t)),fbm(p+vec2(5.2,1.3)-vec2(t,0.)));",
    " vec2 r=vec2(fbm(p+WP*q+vec2(1.7,9.2)+t*.6),fbm(p+WP*q+vec2(8.3,2.8)-t*.5));",
    " float f=fbm(p+WP*2.2*r); f=(f-.5)*CON*2.2+.5;",
    " float x=(cell*PX).x/R.x; f+=BI+BX*(smoothstep(.35,1.0,x)-.35); f+=(r.x-.5)*.35;",
    ` float n=h21(cell+floor(T*6.)); float v=f*${N - 1}.+(n-.5)*SP*1.6; float i0=clamp(floor(v+.5),0.,${N - 1}.);`,
    " vec3 c=P[0]; " + pick.join(" "),
    " gl_FragColor=vec4(c,1.); }",
  ].join("\n");

  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      console.error(gl.getShaderInfoLog(shader));
      return null;
    }
    return shader;
  };

  const vs = compile(
    gl.VERTEX_SHADER,
    "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}",
  );
  const fsShader = compile(gl.FRAGMENT_SHADER, fs);
  if (!vs || !fsShader) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fsShader);
  gl.linkProgram(program);
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const attr = gl.getAttribLocation(program, "a");
  gl.enableVertexAttribArray(attr);
  gl.vertexAttribPointer(attr, 2, gl.FLOAT, false, 0, 0);

  const uniform = (name: string) => gl.getUniformLocation(program, name);
  gl.uniform3fv(
    uniform("P"),
    new Float32Array(o.palette.flatMap((color) => hexToRgb(color))),
  );

  const urlT = new URLSearchParams(location.search).get("t");
  const fixedT = urlT !== null ? parseFloat(urlT) : null;
  const t0 = performance.now();
  let raf = 0;
  let timeout = 0;

  const resize = () => {
    const cssW = canvas.clientWidth;
    const cssH = canvas.clientHeight;
    if (!cssW || !cssH) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const w = Math.max(1, Math.round(cssW * dpr));
    const h = Math.max(1, Math.round(cssH * dpr));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    gl.viewport(0, 0, w, h);
  };

  const draw = (now: number) => {
    resize();
    const T =
      fixedT !== null && !Number.isNaN(fixedT)
        ? fixedT
        : o.t0 + ((now - t0) / 1000) * o.speed;
    gl.uniform2f(uniform("R"), canvas.width, canvas.height);
    gl.uniform1f(uniform("T"), T);
    gl.uniform1f(uniform("PX"), o.px);
    gl.uniform1f(uniform("SC"), o.scale);
    gl.uniform1f(uniform("WP"), o.warp);
    gl.uniform1f(uniform("BI"), o.bias);
    gl.uniform1f(uniform("BX"), o.biasX);
    gl.uniform1f(uniform("SP"), o.spread);
    gl.uniform1f(uniform("SEED"), o.seed);
    gl.uniform1f(uniform("CON"), o.contrast);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };

  const frame = (now: number) => {
    draw(now);
    if (!motion) return;
    if (canvasVisible(canvas)) {
      raf = requestAnimationFrame(frame);
    } else {
      timeout = window.setTimeout(() => {
        raf = requestAnimationFrame(frame);
      }, 200);
    }
  };

  raf = requestAnimationFrame(frame);

  return {
    stop() {
      cancelAnimationFrame(raf);
      clearTimeout(timeout);
    },
  };
}

export function initGrainHero() {
  const canvas = document.querySelector<HTMLCanvasElement>("[data-grain-hero-canvas]");
  const root = document.querySelector<HTMLElement>("[data-grain-hero]");
  if (!canvas || !root) return;

  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const handle = startGrainHero(canvas, !reduced);
  if (handle) {
    root.classList.add("pp-grain-hero--webgl");
    if (reduced) handle.stop();
  } else {
    root.classList.add("pp-grain-hero--fallback");
  }
}