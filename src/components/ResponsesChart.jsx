import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const TICK = { fill: '#6b6d8f', fontSize: 12 };

export default function ResponsesChart({ series, height = 260 }) {
  const every = Math.max(0, Math.ceil(series.length / 6) - 1);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={series} margin={{ top: 10, right: 12, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="respFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#5b3df5" stopOpacity={0.28} />
            <stop offset="100%" stopColor="#5b3df5" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid stroke="#e6e7f2" vertical={false} />
        <XAxis dataKey="label" interval={every} tick={TICK} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
        <Tooltip
          cursor={{ stroke: '#cfc7fb' }}
          contentStyle={{ borderRadius: 10, border: '1px solid #e6e7f2', boxShadow: 'none', fontSize: 13 }}
        />
        <Area
          type="monotone"
          dataKey="value"
          name="Responses"
          stroke="#5b3df5"
          strokeWidth={2.5}
          fill="url(#respFill)"
          dot={series.length <= 14 ? { r: 3, fill: '#5b3df5', strokeWidth: 0 } : false}
          activeDot={{ r: 5, fill: '#5b3df5', stroke: '#fff', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  );
}
