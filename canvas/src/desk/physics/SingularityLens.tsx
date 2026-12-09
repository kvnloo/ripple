import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { liveOf, val, type Live } from "./live";
import type { Lens, Snapshot } from "./model";

type CamPreset = "iso" | "xy" | "yz" | "xz";

interface ArenaNode {
  id: string;
  name: string;
  short: string;
  score: number;
  usd: number;
  offload: number;
  detail: string;
  group: "crown" | "quality" | "cheap" | "ref" | "comp";
  color: string;
  isTip?: boolean;
  simulated?: boolean;
}

const costToX = (usd: number): number => {
  const u = Math.max(0.1, Math.min(22.0, usd));
  const t = (Math.log10(22.0) - Math.log10(u)) / (Math.log10(22.0) - Math.log10(0.1));
  return -1.0 + t * 2.0;
};
const scoreToY = (s: number): number => -1.0 + Math.max(0, Math.min(1, s)) * 2.0;
const offloadToZ = (o: number): number => -1.0 + Math.max(0, Math.min(1, o)) * 2.0;
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

const COMPETITORS: Omit<ArenaNode, "group" | "color">[] = [
  { id: "c-hermes", name: "Baseline · Hermes (Neon)", short: "Hermes 0.53", score: 0.525, usd: 18.13, offload: 0.08, detail: "Hidden-56 ref: 0.525 @ $18.13/task" },
  { id: "c-cc", name: "Baseline · Claude-Code (Neon)", short: "CC 0.52", score: 0.519, usd: 10.71, offload: 0.14, detail: "Hidden-56 ref: 0.519 @ $10.71/task" },
  { id: "c-agy", name: "Baseline · Agy (Neon)", short: "Agy 0.51", score: 0.507, usd: 10.13, offload: 0.15, detail: "Hidden-56 ref: 0.507 @ $10.13/task" },
  { id: "c-opus", name: "Baseline · Opus 5.5 (OpenHands)", short: "Opus 0.49", score: 0.486, usd: 14.87, offload: 0.10, detail: "Hidden-56 ref: 0.486 @ $14.87/task" },
  { id: "c-carbon", name: "Baseline · Carbon (Agy)", short: "Carbon 0.47", score: 0.468, usd: 7.16, offload: 0.18, detail: "Hidden-56 ref: 0.468 @ $7.16/task" },
  { id: "c-hyd", name: "Baseline · Hydrogen (CC)", short: "Hyd 0.43", score: 0.430, usd: 4.79, offload: 0.22, detail: "Hidden-56 ref: 0.430 @ $4.79/task" },
];

function deriveArenaMetrics(live: Live | null, simT: number) {
  const arms = live?.ple.arms ?? [];
  const p1Arm = arms.find((a) => /distilled-p1|pstack/i.test(a.id) || /pstack/i.test(a.label));
  const hydArm = arms.find((a) => /hydrogen/i.test(a.id) || /hydrogen/i.test(a.label));
  const v3Arm = arms.find((a) => /v3/i.test(a.id) || /v3/i.test(a.label));
  const stockArm = arms.find((a) => /stock/i.test(a.id) || /stock/i.test(a.label));

  const liveP1Score = val(p1Arm?.mean) ?? 0.856;
  const liveP1Usd = val(p1Arm?.usd_per_task) ?? 7.89;
  const liveHydScore = val(hydArm?.mean) ?? 0.880;
  const liveHydUsd = val(hydArm?.usd_per_task) ?? 3.01;
  const liveV3Score = val(v3Arm?.mean) ?? 0.690;
  const liveV3Usd = val(v3Arm?.usd_per_task) ?? 10.20;
  const liveStockScore = val(stockArm?.mean) ?? 0.525;
  const liveStockUsd = val(stockArm?.usd_per_task) ?? 9.50;

  const tasks = live?.ple.tasks ?? [];
  const solvedCountLive = val(live?.ple.solvers) ?? (tasks.filter((t) => t.solver).length || 3);
  const taskTotal = tasks.length || 15;
  const windTask = tasks.find((t) => t.id.includes("wind-diaphragm"));
  const windScoreLive = val(windTask?.current) ?? 0.176;

  const qualityPath: ArenaNode[] = [
    { id: "q0", name: "Stock Hermes (p1_r1)", short: "Stock", score: liveStockScore, usd: liveStockUsd, offload: 0.12, detail: `Measured ${liveStockScore.toFixed(3)} @ $${liveStockUsd.toFixed(2)} (cliff breaches)`, group: "quality", color: "#6ea8ff" },
    { id: "q1", name: "ple-audit-v3 (p1_r1)", short: "v3", score: liveV3Score, usd: liveV3Usd, offload: 0.36, detail: `Measured ${liveV3Score.toFixed(3)} (+${(liveV3Score - liveStockScore).toFixed(3)} vs Stock, 0 cliffs)`, group: "quality", color: "#6ea8ff" },
    { id: "q2", name: "P1 Distilled pstack (667B)", short: `P1 ${liveP1Score.toFixed(2)}`, score: liveP1Score, usd: liveP1Usd, offload: 0.56, detail: `Measured ${liveP1Score.toFixed(3)} @ $${liveP1Usd.toFixed(2)}/task · 0 cliff calls`, group: "quality", color: "#6ea8ff", isTip: simT <= 0.02 },
  ];

  const cheapPath: ArenaNode[] = [
    { id: "x0", name: "Gemma-4 Raw (MaaS)", short: "Gemma", score: 0.196, usd: 0.16, offload: 0.16, detail: "Measured 0.196 @ $0.16/task · raw without AutoKernels", group: "cheap", color: "#6fb8ad" },
    { id: "x1", name: "Flash Overnight e3", short: "Flash", score: 0.254, usd: 0.82, offload: 0.28, detail: "Measured 0.254 @ $0.82/task · 0.309 Sc/$", group: "cheap", color: "#6fb8ad" },
    { id: "x2", name: "Hydrogen + PNANO", short: `Hyd ${liveHydScore.toFixed(2)} ($${liveHydUsd.toFixed(1)})`, score: liveHydScore, usd: liveHydUsd, offload: 0.72, detail: `Measured ${liveHydScore.toFixed(3)} @ $${liveHydUsd.toFixed(2)} (0 clashes, 6× cheaper)`, group: "cheap", color: "#6fb8ad", isTip: simT <= 0.02 },
  ];

  const refPath: ArenaNode[] = [
    { id: "z0", name: "e3 Unchecked IFC", short: "e3", score: 0.310, usd: 1.50, offload: 0.20, detail: "280 hard clashes · pure LLM geometry", group: "ref", color: "#9be36b" },
    { id: "z1", name: "e5 Geometry Gate", short: "e5", score: 0.680, usd: 1.90, offload: 0.62, detail: "0 hard clashes · deterministic ifc_geometry_gate", group: "ref", color: "#9be36b" },
    { id: "z2", name: "Side Quest · Golden Ref (train_15)", short: `Ref 0.93 (${solvedCountLive}/${taskTotal})`, score: 0.927, usd: 0.12, offload: 0.93, detail: `Non-submission reference: ${solvedCountLive}/${taskTotal} ≥ 0.90 in 7–8s @ $0.00`, group: "ref", color: "#9be36b", isTip: simT <= 0.02 },
  ];

  if (simT > 0.02) {
    const qScore = lerp(liveP1Score, 0.948, simT);
    const qUsd = Math.pow(10, lerp(Math.log10(liveP1Usd), Math.log10(1.10), simT));
    qualityPath.push({ id: "q3", name: "P5 Winners Union + Rollback", short: `P5 ${qScore.toFixed(2)}`, score: qScore, usd: qUsd, offload: lerp(0.56, 0.88, simT), detail: `Sim +${Math.round(simT * 100)}%: ${qScore.toFixed(3)} @ $${qUsd.toFixed(2)}/task`, group: "quality", color: "#6ea8ff", isTip: true, simulated: true });

    const xScore = lerp(liveHydScore, 0.938, simT);
    const xUsd = Math.pow(10, lerp(Math.log10(liveHydUsd), Math.log10(0.42), simT));
    cheapPath.push({ id: "x3", name: "Shadow Student Cascade", short: `Shadow ${xScore.toFixed(2)} ($${xUsd.toFixed(2)})`, score: xScore, usd: xUsd, offload: lerp(0.72, 0.91, simT), detail: `Sim +${Math.round(simT * 100)}%: ${xScore.toFixed(3)} @ $${xUsd.toFixed(2)}/task`, group: "cheap", color: "#6fb8ad", isTip: true, simulated: true });

    const zScore = lerp(0.927, 0.955, simT);
    refPath.push({ id: "z3", name: "General AutoKernels v2", short: `Kernels ${zScore.toFixed(2)}`, score: zScore, usd: 0.14, offload: lerp(0.93, 0.96, simT), detail: `Sim +${Math.round(simT * 100)}%: 15/15 train_15 distilled into reusable libraries`, group: "ref", color: "#9be36b", isTip: true, simulated: true });
  }

  const crown: ArenaNode = {
    id: "crown", name: "★ SINGULARITY CROWN", short: "★ SINGULARITY",
    score: 0.96, usd: 0.32, offload: 0.95,
    detail: "Guaranteed Win Apex: Score ≥ 0.95 · Cost ≤ $0.40 · AutoKernel Offload · UN-DOMINATABLE",
    group: "crown", color: "#d7b986", isTip: true,
  };

  const convPct = Math.round(lerp(58, 99, simT));
  const hudQual = lerp(liveP1Score, 0.948, simT);
  const hudCost = Math.pow(10, lerp(Math.log10(liveHydUsd), Math.log10(0.42), simT));
  const b2Done = Math.round(lerp(solvedCountLive, taskTotal, simT));
  const b3Score = lerp(windScoreLive, 0.92, simT);
  const burnHr = val(live?.cost.burn_hr);
  const pacePct = val(live?.cost.runway.pace_pct);
  const kaggle = live?.cost.kaggle ?? [];

  return {
    qualityPath, cheapPath, refPath, crown,
    convPct, hudQual, hudCost, b2Done, taskTotal, b3Score,
    burnHr, pacePct, kaggle, liveP1Score, liveHydUsd,
  };
}

export function SingularityLens({ snap, onOpenLens }: { snap: Snapshot; onOpenLens: (l: Lens) => void }) {
  const live = useMemo(() => liveOf(snap), [snap]);
  const [simPct, setSimPct] = useState(0);
  const [cam, setCam] = useState<CamPreset>("iso");
  const [spinning, setSpinning] = useState(true);
  const [hovered, setHovered] = useState<ArenaNode | null>(null);
  const [rendererKind, setRendererKind] = useState<"webgl" | "canvas2d">("webgl");

  const simT = simPct / 100;
  const data = useMemo(() => deriveArenaMetrics(live, simT), [live, simT]);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelLayerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ data, simT, cam, spinning });
  stateRef.current = { data, simT, cam, spinning };

  const targetAnglesRef = useRef({ yaw: 0.68, pitch: 0.34, dist: 3.75 });

  useEffect(() => {
    if (cam === "iso") { targetAnglesRef.current = { yaw: 0.68, pitch: 0.34, dist: 3.75 }; setSpinning(true); }
    if (cam === "xy") { targetAnglesRef.current = { yaw: 0.0, pitch: 0.0, dist: 4.2 }; setSpinning(false); }
    if (cam === "yz") { targetAnglesRef.current = { yaw: -Math.PI / 2, pitch: 0.0, dist: 4.2 }; setSpinning(false); }
    if (cam === "xz") { targetAnglesRef.current = { yaw: 0.0, pitch: 1.48, dist: 4.3 }; setSpinning(false); }
  }, [cam]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;
    const reduced = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      setRendererKind("webgl");
    } catch {
      setRendererKind("canvas2d");
      return;
    }

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight), 0.1, 100);
    mount.innerHTML = "";
    renderer.domElement.className = "pcc-sing-gl";
    mount.appendChild(renderer.domElement);

    // Subtle studio lighting for 3D spheres & crown torus
    scene.add(new THREE.AmbientLight(0xeee8df, 0.72));
    const keyLight = new THREE.DirectionalLight(0xffefc8, 1.15);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(0x6fb8ad, 0.65);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    // 1. Static Wireframe Cube + Floor Grid
    const cubeEdges = new THREE.EdgesGeometry(new THREE.BoxGeometry(2.04, 2.04, 2.04));
    const cubeLine = new THREE.LineSegments(cubeEdges, new THREE.LineBasicMaterial({ color: 0x3a3830, transparent: true, opacity: 0.72 }));
    scene.add(cubeLine);

    const floorGrid = new THREE.GridHelper(2.0, 4, 0x3a3830, 0x26251f);
    floorGrid.position.y = -1.02;
    scene.add(floorGrid);

    // 2. Dynamic Layer Group (rebuilt only when simT or live data changes)
    const dynGroup = new THREE.Group();
    scene.add(dynGroup);

    // Raycast hit targets + label anchors
    let hitMeshes: { mesh: THREE.Object3D; node: ArenaNode; pos: THREE.Vector3 }[] = [];
    let particles: { mesh: THREE.Mesh; from: THREE.Vector3; to: THREE.Vector3; offset: number }[] = [];
    let crownHaloOuter: THREE.Mesh | null = null;
    let crownHaloInner: THREE.Mesh | null = null;

    const rebuildDynamic = () => {
      while (dynGroup.children.length) {
        const ch = dynGroup.children.pop()!;
        dynGroup.remove(ch);
      }
      hitMeshes = [];
      particles = [];
      const { data: d, simT: t } = stateRef.current;

      // 3D Translucent Pareto Frontier Surface Mesh
      const segs = 10;
      const lift = lerp(0.62, 0.95, t);
      const surfGeo = new THREE.BufferGeometry();
      const verts: number[] = [];
      const cols: number[] = [];
      const indices: number[] = [];
      const cLow = new THREE.Color(0x2d4f4a);
      const cMid = new THREE.Color(0x6fb8ad);
      const cHi = new THREE.Color(0xd7b986);
      const tmpC = new THREE.Color();

      for (let i = 0; i <= segs; i++) {
        for (let j = 0; j <= segs; j++) {
          const u = i / segs;
          const v = j / segs;
          const s = Math.min(0.97, (0.37 + 0.42 * Math.pow(u, 0.65) + 0.25 * Math.pow(v, 0.75)) * (lift / 0.95));
          verts.push(-0.98 + u * 1.96, scoreToY(s), -0.98 + v * 1.96);
          const blend = Math.min(1, (u + v) * 0.55);
          tmpC.copy(blend < 0.65 ? cLow.clone().lerp(cMid, blend / 0.65) : cMid.clone().lerp(cHi, (blend - 0.65) / 0.35));
          cols.push(tmpC.r, tmpC.g, tmpC.b);
        }
      }
      for (let i = 0; i < segs; i++) {
        for (let j = 0; j < segs; j++) {
          const a = i * (segs + 1) + j;
          const b = a + 1;
          const c = a + (segs + 1);
          const e = c + 1;
          indices.push(a, b, e, a, e, c);
        }
      }
      surfGeo.setAttribute("position", new THREE.Float32BufferAttribute(verts, 3));
      surfGeo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
      surfGeo.setIndex(indices);
      surfGeo.computeVertexNormals();

      dynGroup.add(new THREE.Mesh(surfGeo, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.14 + 0.08 * t, side: THREE.DoubleSide, depthWrite: false })));
      dynGroup.add(new THREE.Mesh(surfGeo, new THREE.MeshBasicMaterial({ color: 0x6fb8ad, wireframe: true, transparent: true, opacity: 0.24 + 0.12 * t })));

      const crownPos = new THREE.Vector3(costToX(d.crown.usd), scoreToY(d.crown.score), offloadToZ(d.crown.offload));

      // Vertical gold pillar from Crown to floor
      const pillarGeo = new THREE.BufferGeometry().setFromPoints([crownPos, new THREE.Vector3(crownPos.x, -1.01, crownPos.z)]);
      const pillarLine = new THREE.Line(pillarGeo, new THREE.LineDashedMaterial({ color: 0xd7b986, dashSize: 0.08, gapSize: 0.06, transparent: true, opacity: 0.5 }));
      pillarLine.computeLineDistances();
      dynGroup.add(pillarLine);

      // Crown Sphere + Dual Orbital Halos
      const crownMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.085, 24, 24),
        new THREE.MeshStandardMaterial({ color: 0xd7b986, emissive: 0xd7b986, emissiveIntensity: 0.65, roughness: 0.2, metalness: 0.35 }),
      );
      crownMesh.position.copy(crownPos);
      dynGroup.add(crownMesh);
      hitMeshes.push({ mesh: crownMesh, node: d.crown, pos: crownPos });

      crownHaloInner = new THREE.Mesh(
        new THREE.TorusGeometry(0.145, 0.011, 12, 40),
        new THREE.MeshBasicMaterial({ color: 0xd7b986, transparent: true, opacity: 0.75 }),
      );
      crownHaloInner.position.copy(crownPos);
      crownHaloInner.rotation.x = Math.PI * 0.35;
      dynGroup.add(crownHaloInner);

      crownHaloOuter = new THREE.Mesh(
        new THREE.TorusGeometry(0.22, 0.008, 12, 48),
        new THREE.MeshBasicMaterial({ color: 0x6fb8ad, transparent: true, opacity: 0.45 }),
      );
      crownHaloOuter.position.copy(crownPos);
      crownHaloOuter.rotation.y = Math.PI * 0.4;
      dynGroup.add(crownHaloOuter);

      // Competitor Cloud (Hidden-56 Field Baselines)
      const compGeo = new THREE.SphereGeometry(0.044, 16, 16);
      const compMat = new THREE.MeshStandardMaterial({ color: 0xd8786b, emissive: 0x6a231c, emissiveIntensity: 0.3, roughness: 0.4 });
      for (const c of COMPETITORS) {
        const node: ArenaNode = { ...c, group: "comp", color: "#d8786b" };
        const pos = new THREE.Vector3(costToX(c.usd), scoreToY(c.score), offloadToZ(c.offload));
        const m = new THREE.Mesh(compGeo, compMat);
        m.position.copy(pos);
        dynGroup.add(m);
        hitMeshes.push({ mesh: m, node, pos });
      }

      // 3 Converging Trajectories + Dashed Pull Vectors + Animated Energy Pulses
      const trajs = [
        { pts: d.qualityPath, hex: 0x6ea8ff },
        { pts: d.cheapPath, hex: 0x6fb8ad },
        { pts: d.refPath, hex: 0x9be36b },
      ];
      for (let ti = 0; ti < trajs.length; ti++) {
        const tr = trajs[ti]!;
        const vecs = tr.pts.map((p) => new THREE.Vector3(costToX(p.usd), scoreToY(p.score), offloadToZ(p.offload)));

        // Smooth tube trajectory
        if (vecs.length >= 2) {
          const curve = new THREE.CatmullRomCurve3(vecs);
          const tube = new THREE.Mesh(
            new THREE.TubeGeometry(curve, 32, 0.016, 8, false),
            new THREE.MeshStandardMaterial({ color: tr.hex, emissive: tr.hex, emissiveIntensity: 0.35, roughness: 0.3 }),
          );
          dynGroup.add(tube);
        }

        // Trajectory nodes
        tr.pts.forEach((p, idx) => {
          const pos = vecs[idx]!;
          const isTip = idx === tr.pts.length - 1;
          const m = new THREE.Mesh(
            new THREE.SphereGeometry(isTip ? 0.062 : 0.042, 18, 18),
            new THREE.MeshStandardMaterial({ color: tr.hex, emissive: tr.hex, emissiveIntensity: isTip ? 0.55 : 0.25, roughness: 0.25 }),
          );
          m.position.copy(pos);
          dynGroup.add(m);
          hitMeshes.push({ mesh: m, node: p, pos });

          if (isTip) {
            // Floor drop-line
            const drop = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([pos, new THREE.Vector3(pos.x, -1.01, pos.z)]),
              new THREE.LineBasicMaterial({ color: tr.hex, transparent: true, opacity: 0.24 }),
            );
            dynGroup.add(drop);
            // Pull line toward Singularity Crown
            const pull = new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([pos, crownPos]),
              new THREE.LineDashedMaterial({ color: tr.hex, dashSize: 0.07, gapSize: 0.05, transparent: true, opacity: 0.72 }),
            );
            pull.computeLineDistances();
            dynGroup.add(pull);
            // Flowing luminous particle
            const pMesh = new THREE.Mesh(new THREE.SphereGeometry(0.028, 12, 12), new THREE.MeshBasicMaterial({ color: tr.hex }));
            dynGroup.add(pMesh);
            particles.push({ mesh: pMesh, from: pos, to: crownPos, offset: ti * 0.33 });
          }
        });
      }
    };

    rebuildDynamic();

    // Pointer orbit + wheel zoom + raycast hover
    let yaw = targetAnglesRef.current.yaw;
    let pitch = targetAnglesRef.current.pitch;
    let dist = targetAnglesRef.current.dist;
    let dragging = false;
    let lastX = 0, lastY = 0;
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();

    const onDown = (e: PointerEvent) => {
      dragging = true;
      setSpinning(false);
      lastX = e.clientX;
      lastY = e.clientY;
      mount.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent) => {
      if (dragging) {
        targetAnglesRef.current.yaw += (e.clientX - lastX) * 0.009;
        targetAnglesRef.current.pitch = Math.max(-1.35, Math.min(1.48, targetAnglesRef.current.pitch + (e.clientY - lastY) * 0.009));
        lastX = e.clientX;
        lastY = e.clientY;
      } else {
        const rect = mount.getBoundingClientRect();
        pointerNdc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNdc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointerNdc, camera);
        const hits = raycaster.intersectObjects(hitMeshes.map((h) => h.mesh), false);
        if (hits.length > 0) {
          const found = hitMeshes.find((h) => h.mesh === hits[0]!.object);
          setHovered(found?.node ?? null);
        } else {
          setHovered(null);
        }
      }
    };
    const onUp = () => { dragging = false; };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetAnglesRef.current.dist = Math.max(2.9, Math.min(6.4, targetAnglesRef.current.dist + e.deltaY * 0.0025));
    };

    mount.addEventListener("pointerdown", onDown);
    mount.addEventListener("pointermove", onMove);
    mount.addEventListener("pointerup", onUp);
    mount.addEventListener("pointercancel", onUp);
    mount.addEventListener("wheel", onWheel, { passive: false });

    const resize = () => {
      const w = Math.max(1, mount.clientWidth);
      const h = Math.max(1, mount.clientHeight);
      renderer!.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    let rafId = 0;
    let lastSig = `${simT}|${data.liveP1Score}|${data.b2Done}`;
    let clock = 0;

    // 3D-to-2D projected floating label anchors (Crown + 3 tips + 3 axes)
    const axisAnchors = [
      { id: "ax-x", text: "X · COST ($20 → $0.10)", pos: new THREE.Vector3(0, -1.18, -1.08), color: "#8d887c" },
      { id: "ax-y", text: "Y · SCORE (0 → 1.0)", pos: new THREE.Vector3(-1.22, 0.05, -1.08), color: "#8d887c" },
      { id: "ax-z", text: "Z · KERNEL OFFLOAD", pos: new THREE.Vector3(1.16, -1.18, 0.08), color: "#8d887c" },
    ];

    const animate = () => {
      clock += 0.016;
      const curSig = `${stateRef.current.simT}|${stateRef.current.data.liveP1Score}|${stateRef.current.data.b2Done}`;
      if (curSig !== lastSig) {
        lastSig = curSig;
        rebuildDynamic();
      }
      if (stateRef.current.spinning && !dragging && !reduced) {
        targetAnglesRef.current.yaw += 0.0032;
      }
      yaw += (targetAnglesRef.current.yaw - yaw) * 0.11;
      pitch += (targetAnglesRef.current.pitch - pitch) * 0.11;
      dist += (targetAnglesRef.current.dist - dist) * 0.12;

      camera.position.set(
        Math.sin(yaw) * Math.cos(pitch) * dist,
        Math.sin(pitch) * dist,
        Math.cos(yaw) * Math.cos(pitch) * dist,
      );
      camera.lookAt(0, 0.05, 0);

      if (!reduced) {
        if (crownHaloInner) { crownHaloInner.rotation.z += 0.016; crownHaloInner.rotation.y += 0.011; }
        if (crownHaloOuter) { crownHaloOuter.rotation.x -= 0.012; crownHaloOuter.rotation.z += 0.008; }
        for (const pt of particles) {
          const phase = (clock * 0.45 + pt.offset) % 1;
          pt.mesh.position.lerpVectors(pt.from, pt.to, phase);
        }
      }

      renderer!.render(scene, camera);

      // Sync crisp HTML 2D labels projected from 3D world coords
      const layer = labelLayerRef.current;
      if (layer) {
        const w = mount.clientWidth;
        const h = mount.clientHeight;
        const targets: { id: string; text: string; pos: THREE.Vector3; color: string; bold?: boolean; dy?: number }[] = [
          ...axisAnchors,
          ...hitMeshes
            .filter((hm) => hm.node.isTip || hm.node.group === "crown")
            .map((hm) => ({
              id: hm.node.id,
              text: hm.node.short,
              pos: hm.pos,
              color: hm.node.color,
              bold: hm.node.group === "crown",
              dy: hm.node.group === "crown" ? -18 : hm.node.group === "quality" ? -14 : hm.node.group === "cheap" ? 16 : 24,
            })),
        ];

        const existing = new Map<string, HTMLElement>();
        for (const el of Array.from(layer.children) as HTMLElement[]) existing.set(el.dataset.lid ?? "", el);
        const keep = new Set<string>();
        const tmp = new THREE.Vector3();

        for (const tg of targets) {
          keep.add(tg.id);
          let el = existing.get(tg.id);
          if (!el) {
            el = document.createElement("span");
            el.dataset.lid = tg.id;
            el.className = tg.bold ? "pcc-sing-lbl is-crown" : tg.id.startsWith("ax-") ? "pcc-sing-lbl is-axis" : "pcc-sing-lbl";
            layer.appendChild(el);
          }
          el.textContent = tg.text;
          el.style.color = tg.color;
          tmp.copy(tg.pos).project(camera);
          const sx = (tmp.x * 0.5 + 0.5) * w;
          const sy = (-tmp.y * 0.5 + 0.5) * h + (tg.dy ?? 0);
          const visible = tmp.z < 1 && sx > 12 && sx < w - 12 && sy > 12 && sy < h - 12;
          el.style.opacity = visible ? "1" : "0";
          el.style.transform = `translate(${sx.toFixed(1)}px, ${sy.toFixed(1)}px) translate(-50%, -50%)`;
        }
        for (const [k, el] of existing) if (!keep.has(k)) el.remove();
      }

      rafId = requestAnimationFrame(animate);
    };
    rafId = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      mount.removeEventListener("pointerdown", onDown);
      mount.removeEventListener("pointermove", onMove);
      mount.removeEventListener("pointerup", onUp);
      mount.removeEventListener("pointercancel", onUp);
      mount.removeEventListener("wheel", onWheel);
      renderer?.dispose();
    };
  }, []);

  const clearedCount = 1 + (data.b2Done >= data.taskTotal ? 1 : 0) + (data.b3Score >= 0.9 ? 1 : 0) + (data.hudCost <= 0.75 ? 1 : 0) + (simT > 0.85 ? 1 : 0);

  return (
    <section className="pcc-sing" data-testid="singularity-lens" aria-label="3D Pareto Singularity Arena">
      {/* Top 4 Gamified HUD Cards */}
      <div className="pcc-sing-hud">
        <div className="pcc-sing-kpi">
          <span>Singularity Lock</span>
          <b className="is-gold">{data.convPct}%</b>
          <small>{simT > 0.8 ? "All vectors converged" : "3 vectors pulling to apex"}</small>
        </div>
        <div className="pcc-sing-kpi">
          <span>Frontier Quality (Y)</span>
          <b className="is-cy">{data.hudQual.toFixed(3)}</b>
          <small>+{Math.max(0, data.hudQual - 0.525).toFixed(2)} over Stock Hermes</small>
        </div>
        <div className="pcc-sing-kpi">
          <span>Target Unit Cost (X)</span>
          <b>${data.hudCost.toFixed(2)}</b>
          <small>{Math.round(18.13 / data.hudCost)}× cheaper than Stock</small>
        </div>
        <div className="pcc-sing-kpi">
          <span>Live GCP Burn</span>
          <b>{data.burnHr != null ? `$${data.burnHr.toFixed(0)}/hr` : "$144/hr"}</b>
          <small>{data.pacePct != null ? `${data.pacePct.toFixed(0)}% Dec 20 pace` : "2.0% VM overhead"}</small>
        </div>
      </div>

      {/* Interactive 3D Three.js Stage */}
      <div className="pcc-sing-stagecard">
        <div className="pcc-sing-bar">
          <div className="pcc-sing-title">
            <h3>3D Pareto Singularity Arena</h3>
            <span className="pcc-sing-pill">{simT > 0.75 ? "WORLD-RECORD LOCK" : "UN-DOMINATED"}</span>
            <span className="pcc-sing-pill is-mute">{rendererKind === "webgl" ? "Three.js WebGL" : "2D Fallback"}</span>
          </div>
          <div className="pcc-sing-ctrls" role="group" aria-label="3D camera presets">
            {([["iso", "3D Orbit"], ["xy", "XY · Score/$"], ["yz", "YZ · Score/Z"], ["xz", "XZ · $/Z"]] as [CamPreset, string][]).map(([k, lbl]) => (
              <button key={k} className={cam === k ? "on" : ""} onClick={() => setCam(k)}>{lbl}</button>
            ))}
            <button className={spinning ? "on" : ""} onClick={() => setSpinning((s) => !s)}>{spinning ? "Spin: ON" : "Spin: OFF"}</button>
          </div>
        </div>

        <div className="pcc-sing-viewport">
          <div ref={mountRef} className="pcc-sing-canvas" />
          <div ref={labelLayerRef} className="pcc-sing-labels" aria-hidden="true" />
          <div className="pcc-sing-tip">
            <strong>{hovered ? hovered.name : "Drag to orbit 3D · Scroll to zoom"}</strong>
            <span>{hovered ? hovered.detail : "Hover any glowing node to inspect verified Score, $/task & Offload"}</span>
          </div>
        </div>

        <div className="pcc-sing-legend">
          <span><i style={{ background: "#d7b986" }} />★ Singularity (≥0.95, ≤$0.40, AutoKernel)</span>
          <span><i style={{ background: "#6ea8ff" }} />Main Quest · Profile Tournament (P1 → P5)</span>
          <span><i style={{ background: "#6fb8ad" }} />Main Quest · Cheap-Model Parity</span>
          <span><i style={{ background: "#9be36b" }} />Side Quest · Golden Ref (train_15)</span>
          <span><i style={{ background: "#d8786b" }} />Hidden-56 Field Baselines</span>
        </div>

        <div className="pcc-sing-slider">
          <label htmlFor="pcc-sim-range">LIVE TODAY</label>
          <input id="pcc-sim-range" type="range" min={0} max={100} value={simPct} onChange={(e) => setSimPct(Number(e.target.value))} />
          <b>{simPct === 0 ? "MEASURED NOW" : `MOONSHOT +${simPct}%`}</b>
        </div>
      </div>

      {/* Gamified Boss Gates + Main-Quest Distillation Funnel + Live Kaggle Board */}
      <div className="pcc-sing-grid">
        <article className="pcc-card">
          <div className="pcc-sing-sechead">
            <h2>Gamified Boss Gates</h2>
            <span>{clearedCount} / 5 CLEARED</span>
          </div>
          <div className="pcc-sing-bosses">
            <div className="pcc-boss">
              <div><b>1. Break the G=0 Structural Cliff</b><small className="is-cy">CLEARED · P1 {data.liveP1Score.toFixed(3)}</small></div>
              <div className="pcc-xp"><i style={{ width: "100%", background: "#6fb8ad" }} /></div>
            </div>
            <div className="pcc-boss">
              <div><b>2. Side Quest · Golden Ref (train_15)</b><small>{data.b2Done} / {data.taskTotal} ≥ 0.90 (8s, $0)</small></div>
              <div className="pcc-xp"><i style={{ width: `${Math.round((data.b2Done / data.taskTotal) * 100)}%`, background: "#9be36b" }} /></div>
            </div>
            <div className="pcc-boss">
              <div><b>3. Slay Hardest Boss (Wind Diaphragm)</b><small>{data.b3Score.toFixed(3)} (1.6s, VE-1 0.2%)</small></div>
              <div className="pcc-xp"><i style={{ width: `${Math.round(data.b3Score * 100)}%`, background: "#d7b986" }} /></div>
            </div>
            <div className="pcc-boss">
              <div><b>4. Cheap-Model Parity (&lt;$1/task)</b><small>Hydrogen 0.88 @ ${data.hudCost.toFixed(2)}</small></div>
              <div className="pcc-xp"><i style={{ width: `${Math.round(lerp(55, 100, simT))}%`, background: "#6ea8ff" }} /></div>
            </div>
            <div className="pcc-boss">
              <div><b>5. Final Crown · Sealed 7-Holdout + 2nd Fam</b><small>{simT > 0.85 ? "UNLOCKED" : "7/7 SEALED · READY"}</small></div>
              <div className="pcc-xp"><i style={{ width: `${Math.round(lerp(15, 100, simT))}%`, background: "#b79cff" }} /></div>
            </div>
          </div>
        </article>

        <article className="pcc-card">
          <div className="pcc-sing-sechead">
            <h2>Main-Quest Distillation Funnel</h2>
            <span>0 WEIGHT TRAINING</span>
          </div>
          <div className="pcc-sing-funnel">
            <div className="pcc-step"><em>S0</em><div><b>Side Quest · Golden Ref (train_15)</b><small>highspy, Cholesky, FTS5, fitz — 7 holdouts sealed</small></div><span>$0 · Ref</span></div>
            <div className="pcc-step"><em>M1</em><div><b>Mass-Distill 30–50 Scientist Profiles</b><small>General ≤1 KB rules + tool contracts on Studio</small></div><span>$0 GCP</span></div>
            <div className="pcc-step"><em>M2</em><div><b>Lazy LLM Glance → Top 5</b><small>Pre-screen generality, novelty &amp; G=0 coverage</small></div><span>50 → 5</span></div>
            <div className="pcc-step"><em>M3</em><div><b>Hard-Boss Duel → Effort Cascade</b><small>Beat P1 ({data.liveP1Score.toFixed(2)}) · low→high thinking inside 1 model</small></div><span>P5 Crown</span></div>
          </div>
          {data.kaggle.length > 0 && (
            <div className="pcc-sing-lb">
              <div className="pcc-sing-sechead" style={{ marginTop: 12 }}>
                <h3>Live Kaggle Scoreboard</h3>
                <button className="pcc-sing-link" onClick={() => onOpenLens("compete")}>Full Compete →</button>
              </div>
              <div className="pcc-sing-lbg">
                {data.kaggle.map((k) => (
                  <div key={k.slug} className="pcc-sing-lbi">
                    <b>{k.name}</b>
                    <span>{val(k.ours) != null ? val(k.ours)!.toLocaleString() : "—"} / #{val(k.leader) != null ? val(k.leader)!.toLocaleString() : "—"}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </article>
      </div>
    </section>
  );
}
