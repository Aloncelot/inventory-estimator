// src/components/landing/HouseAssembly.jsx
// "From the plans to the jobsite": a house goes up on its own, beginning with
// the grey concrete foundation (cimentación) materializing smoothly from
// particles, followed in order by exterior wall panels, interior wall panels,
// walls sheathing, gables, gables sheathing, trusses, roof sheathing, and
// exterior windows and exterior doors. Finished, it stands, dissolves into
// rising grains, fades out, and reforms out of particles again with no jump.
'use client';

import { useEffect, useRef, useState } from 'react';
import { loadThree } from '@/lib/three';
import {
  sceneColors,
  wallGeometry,
  floorGrid,
  addLights,
  colorize,
  mergeAt,
  sampleSurface,
  erosionUniforms,
  solidMaterial,
  grainsMaterial,
  grainsGeometry,
} from './wallScene';
import { housePieces, stepFor } from './house';

const FORM_S = 2.4;         // particles fading in & coalescing into the grey concrete foundation
const BUILD_S = 19.6;       // walls, sheathing, gables, trusses, roof, windows & doors
const HOLD_S = 9.0;         // standing, finished
const GONE_S = 1.7;         // coming apart into grains
const FADE_S = 1.5;         // the grains rising and fading before the next particle reform
const TOTAL_BUILD_S = FORM_S + BUILD_S;
const CYCLE = TOTAL_BUILD_S + HOLD_S + GONE_S + FADE_S;

const easeOut = (t) => 1 - (1 - t) ** 3;
const ease = (t) => t * t * (3 - 2 * t);
const clamp01 = (t) => Math.min(1, Math.max(0, t));

export default function HouseAssembly({ steps }) {
  const sectionRef = useRef(null);
  const canvasRef = useRef(null);
  const [step, setStep] = useState(-1);
  const [live, setLive] = useState(false);

  useEffect(() => {
    const section = sectionRef.current;
    const canvas = canvasRef.current;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    let disposed = false;
    let cleanup = () => {};

    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      loadThree().then((THREE) => { if (!disposed) build(THREE); }).catch(() => {});
    }, { rootMargin: '600px 0px' });
    near.observe(section);

    function build(THREE) {
      let renderer;
      try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true }); } catch { return; }
      const colors = sceneColors(canvas);
      const small = window.innerWidth < 760;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      renderer.setPixelRatio(dpr);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(32, 1, 0.5, 400);
      addLights(THREE, scene);
      const grid = floorGrid(THREE, colors);
      grid.scale.setScalar(1.6);
      scene.add(grid);

      // ---- the pieces ------------------------------------------------------
      const { pieces, deck } = housePieces();
      const mat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0.02 });
      const cache = new Map();
      const geometryOf = (p) => {
        const key = p.framed || (p.box ? `box:${p.box.join(',')}` : `poly:${JSON.stringify(p.poly)}`);
        if (cache.has(key)) return cache.get(key);
        let g;
        if (p.framed) g = wallGeometry(THREE, p.framed, colors);
        else if (p.box) g = colorize(THREE, new THREE.BoxGeometry(...p.box), colors.osb);
        else {
          const shape = new THREE.Shape(p.poly.map(([x, y]) => new THREE.Vector2(x, y)));
          g = colorize(THREE, new THREE.ExtrudeGeometry(shape, { depth: 7 / 16 / 12, bevelEnabled: false }), colors.osb);
        }
        cache.set(key, g);
        return g;
      };
      const objects = pieces.map((p) => {
        const m = new THREE.Mesh(geometryOf(p), mat);
        m.visible = false;
        scene.add(m);
        return { p, m };
      });

      // ---- grey concrete foundation (footing + slab) -----------------------
      const footH = deck.h * 0.32;
      const slabH = deck.h - footH;
      const footRaw = colorize(THREE, new THREE.BoxGeometry(deck.w + 0.65, footH, deck.d + 0.65), colors.footing);
      const slabRaw = colorize(THREE, new THREE.BoxGeometry(deck.w, slabH, deck.d), colors.concrete);
      const deckGeo = mergeAt(THREE, [
        { geometry: footRaw, matrix: new THREE.Matrix4().makeTranslation(0, footH / 2, 0) },
        { geometry: slabRaw, matrix: new THREE.Matrix4().makeTranslation(0, footH + slabH / 2, 0) },
      ]);
      footRaw.dispose();
      slabRaw.dispose();

      // Foundation materializes out of particles at the start of every cycle
      const deckShared = erosionUniforms(THREE, (deck.w + 0.65) / 2 + 0.4);
      deckShared.uRadius.value = 0.001;
      deckShared.uBuilt.value = 0;
      const deckSolid = new THREE.Mesh(deckGeo, solidMaterial(THREE, deckShared));
      scene.add(deckSolid);

      const DECK_COUNT = small ? 5500 : 11000;
      const deckSmp = sampleSurface(deckGeo, DECK_COUNT, 13);
      const deckGrainsGeo = grainsGeometry(THREE, DECK_COUNT);
      for (const [slot, arr] of [['aHomeA', deckSmp.pos], ['aNormA', deckSmp.nor], ['aHomeB', deckSmp.pos], ['aNormB', deckSmp.nor]]) {
        deckGrainsGeo.attributes[slot].array.set(arr);
      }
      const deckGrainsMat = grainsMaterial(THREE, deckShared, colors, dpr);
      deckGrainsMat.uniforms.uReach.value = 2.4;
      deckGrainsMat.uniforms.uSize.value *= 1.15;
      const deckGrains = new THREE.Points(deckGrainsGeo, deckGrainsMat);
      deckGrains.frustumCulled = false;
      scene.add(deckGrains);

      const outline = new THREE.LineSegments(
        new THREE.EdgesGeometry(new THREE.PlaneGeometry(deck.w - 0.6, deck.d - 0.6)),
        new THREE.LineBasicMaterial({ color: colors.grain, transparent: true }),
      );
      outline.rotation.x = -Math.PI / 2;
      outline.position.y = deck.h + 0.02;
      scene.add(outline);

      // ---- the finished house as one surface, for coming apart ---------------
      const place = new THREE.Object3D();
      const finalMatrix = (p) => {
        place.position.set(...p.pos);
        place.rotation.set(p.rx || 0, p.ry || 0, 0, 'YXZ');
        place.updateMatrix();
        return place.matrix.clone();
      };
      const identity = new THREE.Matrix4();
      const whole = mergeAt(THREE, [
        { geometry: deckGeo, matrix: identity },
        ...pieces.map((p) => ({ geometry: geometryOf(p), matrix: finalMatrix(p) })),
      ]);
      const shared = erosionUniforms(THREE, 15.5);
      shared.uRadius.value = 0.001;
      const G = shared.uGone;
      const solid = new THREE.Mesh(whole, solidMaterial(THREE, { ...shared, uBuilt: { value: 2 } }));
      solid.visible = false;
      scene.add(solid);
      const COUNT = small ? 14000 : 30000;
      const smp = sampleSurface(whole, COUNT, 7);
      const grainsGeo = grainsGeometry(THREE, COUNT);
      for (const [slot, arr] of [['aHomeA', smp.pos], ['aNormA', smp.nor], ['aHomeB', smp.pos], ['aNormB', smp.nor]]) {
        grainsGeo.attributes[slot].array.set(arr);
      }
      const grainsMat = grainsMaterial(THREE, { ...shared, uBuilt: { value: 2 } }, colors, dpr);
      grainsMat.uniforms.uReach.value = 3;
      grainsMat.uniforms.uSize.value *= 1.2;
      const grains = new THREE.Points(grainsGeo, grainsMat);
      grains.frustumCulled = false;
      grains.visible = false;
      scene.add(grains);

      // ---- sizing --------------------------------------------------------------
      let wide = true;
      const resize = () => {
        const r = canvas.getBoundingClientRect();
        const W = Math.max(1, r.width);
        const H = Math.max(1, r.height);
        wide = W >= 900;
        renderer.setSize(W, H, false);
        camera.aspect = W / H;
        const dx = wide ? W * 0.17 : 0;
        const dy = wide ? 0 : H * 0.06;
        camera.setViewOffset(W + 2 * dx, H + 2 * dy, 0, 2 * dy, W, H);
        camera.updateProjectionMatrix();
        const ptScale = H / (2 * Math.tan((camera.fov * Math.PI) / 360)) / 2.2;
        grainsMat.uniforms.uScale.value = ptScale;
        deckGrainsMat.uniforms.uScale.value = ptScale;
      };

      // ---- one frame at time t of the cycle --------------------------------------
      let lastStep = -2;
      const draw = (t, clock) => {
        const overallP = clamp01(t / TOTAL_BUILD_S);
        const formF = clamp01(t / FORM_S);
        const buildP = clamp01((t - FORM_S) / BUILD_S);
        const goneT = t - TOTAL_BUILD_S - HOLD_S;
        const apart = goneT > 0;

        // 1. Foundation (cimentación): fades in as particles and coalesces smoothly
        const forming = !apart && t < FORM_S;
        deckSolid.visible = !apart;
        deckGrains.visible = forming;
        if (forming) {
          deckShared.uBuilt.value = ease(clamp01((formF - 0.18) / 0.80)) * 1.08;
          deckGrainsMat.uniforms.uFade.value = ease(clamp01(formF / 0.28));
          deckGrainsMat.uniforms.uLift.value = (1 - easeOut(clamp01(formF / 0.88))) * 1.7;
          deckGrainsMat.uniforms.uTime.value = clock;
        } else {
          deckShared.uBuilt.value = 2;
        }

        // Chalk layout outline appears as the concrete slab finishes forming
        outline.material.opacity = clamp01((formF - 0.72) / 0.28) * (1 - clamp01((buildP - 0.20) / 0.09)) * 0.85;
        outline.visible = !apart && outline.material.opacity > 0.01;

        // 2..9. Walls, sheathing, gables, trusses, roof sheathing, windows & doors
        for (const { p: piece, m } of objects) {
          const [a, b] = piece.at;
          const k = t < FORM_S ? 0 : clamp01((buildP - a) / (b - a));
          m.visible = !apart && k > 0;
          if (!m.visible) continue;
          const e = easeOut(k);
          const spin = piece.spin ?? 0.5;
          m.position.set(
            piece.pos[0] + piece.from[0] * (1 - e),
            piece.pos[1] + piece.from[1] * (1 - e),
            piece.pos[2] + piece.from[2] * (1 - e),
          );
          m.rotation.set(piece.rx || 0, (piece.ry || 0) + (1 - e) * spin, 0, 'YXZ');
        }

        // Coming apart: the whole house turns to grains, which rise and fade to 0
        solid.visible = apart && goneT < GONE_S;
        grains.visible = apart;
        G.value = apart ? clamp01(goneT / GONE_S) * 1.15 : 0;
        grainsMat.uniforms.uFade.value = 1 - clamp01((goneT - GONE_S * 0.55) / FADE_S);
        grainsMat.uniforms.uLift.value = apart ? goneT * 1.6 : 0;
        grainsMat.uniforms.uTime.value = clock;

        // Camera: over the foundation, round to three-quarters, slow orbit while
        // standing, and seamlessly back to the exact start while grains fade
        let q = ease(overallP);
        let orbit = 0;
        if (t > TOTAL_BUILD_S) orbit = (Math.min(t, TOTAL_BUILD_S + HOLD_S) - TOTAL_BUILD_S) * 0.025;
        if (apart) {
          const back = ease(clamp01(goneT / (GONE_S + FADE_S)));
          q = 1 - back;
          orbit *= 1 - back;
        }
        const narrow = Math.max(1, (wide ? 1.75 : 1.45) / camera.aspect);
        const ang = 0.95 - 1.45 * q - orbit;
        const radius = narrow * ((wide ? 80 : 74) - 14 * clamp01(q * 1.4) + 8 * clamp01((q - 0.82) / 0.18));
        const height = (44 - 24 * q) * narrow;
        camera.position.set(Math.sin(ang) * radius, height, Math.cos(ang) * radius);
        camera.lookAt(0, 5, 0);
        renderer.render(scene, camera);

        const s = apart ? 4 : stepFor(overallP);
        if (s !== lastStep) { lastStep = s; setStep(s); }
      };

      // ---- the clock: advances only while the section is on screen --------------
      let t = 0;
      let raf = 0;
      let last = 0;
      let onScreen = false;
      const frame = (now) => {
        raf = 0;
        const dt = last ? Math.min(0.05, (now - last) / 1000) : 0;
        last = now;
        if (reduce.matches) { draw(TOTAL_BUILD_S, now / 1000); last = 0; return; }
        t += dt;
        if (t >= CYCLE) t -= CYCLE;
        draw(t, now / 1000);
        if (onScreen && !document.hidden) raf = requestAnimationFrame(frame); else last = 0;
      };
      const kick = () => { if (!raf) raf = requestAnimationFrame(frame); };
      const io = new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen) kick(); }, { threshold: 0.05 });
      io.observe(section);
      const onVis = () => { if (!document.hidden) kick(); };
      document.addEventListener('visibilitychange', onVis);
      const ro = new ResizeObserver(() => { resize(); kick(); });
      ro.observe(canvas);
      const onReduce = () => { setLive(!reduce.matches); kick(); };
      reduce.addEventListener('change', onReduce);
      resize();
      setLive(!reduce.matches);
      kick();

      cleanup = () => {
        cancelAnimationFrame(raf);
        io.disconnect();
        ro.disconnect();
        document.removeEventListener('visibilitychange', onVis);
        reduce.removeEventListener('change', onReduce);
        cache.forEach((g) => g.dispose());
        deckGeo.dispose();
        deckGrainsGeo.dispose();
        whole.dispose();
        grainsGeo.dispose();
        mat.dispose();
        deckSolid.material.dispose();
        deckGrainsMat.dispose();
        grainsMat.dispose();
        solid.material.dispose();
        outline.geometry.dispose();
        outline.material.dispose();
        grid.geometry.dispose();
        grid.material.dispose();
        renderer.dispose();
      };
    }

    return () => { disposed = true; near.disconnect(); cleanup(); };
  }, []);

  return (
    <section className={`lp-raise${live ? ' is-live' : ''}`} id="how" aria-labelledby="how-h" ref={sectionRef}>
      <canvas ref={canvasRef} className="lp-raise__canvas" aria-hidden="true" />
      <div className="lp-raise__haze" aria-hidden="true" />
      <div className="lp-wrap lp-raise__copy">
        <div className="lp-glass">
          <h2 id="how-h">From the plans to the jobsite</h2>
          <p>Every job follows the same five steps, in one place, with the same numbers all the way through.</p>
          <ol className="lp-raise__steps">
            {steps.map(([title, desc], i) => (
              <li key={title} className={live ? (i === step ? 'is-on' : i < step ? 'is-done' : '') : ''} aria-current={live && i === step ? 'step' : undefined}>
                <span className="lp-raise__n" aria-hidden="true">{i + 1}</span>
                <h3>{title}</h3>
                <p>{desc}</p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
