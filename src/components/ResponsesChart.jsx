import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

const TICK = { fill: '#656b67', fontSize: 12 };

// Daily responses as plain solid bars.
export default function ResponsesChart({ series, height = 260 }) {
  const every = Math.max(0, Math.ceil(series.length / 7) - 1);
  return (
    <ResponsiveContainer width="100%" height={height}>
      <BarChart data={series} margin={{ top: 10, right: 8, left: -18, bottom: 0 }} barCategoryGap="22%">
        <CartesianGrid stroke="#e1e4e0" vertical={false} />
        <XAxis dataKey="label" interval={every} tick={TICK} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
        <Tooltip
          cursor={{ fill: '#eceeeb' }}
          contentStyle={{ borderRadius: 6, border: '1px solid #bcc1bc', boxShadow: 'none', fontSize: 13 }}
        />
        <Bar dataKey="value" name="Responses" fill="#0b7a55" radius={[3, 3, 0, 0]} maxBarSize={30} />
      </BarChart>
    </ResponsiveContainer>
  );
}
