import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { liveOf, val, type Live } from "./live";
import type { Lens, Snapshot } from "./model";
import { depthLines, depthMaterial, isoSegments, makeDepthUniforms, makeFresnelShell, makeGlow, POINTS_FRAG, POINTS_VERT, themeFromSearch } from "./singularity-theme";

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
    burnHr, pacePct, kaggle, liveP1Score, liveHydUsd, liveHydScore,
  };
}


const MAX_PRI = 99;

interface LabelSpec { id: string; text: string; pos: THREE.Vector3; color: string; pri: number; kind: "crown" | "node" | "axis"; }

const GATE_RING = 2 * Math.PI * 15;

function Ring({ pct, color }: { pct: number; color: string }) {
  const p = Math.max(0, Math.min(1, pct));
  return (
    <svg className="pcc-gate-ring" viewBox="0 0 36 36" aria-hidden="true">
      <circle cx="18" cy="18" r="15" fill="none" stroke="var(--line2)" strokeWidth="3" />
      <circle cx="18" cy="18" r="15" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" strokeDasharray={GATE_RING} strokeDashoffset={GATE_RING * (1 - p)} transform="rotate(-90 18 18)" />
    </svg>
  );
}

export function SingularityLens({ snap, onOpenLens }: { snap: Snapshot; onOpenLens: (l: Lens) => void }) {
  const live = useMemo(() => liveOf(snap), [snap]);
  const theme = useMemo(() => themeFromSearch(typeof window === "undefined" ? "" : window.location.search), []);
  const [simPct, setSimPct] = useState(0);
  const [cam, setCam] = useState<CamPreset>("iso");
  const [spinning, setSpinning] = useState(true);
  const [hovered, setHovered] = useState<ArenaNode | null>(null);
  const [picked, setPicked] = useState<ArenaNode | null>(null);
  const [rendererKind, setRendererKind] = useState<"webgl" | "canvas2d">("webgl");

  const simT = simPct / 100;
  const data = useMemo(() => deriveArenaMetrics(live, simT), [live, simT]);

  const mountRef = useRef<HTMLDivElement | null>(null);
  const labelLayerRef = useRef<HTMLDivElement | null>(null);
  const stateRef = useRef({ data, simT, cam, spinning });
  stateRef.current = { data, simT, cam, spinning };

  // yaw/pitch target; `zoom` multiplies the viewport-fit distance (1 = whole cube fits).
  const targetRef = useRef({ yaw: 0.68, pitch: 0.5, zoom: 1, fit: "sphere" as "sphere" | "tight" });
  const nodeIds = useRef(new Map<string, ArenaNode>());

  useEffect(() => {
    if (cam === "iso") { targetRef.current = { yaw: 0.68, pitch: 0.5, zoom: 1, fit: "sphere" }; setSpinning(true); }
    if (cam === "xy") { targetRef.current = { yaw: 0.0, pitch: 0.0, zoom: 1, fit: "tight" }; setSpinning(false); }
    if (cam === "yz") { targetRef.current = { yaw: -Math.PI / 2, pitch: 0.0, zoom: 1, fit: "tight" }; setSpinning(false); }
    if (cam === "xz") { targetRef.current = { yaw: 0.0, pitch: 1.4, zoom: 1, fit: "tight" }; setSpinning(false); }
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

    const T = theme;
    const du = makeDepthUniforms();
    const scene = new THREE.Scene();
    const VFOV = 42;
    const camera = new THREE.PerspectiveCamera(VFOV, Math.max(1, mount.clientWidth) / Math.max(1, mount.clientHeight), 0.1, 100);
    mount.innerHTML = "";
    renderer.domElement.className = "pcc-sing-gl";
    mount.appendChild(renderer.domElement);

    scene.add(new THREE.AmbientLight(0xeee8df, 0.8));
    const keyLight = new THREE.DirectionalLight(0xffefc8, 1.1);
    keyLight.position.set(4, 6, 5);
    scene.add(keyLight);
    const rimLight = new THREE.DirectionalLight(T.cheap, 0.6);
    rimLight.position.set(-5, -2, -4);
    scene.add(rimLight);

    // Static frame: depth-cued cube edges + floor grid + gravity rings under the crown (rebuilt in rebuildDynamic).
    const C = 1.02;
    const edgeIdx = [[0, 1], [1, 3], [3, 2], [2, 0], [4, 5], [5, 7], [7, 6], [6, 4], [0, 4], [1, 5], [2, 6], [3, 7]];
    const corners: THREE.Vector3[] = [];
    for (let i = 0; i < 8; i++) corners.push(new THREE.Vector3(i & 1 ? C : -C, i & 2 ? C : -C, i & 4 ? C : -C));
    const cubePts: number[] = [];
    for (const [a, b] of edgeIdx) cubePts.push(corners[a!]!.x, corners[a!]!.y, corners[a!]!.z, corners[b!]!.x, corners[b!]!.y, corners[b!]!.z);
    scene.add(depthLines(cubePts, new THREE.Color(T.cube), du, T.cubeAlpha));
    const gridPts: number[] = [];
    for (let k = -4; k <= 4; k++) {
      const g = (k / 4) * 1.0;
      gridPts.push(-1, -C, g, 1, -C, g, g, -C, -1, g, -C, 1);
    }
    scene.add(depthLines(gridPts, new THREE.Color(T.grid), du, 0.9));
    // back-wall grids (X/Y at z=-1, Z/Y at x=-1) so the cube reads as a measurement volume
    const wallPts: number[] = [];
    for (let k = -4; k <= 4; k++) {
      const g = k / 4;
      wallPts.push(-1, g, -C, 1, g, -C, g, -1, -C, g, 1, -C);
      wallPts.push(-C, g, -1, -C, g, 1, -C, -1, g, -C, 1, g);
    }
    scene.add(depthLines(wallPts, new THREE.Color(T.grid), du, 0.55));

    const dynGroup = new THREE.Group();
    scene.add(dynGroup);

    let hitMeshes: { mesh: THREE.Object3D; node: ArenaNode; pos: THREE.Vector3 }[] = [];
    let streams: { pts: THREE.Points; from: THREE.Vector3; to: THREE.Vector3; n: number; seed: number; speed: number; swirl: number }[] = [];
    let glows: THREE.Mesh[] = [];
    let crownGlow: THREE.Mesh | null = null;
    let crownShell: THREE.Mesh | null = null;
    let crownRing: THREE.Mesh | null = null;
    let rings: THREE.Mesh[] = [];
    let crownWorld = new THREE.Vector3();

    const surf = (u: number, v: number, t: number): number => {
      const lift = lerp(0.62, 0.95, t);
      return Math.min(0.97, (0.37 + 0.42 * Math.pow(u, 0.65) + 0.25 * Math.pow(v, 0.75)) * (lift / 0.95));
    };
    const place = (u: number, v: number): [number, number] => [-0.98 + u * 1.96, -0.98 + v * 1.96];

    const disposeGroup = (g: THREE.Group) => {
      g.traverse((o) => {
        const m = o as THREE.Mesh;
        m.geometry?.dispose?.();
        const mat = m.material as THREE.Material | THREE.Material[] | undefined;
        if (Array.isArray(mat)) mat.forEach((x) => x.dispose()); else mat?.dispose?.();
      });
      g.clear();
    };

    const rebuildDynamic = () => {
      disposeGroup(dynGroup);
      hitMeshes = []; streams = []; glows = []; rings = [];
      nodeIds.current.clear();
      const { data: d, simT: t } = stateRef.current;

      // Pareto surface: gradient fill (depth-cued) + crisp iso-score contour lines (the readable part).
      const segs = 24;
      const sv: number[] = []; const sc: number[] = []; const si: number[] = [];
      const cLow = new THREE.Color(T.surfLo), cMid = new THREE.Color(T.surfMid), cHi = new THREE.Color(T.surfHi);
      const tmp = new THREE.Color();
      for (let i = 0; i <= segs; i++) for (let j = 0; j <= segs; j++) {
        const u = i / segs, v = j / segs;
        const s = surf(u, v, t);
        const [x, z] = place(u, v);
        sv.push(x, scoreToY(s), z);
        const h = Math.max(0, Math.min(1, (s - 0.37) / 0.6));
        tmp.copy(h < 0.55 ? cLow.clone().lerp(cMid, h / 0.55) : cMid.clone().lerp(cHi, (h - 0.55) / 0.45));
        sc.push(tmp.r, tmp.g, tmp.b);
      }
      for (let i = 0; i < segs; i++) for (let j = 0; j < segs; j++) {
        const a = i * (segs + 1) + j, b = a + 1, c = a + (segs + 1), e = c + 1;
        si.push(a, b, e, a, e, c);
      }
      const sg = new THREE.BufferGeometry();
      sg.setAttribute("position", new THREE.Float32BufferAttribute(sv, 3));
      sg.setAttribute("aCol", new THREE.Float32BufferAttribute(sc, 3));
      sg.setIndex(si);
      dynGroup.add(new THREE.Mesh(sg, depthMaterial(du, T.surfAlpha + 0.06 * t)));

      const isoCol = new THREE.Color(T.iso);
      for (let lv = 0.45; lv <= 0.951; lv += 0.05) {
        const pts = isoSegments((u, v) => surf(u, v, t), 56, lv, place, scoreToY(lv));
        if (pts.length) {
          const major = Math.abs(lv * 10 - Math.round(lv * 10)) < 0.01;
          dynGroup.add(depthLines(pts, isoCol, du, T.isoAlpha * (major ? 1 : 0.5)));
        }
      }

      const crownPos = new THREE.Vector3(costToX(d.crown.usd), scoreToY(d.crown.score), offloadToZ(d.crown.offload));
      crownWorld = crownPos.clone();

      // Gravity rings on the floor under the crown
      for (let r = 0; r < 5; r++) {
        const ring = new THREE.Mesh(
          new THREE.RingGeometry(0.1 + r * 0.16, 0.1 + r * 0.16 + 0.006, 64),
          new THREE.MeshBasicMaterial({ color: T.crown, transparent: true, opacity: T.rings * (0.5 - r * 0.07), side: THREE.DoubleSide, depthWrite: false }),
        );
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(crownPos.x, -C + 0.004, crownPos.z);
        dynGroup.add(ring);
        rings.push(ring);
      }
      const pillar = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints([crownPos, new THREE.Vector3(crownPos.x, -1.01, crownPos.z)]),
        new THREE.LineDashedMaterial({ color: T.crown, dashSize: 0.06, gapSize: 0.05, transparent: true, opacity: 0.55 }),
      );
      pillar.computeLineDistances();
      dynGroup.add(pillar);

      // Crown: core + fresnel shell + camera-facing glow + orbit ring
      const crownMesh = new THREE.Mesh(
        new THREE.SphereGeometry(0.07, 28, 28),
        new THREE.MeshStandardMaterial({ color: T.crown, emissive: T.crown, emissiveIntensity: 0.3, roughness: 0.35, metalness: 0.0 }),
      );
      crownMesh.position.copy(crownPos);
      dynGroup.add(crownMesh);
      const hitPad = (pos: THREE.Vector3, node: ArenaNode, r: number) => {
        const h = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 8), new THREE.MeshBasicMaterial({ visible: false }));
        h.position.copy(pos);
        dynGroup.add(h);
        hitMeshes.push({ mesh: h, node, pos });
        nodeIds.current.set(node.id, node);
      };
      hitPad(crownPos, d.crown, 0.16);

      crownShell = makeFresnelShell(T.crownGlow, 0.2, 1.1 * T.haze);
      crownShell.position.copy(crownPos);
      dynGroup.add(crownShell);
      const shell2 = makeFresnelShell(T.crownGlow, 0.34, 0.5 * T.haze);
      shell2.position.copy(crownPos);
      dynGroup.add(shell2);
      crownGlow = makeGlow(T.crown, T.crownGlow, 1.05, T.glow, T.id === "b" ? 0.25 : 0.7);
      crownGlow.position.copy(crownPos);
      dynGroup.add(crownGlow);
      crownRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.004, 8, 64), new THREE.MeshBasicMaterial({ color: T.crown, transparent: true, opacity: 0.85 }));
      crownRing.position.copy(crownPos);
      crownRing.rotation.x = Math.PI * 0.42;
      dynGroup.add(crownRing);

      // Field baselines
      const compGeo = new THREE.SphereGeometry(0.04, 16, 16);
      const compMat = new THREE.MeshStandardMaterial({ color: T.comp, emissive: 0x4a1a14, emissiveIntensity: 0.35, roughness: 0.4 });
      for (const c of COMPETITORS) {
        const node: ArenaNode = { ...c, group: "comp", color: "#d8786b" };
        const pos = new THREE.Vector3(costToX(c.usd), scoreToY(c.score), offloadToZ(c.offload));
        const m = new THREE.Mesh(compGeo, compMat);
        m.position.copy(pos);
        dynGroup.add(m);
        hitPad(pos, node, 0.1);
      }

      // Three hill-climb trajectories → crown, with gravitational particle streams
      const trajs = [
        { pts: d.qualityPath, hex: T.quality },
        { pts: d.cheapPath, hex: T.cheap },
        { pts: d.refPath, hex: T.ref },
      ];
      trajs.forEach((tr, ti) => {
        const vecs = tr.pts.map((p) => new THREE.Vector3(costToX(p.usd), scoreToY(p.score), offloadToZ(p.offload)));
        if (vecs.length >= 2) {
          const curve = new THREE.CatmullRomCurve3(vecs);
          dynGroup.add(new THREE.Mesh(
            new THREE.TubeGeometry(curve, 40, 0.012, 8, false),
            new THREE.MeshStandardMaterial({ color: tr.hex, emissive: tr.hex, emissiveIntensity: 0.4, roughness: 0.3 }),
          ));
        }
        tr.pts.forEach((p, idx) => {
          const pos = vecs[idx]!;
          const isTip = idx === tr.pts.length - 1;
          const m = new THREE.Mesh(
            new THREE.SphereGeometry(isTip ? 0.056 : 0.036, 18, 18),
            new THREE.MeshStandardMaterial({ color: tr.hex, emissive: tr.hex, emissiveIntensity: isTip ? 0.6 : 0.25, roughness: 0.25 }),
          );
          m.position.copy(pos);
          dynGroup.add(m);
          hitPad(pos, p, isTip ? 0.12 : 0.09);
          if (isTip) {
            const gl = makeGlow(tr.hex, tr.hex, 0.4, 0.55 * Math.min(1.3, T.glow + 0.3), 0);
            gl.position.copy(pos);
            dynGroup.add(gl);
            glows.push(gl);
            dynGroup.add(new THREE.Line(
              new THREE.BufferGeometry().setFromPoints([pos, new THREE.Vector3(pos.x, -1.01, pos.z)]),
              new THREE.LineBasicMaterial({ color: tr.hex, transparent: true, opacity: 0.2 }),
            ));
            // stream
            const n = T.streams;
            const posArr = new Float32Array(n * 3), colArr = new Float32Array(n * 3), phArr = new Float32Array(n);
            const col = new THREE.Color(tr.hex);
            for (let k = 0; k < n; k++) { colArr[k * 3] = col.r; colArr[k * 3 + 1] = col.g; colArr[k * 3 + 2] = col.b; }
            const pg = new THREE.BufferGeometry();
            pg.setAttribute("position", new THREE.BufferAttribute(posArr, 3));
            pg.setAttribute("aCol", new THREE.BufferAttribute(colArr, 3));
            pg.setAttribute("aPhase", new THREE.BufferAttribute(phArr, 1));
            const pm = new THREE.ShaderMaterial({
              uniforms: { uSize: { value: T.id === "c" ? 0.07 : 0.055 }, uScale: { value: 300 } },
              vertexShader: POINTS_VERT, fragmentShader: POINTS_FRAG,
              transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
            });
            const pts = new THREE.Points(pg, pm);
            pts.frustumCulled = false;
            dynGroup.add(pts);
            streams.push({ pts, from: pos.clone(), to: crownPos.clone(), n, seed: ti * 0.31, speed: 0.16 + ti * 0.02, swirl: 0.05 + ti * 0.012 });
          }
        });
      });
    };
    rebuildDynamic();

    // ----- camera: damped orbit + pinch/wheel zoom + viewport fit -----
    let yaw = targetRef.current.yaw, pitch = targetRef.current.pitch, zoom = 1;
    const fitDist = (yawA: number, pitchA: number, mode: "sphere" | "tight"): number => {
      const aspect = camera.aspect;
      if (mode === "sphere") {
        let m = 0;
        for (let k = 0; k < 8; k++) m = Math.max(m, fitDist((k * Math.PI) / 4, pitchA, "tight"));
        return m;
      }
      const probe = new THREE.PerspectiveCamera(VFOV, aspect, 0.1, 100);
      const pts = [...corners, crownWorld];
      const fits = (dist: number): boolean => {
        probe.position.set(Math.sin(yawA) * Math.cos(pitchA) * dist, Math.sin(pitchA) * dist, Math.cos(yawA) * Math.cos(pitchA) * dist);
        probe.lookAt(0, 0, 0);
        probe.updateMatrixWorld(true); probe.updateProjectionMatrix();
        const q = new THREE.Vector3();
        return pts.every((p) => { q.copy(p).project(probe); return Math.abs(q.x) < 0.93 && Math.abs(q.y) < 0.9; });
      };
      let lo = 2.2, hi = 12;
      for (let k = 0; k < 18; k++) { const mid = (lo + hi) / 2; if (fits(mid)) hi = mid; else lo = mid; }
      return hi;
    };
    let fit = 0, fitT = 5;
    let fitKey = "";

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch0 = 0, zoom0 = 1, moved = 0, downAt = { x: 0, y: 0 };

    const pick = (clientX: number, clientY: number): ArenaNode | null => {
      const rect = mount.getBoundingClientRect();
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      const hits = raycaster.intersectObjects(hitMeshes.map((h) => h.mesh), false);
      if (!hits.length) return null;
      return hitMeshes.find((h) => h.mesh === hits[0]!.object)?.node ?? null;
    };

    const onDown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      mount.setPointerCapture(e.pointerId);
      moved = 0; downAt = { x: e.clientX, y: e.clientY };
      if (pointers.size === 2) {
        const [a, b] = [...pointers.values()];
        pinch0 = Math.hypot(a!.x - b!.x, a!.y - b!.y); zoom0 = targetRef.current.zoom;
      }
    };
    const onMove = (e: PointerEvent) => {
      const prev = pointers.get(e.pointerId);
      if (prev) {
        if (pointers.size === 1) {
          const dx = e.clientX - prev.x, dy = e.clientY - prev.y;
          moved += Math.abs(dx) + Math.abs(dy);
          if (moved > 6) setSpinning(false);
          targetRef.current.yaw += dx * 0.009;
          targetRef.current.pitch = Math.max(-1.4, Math.min(1.45, targetRef.current.pitch + dy * 0.009));
        }
        pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
        if (pointers.size === 2 && pinch0 > 0) {
          const [a, b] = [...pointers.values()];
          const dNow = Math.hypot(a!.x - b!.x, a!.y - b!.y);
          targetRef.current.zoom = Math.max(0.42, Math.min(1.3, zoom0 * (pinch0 / Math.max(10, dNow))));
          moved = 99;
        }
      } else if (e.pointerType === "mouse") {
        setHovered(pick(e.clientX, e.clientY));
      }
    };
    const onUp = (e: PointerEvent) => {
      const wasTap = pointers.size === 1 && moved < 8 && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) < 8;
      pointers.delete(e.pointerId);
      if (pointers.size < 2) pinch0 = 0;
      if (wasTap) setPicked(pick(e.clientX, e.clientY));
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      targetRef.current.zoom = Math.max(0.42, Math.min(1.3, targetRef.current.zoom * Math.exp(e.deltaY * 0.0012)));
    };
    mount.addEventListener("pointerdown", onDown);
    mount.addEventListener("pointermove", onMove);
    mount.addEventListener("pointerup", onUp);
    mount.addEventListener("pointercancel", onUp);
    mount.addEventListener("wheel", onWheel, { passive: false });

    const resize = () => {
      const w = Math.max(1, mount.clientWidth), h = Math.max(1, mount.clientHeight);
      renderer!.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      fitKey = "";
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(mount);

    // ----- 2D labels with collision repulsion -----
    const axisAnchors: LabelSpec[] = [
      { id: "ax-x", text: "X · COST ($20 → $0.10)", pos: new THREE.Vector3(0, -1.06, 1.06), color: "#8d887c", pri: 1, kind: "axis" },
      { id: "ax-y", text: "Y · SCORE", pos: new THREE.Vector3(-1.06, 1.0, 1.06), color: "#8d887c", pri: 1, kind: "axis" },
      { id: "ax-z", text: "Z · OFFLOAD", pos: new THREE.Vector3(1.06, -1.06, 0), color: "#8d887c", pri: 1, kind: "axis" },
    ];
    const sizes = new Map<string, { w: number; h: number; text: string }>();
    const lastChoice = new Map<string, number>();
    type Rect = { l: number; t: number; r: number; b: number };
    const hit = (a: Rect, b: Rect, pad = 3) => a.l < b.r + pad && b.l < a.r + pad && a.t < b.b + pad && b.t < a.b + pad;

    const placeLabels = () => {
      const layer = labelLayerRef.current;
      if (!layer) return;
      const w = mount.clientWidth, h = mount.clientHeight;
      const { data: d } = stateRef.current;
      const specs: LabelSpec[] = [...axisAnchors];
      for (const hm of hitMeshes) {
        const n = hm.node;
        if (n.group === "crown") specs.push({ id: n.id, text: n.short, pos: hm.pos, color: n.color, pri: MAX_PRI, kind: "crown" });
        else if (n.isTip) specs.push({ id: n.id, text: n.short, pos: hm.pos, color: n.color, pri: n.group === "quality" ? 50 : n.group === "cheap" ? 49 : 48, kind: "node" });
      }
      void d;
      specs.sort((a, b) => b.pri - a.pri);

      const existing = new Map<string, HTMLElement>();
      for (const el of Array.from(layer.children) as HTMLElement[]) existing.set(el.dataset.lid ?? "", el);
      const keep = new Set<string>();
      const v = new THREE.Vector3();
      const anchors: { s: LabelSpec; x: number; y: number; ok: boolean }[] = [];
      for (const s of specs) {
        v.copy(s.pos).project(camera);
        const x = (v.x * 0.5 + 0.5) * w, y = (-v.y * 0.5 + 0.5) * h;
        anchors.push({ s, x, y, ok: v.z < 1 && x > 2 && x < w - 2 && y > 2 && y < h - 2 });
      }
      // obstacles: every node anchor (so a label never covers another node's dot)
      const placed: Rect[] = anchors.filter((a) => a.s.kind !== "axis" && a.ok).map((a) => ({ l: a.x - 9, r: a.x + 9, t: a.y - 9, b: a.y + 9 }));

      for (const a of anchors) {
        const s = a.s;
        keep.add(s.id);
        let el = existing.get(s.id);
        if (!el) {
          el = document.createElement("span");
          el.dataset.lid = s.id;
          el.className = s.kind === "crown" ? "pcc-sing-lbl is-crown" : s.kind === "axis" ? "pcc-sing-lbl is-axis" : "pcc-sing-lbl";
          layer.appendChild(el);
        }
        if (el.textContent !== s.text) el.textContent = s.text;
        el.style.color = s.color;
        let sz = sizes.get(s.id);
        if (!sz || sz.text !== s.text) { sz = { w: el.offsetWidth || 80, h: el.offsetHeight || 20, text: s.text }; sizes.set(s.id, sz); }
        if (!a.ok) { el.style.opacity = "0"; continue; }
        const hw = sz.w / 2, hh = sz.h / 2;
        const g = s.kind === "axis" ? 6 : 14;
        const cands: [number, number][] = [
          [0, -(hh + g)], [0, hh + g], [hw + g, 0], [-(hw + g), 0],
          [hw + g * 0.6, -(hh + g)], [-(hw + g * 0.6), -(hh + g)], [hw + g * 0.6, hh + g], [-(hw + g * 0.6), hh + g],
          [0, -(hh + g + 26)], [0, hh + g + 26], [hw + g + 22, -(hh + g + 12)], [-(hw + g + 22), -(hh + g + 12)],
          [hw + g + 22, hh + g + 12], [-(hw + g + 22), hh + g + 12], [0, -(hh + g + 52)], [0, hh + g + 52],
        ];
        const order = cands.map((_, i) => i);
        const last = lastChoice.get(s.id);
        if (last != null) { order.splice(order.indexOf(last), 1); order.unshift(last); }
        let chosen: { i: number; r: Rect; cx: number; cy: number } | null = null;
        for (const i of order) {
          const [ox, oy] = cands[i]!;
          const cx = a.x + ox, cy = a.y + oy;
          const r = { l: cx - hw, r: cx + hw, t: cy - hh, b: cy + hh };
          if (r.l < 3 || r.r > w - 3 || r.t < 3 || r.b > h - 3) continue;
          if (placed.some((p) => hit(r, p))) continue;
          chosen = { i, r, cx, cy };
          break;
        }
        if (!chosen) { el.style.opacity = "0"; continue; }
        lastChoice.set(s.id, chosen.i);
        placed.push(chosen.r);
        el.style.opacity = "1";
        el.style.transform = `translate(${chosen.cx.toFixed(1)}px, ${chosen.cy.toFixed(1)}px) translate(-50%, -50%)`;
      }
      for (const [k, el] of existing) if (!keep.has(k)) el.remove();
    };

    // ----- loop -----
    let rafId = 0;
    let lastSig = `${simT}|${data.liveP1Score}|${data.b2Done}`;
    let clock = 0;
    let lastT = performance.now();
    const camDir = new THREE.Vector3();
    const tmpV = new THREE.Vector3();

    const animate = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      clock += dt;
      du.uTime.value = clock;
      const st = stateRef.current;
      const curSig = `${st.simT}|${st.data.liveP1Score}|${st.data.b2Done}`;
      if (curSig !== lastSig) { lastSig = curSig; rebuildDynamic(); fitKey = ""; }
      const tg = targetRef.current;
      if (st.spinning && pointers.size === 0 && !reduced) tg.yaw += dt * 0.18;

      const k = 1 - Math.pow(0.0009, dt); // frame-rate independent damping
      yaw += (tg.yaw - yaw) * k;
      pitch += (tg.pitch - pitch) * k;
      zoom += (tg.zoom - zoom) * k;

      const key = `${tg.fit}|${camera.aspect.toFixed(3)}|${tg.fit === "tight" ? tg.yaw.toFixed(2) + tg.pitch.toFixed(2) : tg.pitch.toFixed(1)}|${st.simT}`;
      if (key !== fitKey) { fitKey = key; fitT = fitDist(tg.yaw, tg.pitch, tg.fit); if (fit === 0) fit = fitT; }
      fit += (fitT - fit) * k;
      const dist = fit * zoom;
      camera.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist);
      camera.lookAt(0, 0, 0);
      du.uNear.value = Math.max(0.1, dist - 1.9);
      du.uFar.value = dist + 1.9;

      for (const gl of [crownGlow, ...glows]) {
        if (!gl) continue;
        gl.quaternion.copy(camera.quaternion);
        (gl.material as THREE.ShaderMaterial).uniforms.uTime!.value = clock;
      }
      camera.getWorldDirection(camDir);
      if (crownShell) crownShell.scale.setScalar(1 + (reduced ? 0 : 0.05 * Math.sin(clock * 1.8)));
      if (crownRing && !reduced) { crownRing.rotation.z += dt * 0.9; crownRing.rotation.y += dt * 0.4; }
      rings.forEach((r, i) => {
        const s = reduced ? 1 : 1 + 0.06 * Math.sin(clock * 1.4 - i * 0.7);
        r.scale.setScalar(s);
      });

      // gravitational streams: accelerate toward the crown while swirling around the pull line
      for (const s of streams) {
        const pos = s.pts.geometry.getAttribute("position") as THREE.BufferAttribute;
        const ph = s.pts.geometry.getAttribute("aPhase") as THREE.BufferAttribute;
        const axis = tmpV.copy(s.to).sub(s.from);
        const len = axis.length();
        axis.normalize();
        const side = new THREE.Vector3().crossVectors(axis, new THREE.Vector3(0, 1, 0)).normalize();
        const up = new THREE.Vector3().crossVectors(axis, side).normalize();
        for (let i = 0; i < s.n; i++) {
          const raw = reduced ? i / s.n : (clock * s.speed + i / s.n + s.seed) % 1;
          const e = Math.pow(raw, 2.1);
          const spiral = s.swirl * (1 - e) * Math.sin(raw * Math.PI);
          const a = raw * 9 + i * 2.399;
          pos.setXYZ(i,
            s.from.x + axis.x * len * e + (side.x * Math.cos(a) + up.x * Math.sin(a)) * spiral,
            s.from.y + axis.y * len * e + (side.y * Math.cos(a) + up.y * Math.sin(a)) * spiral,
            s.from.z + axis.z * len * e + (side.z * Math.cos(a) + up.z * Math.sin(a)) * spiral);
          ph.setX(i, raw);
        }
        pos.needsUpdate = true; ph.needsUpdate = true;
        (s.pts.material as THREE.ShaderMaterial).uniforms.uScale!.value = renderer!.domElement.height / 0.768;
      }

      renderer!.render(scene, camera);
      placeLabels();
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
      disposeGroup(dynGroup);
      renderer?.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const hudCostOk = data.hudCost <= 1.0;
  const gates = [
    { n: 1, title: "Break the G=0 structural cliff", val: `P1 ${data.liveP1Score.toFixed(3)} · 0 cliff calls`, pct: 1, done: true, color: "var(--cy)" },
    { n: 2, title: "Side quest · Golden Ref (train_15)", val: `${data.b2Done} / ${data.taskTotal} ≥ 0.90 · 8 s · $0`, pct: data.b2Done / data.taskTotal, done: data.b2Done >= data.taskTotal, color: "#9be36b" },
    { n: 3, title: "Slay the hardest boss · Wind Diaphragm", val: `${data.b3Score.toFixed(3)} of 0.90 · 1.6 s`, pct: Math.min(1, data.b3Score / 0.9), done: data.b3Score >= 0.9, color: "var(--gold)" },
    { n: 4, title: "Cheap-model parity (< $1 / task)", val: `Hydrogen ${data.liveHydScore.toFixed(2)} @ $${data.hudCost.toFixed(2)}`, pct: Math.max(0, Math.min(1, Math.log10(18.13 / data.hudCost) / Math.log10(18.13))), done: hudCostOk, color: "#6ea8ff" },
    { n: 5, title: "Final crown · sealed 7-holdout + 2nd family", val: simT > 0.85 ? "UNLOCKED (simulated)" : "7 / 7 sealed · ready", pct: simT, done: simT > 0.85, color: "#b79cff" },
  ];
  const clearedCount = gates.filter((g) => g.done).length;
  const activeGate = gates.find((g) => !g.done)?.n ?? 0;
  const inspect = hovered ?? picked;

  return (
    <section className="pcc-sing" data-testid="singularity-lens" data-theme={theme.id} aria-label="3D Pareto Singularity Arena">
      <div className="pcc-sing-hud">
        <div className="pcc-sing-kpi">
          <span>Singularity lock</span>
          <b className="is-gold">{data.convPct}%</b>
          <small>{simT > 0.8 ? "All vectors converged" : "3 vectors pulling to apex"}</small>
        </div>
        <div className="pcc-sing-kpi">
          <span>Frontier quality · Y</span>
          <b className="is-cy">{data.hudQual.toFixed(3)}</b>
          <small>+{Math.max(0, data.hudQual - 0.525).toFixed(2)} over Stock Hermes</small>
        </div>
        <div className="pcc-sing-kpi">
          <span>Target unit cost · X</span>
          <b>${data.hudCost.toFixed(2)}</b>
          <small>{Math.round(18.13 / data.hudCost)}× cheaper than the field top</small>
        </div>
        <div className="pcc-sing-kpi">
          <span>Live GCP burn</span>
          <b>{data.burnHr != null ? `$${data.burnHr.toFixed(0)}/hr` : "—"}</b>
          <small>{data.pacePct != null ? `${data.pacePct.toFixed(0)}% Dec 20 pace` : "no live burn in snapshot"}</small>
        </div>
      </div>

      <div className="pcc-sing-stagecard">
        <div className="pcc-sing-bar">
          <div className="pcc-sing-title">
            <h3>3D Pareto Singularity Arena</h3>
            <span className="pcc-sing-pill">{simT > 0 ? "SIMULATED" : "MEASURED NOW"}</span>
            <span className="pcc-sing-pill is-mute">{rendererKind === "webgl" ? `Look ${theme.id.toUpperCase()} · ${theme.name}` : "2D fallback"}</span>
          </div>
          <div className="pcc-sing-ctrls" role="group" aria-label="3D camera presets">
            {([["iso", "3D Orbit"], ["xy", "XY"], ["yz", "YZ"], ["xz", "XZ"]] as [CamPreset, string][]).map(([k, lbl]) => (
              <button key={k} className={cam === k ? "on" : ""} aria-pressed={cam === k} onClick={() => setCam(k)}>{lbl}</button>
            ))}
            <button className={spinning ? "on" : ""} aria-pressed={spinning} onClick={() => setSpinning((s) => !s)}>{spinning ? "Spin on" : "Spin off"}</button>
          </div>
        </div>

        <div className="pcc-sing-viewport" style={{ background: theme.stageBg }}>
          <div ref={mountRef} className="pcc-sing-canvas" />
          <div ref={labelLayerRef} className="pcc-sing-labels" aria-hidden="true" />
        </div>

        <div className="pcc-sing-inspect" data-testid="sing-inspect" aria-live="polite">
          {inspect ? (
            <>
              <i style={{ background: inspect.color }} />
              <div className="pcc-sing-inspect-main">
                <strong>{inspect.name}{inspect.simulated ? " · simulated" : ""}</strong>
                <span>{inspect.detail}</span>
              </div>
              <dl>
                <div><dt>Score</dt><dd>{inspect.score.toFixed(3)}</dd></div>
                <div><dt>$ / task</dt><dd>${inspect.usd.toFixed(2)}</dd></div>
                <div><dt>Offload</dt><dd>{Math.round(inspect.offload * 100)}%</dd></div>
              </dl>
            </>
          ) : (
            <div className="pcc-sing-inspect-main">
              <strong>Drag to orbit · pinch or scroll to zoom</strong>
              <span>Hover or tap any node to read its score, $/task and kernel offload.</span>
            </div>
          )}
        </div>

        <div className="pcc-sing-legend">
          <span><i style={{ background: "#" + theme.crown.toString(16).padStart(6, "0") }} />★ Singularity (≥0.95, ≤$0.40)</span>
          <span><i style={{ background: "#" + theme.quality.toString(16).padStart(6, "0") }} />Main · Profile tournament</span>
          <span><i style={{ background: "#" + theme.cheap.toString(16).padStart(6, "0") }} />Main · Cheap-model parity</span>
          <span><i style={{ background: "#" + theme.ref.toString(16).padStart(6, "0") }} />Side · Golden Ref</span>
          <span><i style={{ background: "#" + theme.comp.toString(16).padStart(6, "0") }} />Hidden-56 field</span>
        </div>

        <div className="pcc-sing-slider">
          <div className="pcc-sing-slider-ends">
            <button className={simPct === 0 ? "on" : ""} onClick={() => setSimPct(0)}>LIVE TODAY</button>
            <b>{simPct === 0 ? "Measured now" : `Moonshot sim +${simPct}%`}</b>
            <button className={simPct === 100 ? "on" : ""} onClick={() => setSimPct(100)}>MOONSHOT SIM</button>
          </div>
          <div className="pcc-sing-track">
            <input id="pcc-sim-range" aria-label="Live today to moonshot simulation" type="range" min={0} max={100} step={1} value={simPct} onChange={(e) => setSimPct(Number(e.target.value))} />
            <div className="pcc-sing-ticks" aria-hidden="true">
              {[0, 25, 50, 75, 100].map((t) => <i key={t} className={simPct >= t ? "on" : ""} />)}
            </div>
          </div>
        </div>
      </div>

      <article className="pcc-card pcc-gates">
        <div className="pcc-sing-sechead">
          <h2>Boss gates</h2>
          <span>{clearedCount} / 5 CLEARED{activeGate ? ` · NOW GATE ${activeGate}` : ""}</span>
        </div>
        <ol className="pcc-gate-rail">
          {gates.map((g) => (
            <li key={g.n} className={`pcc-gate${g.done ? " is-done" : g.n === activeGate ? " is-active" : ""}`}>
              <div className="pcc-gate-top">
                <Ring pct={g.pct} color={g.color} />
                <em>{g.done ? "✓" : g.n}</em>
              </div>
              <b>{g.title}</b>
              <small>{g.val}</small>
              <span className="pcc-gate-state">{g.done ? "CLEARED" : g.n === activeGate ? "ACTIVE" : "SEALED"}</span>
            </li>
          ))}
        </ol>
      </article>

      <div className="pcc-sing-grid">
        <article className="pcc-card">
          <div className="pcc-sing-sechead"><h2>Side quest</h2><span>NON-SUBMISSION REFERENCE</span></div>
          <div className="pcc-side">
            <div className="pcc-side-big"><b>{data.b2Done}<small> / {data.taskTotal}</small></b><span>train_15 ≥ 0.90</span></div>
            <p>Golden Ref solves {data.b2Done} of {data.taskTotal} in 7–8 s at $0. It proves the kernels, it never ships. Its tools (highspy, Cholesky, FTS5, fitz) become the reusable library the main quest distils.</p>
          </div>
        </article>

        <article className="pcc-card">
          <div className="pcc-sing-sechead"><h2>Main-quest distillation funnel</h2><span>0 WEIGHT TRAINING</span></div>
          <ol className="pcc-funnel">
            <li style={{ width: "100%" }}><em>M1</em><div><b>50 profiles</b><small>≤1 KB rules + tool contracts, mass-distilled on Studio</small></div><span>$0 GCP</span></li>
            <li style={{ width: "78%" }}><em>M2</em><div><b>Lazy glance → top 5</b><small>pre-screen generality, novelty, G=0 coverage</small></div><span>50 → 5</span></li>
            <li style={{ width: "58%" }}><em>M3</em><div><b>Hard-boss duel</b><small>beat P1 ({data.liveP1Score.toFixed(2)}) · low→high effort in one model</small></div><span>5 → 1</span></li>
            <li style={{ width: "40%" }} className="is-crown"><em>★</em><div><b>P5 crown</b></div><span>{simT > 0 ? `${data.hudQual.toFixed(2)} sim` : "target"}</span></li>
          </ol>
        </article>
      </div>

      {data.kaggle.length > 0 && (
        <article className="pcc-card pcc-sing-lb">
          <div className="pcc-sing-sechead">
            <h3>Live Kaggle scoreboard</h3>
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
        </article>
      )}
    </section>
  );
}
