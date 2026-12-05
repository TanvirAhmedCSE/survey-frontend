import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api';

function Chart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" />
        <XAxis dataKey="name" />
        <YAxis allowDecimals={false} />
        <Tooltip />
        <Bar dataKey="value" fill="#4f46e5" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function Responses() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState('summary');
  const [error, setError] = useState('');

  const load = useCallback(
    () =>
      Promise.all([api.get(`/surveys/${id}/responses`), api.get(`/surveys/${id}/analytics`)])
        .then(([r, a]) => {
          setData(r);
          setStats(a);
        })
        .catch((e) => setError(e.message)),
    [id]
  );

  useEffect(() => {
    load();
  }, [load]);

  async function removeResponse(rid) {
    if (!window.confirm('Delete this response? This cannot be undone.')) return;
    try {
      await api.del(`/surveys/${id}/responses/${rid}`);
      await load(); // refresh table + charts
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) return <div className="alert">{error}</div>;
  if (!data || !stats) return <p className="muted">Loading...</p>;

  const questions = data.survey.questions;

  return (
    <>
      <div className="row between wrap">
        <div>
          <Link to="/" className="muted">← Back</Link>
          <h1>{data.survey.title}</h1>
          <p className="muted">{data.total} responses</p>
        </div>
        <button
          className="btn primary"
          disabled={data.total === 0}
          onClick={() => api.download(`/surveys/${id}/responses/export`, 'responses.csv')}
        >⬇ Download CSV</button>
      </div>

      <div className="tabs">
        <button className={tab === 'summary' ? 'tab on' : 'tab'} onClick={() => setTab('summary')}>Summary</button>
        <button className={tab === 'table' ? 'tab on' : 'tab'} onClick={() => setTab('table')}>Responses</button>
      </div>

      {data.total === 0 && <div className="card center muted">No responses yet. Share your link!</div>}

      {data.total > 0 && tab === 'summary' &&
        stats.questions.map((q, i) => (
          <div className="card" key={q.id}>
            <h3>Q{i + 1}. {q.label}</h3>
            <p className="muted">{q.answered} answered</p>
            {q.type === 'mcq' && (
              <Chart data={Object.entries(q.counts).map(([name, value]) => ({ name, value }))} />
            )}
            {q.type === 'rating' && (
              <>
                <p><strong>Average: {q.average} ★</strong></p>
                <Chart data={Object.entries(q.distribution).map(([name, value]) => ({ name: `${name}★`, value }))} />
              </>
            )}
            {q.type === 'text' && (
              <ul className="text-answers">
                {data.responses
                  .map((r) => r.answers[q.id])
                  .filter(Boolean)
                  .slice(0, 8)
                  .map((t, idx) => <li key={idx}>{t}</li>)}
              </ul>
            )}
          </div>
        ))}

      {data.total > 0 && tab === 'table' && (
        <div className="card table-wrap">
          <table>
            <thead>
              <tr>
                <th>Submitted</th>
                {questions.map((q) => <th key={q.id}>{q.label}</th>)}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {data.responses.map((r) => (
                <tr key={r.id}>
                  <td>{new Date(r.submittedAt).toLocaleString()}</td>
                  {questions.map((q) => <td key={q.id}>{r.answers[q.id] ?? '—'}</td>)}
                  <td><button className="btn danger sm" onClick={() => removeResponse(r.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}