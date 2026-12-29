// Full-screen chequered flag transition, drawn with a small WebGL2 shader (no 3D library).
//
// The cloth is a dense grid mesh. Its shape comes from a few long diagonal folds that travel
// from the pole to the free end, so the squares bunch and stretch the way real fabric does.
// The fragment shader adds the woven texture, dark creases and a soft cloth sheen.

const DURATION = 1.7; // seconds from fully covered to gone
const TILT = (11 * Math.PI) / 180; // pole leans right at the top, like a marshal's flag held at an angle
const MESH_X = 200;
const MESH_Y = 130;

const CLOTH_VERT = `#version 300 es
in vec2 a_uv;
uniform vec2 u_res;
uniform vec2 u_poleTop;   // px
uniform vec2 u_size;      // cloth width, height in px
uniform float u_angle;
uniform float u_time;
uniform float u_amp;
uniform float u_focal;
uniform float u_yaw;
out vec2 v_uv;
out vec3 v_normal;
out float v_fold;
out float v_cavity;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

// Smooth value noise, used to bend the folds so they curve and never repeat exactly.
float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    vec2 u = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), u.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x), u.y) * 2.0 - 1.0;
}

// Cloth crests are broad and rounded and the turns between them are quicker than a pure sine,
// but still smooth (a hard turn would light as a stepped line along the mesh).
float fold(float phase) {
    float s = sin(phase);
    return s * 1.35 / (0.35 + abs(s));
}

// Cloth surface in flag space, in px: x runs from the pole (0) toward the free end (negative), y down, z toward the viewer.
vec3 surface(vec2 uv) {
    float h = u_size.y;
    vec2 q = vec2(uv.x * u_size.x, uv.y * h) / h; // measured in flag heights
    // The sleeve holds the cloth near the pole; the free end whips the most.
    float grow = 0.25 + 0.75 * smoothstep(0.0, 0.55, uv.x);
    float t = u_time;

    float warp = 1.6 * noise(q * 1.4 + vec2(-t * 0.9, t * 0.35)) + 0.6 * noise(q * 3.1 + vec2(-t * 1.7, 0.0));
    // Waves travel away from the pole, each at its own angle, length and speed.
    float p1 = dot(q, vec2(cos(-0.95), sin(-0.95))) * 6.2831 / 0.72 - t * 5.2 + warp;
    float p2 = dot(q, vec2(cos(-0.3), sin(-0.3))) * 6.2831 / 1.15 - t * 3.6 + warp * 0.7 + 2.1;
    float p3 = dot(q, vec2(cos(-1.45), sin(-1.45))) * 6.2831 / 0.36 - t * 8.5 + warp * 0.4 + 4.0;
    float p4 = dot(q, vec2(cos(0.5), sin(0.5))) * 6.2831 / 0.5 - t * 6.0 + 1.0;

    float z = u_amp * grow * (0.62 * fold(p1) + 0.4 * fold(p2) + 0.14 * sin(p3) + 0.08 * sin(p4));

    // Fabric doesn't stretch: as it climbs in and out of folds, the squares get pulled together
    // across the slopes, and the cloth as a whole gets shorter.
    float gx = u_amp * grow * (0.42 * sin(2.0 * p1) + 0.2 * sin(2.0 * p2) + 0.55);
    // Folds also lift and drop the top and bottom edges, so the outline is wavy too.
    float gy = u_amp * grow * (0.28 * cos(p2) + 0.16 * sin(p1 + 0.7));
    // The free end sags under its own weight.
    float sag = uv.x * uv.x * 0.06 * h;

    return vec3(-uv.x * u_size.x + gx, uv.y * h + gy + sag, z);
}

void main() {
    const float e = 0.0035;
    vec3 p = surface(a_uv);
    vec3 pxp = surface(a_uv + vec2(e, 0.0));
    vec3 pxn = surface(a_uv - vec2(e, 0.0));
    vec3 pyp = surface(a_uv + vec2(0.0, e));
    vec3 pyn = surface(a_uv - vec2(0.0, e));
    vec3 n = normalize(cross(pyp - pyn, pxp - pxn));
    // Curvature: positive in valleys, negative on crests. Valleys get less light.
    v_cavity = (pxp.z + pxn.z + pyp.z + pyn.z - 4.0 * p.z) / u_amp;

    // Turn the flag about the pole so the free end swings away from the viewer.
    float cy = cos(u_yaw);
    float sy = sin(u_yaw);
    p = vec3(p.x * cy - p.z * sy, p.y, p.x * sy + p.z * cy);
    n = vec3(n.x * cy - n.z * sy, n.y, n.x * sy + n.z * cy);

    float c = cos(u_angle);
    float s = sin(u_angle);
    mat2 rot = mat2(c, s, -s, c);
    vec2 world = u_poleTop + rot * p.xy;
    n.xy = rot * n.xy;

    // Perspective about the screen centre: near cloth grows, far cloth shrinks.
    vec2 centre = u_res * 0.5;
    vec2 proj = centre + (world - centre) * (u_focal / (u_focal - p.z));

    gl_Position = vec4(proj.x / u_res.x * 2.0 - 1.0, 1.0 - proj.y / u_res.y * 2.0, clamp(-p.z / (u_size.x * 0.7), -0.95, 0.95), 1.0);
    v_uv = a_uv;
    v_normal = n;
    v_fold = p.z / u_amp;
}`;

const CLOTH_FRAG = `#version 300 es
precision highp float;
in vec2 v_uv;
in vec3 v_normal;
in float v_fold;
in float v_cavity;
uniform vec2 u_squares;
uniform vec2 u_size;
out vec4 outColor;

float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
    // Box-filtered checker: crisp square edges without shimmering as the cloth moves
    vec2 g = v_uv * u_squares;
    vec2 w = max(fwidth(g), vec2(1e-4));
    vec2 tri = 2.0 * (abs(fract((g - 0.5 * w) * 0.5) - 0.5) - abs(fract((g + 0.5 * w) * 0.5) - 0.5)) / w;
    float checker = 0.5 - 0.5 * tri.x * tri.y;

    // Woven threads: a fine over-under pattern bends the normal and varies the brightness slightly
    vec2 thread = v_uv * u_size / 2.6;
    float warp = sin(thread.x * 3.1416) * 0.5 + 0.5;
    float weft = sin(thread.y * 3.1416) * 0.5 + 0.5;
    float over = step(0.5, fract((floor(thread.x) + floor(thread.y)) * 0.5));
    float weave = mix(warp, weft, over);
    // Whichever side of the cloth we're looking at, light it as that side
    vec3 n = normalize(v_normal);
    if (n.z < 0.0) n = -n;
    n = normalize(n + vec3((warp - 0.5) * 0.1, (weft - 0.5) * 0.1, 0.0));

    vec3 viewDir = vec3(0.0, 0.0, 1.0);
    vec3 key = normalize(vec3(-0.55, -0.5, 0.55)); // strong low sun from the upper left (screen y points down)
    vec3 fill = normalize(vec3(0.6, 0.2, 0.75));   // soft bounce from the right
    float kd = max(dot(n, key), 0.0);
    float fd = max(dot(n, fill), 0.0);
    // Cloth sheen: a broad highlight on crests and a glow at grazing angles
    float spec = pow(max(dot(n, normalize(key + viewDir)), 0.0), 18.0);
    float rim = pow(1.0 - max(n.z, 0.0), 4.0);

    // Valleys and folds turned away from us are darker; crests catch more light
    float cavity = 1.0 - clamp(v_cavity * 2.2, 0.0, 0.6);
    float depth = mix(0.6, 1.08, smoothstep(-1.1, 0.9, v_fold));
    float occlusion = cavity * depth;

    float albedo = mix(0.008, 0.72, checker); // linear: near-black dye, soft white cotton
    albedo *= 0.9 + 0.1 * weave;
    albedo *= 0.96 + 0.08 * hash(floor(v_uv * u_size * 0.9));
    float diffuse = 0.07 + 1.05 * kd + 0.22 * fd;
    float sheen = (0.16 * spec + 0.1 * rim) * mix(0.55, 1.0, checker);
    float lit = (albedo * diffuse + sheen) * occlusion;

    // Soft edge so the cloth outline isn't a hard, aliased line
    vec2 px = v_uv * u_size;
    float edgeAlpha = smoothstep(0.0, 1.5, px.y) * smoothstep(0.0, 1.5, u_size.y - px.y) * smoothstep(0.0, 1.5, u_size.x - px.x);

    vec3 col = pow(vec3(lit), vec3(1.0 / 2.2));
    outColor = vec4(col * edgeAlpha, edgeAlpha);
}`;

const POLE_VERT = `#version 300 es
in vec2 a_pos; // x: -1..1 across the pole, y: 0..1 along it
uniform vec2 u_res;
uniform vec2 u_poleTop;
uniform float u_angle;
uniform float u_length;
uniform float u_radius;
out float v_across;
void main() {
    float c = cos(u_angle);
    float s = sin(u_angle);
    vec2 along = vec2(-s, c);  // pole runs down from the top
    vec2 side = vec2(c, s);
    vec2 world = u_poleTop + along * (a_pos.y * u_length - u_radius) + side * a_pos.x * u_radius;
    gl_Position = vec4(world.x / u_res.x * 2.0 - 1.0, 1.0 - world.y / u_res.y * 2.0, -0.95, 1.0);
    v_across = a_pos.x;
}`;

const POLE_FRAG = `#version 300 es
precision highp float;
in float v_across;
out vec4 outColor;
void main() {
    // Shade as a round, dark, satin-finish rod
    vec3 n = vec3(v_across, 0.0, sqrt(max(1.0 - v_across * v_across, 0.0)));
    vec3 l = normalize(vec3(-0.45, -0.6, 0.75));
    float diffuse = max(dot(n, l), 0.0);
    float spec = pow(max(dot(n, normalize(l + vec3(0.0, 0.0, 1.0))), 0.0), 40.0);
    float lit = 0.012 + 0.05 * diffuse + 0.35 * spec;
    float alpha = smoothstep(1.0, 0.85, abs(v_across));
    vec3 col = pow(vec3(lit), vec3(1.0 / 2.2));
    outColor = vec4(col * alpha, alpha);
}`;

function compile(gl: WebGL2RenderingContext, vert: string, frag: string) {
    const program = gl.createProgram()!;
    for (const [type, src] of [
        [gl.VERTEX_SHADER, vert],
        [gl.FRAGMENT_SHADER, frag],
    ] as const) {
        const shader = gl.createShader(type)!;
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader) ?? "shader error");
        gl.attachShader(program, shader);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) ?? "link error");
    return program;
}

// Starts almost still, so the flag waves in place for a beat, then whips away.
function easeOff(t: number) {
    return Math.pow(t, 2.4);
}

// `onFirstFrame` fires once the covering flag is on screen, so a static placeholder can be removed.
export function playFlagTransition(canvas: HTMLCanvasElement, onFirstFrame?: () => void): Promise<void> {
    const gl = canvas.getContext("webgl2", { premultipliedAlpha: true, antialias: true, alpha: true });
    if (!gl) return Promise.reject(new Error("WebGL2 unavailable"));

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    canvas.width = Math.round(vw * dpr);
    canvas.height = Math.round(vh * dpr);
    gl.viewport(0, 0, canvas.width, canvas.height);

    // The cloth hangs square to the tilted pole, so its top edge drops toward the free end.
    // Start the pole high enough, and make the cloth tall and wide enough, that the whole
    // screen is covered when the flag starts, on any shape of screen.
    const topY = -(vw * Math.tan(TILT) + vh * 0.26);
    const clothH = ((vh - topY) * 1.22) / Math.cos(TILT);
    const clothW = Math.max(vw * 1.75, vw + clothH * Math.sin(TILT) + 420);
    const squareSize = clothH / 8;
    const squaresX = Math.round(clothW / squareSize);
    const amp = clothH * 0.13;
    const poleRadius = Math.max(7, vh * 0.011);
    const poleLength = clothH * 1.6;
    // The pole's top is its leftmost point. It starts just off the right edge, so the cloth trailing
    // behind it fills the screen, then it carries the cloth off until the free end has cleared too.
    const startX = vw + poleRadius * 3 + amp * 0.5;
    const endX = vw + clothW + Math.tan(TILT) * clothH;

    const cloth = compile(gl, CLOTH_VERT, CLOTH_FRAG);
    const pole = compile(gl, POLE_VERT, POLE_FRAG);

    // Cloth mesh
    const uvs = new Float32Array((MESH_X + 1) * (MESH_Y + 1) * 2);
    const indices = new Uint32Array(MESH_X * MESH_Y * 6);
    let k = 0;
    for (let j = 0; j <= MESH_Y; j++) {
        for (let i = 0; i <= MESH_X; i++) {
            uvs[k++] = i / MESH_X;
            uvs[k++] = j / MESH_Y;
        }
    }
    k = 0;
    for (let j = 0; j < MESH_Y; j++) {
        for (let i = 0; i < MESH_X; i++) {
            const a = j * (MESH_X + 1) + i;
            const b = a + MESH_X + 1;
            indices.set([a, b, a + 1, a + 1, b, b + 1], k);
            k += 6;
        }
    }
    const clothVao = gl.createVertexArray();
    gl.bindVertexArray(clothVao);
    const uvBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, uvBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, uvs, gl.STATIC_DRAW);
    const uvLoc = gl.getAttribLocation(cloth, "a_uv");
    gl.enableVertexAttribArray(uvLoc);
    gl.vertexAttribPointer(uvLoc, 2, gl.FLOAT, false, 0, 0);
    const indexBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, indices, gl.STATIC_DRAW);

    // Pole quad
    const poleVao = gl.createVertexArray();
    gl.bindVertexArray(poleVao);
    const poleBuffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, poleBuffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, 0, 1, 0, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(pole, "a_pos");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);
    gl.bindVertexArray(null);

    const u = (program: WebGLProgram, name: string) => gl.getUniformLocation(program, name);

    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    gl.clearColor(0, 0, 0, 0);

    function draw(time: number, progress: number) {
        if (!gl) return;
        const poleX = startX + (endX - startX) * easeOff(progress);
        // A little hand-held wobble in angle and height
        const angle = -TILT + 0.035 * Math.sin(time * 5.1) + 0.02 * Math.sin(time * 8.3);
        const poleTop: [number, number] = [poleX, topY + vh * 0.025 * Math.sin(time * 4.2)];

        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);

        gl.useProgram(cloth);
        gl.uniform2f(u(cloth, "u_res"), vw, vh);
        gl.uniform2f(u(cloth, "u_poleTop"), poleTop[0], poleTop[1]);
        gl.uniform2f(u(cloth, "u_size"), clothW, clothH);
        gl.uniform1f(u(cloth, "u_angle"), angle);
        gl.uniform1f(u(cloth, "u_time"), time);
        gl.uniform1f(u(cloth, "u_amp"), amp);
        gl.uniform1f(u(cloth, "u_focal"), vh * 1.9);
        gl.uniform1f(u(cloth, "u_yaw"), 0.2 + 0.07 * Math.sin(time * 1.9));
        gl.uniform2f(u(cloth, "u_squares"), squaresX, 8);
        gl.bindVertexArray(clothVao);
        gl.drawElements(gl.TRIANGLES, indices.length, gl.UNSIGNED_INT, 0);

        gl.useProgram(pole);
        gl.uniform2f(u(pole, "u_res"), vw, vh);
        gl.uniform2f(u(pole, "u_poleTop"), poleTop[0], poleTop[1]);
        gl.uniform1f(u(pole, "u_angle"), angle);
        gl.uniform1f(u(pole, "u_length"), poleLength);
        gl.uniform1f(u(pole, "u_radius"), poleRadius);
        gl.bindVertexArray(poleVao);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }

    function dispose() {
        if (!gl) return;
        gl.deleteBuffer(uvBuffer);
        gl.deleteBuffer(indexBuffer);
        gl.deleteBuffer(poleBuffer);
        gl.deleteVertexArray(clothVao);
        gl.deleteVertexArray(poleVao);
        gl.deleteProgram(cloth);
        gl.deleteProgram(pole);
    }

    return new Promise(resolve => {
        const start = performance.now();
        function frame(now: number) {
            const time = (now - start) / 1000;
            const progress = Math.min(1, time / DURATION);
            draw(time, progress);
            if (progress < 1) requestAnimationFrame(frame);
            else {
                dispose();
                resolve();
            }
        }
        // Paint the covering pose straight away, before the first animation frame.
        draw(0, 0);
        onFirstFrame?.();
        requestAnimationFrame(frame);
    });
}
