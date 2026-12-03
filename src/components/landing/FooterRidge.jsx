// src/components/landing/FooterRidge.jsx
// The band of mountains, mist clouds and night sky along the top of the footer.
// Four ridge/cloud layers drift slowly from right to left across seamless
// 1800px tiles. Behind them sits a clear cold night sky (no Milky Way): calm
// stars with slow, sporadic twinkling, plus an occasional shooting star (5%
// probability per check while visible). Respects prefers-reduced-motion.
'use client';

import { useEffect, useRef } from 'react';

const T = 1800;   // one tile, px
const H = 150;    // the ridge SVG height, px
const COPIES = 3; // enough to cover wide screens while sliding one tile
const SHOOTING_STAR_PROB = 0.05; // 5% chance per interval check
const CHECK_INTERVAL_MS = 1800;

/** A ridge line that repeats every tile: k peaks per tile for each wave, sharpened. */
function ridgePath({ base, waves, sharp = 1.6, step = 6 }) {
  const pts = [];
  for (let x = 0; x <= T * COPIES; x += step) {
    let y = base;
    for (const [amp, k, phase] of waves) {
      const s = 1 - Math.abs(Math.sin((Math.PI * k * x) / T + phase));
      y -= amp * s ** sharp;
    }
    pts.push(`${x},${y.toFixed(1)}`);
  }
  return `M0,${H} L${pts.join(' L')} L${T * COPIES},${H} Z`;
}

/** Puffs of a flat mountain mist cloud: [dx, dy, rx, ry] around its centre. */
const PUFFS = [[0, 0, 46, 13], [-38, 5, 30, 9], [34, 4, 36, 10], [8, -8, 26, 10], [70, 7, 22, 6]];
function clouds(list) {
  const out = [];
  for (let c = 0; c < COPIES; c += 1) {
    list.forEach(([x, y, s], i) => {
      PUFFS.forEach(([dx, dy, rx, ry], j) => out.push(
        <ellipse key={`${c}-${i}-${j}`} cx={c * T + x + dx * s} cy={y + dy * s} rx={rx * s} ry={ry * s} />,
      ));
    });
  }
  return out;
}

const LAYERS = [
  { key: 'clouds-far', dur: 190, el: <g className="lp-ridge__cloud is-far">{clouds([[140, 26, 0.9], [620, 16, 1.2], [1090, 30, 0.8], [1480, 20, 1]])}</g> },
  { key: 'far', dur: 150, el: <path className="lp-ridge__far" d={ridgePath({ base: 128, waves: [[44, 3, 0.4], [30, 7, 1.9], [12, 13, 0.7], [4, 31, 2.4]], sharp: 1.6 })} /> },
  { key: 'mid', dur: 95, el: <path className="lp-ridge__mid" d={ridgePath({ base: 146, waves: [[30, 4, 2.6], [20, 9, 0.2], [7, 19, 1.3]], sharp: 1.5 })} /> },
  { key: 'near', dur: 48, el: <path className="lp-ridge__near" d={ridgePath({ base: H + 4, waves: [[16, 3, 1.1], [10, 7, 2.9], [4, 17, 0.5]], sharp: 1.1 })} /> },
];

/** Deterministic seeded PRNG so SSR and client hydration match identically. */
function seeded(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const SKY_W = 1800;
const SKY_H = 190;

const { STATIC_STARS, TWINKLE_STARS } = (() => {
  const rnd = seeded(19);
  const steady = [];
  const twinkle = [];
  for (let i = 0; i < 165; i += 1) {
    const x = rnd() * SKY_W;
    // Gently favour the upper sky so stars fade naturally toward the misty horizon
    const y = (rnd() ** 1.18) * 148 + 4;
    const bright = rnd() > 0.92;
    const r = bright ? 1.05 + rnd() * 0.5 : 0.42 + rnd() * 0.52;
    const baseO = (bright ? 0.55 + rnd() * 0.35 : 0.22 + rnd() * 0.42) * (1 - (y / 190) * 0.28);

    // ~34% of stars twinkle slowly and sporadically on long, staggered cycles
    if (rnd() < 0.34) {
      const dur = 10 + rnd() * 14; // 10s–24s cycle (slow & sporadic)
      const delay = -(rnd() * 24);
      const lo = Math.max(0.06, baseO * (0.18 + rnd() * 0.22));
      const hi = Math.min(1, baseO * (1.35 + rnd() * 0.45));
      twinkle.push({ x, y, r, o: baseO, lo, hi, dur, delay });
    } else {
      steady.push({ x, y, r, o: baseO });
    }
  }
  return { STATIC_STARS: steady, TWINKLE_STARS: twinkle };
})();

function NightSky({ meteorRef }) {
  return (
    <svg className="lp-ridge__sky" viewBox={`0 0 ${SKY_W} ${SKY_H}`} preserveAspectRatio="xMidYMax slice" focusable="false">
      <defs>
        <linearGradient id="lp-meteor-tail" gradientUnits="userSpaceOnUse" x1="-120" y1="0" x2="0" y2="0">
          <stop offset="0%" stopColor="#9bb2c9" stopOpacity="0" />
          <stop offset="62%" stopColor="#c8dae8" stopOpacity="0.42" />
          <stop offset="100%" stopColor="#f2f7fb" stopOpacity="0.96" />
        </linearGradient>
      </defs>
      <g className="lp-ridge__stars">
        {STATIC_STARS.map((st, i) => (
          <circle
            key={`s-${i}`}
            cx={st.x.toFixed(1)}
            cy={st.y.toFixed(1)}
            r={st.r.toFixed(2)}
            opacity={st.o.toFixed(2)}
          />
        ))}
        {TWINKLE_STARS.map((st, i) => (
          <circle
            key={`t-${i}`}
            className="lp-ridge__star-twinkle"
            cx={st.x.toFixed(1)}
            cy={st.y.toFixed(1)}
            r={st.r.toFixed(2)}
            style={{
              '--st-o': st.o.toFixed(2),
              '--st-lo': st.lo.toFixed(2),
              '--st-hi': st.hi.toFixed(2),
              '--st-dur': `${st.dur.toFixed(1)}s`,
              '--st-delay': `${st.delay.toFixed(1)}s`,
            }}
          />
        ))}
      </g>
      <g ref={meteorRef} className="lp-ridge__meteor">
        <line x1="-120" y1="0" x2="0" y2="0" stroke="url(#lp-meteor-tail)" strokeWidth="1.35" strokeLinecap="round" />
        <circle cx="0" cy="0" r="1.25" fill="#f4f8fc" />
      </g>
    </svg>
  );
}

export default function FooterRidge() {
  const wrapRef = useRef(null);
  const meteorRef = useRef(null);

  useEffect(() => {
    const wrap = wrapRef.current;
    const meteor = meteorRef.current;
    if (!wrap || !meteor || typeof meteor.animate !== 'function') return undefined;

    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    let inView = true;
    let activeAnim = null;

    const launchShootingStar = () => {
      if (reduceMotion.matches || activeAnim) return;

      const goLeft = Math.random() < 0.45;
      const baseDeg = 15 + Math.random() * 15; // shallow 15°–30° descent
      const deg = goLeft ? 180 - baseDeg : baseDeg;
      const rad = (deg * Math.PI) / 180;

      const x0 = goLeft
        ? 420 + Math.random() * 1180
        : 200 + Math.random() * 1180;
      const y0 = 12 + Math.random() * 44;
      const dist = 190 + Math.random() * 120;
      const dx = Math.cos(rad) * dist;
      const dy = Math.sin(rad) * dist;
      const duration = 850 + Math.random() * 420;

      activeAnim = meteor.animate(
        [
          {
            transform: `translate(${x0.toFixed(1)}px, ${y0.toFixed(1)}px) rotate(${deg.toFixed(1)}deg) scaleX(0.3)`,
            opacity: 0,
            offset: 0,
          },
          {
            transform: `translate(${(x0 + dx * 0.2).toFixed(1)}px, ${(y0 + dy * 0.2).toFixed(1)}px) rotate(${deg.toFixed(1)}deg) scaleX(1)`,
            opacity: 0.95,
            offset: 0.2,
          },
          {
            transform: `translate(${(x0 + dx * 0.78).toFixed(1)}px, ${(y0 + dy * 0.78).toFixed(1)}px) rotate(${deg.toFixed(1)}deg) scaleX(0.88)`,
            opacity: 0.65,
            offset: 0.78,
          },
          {
            transform: `translate(${(x0 + dx).toFixed(1)}px, ${(y0 + dy).toFixed(1)}px) rotate(${deg.toFixed(1)}deg) scaleX(0.25)`,
            opacity: 0,
            offset: 1,
          },
        ],
        { duration, easing: 'cubic-bezier(0.22, 0.61, 0.36, 1)', fill: 'forwards' },
      );

      const clear = () => {
        activeAnim = null;
      };
      activeAnim.onfinish = clear;
      activeAnim.oncancel = clear;
    };

    const obs = typeof IntersectionObserver !== 'undefined'
      ? new IntersectionObserver(
        (entries) => {
          inView = entries.some((e) => e.isIntersecting);
        },
        { threshold: 0.05 },
      )
      : null;
    if (obs) obs.observe(wrap);

    const timer = window.setInterval(() => {
      if (!inView || document.hidden || reduceMotion.matches || activeAnim) return;
      if (Math.random() < SHOOTING_STAR_PROB) {
        launchShootingStar();
      }
    }, CHECK_INTERVAL_MS);

    return () => {
      window.clearInterval(timer);
      if (obs) obs.disconnect();
      if (activeAnim) activeAnim.cancel();
    };
  }, []);

  return (
    <div ref={wrapRef} className="lp-ridge" aria-hidden="true">
      <NightSky meteorRef={meteorRef} />
      {LAYERS.map((l) => (
        <svg
          key={l.key}
          className="lp-ridge__layer"
          style={{ '--lp-ridge-dur': `${l.dur}s` }}
          width={T * COPIES}
          height={H}
          viewBox={`0 0 ${T * COPIES} ${H}`}
          focusable="false"
        >
          {l.el}
        </svg>
      ))}
    </div>
  );
}
