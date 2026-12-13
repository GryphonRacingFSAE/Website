import * as THREE from "three";
import { DecalGeometry } from "three/examples/jsm/geometries/DecalGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { gsap } from "gsap";
import { buildCar, type CarModel } from "./carModel";

// Where a sponsor's sticker goes on the car. Side spots are applied to both sides.
export type Spot = keyof typeof SPOTS;

interface SideSpot {
    kind: "side";
    surface: "body" | "sidepod" | "skirt" | "rearPlate" | "frontPlate";
    x: number;
    y: number;
    w: number;
    h: number;
    rot?: number; // degrees, tilt along the bodywork
    depth?: number;
}

interface TopSpot {
    kind: "top";
    surface: "body" | "sidepod" | "frontWing";
    x: number;
    z: number;
    w: number;
    h: number;
    mirror?: boolean;
    depth?: number;
}

const SPOTS = {
    rearPlate: { kind: "side", surface: "rearPlate", x: -1.28, y: 0.97, w: 0.3, h: 0.3, depth: 0.01 },
    rearPlateLow: { kind: "side", surface: "rearPlate", x: -1.28, y: 0.67, w: 0.28, h: 0.14, depth: 0.01 },
    sidepod: { kind: "side", surface: "sidepod", x: -0.04, y: 0.27, w: 0.5, h: 0.12 },
    nose: { kind: "side", surface: "body", x: 0.98, y: 0.205, w: 0.4, h: 0.085, rot: 10 },
    engine: { kind: "side", surface: "body", x: -0.6, y: 0.33, w: 0.26, h: 0.085, rot: 14 },
    frontPlate: { kind: "side", surface: "frontPlate", x: 1.33, y: 0.15, w: 0.24, h: 0.14, depth: 0.01 },
    noseTop: { kind: "top", surface: "body", x: 1.02, z: 0, w: 0.3, h: 0.08, mirror: false, depth: 0.08 },
    podTopFront: { kind: "top", surface: "sidepod", x: 0.14, z: 0.39, w: 0.22, h: 0.08, mirror: true },
    podTopBack: { kind: "top", surface: "sidepod", x: -0.15, z: 0.39, w: 0.22, h: 0.08, mirror: true },
    skirt1: { kind: "side", surface: "skirt", x: 0.36, y: 0.09, w: 0.21, h: 0.09, depth: 0.01 },
    skirt2: { kind: "side", surface: "skirt", x: 0.12, y: 0.09, w: 0.21, h: 0.09, depth: 0.01 },
    skirt3: { kind: "side", surface: "skirt", x: -0.12, y: 0.09, w: 0.21, h: 0.09, depth: 0.01 },
    skirt4: { kind: "side", surface: "skirt", x: -0.36, y: 0.09, w: 0.21, h: 0.09, depth: 0.01 },
    wingOuter: { kind: "top", surface: "frontWing", x: 1.42, z: 0.48, w: 0.18, h: 0.08, mirror: true, depth: 0.03 },
    wingInner: { kind: "top", surface: "frontWing", x: 1.42, z: 0.27, w: 0.18, h: 0.08, mirror: true, depth: 0.03 },
} satisfies Record<string, SideSpot | TopSpot>;

export interface SceneDecal {
    name: string;
    logo: string;
    dark?: boolean;
    spot: Spot;
}

export interface SponsorScene {
    reveal(): void;
    setHighlight(name: string | null): void;
    nudge(turns: number): void;
    setSpin(on: boolean): void;
    dispose(): void;
}

const START_YAW = -0.55; // front three-quarter view
const SPIN_SPEED = 0.16; // rad/s while idling

async function stickerTexture(d: SceneDecal, w: number, h: number) {
    const img = new Image();
    img.src = d.logo;
    await img.decode();
    const H = 256;
    const W = Math.round((H * w) / h);
    const canvas = document.createElement("canvas");
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext("2d")!;
    const r = H * 0.12;
    ctx.fillStyle = d.dark ? "#111" : "#fff";
    ctx.beginPath();
    ctx.roundRect(0, 0, W, H, r);
    ctx.fill();
    const pad = H * 0.14;
    const scale = Math.min((W - pad * 2) / img.naturalWidth, (H - pad * 2) / img.naturalHeight);
    const iw = img.naturalWidth * scale;
    const ih = img.naturalHeight * scale;
    ctx.drawImage(img, (W - iw) / 2, (H - ih) / 2, iw, ih);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

function turntableTexture() {
    const S = 1024;
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = S;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, "#1c1c1c");
    g.addColorStop(0.85, "#0e0e0e");
    g.addColorStop(1, "#080808");
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(S / 2, S / 2, S / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.translate(S / 2, S / 2);
    // Tick marks round the edge so you can see the platform turning
    for (let i = 0; i < 120; i++) {
        ctx.rotate((Math.PI * 2) / 120);
        ctx.fillStyle = i % 10 == 0 ? "#E51937" : "#3a3a3a";
        ctx.fillRect(S / 2 - (i % 10 == 0 ? 46 : 26), -1.5, i % 10 == 0 ? 36 : 18, 3);
    }
    ctx.strokeStyle = "#2a2a2a";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, S / 2 - 60, 0, Math.PI * 2);
    ctx.stroke();
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

function shadowTexture() {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 256;
    const ctx = canvas.getContext("2d")!;
    const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
    g.addColorStop(0, "rgba(0,0,0,0.85)");
    g.addColorStop(0.6, "rgba(0,0,0,0.45)");
    g.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(canvas);
}

function shortestTo(from: number, to: number) {
    const d = ((((to - from) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    return from + d;
}

export async function createSponsorScene(canvas: HTMLCanvasElement, decals: SceneDecal[], opts: { reduced: boolean; onHover: (name: string | null) => void }): Promise<SponsorScene> {
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.55;

    const camera = new THREE.PerspectiveCamera(28, 2, 0.1, 50);

    const key = new THREE.DirectionalLight("#ffffff", 2.2);
    key.position.set(2.5, 5, 3.5);
    key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048);
    key.shadow.camera.left = key.shadow.camera.bottom = -2.6;
    key.shadow.camera.right = key.shadow.camera.top = 2.6;
    key.shadow.bias = -0.0005;
    key.shadow.normalBias = 0.02;
    scene.add(key);
    const rim = new THREE.DirectionalLight("#E51937", 3);
    rim.position.set(-4, 2, -3);
    scene.add(rim);
    const fill = new THREE.DirectionalLight("#FFC429", 0.6);
    fill.position.set(-3, 1, 4);
    scene.add(fill);

    // spin: the turntable and everything on it. rig: the car itself, for driving in and diving under braking.
    const spin = new THREE.Group();
    scene.add(spin);
    const table = new THREE.Mesh(new THREE.CircleGeometry(1.95, 128), new THREE.MeshStandardMaterial({ map: turntableTexture(), roughness: 0.55, metalness: 0.5, transparent: true }));
    table.rotation.x = -Math.PI / 2;
    table.receiveShadow = true;
    spin.add(table);
    const glow = new THREE.Mesh(new THREE.TorusGeometry(1.95, 0.008, 8, 160), new THREE.MeshBasicMaterial({ color: "#E51937", transparent: true }));
    glow.rotation.x = Math.PI / 2;
    spin.add(glow);
    const blob = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 1.7), new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false }));
    blob.rotation.x = -Math.PI / 2;
    blob.position.y = 0.002;

    const rig = new THREE.Group();
    spin.add(rig);
    const car: CarModel = buildCar();
    rig.add(car.root, blob);
    scene.updateMatrixWorld(true);

    // Decals: raycast onto the panel, then project the sticker along the surface normal
    const raycaster = new THREE.Raycaster();
    const decalMeshes: THREE.Mesh[] = [];
    const byName = new Map<string, { meshes: THREE.Mesh[]; material: THREE.MeshPhysicalMaterial; yaws: number[] }>();

    function surfaceFor(spot: SideSpot | TopSpot, side: 1 | -1): THREE.Mesh {
        const s = car.surfaces;
        switch (spot.surface) {
            case "sidepod":
                return side == 1 ? s.sidepodL : s.sidepodR;
            case "skirt":
                return side == 1 ? s.skirtL : s.skirtR;
            case "rearPlate":
                return side == 1 ? s.rearPlateL : s.rearPlateR;
            case "frontPlate":
                return side == 1 ? s.frontPlateL : s.frontPlateR;
            default:
                return s[spot.surface];
        }
    }

    const textures = await Promise.all(
        decals.map(d => {
            const spot = SPOTS[d.spot];
            return stickerTexture(d, spot.w, spot.h).catch(() => null);
        }),
    );

    decals.forEach((d, i) => {
        const tex = textures[i];
        if (!tex) return;
        const spot: SideSpot | TopSpot = SPOTS[d.spot];
        const material = new THREE.MeshPhysicalMaterial({
            map: tex,
            emissive: "#ffffff",
            emissiveMap: tex,
            emissiveIntensity: 0,
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -4,
            roughness: 0.35,
            clearcoat: 1,
            clearcoatRoughness: 0.08,
        });
        const entry = { meshes: [] as THREE.Mesh[], material, yaws: [] as number[] };
        const sides: (1 | -1)[] = spot.kind == "side" || spot.mirror ? [1, -1] : [1];

        for (const side of sides) {
            const target = surfaceFor(spot, side);
            const origin = spot.kind == "side" ? new THREE.Vector3(spot.x, spot.y, side * 3) : new THREE.Vector3(spot.x, 3, side * spot.z);
            const dir = spot.kind == "side" ? new THREE.Vector3(0, 0, -side) : new THREE.Vector3(0, -1, 0);
            raycaster.set(origin, dir);
            const hit = raycaster.intersectObject(target, false)[0];
            if (!hit?.face) continue;

            const normal = hit.face.normal.clone().transformDirection(target.matrixWorld);
            // Text reads toward the nose for anyone standing on that side of the car
            const up = spot.kind == "side" ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(0, 0, -side);
            const xAxis = new THREE.Vector3().crossVectors(up, normal).normalize();
            const yAxis = new THREE.Vector3().crossVectors(normal, xAxis);
            const tilt = THREE.MathUtils.degToRad((spot.kind == "side" ? (spot.rot ?? 0) : 0) * side);
            xAxis.applyAxisAngle(normal, tilt);
            yAxis.applyAxisAngle(normal, tilt);
            const orientation = new THREE.Euler().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, normal));

            const geo = new DecalGeometry(target, hit.point, orientation, new THREE.Vector3(spot.w, spot.h, spot.depth ?? 0.1));
            // Centre it so it can scale about itself when it slaps on
            geo.translate(-hit.point.x, -hit.point.y, -hit.point.z);
            const mesh = new THREE.Mesh(geo, material);
            mesh.position.copy(hit.point);
            mesh.renderOrder = 2;
            mesh.userData.sponsor = d.name;
            car.root.add(mesh);
            decalMeshes.push(mesh);
            entry.meshes.push(mesh);
            // The turn that faces this sticker square on to the camera
            if (Math.hypot(normal.x, normal.z) > 0.3) entry.yaws.push(Math.atan2(-normal.x, normal.z));
            else entry.yaws.push(side == 1 ? START_YAW : Math.PI - START_YAW);
        }
        byName.set(d.name, entry);
    });

    // Camera framing follows the canvas shape so the whole car always fits
    const look = new THREE.Vector3(0, 0.34, 0);
    let distance = 6;
    const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
    function resize() {
        const w = canvas.clientWidth;
        const h = canvas.clientHeight;
        if (!w || !h) return;
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        const v = THREE.MathUtils.degToRad(camera.fov) / 2;
        const hfov = Math.atan(Math.tan(v) * camera.aspect);
        // Narrow screens let the turntable run off the edges so the car stays big
        distance = Math.max((camera.aspect < 1.4 ? 1.7 : 2.35) / Math.tan(hfov), 1.3 / Math.tan(v));
        camera.updateProjectionMatrix();
    }
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    // Motion state
    const state = { yaw: START_YAW, vel: 0, spin: !opts.reduced, held: false, dragging: false, revealed: opts.reduced };
    spin.rotation.y = state.yaw;
    if (!opts.reduced) {
        rig.position.x = -7;
        for (const m of decalMeshes) m.scale.setScalar(0.001);
        for (const e of byName.values()) e.material.opacity = 0;
        (glow.material as THREE.MeshBasicMaterial).opacity = 0;
    }

    let focusTween: gsap.core.Tween | null = null;
    let releaseTimer = 0;

    // Dragging turns the car; vertical swipes still scroll the page on touch screens
    let lastX = 0;
    let lastT = 0;
    let hovered: string | null = null;
    const ndc = new THREE.Vector2();
    function onDown(e: PointerEvent) {
        state.dragging = true;
        focusTween?.kill();
        lastX = e.clientX;
        lastT = performance.now();
        canvas.setPointerCapture(e.pointerId);
    }
    function onMove(e: PointerEvent) {
        const rect = canvas.getBoundingClientRect();
        pointer.tx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointer.ty = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        if (state.dragging) {
            const now = performance.now();
            const d = (e.clientX - lastX) * 0.009;
            state.yaw += d;
            state.vel = d / Math.max((now - lastT) / 1000, 0.008);
            lastX = e.clientX;
            lastT = now;
            return;
        }
        if (e.pointerType != "mouse") return;
        ndc.set(pointer.tx, -pointer.ty);
        raycaster.setFromCamera(ndc, camera);
        const hit = raycaster.intersectObjects(decalMeshes, false)[0];
        const name = (hit?.object.userData.sponsor as string | undefined) ?? null;
        if (name != hovered) {
            hovered = name;
            opts.onHover(name);
        }
    }
    function onUp(e: PointerEvent) {
        state.dragging = false;
        if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
        state.vel = THREE.MathUtils.clamp(state.vel, -8, 8);
    }
    function onLeave() {
        pointer.tx = pointer.ty = 0;
        if (hovered) {
            hovered = null;
            opts.onHover(null);
        }
    }
    canvas.addEventListener("pointerdown", onDown);
    canvas.addEventListener("pointermove", onMove);
    canvas.addEventListener("pointerup", onUp);
    canvas.addEventListener("pointercancel", onUp);
    canvas.addEventListener("pointerleave", onLeave);

    // Scrolling past gives the turntable a shove
    let lastScroll = window.scrollY;
    function onScroll() {
        const dy = window.scrollY - lastScroll;
        lastScroll = window.scrollY;
        if (!opts.reduced && state.revealed && !state.held) state.vel += THREE.MathUtils.clamp(dy * 0.012, -1.2, 1.2);
    }
    window.addEventListener("scroll", onScroll, { passive: true });

    function tick(_time: number, deltaMs: number) {
        const dt = Math.min(deltaMs / 1000, 0.05);
        if (!state.dragging && !focusTween?.isActive()) {
            const idle = state.spin && state.revealed && !state.held ? SPIN_SPEED : 0;
            state.yaw += (idle + state.vel) * dt;
            state.vel *= Math.pow(0.04, dt);
        }
        spin.rotation.y = state.yaw;

        // The camera leans a little toward the pointer
        const ease = opts.reduced ? 1 : 1 - Math.pow(0.02, dt);
        pointer.x += (pointer.tx - pointer.x) * ease;
        pointer.y += (pointer.ty - pointer.y) * ease;
        const az = opts.reduced ? 0 : pointer.x * 0.12;
        const el = 0.24 + (opts.reduced ? 0 : pointer.y * 0.05);
        camera.position.set(Math.sin(az) * Math.cos(el) * distance, look.y + Math.sin(el) * distance, Math.cos(az) * Math.cos(el) * distance);
        camera.lookAt(look);
        renderer.render(scene, camera);
    }

    // Only render while the car is on screen
    let running = false;
    const start = () => !running && (gsap.ticker.add(tick), (running = true));
    const stop = () => running && (gsap.ticker.remove(tick), (running = false));
    const io = new IntersectionObserver(([entry]) => (entry.isIntersecting ? start() : stop()));
    io.observe(canvas);
    tick(0, 16);

    return {
        reveal() {
            if (state.revealed) return;
            const tl = gsap.timeline({ onComplete: () => void (state.revealed = true) });
            const distanceIn = -rig.position.x;
            // Rolls in with the wheels turning to match, then dips its nose as it brakes
            tl.to(rig.position, { x: 0, duration: 1.7, ease: "power3.out" });
            for (const w of car.wheels) tl.to(w.rotation, { z: -(distanceIn / 0.235), duration: 1.7, ease: "power3.out" }, 0);
            tl.to(rig.rotation, { z: -0.03, duration: 0.35, ease: "power2.out" }, 1.05)
                .to(rig.rotation, { z: 0, duration: 0.9, ease: "elastic.out(1, 0.35)" }, 1.4)
                .to(glow.material, { opacity: 1, duration: 0.8 }, 0.6);
            // Then every sponsor's sticker slaps on
            decals.forEach((d, i) => {
                const entry = byName.get(d.name);
                if (!entry) return;
                const at = 1.5 + i * 0.09;
                for (const m of entry.meshes) tl.fromTo(m.scale, { x: 1.9, y: 1.9, z: 1.9 }, { x: 1, y: 1, z: 1, duration: 0.42, ease: "back.out(2.6)" }, at);
                tl.to(entry.material, { opacity: 1, duration: 0.15 }, at);
                tl.fromTo(entry.material, { emissiveIntensity: 0.9 }, { emissiveIntensity: 0, duration: 0.6, ease: "power2.out" }, at + 0.1);
            });
        },

        setHighlight(name) {
            window.clearTimeout(releaseTimer);
            const entry = name ? byName.get(name) : null;
            for (const [n, e] of byName) {
                const on = !name || n == name;
                gsap.to(e.material, { opacity: on ? 1 : 0.18, emissiveIntensity: name && n == name ? 0.35 : 0, duration: 0.3, overwrite: "auto" });
            }
            if (!entry || !entry.yaws.length) {
                releaseTimer = window.setTimeout(() => (state.held = false), 900);
                return;
            }
            state.held = true;
            state.vel = 0;
            // Turn to whichever copy of the sticker is closest
            const target = entry.yaws.map(y => shortestTo(state.yaw, y)).sort((a, b) => Math.abs(a - state.yaw) - Math.abs(b - state.yaw))[0];
            focusTween?.kill();
            focusTween = gsap.to(state, { yaw: target, duration: opts.reduced ? 0 : 1.1, ease: "power3.inOut" });
            if (!opts.reduced) for (const m of entry.meshes) gsap.fromTo(m.scale, { x: 1.25, y: 1.25, z: 1.25 }, { x: 1, y: 1, z: 1, duration: 0.5, ease: "back.out(3)" });
        },

        nudge(turns) {
            focusTween?.kill();
            focusTween = gsap.to(state, { yaw: state.yaw + turns * (Math.PI / 4), duration: opts.reduced ? 0 : 0.7, ease: "power2.inOut" });
        },

        setSpin(on) {
            state.spin = on;
            if (!on) state.vel = 0;
        },

        dispose() {
            stop();
            io.disconnect();
            ro.disconnect();
            focusTween?.kill();
            window.clearTimeout(releaseTimer);
            window.removeEventListener("scroll", onScroll);
            canvas.removeEventListener("pointerdown", onDown);
            canvas.removeEventListener("pointermove", onMove);
            canvas.removeEventListener("pointerup", onUp);
            canvas.removeEventListener("pointercancel", onUp);
            canvas.removeEventListener("pointerleave", onLeave);
            gsap.killTweensOf([rig.position, rig.rotation, state]);
            scene.traverse(o => {
                if (o instanceof THREE.Mesh) {
                    o.geometry.dispose();
                    const mats = Array.isArray(o.material) ? o.material : [o.material];
                    for (const m of mats) {
                        (m as THREE.MeshStandardMaterial).map?.dispose();
                        m.dispose();
                    }
                }
            });
            car.dispose();
            envRT.dispose();
            pmrem.dispose();
            renderer.dispose();
        },
    };
}
