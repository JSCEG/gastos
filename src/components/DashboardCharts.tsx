import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, AreaChart, Area, CartesianGrid, PieChart, Pie, Cell } from 'recharts';

type MesData = { periodo: string; total: number };
type ServData = { nombre: string; total: number };

const COLORS = ['#00D4B5', '#7C6CF4', '#FF8A65', '#0B1020', '#8B93A6', '#22c55e', '#f59e0b'];

const tooltipStyle = {
  background: 'rgba(11,16,32,0.95)',
  border: 'none',
  borderRadius: '12px',
  color: '#fff',
  fontSize: '12px',
  padding: '8px 12px',
  boxShadow: '0 8px 24px rgba(0,0,0,0.15)',
};

export function MonthlyTrend({ data }: { data: MesData[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <AreaChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
        <defs>
          <linearGradient id="areaTeal" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#00D4B5" stopOpacity={0.4} />
            <stop offset="95%" stopColor="#00D4B5" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#E6EAF1" vertical={false} />
        <XAxis dataKey="periodo" fontSize={11} tickLine={false} axisLine={false} stroke="#8B93A6" />
        <YAxis fontSize={11} tickLine={false} axisLine={false} stroke="#8B93A6" />
        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`$${v.toFixed(2)}`, 'Total']} />
        <Area type="monotone" dataKey="total" stroke="#00D4B5" strokeWidth={2.5} fill="url(#areaTeal)" dot={{ r: 4, fill: '#00D4B5', strokeWidth: 2, stroke: '#fff' }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}

export function ByServiceBar({ data }: { data: ServData[] }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -10, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#E6EAF1" vertical={false} />
        <XAxis dataKey="nombre" fontSize={11} tickLine={false} axisLine={false} stroke="#8B93A6" />
        <YAxis fontSize={11} tickLine={false} axisLine={false} stroke="#8B93A6" />
        <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(0,212,181,0.08)' }} formatter={(v: number) => [`$${v.toFixed(2)}`, 'Total']} />
        <Bar dataKey="total" fill="#00D4B5" radius={[8, 8, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export function ByServicePie({ data }: { data: ServData[] }) {
  const filtered = data.filter((d) => d.total > 0);
  return (
    <ResponsiveContainer width="100%" height={220}>
      <PieChart>
        <Pie data={filtered} dataKey="total" nameKey="nombre" cx="50%" cy="50%" innerRadius={50} outerRadius={85} paddingAngle={2} stroke="#fff" strokeWidth={2}>
          {filtered.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} formatter={(v: number) => [`$${v.toFixed(2)}`, '']} />
      </PieChart>
    </ResponsiveContainer>
  );
}
