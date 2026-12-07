import { money } from "@/lib/format";

/** Barras por día. SVG dibujado en el servidor; cada barra dice su valor al pasar el cursor o con lector de pantalla. */
export function DailyBars({ days }: { days: { label: string; cents: number }[] }) {
  const W = 720, H = 240, pad = { l: 56, r: 8, t: 12, b: 28 };
  const max = Math.max(1, ...days.map((d) => d.cents));
  const step = niceStep(max / 100) * 100;
  const top = Math.ceil(max / step) * step || step;
  const bw = (W - pad.l - pad.r) / days.length;
  const y = (c: number) => pad.t + (H - pad.t - pad.b) * (1 - c / top);
  const ticks = Array.from({ length: Math.round(top / step) + 1 }, (_, i) => i * step);
  const total = days.reduce((n, d) => n + d.cents, 0);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label={`Ventas por día de los últimos ${days.length} días. Total ${money(total)}.`}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} stroke="rgb(28 35 64 / .08)" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" fontSize="11" fill="#4a5170">
              {money(t)}
            </text>
          </g>
        ))}
        {days.map((d, i) => (
          <g key={i}>
            <rect x={pad.l + i * bw + bw * 0.18} width={bw * 0.64} y={y(d.cents)} height={Math.max(0, H - pad.b - y(d.cents))} rx={Math.min(4, bw * 0.3)} fill={i === days.length - 1 ? "#e4007c" : "#1c2340"}>
              <title>{`${d.label}: ${money(d.cents)}`}</title>
            </rect>
            {i % 5 === 0 || i === days.length - 1 ? (
              <text x={pad.l + i * bw + bw / 2} y={H - 8} textAnchor="middle" fontSize="11" fill="#4a5170">
                {d.label}
              </text>
            ) : null}
          </g>
        ))}
      </svg>
    </figure>
  );
}

function niceStep(x: number) {
  const p = Math.pow(10, Math.floor(Math.log10(Math.max(x, 1) / 4)));
  const n = Math.max(x, 1) / 4 / p;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p;
}

/** Barras horizontales para rankings (lo más vendido, estados). */
export function HBars({ rows, format = (n: number) => String(n) }: { rows: { label: string; value: number }[]; format?: (n: number) => string }) {
  const max = Math.max(1, ...rows.map((r) => r.value));
  return (
    <div>
      {rows.map((r) => (
        <div key={r.label} className="hbar">
          <span className="truncate">{r.label}</span>
          <span className="t">
            <i style={{ width: `${(r.value / max) * 100}%` }} />
          </span>
          <span className="num font-semibold">{format(r.value)}</span>
        </div>
      ))}
    </div>
  );
}
