import type { CSSProperties } from "react";

// A small animated scene for the Customers card when no one is on the store right now,
// to keep it upbeat: the shop with its "OPEN" sign swinging, "reach" rings spreading
// out from it, little customers popping up around it and walking towards the door, and
// a heart floating up now and then. Motion lives in admin.css (.c24-reach-*); with
// "reduce motion" on it settles into a still picture (rings faint, people in place).

const PEOPLE = [
  // x, y, colour, how far it walks towards the shop, delay (s)
  { x: 14, y: 34, color: "#fc6c26", dx: 10, dy: 6, delay: 0 },
  { x: 106, y: 32, color: "#10b981", dx: -10, dy: 7, delay: 1 },
  { x: 106, y: 72, color: "#6366f1", dx: -10, dy: -2, delay: 2 },
  { x: 14, y: 72, color: "#f59e0b", dx: 10, dy: -2, delay: 3 },
];

function Person({ x, y, color }: { x: number; y: number; color: string }) {
  return (
    <>
      <circle cx={x} cy={y - 5} r={4.2} fill={color} />
      <path d={`M${x - 6.5} ${y + 6} a6.5 6.5 0 0 1 13 0 z`} fill={color} />
    </>
  );
}

export default function StoreReachArt({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="2 14 116 72" className={className} aria-hidden>
      {/* Reach rings */}
      {[0, 1, 2].map((i) => (
        <circle
          key={i}
          cx={60}
          cy={57}
          r={31}
          fill="none"
          stroke="#10b981"
          strokeWidth={1.2}
          className="c24-reach-wave"
          style={{ animationDelay: `${i}s` }}
        />
      ))}

      {/* Customers on their way */}
      {PEOPLE.map((p) => (
        <g
          key={p.color}
          className="c24-reach-person"
          style={
            {
              animationDelay: `${p.delay}s`,
              "--dx": `${p.dx}px`,
              "--dy": `${p.dy}px`,
            } as CSSProperties
          }
        >
          <Person x={p.x} y={p.y} color={p.color} />
        </g>
      ))}

      {/* The shop */}
      <rect x={40} y={48} width={40} height={30} rx={2} fill="#ffffff" stroke="#01123c" strokeOpacity={0.14} />
      <rect x={44} y={60} width={8} height={8} rx={1} fill="#fff0e8" stroke="#fc6c26" strokeOpacity={0.35} />
      <rect x={68} y={60} width={8} height={8} rx={1} fill="#fff0e8" stroke="#fc6c26" strokeOpacity={0.35} />
      <rect x={55} y={60} width={10} height={18} rx={1} fill="#143e3b" />
      <circle cx={63} cy={69.5} r={0.9} fill="#fff0e8" />
      {/* Striped awning with a scalloped edge */}
      <rect x={37} y={35} width={46} height={4} rx={1} fill="#143e3b" />
      {[0, 1, 2, 3, 4].map((i) => (
        <rect key={i} x={37 + i * 9.2} y={39} width={9.2} height={8} fill={i % 2 ? "#fff0e8" : "#fc6c26"} />
      ))}
      {[0, 1, 2, 3, 4].map((i) => (
        <circle key={i} cx={41.6 + i * 9.2} cy={47} r={4.6} fill={i % 2 ? "#fff0e8" : "#fc6c26"} />
      ))}
      {/* OPEN sign on the door, swinging */}
      <g className="c24-reach-swing">
        <line x1={57} y1={55} x2={58.5} y2={57.5} stroke="#143e3b" strokeWidth={0.7} />
        <line x1={63} y1={55} x2={61.5} y2={57.5} stroke="#143e3b" strokeWidth={0.7} />
        <rect x={52.5} y={57.5} width={15} height={6.5} rx={1.2} fill="#10b981" />
        <text x={60} y={62.2} textAnchor="middle" fontSize={4.2} fontWeight={800} fill="#ffffff" letterSpacing={0.3}>
          OPEN
        </text>
      </g>

      {/* A heart floating up */}
      <path
        className="c24-reach-heart"
        d="M86 34c-1.6-2.6-5.4-1.4-5.4 1.4 0 2.4 3.2 4.2 5.4 6.2 2.2-2 5.4-3.8 5.4-6.2 0-2.8-3.8-4-5.4-1.4z"
        fill="#fc6c26"
      />
    </svg>
  );
}
