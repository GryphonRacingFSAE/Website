import * as THREE from "three";

// A stand-in Formula SAE car built from code until the team's CAD is ready.
// Units are metres. The nose points along +x, up is +y, and the car is symmetric about z = 0.

export interface CarModel {
    root: THREE.Group;
    // Surfaces that sponsor decals can be projected onto
    surfaces: Record<"body" | "sidepodL" | "sidepodR" | "skirtL" | "skirtR" | "rearPlateL" | "rearPlateR" | "frontPlateL" | "frontPlateR" | "frontWing", THREE.Mesh>;
    wheels: THREE.Object3D[];
    dispose(): void;
}

const WHEEL_R = 0.235;
const FRONT_AXLE = 0.8;
const REAR_AXLE = -0.76;
const TRACK = 0.6;

// The livery is painted from the side and projected straight through the car
const LIVERY = { x0: -1.0, x1: 1.5, y0: 0, y1: 0.9 };

interface Station {
    x: number;
    hw: number; // half width
    y0: number; // bottom
    y1: number; // top
}

function catmull(p0: number, p1: number, p2: number, p3: number, t: number) {
    const t2 = t * t;
    return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t2 * t);
}

// Smooth rounded-box sections swept along x, closed at both ends
function loft(stations: Station[], zCenter = 0, samples = 10, ring = 48, power = 2.6): THREE.BufferGeometry {
    const keys: (keyof Station)[] = ["x", "hw", "y0", "y1"];
    const smooth: Station[] = [];
    for (let i = 0; i < stations.length - 1; i++) {
        const p0 = stations[Math.max(i - 1, 0)];
        const p1 = stations[i];
        const p2 = stations[i + 1];
        const p3 = stations[Math.min(i + 2, stations.length - 1)];
        for (let s = 0; s < samples; s++) {
            const t = s / samples;
            const st = {} as Station;
            for (const k of keys) st[k] = catmull(p0[k], p1[k], p2[k], p3[k], t);
            smooth.push(st);
        }
    }
    smooth.push(stations[stations.length - 1]);

    const pos: number[] = [];
    const uv: number[] = [];
    const index: number[] = [];
    const e = 2 / power;
    for (const st of smooth) {
        const yc = (st.y0 + st.y1) / 2;
        const hh = (st.y1 - st.y0) / 2;
        for (let j = 0; j < ring; j++) {
            // Start at the bottom so any shading seam is hidden underneath
            const a = -Math.PI / 2 + (j / ring) * Math.PI * 2;
            const c = Math.cos(a);
            const s = Math.sin(a);
            const z = zCenter + st.hw * Math.sign(c) * Math.abs(c) ** e;
            const y = yc + hh * Math.sign(s) * Math.abs(s) ** e;
            pos.push(st.x, y, z);
            uv.push((st.x - LIVERY.x0) / (LIVERY.x1 - LIVERY.x0), (y - LIVERY.y0) / (LIVERY.y1 - LIVERY.y0));
        }
    }
    for (let i = 0; i < smooth.length - 1; i++) {
        for (let j = 0; j < ring; j++) {
            const a = i * ring + j;
            const b = i * ring + ((j + 1) % ring);
            const c = a + ring;
            const d = b + ring;
            // Stations run from the nose (+x) backwards, so this winding faces outwards
            index.push(a, b, c, b, d, c);
        }
    }
    // Caps: a fan from each end's centre
    for (const [k, nose] of [
        [0, true],
        [smooth.length - 1, false],
    ] as const) {
        const st = smooth[k];
        const centre = pos.length / 3;
        pos.push(st.x, (st.y0 + st.y1) / 2, zCenter);
        uv.push((st.x - LIVERY.x0) / (LIVERY.x1 - LIVERY.x0), ((st.y0 + st.y1) / 2 - LIVERY.y0) / (LIVERY.y1 - LIVERY.y0));
        for (let j = 0; j < ring; j++) {
            const a = k * ring + j;
            const b = k * ring + ((j + 1) % ring);
            if (nose) index.push(centre, b, a);
            else index.push(centre, a, b);
        }
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.setIndex(index);
    geo.computeVertexNormals();
    return geo;
}

// A cambered aerofoil section in the x/y plane, extruded across the car
function wing(chord: number, span: number, thickness = 0.12, camber = 0.06): THREE.BufferGeometry {
    const shape = new THREE.Shape();
    const n = 24;
    const upper: THREE.Vector2[] = [];
    const lower: THREE.Vector2[] = [];
    for (let i = 0; i <= n; i++) {
        const t = i / n;
        const xc = (1 - Math.cos(t * Math.PI)) / 2;
        const yt = 5 * thickness * (0.2969 * Math.sqrt(xc) - 0.126 * xc - 0.3516 * xc ** 2 + 0.2843 * xc ** 3 - 0.1036 * xc ** 4);
        // Inverted section: it presses the car down instead of lifting it
        const yc = -camber * 4 * xc * (1 - xc);
        // Leading edge at +x so it faces forward like the car
        upper.push(new THREE.Vector2(chord * (0.5 - xc), chord * (yc + yt)));
        lower.push(new THREE.Vector2(chord * (0.5 - xc), chord * (yc - yt)));
    }
    shape.moveTo(upper[0].x, upper[0].y);
    for (const p of upper.slice(1)) shape.lineTo(p.x, p.y);
    for (const p of lower.reverse().slice(1)) shape.lineTo(p.x, p.y);
    const geo = new THREE.ExtrudeGeometry(shape, { depth: span, bevelEnabled: false, curveSegments: 1 });
    geo.translate(0, 0, -span / 2);
    geo.computeVertexNormals();
    return geo;
}

function tube(from: THREE.Vector3, to: THREE.Vector3, radius: number, material: THREE.Material) {
    const dir = new THREE.Vector3().subVectors(to, from);
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, dir.length(), 10), material);
    mesh.position.copy(from).addScaledVector(dir, 0.5);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    return mesh;
}

function canvasTexture(w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d")!);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
}

function liveryTexture() {
    const W = 2048;
    const H = 768;
    return canvasTexture(W, H, ctx => {
        // Work in car metres, y up
        ctx.setTransform(W / (LIVERY.x1 - LIVERY.x0), 0, 0, -H / (LIVERY.y1 - LIVERY.y0), (-LIVERY.x0 * W) / (LIVERY.x1 - LIVERY.x0), H);
        ctx.fillStyle = "#E51937";
        ctx.fillRect(LIVERY.x0, LIVERY.y0, LIVERY.x1 - LIVERY.x0, LIVERY.y1);

        // Black lower half with a rising sweep toward the back
        const edge = new Path2D();
        edge.moveTo(1.5, 0.165);
        edge.bezierCurveTo(0.9, 0.18, 0.4, 0.2, -0.1, 0.26);
        edge.bezierCurveTo(-0.45, 0.3, -0.7, 0.36, -1.0, 0.42);
        const lower = new Path2D(edge);
        lower.lineTo(-1.0, 0);
        lower.lineTo(1.5, 0);
        lower.closePath();
        ctx.fillStyle = "#0c0c0c";
        ctx.fill(lower);
        ctx.lineWidth = 0.014;
        ctx.strokeStyle = "#fff";
        ctx.stroke(edge);

        // Gold flash from the nose up to the cockpit
        ctx.beginPath();
        ctx.moveTo(1.48, 0.2);
        ctx.bezierCurveTo(1.1, 0.26, 0.8, 0.33, 0.42, 0.43);
        ctx.lineWidth = 0.018;
        ctx.strokeStyle = "#FFC429";
        ctx.stroke();

        // Chequered tail
        const sq = 0.035;
        for (let i = 0; i < 6; i++) {
            for (let j = 0; j < 9; j++) {
                if ((i + j) % 2) continue;
                ctx.fillStyle = "#fff";
                ctx.fillRect(-0.95 + i * sq, 0.42 + j * sq, sq, sq);
            }
        }
    });
}

function carbonTexture() {
    const tex = canvasTexture(64, 64, ctx => {
        ctx.fillStyle = "#151515";
        ctx.fillRect(0, 0, 64, 64);
        for (let y = 0; y < 4; y++) {
            for (let x = 0; x < 4; x++) {
                const g = ctx.createLinearGradient(x * 16, y * 16, x * 16 + ((x + y) % 2 ? 16 : 0), y * 16 + ((x + y) % 2 ? 0 : 16));
                g.addColorStop(0, "#2a2a2a");
                g.addColorStop(0.5, "#1a1a1a");
                g.addColorStop(1, "#2d2d2d");
                ctx.fillStyle = g;
                ctx.fillRect(x * 16 + 1, y * 16 + 1, 14, 14);
            }
        }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(12, 12);
    return tex;
}

function wheel(materials: { tyre: THREE.Material; rim: THREE.Material; spoke: THREE.Material; disc: THREE.Material; nut: THREE.Material }, outward: 1 | -1) {
    const group = new THREE.Group();
    const profile = [
        [0.13, -0.09],
        [0.19, -0.1],
        [0.222, -0.098],
        [0.232, -0.086],
        [WHEEL_R, -0.06],
        [WHEEL_R, 0.06],
        [0.232, 0.086],
        [0.222, 0.098],
        [0.19, 0.1],
        [0.13, 0.09],
    ].map(([r, y]) => new THREE.Vector2(r, y));
    const tyre = new THREE.Mesh(new THREE.LatheGeometry(profile, 64), materials.tyre);
    tyre.rotation.x = Math.PI / 2;
    group.add(tyre);

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.17, 48, 1, true), materials.rim);
    barrel.rotation.x = Math.PI / 2;
    group.add(barrel);

    // Spokes on the outer face, brake disc tucked behind them
    const face = new THREE.Group();
    face.position.z = outward * 0.06;
    for (let i = 0; i < 6; i++) {
        const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.022, 0.014), materials.spoke);
        spoke.position.x = 0.065;
        const arm = new THREE.Group();
        arm.rotation.z = (i / 6) * Math.PI * 2;
        arm.add(spoke);
        face.add(arm);
    }
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.008, 8, 48), materials.spoke);
    face.add(lip);
    const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.04, 6), materials.nut);
    nut.rotation.x = Math.PI / 2;
    face.add(nut);
    group.add(face);

    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.008, 32), materials.disc);
    disc.rotation.x = Math.PI / 2;
    disc.position.z = -outward * 0.02;
    group.add(disc);
    return group;
}

export function buildCar(): CarModel {
    const livery = liveryTexture();
    const carbon = carbonTexture();
    const mats = {
        paint: new THREE.MeshPhysicalMaterial({ map: livery, roughness: 0.32, metalness: 0.15, clearcoat: 1, clearcoatRoughness: 0.06 }),
        carbon: new THREE.MeshPhysicalMaterial({ map: carbon, color: "#bbbbbb", roughness: 0.45, metalness: 0.3, clearcoat: 1, clearcoatRoughness: 0.12 }),
        matte: new THREE.MeshStandardMaterial({ color: "#0b0b0b", roughness: 0.85 }),
        black: new THREE.MeshStandardMaterial({ color: "#121212", roughness: 0.4, metalness: 0.6 }),
        tyre: new THREE.MeshStandardMaterial({ color: "#151515", roughness: 0.92 }),
        rim: new THREE.MeshStandardMaterial({ color: "#2b2b2b", roughness: 0.35, metalness: 0.9 }),
        gold: new THREE.MeshStandardMaterial({ color: "#FFC429", roughness: 0.28, metalness: 0.85 }),
        disc: new THREE.MeshStandardMaterial({ color: "#8a8a8a", roughness: 0.4, metalness: 0.9 }),
        red: new THREE.MeshStandardMaterial({ color: "#E51937", roughness: 0.4, metalness: 0.3 }),
        helmet: new THREE.MeshPhysicalMaterial({ color: "#FFC429", roughness: 0.25, clearcoat: 1 }),
        visor: new THREE.MeshPhysicalMaterial({ color: "#050505", roughness: 0.05, metalness: 1, clearcoat: 1 }),
        inlet: new THREE.MeshStandardMaterial({ color: "#050505", roughness: 1, side: THREE.DoubleSide }),
    };

    const root = new THREE.Group();
    const add = <T extends THREE.Object3D>(o: T) => (root.add(o), o);

    const body = add(
        new THREE.Mesh(
            loft([
                { x: 1.47, hw: 0.015, y0: 0.135, y1: 0.155 },
                { x: 1.42, hw: 0.06, y0: 0.09, y1: 0.2 },
                { x: 1.3, hw: 0.11, y0: 0.07, y1: 0.25 },
                { x: 1.1, hw: 0.15, y0: 0.065, y1: 0.31 },
                { x: 0.85, hw: 0.19, y0: 0.065, y1: 0.38 },
                { x: 0.6, hw: 0.23, y0: 0.065, y1: 0.45 },
                { x: 0.42, hw: 0.26, y0: 0.065, y1: 0.5 },
                { x: 0.2, hw: 0.28, y0: 0.065, y1: 0.5 },
                { x: 0.0, hw: 0.28, y0: 0.065, y1: 0.52 },
                { x: -0.2, hw: 0.26, y0: 0.07, y1: 0.62 },
                { x: -0.45, hw: 0.2, y0: 0.1, y1: 0.58 },
                { x: -0.7, hw: 0.13, y0: 0.14, y1: 0.46 },
                { x: -0.88, hw: 0.06, y0: 0.18, y1: 0.34 },
                { x: -0.92, hw: 0.02, y0: 0.22, y1: 0.28 },
            ]),
            mats.paint,
        ),
    );

    // Sidepods hang off both sides of the tub
    const sidepod = (side: 1 | -1) =>
        add(
            new THREE.Mesh(
                loft(
                    [
                        { x: 0.36, hw: 0.08, y0: 0.12, y1: 0.36 },
                        { x: 0.3, hw: 0.125, y0: 0.1, y1: 0.41 },
                        { x: 0.0, hw: 0.13, y0: 0.09, y1: 0.42 },
                        { x: -0.3, hw: 0.11, y0: 0.1, y1: 0.36 },
                        { x: -0.5, hw: 0.05, y0: 0.14, y1: 0.24 },
                    ],
                    side * 0.39,
                    8,
                    40,
                    3,
                ),
                mats.paint,
            ),
        );
    const sidepodL = sidepod(1);
    const sidepodR = sidepod(-1);
    for (const side of [1, -1]) {
        const inlet = add(new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.24), mats.inlet));
        inlet.position.set(0.325, 0.26, side * 0.4);
        inlet.rotation.y = Math.PI / 2;
    }

    // Floor and side skirts
    const floor = add(new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.025, 1.1), mats.carbon));
    floor.position.set(0.25, 0.045, 0);
    const skirt = (side: 1 | -1) => {
        const m = add(new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.12, 0.012), mats.carbon));
        m.position.set(0, 0.09, side * 0.56);
        return m;
    };
    const skirtL = skirt(1);
    const skirtR = skirt(-1);

    // Cockpit opening, driver and roll hoop
    const opening = add(new THREE.Mesh(new THREE.CircleGeometry(1, 48), mats.matte));
    opening.rotation.x = -Math.PI / 2;
    opening.scale.set(0.3, 0.2, 1);
    opening.position.set(0.2, 0.503, 0);
    const rim = add(new THREE.Mesh(new THREE.TorusGeometry(1, 0.06, 8, 48), mats.black));
    rim.rotation.x = Math.PI / 2;
    rim.scale.set(0.3, 0.2, 0.18);
    rim.position.set(0.2, 0.503, 0);
    const helmet = add(new THREE.Mesh(new THREE.SphereGeometry(0.12, 32, 24), mats.helmet));
    helmet.position.set(0.04, 0.6, 0);
    const visor = add(new THREE.Mesh(new THREE.SphereGeometry(0.123, 32, 16, Math.PI - 0.75, 1.5, 1.15, 0.5), mats.visor));
    visor.position.copy(helmet.position);
    const hoop = add(
        new THREE.Mesh(
            new THREE.TubeGeometry(
                new THREE.CatmullRomCurve3([
                    new THREE.Vector3(-0.12, 0.5, 0.24),
                    new THREE.Vector3(-0.14, 0.82, 0.15),
                    new THREE.Vector3(-0.15, 0.86, 0),
                    new THREE.Vector3(-0.14, 0.82, -0.15),
                    new THREE.Vector3(-0.12, 0.5, -0.24),
                ]),
                40,
                0.018,
                10,
            ),
            mats.black,
        ),
    );
    hoop.name = "hoop";

    // Front wing: main plane, two flaps and endplates
    const frontWing = add(new THREE.Mesh(wing(0.42, 1.36, 0.1, 0.05), mats.carbon));
    frontWing.position.set(1.36, 0.075, 0);
    frontWing.rotation.z = -0.04;
    for (const [x, y, chord, aoa] of [
        [1.22, 0.15, 0.18, 0.32],
        [1.13, 0.23, 0.12, 0.6],
    ]) {
        const flap = add(new THREE.Mesh(wing(chord, 1.36, 0.1, 0.07), mats.carbon));
        flap.position.set(x, y, 0);
        flap.rotation.z = -aoa;
    }
    const frontPlate = (side: 1 | -1) => {
        const m = add(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.26, 0.012), mats.carbon));
        m.position.set(1.33, 0.15, side * 0.686);
        return m;
    };
    const frontPlateL = frontPlate(1);
    const frontPlateR = frontPlate(-1);

    // Rear wing: three stacked elements, endplates and swan-neck mounts
    for (const [x, y, chord, aoa] of [
        [-1.18, 0.8, 0.42, 0.14],
        [-1.42, 0.93, 0.24, 0.5],
        [-1.55, 1.06, 0.16, 0.8],
    ]) {
        const el = add(new THREE.Mesh(wing(chord, 1.08, 0.11, 0.07), mats.carbon));
        el.position.set(x, y, 0);
        el.rotation.z = -aoa;
    }
    const rearPlate = (side: 1 | -1) => {
        const m = add(new THREE.Mesh(new THREE.BoxGeometry(0.67, 0.6, 0.012), mats.carbon));
        m.position.set(-1.285, 0.85, side * 0.546);
        return m;
    };
    const rearPlateL = rearPlate(1);
    const rearPlateR = rearPlate(-1);
    for (const z of [0.16, -0.16]) {
        add(tube(new THREE.Vector3(-0.72, 0.4, z * 0.8), new THREE.Vector3(-1.12, 0.82, z), 0.014, mats.black));
        add(tube(new THREE.Vector3(-0.9, 0.24, z * 0.8), new THREE.Vector3(-1.2, 0.8, z), 0.012, mats.black));
    }

    // Wheels and suspension
    const wheels: THREE.Object3D[] = [];
    const wheelMats = { tyre: mats.tyre, rim: mats.rim, spoke: mats.gold, disc: mats.disc, nut: mats.red };
    for (const x of [FRONT_AXLE, REAR_AXLE]) {
        for (const side of [1, -1] as const) {
            const w = wheel(wheelMats, side);
            w.position.set(x, WHEEL_R, side * TRACK);
            add(w);
            wheels.push(w);
            const z = side;
            const lowerOut = new THREE.Vector3(x, 0.13, z * 0.5);
            const upperOut = new THREE.Vector3(x, 0.34, z * 0.49);
            for (const dx of [0.16, -0.16]) {
                add(tube(new THREE.Vector3(x + dx, 0.1, z * 0.17), lowerOut, 0.009, mats.black));
                add(tube(new THREE.Vector3(x + dx, 0.3, z * 0.16), upperOut, 0.009, mats.black));
            }
            add(tube(new THREE.Vector3(x, 0.13, z * 0.47), new THREE.Vector3(x - 0.06, 0.4, z * 0.17), 0.008, mats.black));
            const upright = add(new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 0.03), mats.rim));
            upright.position.set(x, 0.235, z * 0.5);
        }
    }

    root.traverse(o => {
        if (o instanceof THREE.Mesh) {
            o.castShadow = true;
            o.receiveShadow = true;
        }
    });

    return {
        root,
        surfaces: { body, sidepodL, sidepodR, skirtL, skirtR, rearPlateL, rearPlateR, frontPlateL, frontPlateR, frontWing },
        wheels,
        dispose() {
            root.traverse(o => {
                if (o instanceof THREE.Mesh) o.geometry.dispose();
            });
            Object.values(mats).forEach(m => m.dispose());
            livery.dispose();
            carbon.dispose();
        },
    };
}
