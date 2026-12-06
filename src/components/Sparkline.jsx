// Tiny smooth area chart for stat cards. Pure SVG, no dependency.
function smooth(points) {
  if (points.length < 2) return '';
  let d = `M ${points[0][0]} ${points[0][1]}`;
  for (let i = 1; i < points.length; i++) {
    const [x0, y0] = points[i - 1];
    const [x1, y1] = points[i];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx} ${y0}, ${cx} ${y1}, ${x1} ${y1}`;
  }
  return d;
}

export default function Sparkline({ values, color }) {
  const W = 200;
  const H = 60;
  const pad = 6;
  const list = values.length > 1 ? values : [0, 0];
  const max = Math.max(...list, 1);
  const pts = list.map((v, i) => [
    (i / (list.length - 1)) * W,
    H - pad - (v / max) * (H - pad * 2),
  ]);
  const line = smooth(pts);
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden="true">
      <path d={`${line} L ${W} ${H} L 0 ${H} Z`} fill={color} opacity="0.14" />
      <path d={line} fill="none" stroke={color} strokeWidth="2" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
    </svg>
  );
}
