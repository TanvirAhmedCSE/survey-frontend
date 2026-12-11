import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { api } from '../api';
import Icon from '../components/Icon.jsx';
import { invalidateOverview } from '../utils/overview';
import { fmtDateTime, fmtLate } from '../utils/deadline';
import ResponseReview from '../components/ResponseReview.jsx';
import { useMode } from '../mode.jsx';

const TICK = { fill: '#656b67', fontSize: 12 };

function Answer({ v }) {
  if (v === undefined || v === null || v === '') return '-';
  if (Array.isArray(v))
    return v.map((x, i) =>
      typeof x === 'object' ? (
        <a key={i} href={x.url} target="_blank" rel="noreferrer" style={{ display: 'block' }}>{x.name || 'File'}</a>
      ) : (
        <span key={i}>{i > 0 && ', '}{x}</span>
      )
    );
  return v;
}

function score(marks, questions, late) {
  const skip = new Set(questions.filter((q) => q.notQuestion).map((q) => q.id));
  const t = { right: 0, partial: 0, wrong: 0, got: 0, deducted: 0, final: 0, total: 0 }; // order = column order
  Object.entries(marks || {}).forEach(([id, m]) => {
    if (skip.has(id)) return;
    t.total += m.max;
    t.got += m.got ?? 0;
    if (m.max > 0 && m.got !== null) {
      if (m.got >= m.max) t.right++;
      else if (m.got > 0) t.partial++;
      else t.wrong++;
    }
  });
  const round2 = (n) => Math.round(n * 100) / 100;
  const mins = late.lateSeconds ? Math.ceil(late.lateSeconds / 60) : late.lateMinutes ?? 0;
  t.deducted = round2(Math.min(t.got, (t.got * (late.lateDeductPct ?? 0) * mins) / 100));
  t.final = round2(t.got - t.deducted);
  return t;
}

// shortens text for the table only; `last` is the last index shown
function cut(s, last) {
  const chars = Array.from(String(s));
  return chars.length > last + 1 ? `${chars.slice(0, last + 1).join('')}...` : String(s);
}

function TableAnswer({ v }) {
  if (v === undefined || v === null || v === '') return '-';
  if (Array.isArray(v) && typeof v[0] === 'object') {
    return <Answer v={v.map((f) => ({ ...f, name: cut(f.name || 'File', 40) }))} />;
  }
  return cut(Array.isArray(v) ? v.join(', ') : v, 40);
}

function Chart({ data }) {
  return (
    <ResponsiveContainer width="100%" height={230}>
      <BarChart data={data} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid stroke="#e1e4e0" vertical={false} />
        <XAxis dataKey="name" tick={TICK} axisLine={false} tickLine={false} />
        <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
        <Tooltip
          cursor={{ fill: '#eceeeb' }}
          contentStyle={{ borderRadius: 6, border: '1px solid #bcc1bc', boxShadow: 'none', fontSize: 13 }}
        />
        <Bar dataKey="value" name="Responses" fill="#0b7a55" radius={[6, 6, 0, 0]} maxBarSize={56} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function Responses() {
  const { id } = useParams();
  const { setMode, tr } = useMode();
  const [data, setData] = useState(null);
  const [stats, setStats] = useState(null);
  const [tab, setTab] = useState('summary');
  const [error, setError] = useState('');
  const [openId, setOpenId] = useState(null);
  const [sort, setSort] = useState('latest');

  const load = useCallback(
    () => Promise.all([api.get(`/surveys/${id}/responses`), api.get(`/surveys/${id}/analytics`)])
      .then(([r, a]) => {
        setMode(r.survey.isQuestion ? 'question' : 'survey');
        setData(r);
        setStats(a);
      }).catch((e) => setError(e.message)),
    [id, setMode]
  );

  useEffect(() => {
    load();
  }, [load]);

  async function removeResponse(rid) {
    if (!window.confirm('Delete this response? This cannot be undone.')) return;
    try {
      await api.del(`/surveys/${id}/responses/${rid}`);
      invalidateOverview();
      await load(); // refresh table + charts
    } catch (e) {
      setError(e.message);
    }
  }

  if (error) return <div className="alert">{error}</div>;
  if (!data || !stats)
    return <div className="splash"><Icon name="loader" size={28} spin /></div>;

  const questions = data.survey.questions;
  const isQ = !!data.survey.isQuestion;
  const finalOf = (r) => score(r.marks, questions, r).final;
  const sorted = [...data.responses].sort((a, b) => {
    if (sort === 'high') return finalOf(b) - finalOf(a);
    if (sort === 'low') return finalOf(a) - finalOf(b);
    const diff = new Date(b.submittedAt) - new Date(a.submittedAt);
    return sort === 'oldest' ? -diff : diff;
  });

  return (
    <>
      <Link to="/surveys" className="back">
        <Icon name="arrowLeft" size={16} />
        {tr('All surveys')}
      </Link>

      <div className="page-head">
        <div>
          <h1 className="h1">{data.survey.title}</h1>
          <p className="lead">Review answers, charts and raw responses.</p>
        </div>
        <button
          className="btn primary"
          disabled={data.total === 0}
          onClick={() => api.download(`/surveys/${id}/responses/export?sort=${sort}`, 'responses.csv')}
        >
          <Icon name="download" size={18} />
          Download CSV
        </button>
      </div>

      <div className="stats">
        <div className="stat"><small>Total responses</small><strong>{data.total}</strong></div>
        <div className="stat"><small>Questions</small><strong>{questions.filter((q) => !isQ || !q.notQuestion).length}</strong></div>
        {isQ && data.survey.deadline && (
          <div className="stat">
            <small>Late responses</small>
            <strong>{data.responses.filter((r) => r.lateMinutes > 0).length}</strong>
          </div>
        )}
      </div>

      {data.total === 0 && (
        <div className="empty bordered">
          <span className="empty-icon"><Icon name="inbox" size={26} /></span>
          <h3>No responses yet</h3>
          <p>{tr('Share your survey link to start collecting answers.')}</p>
        </div>
      )}

      {data.total > 0 && (
        <div className="seg" role="tablist">
          <button className={tab === 'summary' ? 'active' : ''} onClick={() => setTab('summary')}>Summary</button>
          <button className={tab === 'table' ? 'active' : ''} onClick={() => setTab('table')}>Responses</button>
        </div>
      )}

      {data.total > 0 && tab === 'summary' &&
        stats.questions.map((q, i) => (
          <div className="panel stack" key={q.id}>
            <div className="rcard-head">
              <span className="q-num">{i + 1}</span>
              <div>
                <h3 className="h3">{q.label}</h3>
                <p>{q.answered} answered</p>
              </div>
            </div>
            {q.counts && (
              <Chart data={Object.entries(q.counts).map(([name, value]) => ({ name, value }))} />
            )}
            {q.distribution && (
              <>
                <div className="avg">
                  <strong>{q.average}</strong>
                  <span>average{q.type === 'rating' ? ' out of 5' : ''}</span>
                </div>
                <Chart data={Object.entries(q.distribution).map(([name, value]) => ({ name: q.type === 'rating' ? `${name} star` : name, value }))} />
              </>
            )}
            {!q.counts && !q.distribution && (
              <ul className="text-answers">
                {data.responses
                  .map((r) => r.answers[q.id])
                  .filter(Boolean)
                  .slice(0, 8)
                  .map((t, idx) => <li key={idx}><Answer v={t} /></li>)}
              </ul>
            )}
          </div>
        ))}

      {data.total > 0 && tab === 'table' && (
        <div className="row gap" style={{ justifyContent: 'flex-end', marginBottom: '.75rem' }}>
          <strong className="small-text">Sort by</strong>
          <select className="select-sm" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by">
            {isQ && <option value="high">Highest to Lowest Marks</option>}
            {isQ && <option value="low">Lowest to Highest Marks</option>}
            <option value="latest">Latest Submission</option>
            <option value="oldest">Oldest Submission</option>
          </select>
        </div>
      )}

      {data.total > 0 && tab === 'table' && (
        <div className="panel table-wrap">
          <table>
            <thead>
              <tr>
                <th>Submitted</th>
                <th>Deadline</th>
                {isQ && <th>Extra Minute(s)</th>}
                {questions.map((q) => <th key={q.id} title={q.label}>{cut(q.label, 30)}</th>)}
                {isQ && ['Right Answers', 'Partially Right Answers', 'Wrong Answers', 'Tracked Marks', 'Deducted Marks', 'Final Marks', 'Out of'].map((h) => <th key={h}>{h}</th>)}
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((r) => {
                const lateSec = r.lateSeconds ?? (r.lateMinutes ? r.lateMinutes * 60 : 0);
                return (
                  <tr key={r.id} className="tap-row" tabIndex={0} onClick={() => setOpenId(r.id)} onKeyDown={(e) => e.key === 'Enter' && e.target === e.currentTarget && setOpenId(r.id)}>
                    <td className="cell-muted">
                      {new Date(r.submittedAt).toLocaleString()}
                      {isQ && lateSec > 0 && (
                        <span className="status" style={{ marginLeft: '.5rem' }}>Late {fmtLate(lateSec)}</span>
                      )}
                    </td>
                    <td className="cell-muted">{r.deadlineAt ? fmtDateTime(r.deadlineAt) : '-'}</td>
                    {isQ && <td className="cell-muted">{r.graceMinutes > 0 ? `${r.graceMinutes} min` : '-'}</td>}
                    {questions.map((q) => <td key={q.id}><TableAnswer v={r.answers[q.id]} /></td>)}
                    {isQ && Object.entries(score(r.marks, questions, r)).map(([k, v]) => (
                      <td key={k}>{k === 'deducted' || k === 'final' ? v.toFixed(2) : v}</td>
                    ))}
                    <td onClick={(e) => e.stopPropagation()}>
                      <button className="btn danger sm" onClick={() => removeResponse(r.id)}>
                        <Icon name="trash" size={14} />
                        Delete
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {openId && (
        <ResponseReview
          surveyId={id}
          response={data.responses.find((r) => r.id === openId)}
          questions={questions}
          isQ={isQ}
          marking={data.survey.marking}
          renderAnswer={(v) => <Answer v={v} />}
          onClose={() => setOpenId(null)}
          onSaved={load}
        />
      )}
    </>
  );
}