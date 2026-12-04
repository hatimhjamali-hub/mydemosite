// The live cup: a cup of coffee seen from above, drawn by one fragment shader.
// Moving a finger or mouse over the coffee stirs the crema; the light follows the café's time of day.

const VERTEX = `
attribute vec2 aPos;
void main() { gl_Position = vec4(aPos, 0.0, 1.0); }
`

const FRAGMENT = `
precision highp float;
uniform float uTime;
uniform vec2 uCenter;
uniform float uR;
uniform vec3 uCup;
uniform vec3 uTable;
uniform vec3 uLight;
uniform vec2 uDir;
uniform vec4 uStir[8];
uniform float uDepth;
uniform vec3 uDeep;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 17.0; a *= 0.5; }
  return v;
}
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
float segment(vec2 p, vec2 a, vec2 b) {
  vec2 pa = p - a, ba = b - a;
  return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
}

void main() {
  vec2 px = gl_FragCoord.xy;
  vec2 q = (px - uCenter) / uR;
  float d = length(q);
  float aa = 1.5 / uR;

  // The table, with a faint grain.
  vec3 col = uTable * (0.955 + 0.045 * fbm(vec2(px.x * 0.0025, px.y * 0.03)));

  // Saucer shadow, then the saucer.
  float shadow = smoothstep(1.62, 1.3, length(q + uDir * 0.14));
  col *= 1.0 - 0.22 * shadow;
  float saucer = 1.0 - smoothstep(1.45 - aa, 1.45 + aa, d);
  vec3 plate = uCup * (0.9 + 0.1 * smoothstep(1.45, 1.15, d));
  plate *= 1.0 - 0.06 * smoothstep(0.02, 0.0, abs(d - 1.2));
  col = mix(col, plate, saucer);

  // The handle and the cup's shadow on the saucer.
  vec2 hand = normalize(vec2(1.0, -0.55));
  float handle = 1.0 - smoothstep(0.085 - aa, 0.085 + aa, segment(q, hand * 0.95, hand * 1.3));
  float lift = 1.0 - smoothstep(0.95, 1.12, length(q + uDir * 0.09));
  float handleShadow = 1.0 - smoothstep(0.08, 0.14, segment(q + uDir * 0.07, hand * 0.95, hand * 1.3));
  col *= 1.0 - 0.28 * max(lift, handleShadow) * saucer;
  col = mix(col, uCup * (0.92 + 0.08 * dot(hand, uDir)), handle);

  // The cup wall.
  float wall = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, d);
  float facing = dot(normalize(q + 1e-5), uDir);
  vec3 rim = uCup * (0.9 + 0.1 * facing);
  rim *= 1.0 - 0.18 * smoothstep(0.9, 0.87, d) * smoothstep(0.0, 1.0, facing + 0.4);
  col = mix(col, rim, wall);

  // The coffee: crema warped by the stirs and a slow drift.
  vec2 w = q * rot(uTime * 0.02 + sin(uTime * 0.12) * 0.35 * (1.0 - d));
  for (int i = 0; i < 8; i++) {
    vec4 s = uStir[i];
    vec2 dv = w - s.xy;
    float a = s.z * exp(-dot(dv, dv) * 7.0);
    w = s.xy + rot(a) * dv;
  }
  float t = uTime * 0.02;
  float n = fbm(w * 4.2 + vec2(fbm(w * 2.0 + t), fbm(w * 2.0 - t + 4.0)) * 1.3);
  vec3 crema = mix(vec3(0.42, 0.24, 0.11), vec3(0.74, 0.5, 0.28), smoothstep(0.3, 0.68, n));
  float fleck = smoothstep(0.62, 0.8, noise(w * 22.0 + 3.0)) * smoothstep(0.5, 0.3, n);
  crema = mix(crema, vec3(0.3, 0.16, 0.07), fleck * 0.6);
  crema *= 0.94 + 0.06 * noise(w * 80.0);
  crema = mix(crema, vec3(0.82, 0.6, 0.38), smoothstep(0.66, 0.86, d) * 0.55);
  crema *= 1.0 - 0.42 * smoothstep(0.74, 0.86, length(q + uDir * 0.1));
  float spec = smoothstep(0.13, 0.0, length(q - uDir * 0.5 + (noise(w * 9.0) - 0.5) * 0.05));
  crema += uLight * spec * 0.12;
  // Diving in: the crema thins into the dark body of the coffee below it.
  float sink = smoothstep(0.0, 1.0, uDepth);
  vec3 body = mix(vec3(0.24, 0.13, 0.06), uDeep, smoothstep(0.35, 0.9, n));
  crema = mix(crema, body, sink * 0.85);
  float liquid = 1.0 - smoothstep(0.86 - aa, 0.86 + aa, d);
  col = mix(col, crema, liquid);

  col *= uLight;
  // At the bottom of the dive the screen is the same colour as the flavour wheel's section.
  col = mix(col, uDeep, smoothstep(0.7, 1.0, uDepth));
  gl_FragColor = vec4(col, 1.0);
}
`

// Light for each part of the day: colour, where the window is (as a direction), how fast the crema drifts.
export const LIGHTS = {
  morning: { light: [1.03, 1.02, 1.0], dir: [-0.6, 0.8], flow: 1, table: [0.93, 0.94, 0.937] },
  afternoon: { light: [1.03, 0.99, 0.93], dir: [0.25, 0.97], flow: 1, table: [0.9, 0.918, 0.918] },
  evening: { light: [1.04, 0.96, 0.88], dir: [0.96, 0.28], flow: 0.8, table: [0.894, 0.882, 0.855] },
  night: { light: [0.5, 0.5, 0.55], dir: [0.0, 1.0], flow: 0.15, table: [0.3, 0.32, 0.34] },
}

function compile(gl, type, source) {
  const shader = gl.createShader(type)
  gl.shaderSource(shader, source)
  gl.compileShader(shader)
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader))
  return shader
}

const mix = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k)

// Starts drawing into the canvas. Returns setters and a stop function, or null if WebGL is missing.
export function startCup(canvas, layout) {
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false })
  if (!gl) return null
  const program = gl.createProgram()
  gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERTEX))
  gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAGMENT))
  gl.linkProgram(program)
  gl.useProgram(program)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const pos = gl.getAttribLocation(program, 'aPos')
  gl.enableVertexAttribArray(pos)
  gl.vertexAttribPointer(pos, 2, gl.FLOAT, false, 0, 0)
  const u = Object.fromEntries(['uTime', 'uCenter', 'uR', 'uCup', 'uTable', 'uLight', 'uDir', 'uStir', 'uDepth', 'uDeep']
    .map((name) => [name, gl.getUniformLocation(program, name)]))

  const still = matchMedia('(prefers-reduced-motion: reduce)').matches
  const stirs = new Float32Array(32)
  let next = 0
  let target = { ...LIGHTS.morning, cup: [0.95, 0.94, 0.92] }
  let now = { ...target }
  let size = { w: 1, h: 1, cx: 0, cy: 0, r: 1, scale: 1 }
  let drawn = { cx: 0, cy: 0, r: 1 }
  let last = null
  let time = Math.random() * 100
  let frame = 0
  let visible = true
  let dive = 0

  function resize() {
    const scale = Math.min(devicePixelRatio || 1, 1.5)
    const rect = canvas.getBoundingClientRect()
    canvas.width = Math.round(rect.width * scale)
    canvas.height = Math.round(rect.height * scale)
    const spot = layout(rect.width, rect.height)
    size = { w: rect.width, h: rect.height, scale, cx: spot.x, cy: spot.y, r: spot.r }
    gl.viewport(0, 0, canvas.width, canvas.height)
  }

  // Pointer position in cup space (1 = the cup's outer edge), with y up like the shader.
  function toCup(event) {
    const rect = canvas.getBoundingClientRect()
    return [(event.clientX - rect.left - drawn.cx) / drawn.r, -(event.clientY - rect.top - drawn.cy) / drawn.r]
  }

  function move(event) {
    const [x, y] = toCup(event)
    if (last && Math.hypot(x, y) < 0.9) {
      const dx = x - last[0], dy = y - last[1]
      const speed = Math.hypot(dx, dy)
      if (speed > 0.004) {
        // Turn clockwise or anticlockwise depending on which way the finger goes round the middle.
        const turn = Math.sign(x * dy - y * dx || 1)
        stirs.set([x, y, turn * Math.min(1.6, speed * 9), 0], next * 4)
        next = (next + 1) % 8
      }
    }
    last = [x, y]
  }
  const leave = () => { last = null }

  let before = performance.now()

  function draw() {
    frame = 0
    // Changes ease in over about a second and a half, however fast the screen redraws.
    const step = Math.min(0.25, (performance.now() - before) / 1000)
    before = performance.now()
    const k = 1 - Math.exp(-step * 2.5)
    now = {
      light: mix(now.light, target.light, k), dir: mix(now.dir, target.dir, k),
      table: mix(now.table, target.table, k), cup: mix(now.cup, target.cup, k * 1.5),
      flow: now.flow + (target.flow - now.flow) * k,
    }
    // Time runs slower when the café is shut, so the crema settles instead of jumping.
    if (!still) time += now.flow * step
    const fade = Math.exp(-step * 1.1)
    for (let i = 0; i < 8; i++) stirs[i * 4 + 2] *= fade
    const s = size.scale
    // The dive: zoom geometrically (steady to the eye) until the coffee covers the screen, drifting to the middle.
    const z = Math.min(1, dive / 0.8)
    const ease = z * z * (3 - 2 * z)
    const far = Math.hypot(size.w, size.h) / 2 / 0.86 * 1.15
    const r = size.r * Math.pow(Math.max(1, far / size.r), z)
    const cx = size.cx + (size.w / 2 - size.cx) * ease
    const cy = size.cy + (size.h / 2 - size.cy) * ease
    drawn = { cx, cy, r }
    gl.uniform1f(u.uTime, time)
    gl.uniform2f(u.uCenter, cx * s, (size.h - cy) * s)
    gl.uniform1f(u.uR, r * s)
    gl.uniform1f(u.uDepth, Math.max(0, (dive - 0.35) / 0.65))
    gl.uniform3f(u.uDeep, 0.11, 0.07, 0.045)
    gl.uniform3fv(u.uCup, now.cup)
    gl.uniform3fv(u.uTable, now.table)
    gl.uniform3fv(u.uLight, now.light)
    const len = Math.hypot(...now.dir) || 1
    gl.uniform2f(u.uDir, now.dir[0] / len, now.dir[1] / len)
    gl.uniform4fv(u.uStir, stirs)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (visible) frame = requestAnimationFrame(draw)
  }

  const watcher = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    if (visible && !frame) { before = performance.now(); frame = requestAnimationFrame(draw) }
  })
  watcher.observe(canvas)
  const sizer = new ResizeObserver(resize)
  sizer.observe(canvas)
  resize()
  canvas.addEventListener('pointermove', move)
  canvas.addEventListener('pointerleave', leave)
  frame = requestAnimationFrame(draw)

  return {
    setPhase(phase) { target = { ...target, ...LIGHTS[phase] } },
    setCup(colour) { target = { ...target, cup: colour } },
    setDive(p) { dive = p },
    stop() {
      cancelAnimationFrame(frame)
      watcher.disconnect()
      sizer.disconnect()
      canvas.removeEventListener('pointermove', move)
      canvas.removeEventListener('pointerleave', leave)
    },
  }
}
