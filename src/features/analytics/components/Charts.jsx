import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../../../shared/ui/Card';

const STATUS_COLORS = { Active: '#0f766e', 'Academic leave': '#d97706', Graduated: '#6366f1' };
const AXIS = { fontSize: 12, fill: '#64748b' };

// ПРЕЗЕНТЕРЫ: три графика на Recharts.

export function GpaByFacultyChart({ data }) {
  return (
    <Card title="Average GPA by faculty">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: 24, bottom: 36 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="faculty" tick={{ ...AXIS, fontSize: 11 }} interval={0} angle={-20} textAnchor="end" />
          <YAxis domain={[0, 4]} tick={AXIS} />
          <Tooltip />
          <Bar dataKey="avgGpa" name="Average GPA" fill="#0f766e" radius={[6, 6, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function StatusByYearChart({ data, statuses }) {
  return (
    <Card title="Students by year and status">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="year" tick={AXIS} />
          <YAxis tick={AXIS} />
          <Tooltip />
          <Legend />
          {statuses.map((status) => (
            <Bar key={status} dataKey={status} stackId="a" fill={STATUS_COLORS[status]} />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}

export function GpaHistogram({ data }) {
  return (
    <Card title="GPA distribution (all 5,000 students)">
      <ResponsiveContainer width="100%" height={280}>
        <BarChart data={data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }} barCategoryGap={1}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} />
          <XAxis dataKey="range" tick={AXIS} />
          <YAxis tick={AXIS} />
          <Tooltip />
          <Bar dataKey="count" name="Students" fill="#6366f1" />
        </BarChart>
      </ResponsiveContainer>
    </Card>
  );
}
