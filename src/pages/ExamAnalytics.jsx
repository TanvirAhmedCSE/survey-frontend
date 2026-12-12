import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Icon from '../components/Icon.jsx';
import Kpi from '../components/Kpi.jsx';
import { examStats } from '../utils/examData';
import { useExams } from '../utils/examData';

const TICK = { fill: '#656b67', fontSize: 12 };
const cut = (s, n) => (s.length > n ? `${s.slice(0, n)}...` : s);
const pct = (n) => `${Math.round(n * 100)}%`;

export default function ExamAnalytics() {
  const { loading, error, data, reload } = useExams();
  const [examId, setExamId] = useState('');

  const withData = useMemo(() => (data ? data.exams.filter((e) => e.responses.length > 0) : []), [data]);
  useEffect(() => {
    if (withData.length && !withData.some((e) => e.id === examId)) setExamId(withData[0].id);
  }, [withData, examId]);

  const exam = withData.find((e) => e.id === examId);

  const a = useMemo(() => {
    if (!exam) return null;
    const k = examStats(exam);
    const { qs, done, total } = k;

    const buckets = ['0-20%', '20-40%', '40-60%', '60-80%', '80-100%'].map((name) => ({ name, value: 0 }));
    if (total > 0) done.forEach((x) => { buckets[Math.min(4, Math.floor((x.s.final / total) * 5))].value++; });

    const perQ = qs
      .map((q, i) => ({ q, no: i + 1 }))
      .filter(({ q }) => !q.notQuestion)
      .map(({ q, no }) => {
        let right = 0, partial = 0, wrong = 0;
        done.forEach(({ r }) => {
          const m = r.marks?.[q.id];
          if (!m || !(m.max > 0) || m.got === null) return;
          if (m.got >= m.max) right++;
          else if (m.got > 0) partial++;
          else wrong++;
        });
        const n = right + partial + wrong;
        return { q, no, n, right, partial, wrong, rightRate: n ? right / n : null };
      })
      .filter((x) => x.n > 0);
    const hardest = new Set([...perQ].sort((x, y) => x.rightRate - y.rightRate).slice(0, 3).filter((x) => x.rightRate < 1).map((x) => x.q.id));

    const infoQs = qs.filter((q) => q.notQuestion);
    const nameQs = infoQs.filter((q) => q.role === 'name');
    const idQs = infoQs.filter((q) => q.role === 'id');
    const otherQs = infoQs.filter((q) => !q.role); // old forms: plain "Not Question"
    const show = (v) =>
      v === undefined || v === null || v === '' ? ''
        : Array.isArray(v) ? v.map((f) => f.name || f).join(', ') : String(v);
    const who = (r, i) => {
      const pick = (list) => list.map((q) => show(r.answers?.[q.id])).filter(Boolean);
      let parts = [...pick(nameQs), ...pick(idQs)]; // Name · ID
      if (!parts.length) parts = pick(otherQs).slice(0, 2);
      return parts.join(' · ') || `Response ${i + 1}`;
    };
    const merit = [...done]
      .map((x, i) => ({ ...x, name: who(x.r, i) }))
      .sort((x, y) => y.s.final - x.s.final)
      .slice(0, 10);

    const hasDeadline = !!exam.detail?.deadline;
    const late = done.filter((x) => (x.r.lateSeconds || x.r.lateMinutes) > 0);
    const lateDeducted = late.reduce((n, x) => n + x.s.deducted, 0);

    return { k, buckets, perQ, hardest, merit, hasDeadline, late, lateDeducted };
  }, [exam]);

  const head = (
    <div className="page-head">
      <div>
        <h1 className="h1">Analytics</h1>
        <p className="lead">See how participants performed in exams.</p>
      </div>
      {withData.length > 0 && (
        <select className="select-sm" value={examId} onChange={(e) => setExamId(e.target.value)} aria-label="Exam">
          {withData.map((e) => <option key={e.id} value={e.id}>{e.title}</option>)}
        </select>
      )}
    </div>
  );

  if (error && !data)
    return <>{head}<div className="alert">{error} <button className="linkbtn" onClick={reload}>Try again</button></div></>;
  if (loading && !data) return <>{head}<div className="splash"><Icon name="loader" size={28} spin /></div></>;

  if (!a)
    return (
      <>
        {head}
        <div className="card2 empty">
          <span className="empty-icon"><Icon name="chart" size={26} /></span>
          <h3>Nothing to analyse yet</h3>
          <p>Publish a question and collect submissions. Results will appear here.</p>
          <Link to="/surveys/new" className="btn primary"><Icon name="plus" size={18} />Create question</Link>
        </div>
      </>
    );

  const { k } = a;

  return (
    <>
      {head}

      {k.pending > 0 && (
        <div className="alert is-info">
          {k.pending} of {k.rows.length} answer sheet(s) not checked yet. Numbers below use checked sheets only.{' '}
          <Link to={`/surveys/${exam.id}/responses`} className="linkbtn">Check now</Link>
        </div>
      )}

      {k.done.length === 0 ? (
        <div className="card2 empty small"><h3>No checked answer sheets</h3><p>Check some answer sheets to see the analysis.</p></div>
      ) : (
        <>
          <section className="kpis">
            <Kpi value={k.done.length} label="Participants (checked)" foot={{ dir: 'flat', text: `${k.rows.length} submitted` }} />
            <Kpi value={k.avg} label="Average marks" foot={{ dir: 'flat', text: `Out of ${k.total}` }} />
            <Kpi value={k.high} label="Highest marks" foot={{ dir: 'flat', text: `Out of ${k.total}` }} />
            <Kpi value={k.low} label="Lowest marks" foot={{ dir: 'flat', text: `Out of ${k.total}` }} />
          </section>

          <section className="two-col" style={{ marginTop: 0 }}>
            <div className="card2">
              <div className="card2-head plain"><h2 className="card2-title">Marks distribution</h2><span className="muted small-text">Final marks, % of {k.total}</span></div>
              <div className="overview-body">
                <ResponsiveContainer width="100%" height={230}>
                  <BarChart data={a.buckets} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                    <CartesianGrid stroke="#e1e4e0" vertical={false} />
                    <XAxis dataKey="name" tick={TICK} axisLine={false} tickLine={false} />
                    <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                    <Tooltip cursor={{ fill: '#eceeeb' }} contentStyle={{ borderRadius: 6, border: '1px solid #bcc1bc', boxShadow: 'none', fontSize: 13 }} />
                    <Bar dataKey="value" name="Participants" fill="#0b7a55" radius={[6, 6, 0, 0]} maxBarSize={48} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="card2">
              <div className="card2-head plain"><h2 className="card2-title">Late submissions</h2></div>
              <div className="ins-body">
                {!a.hasDeadline ? (
                  <p>This exam has no deadline.</p>
                ) : (
                  <>
                    <div><div className="ins-big flat">{a.late.length} <span className="muted small-text">of {k.done.length}</span></div><p>Participants submitted late</p></div>
                    <div className="ins-avg"><Icon name="clock" size={18} /><div><strong>{a.lateDeducted.toFixed(2)}</strong><p>Total marks deducted</p></div></div>
                  </>
                )}
              </div>
            </div>
          </section>

          <section className="card2 spaced">
            <div className="card2-head">
              <h2 className="card2-title">Question analysis</h2>
              <div className="legend">
                <span><i className="r" />Right</span><span><i className="p" />Partial</span><span><i className="w" />Wrong</span>
              </div>
            </div>
            {a.perQ.length === 0 && <p className="muted pad">No marked questions yet.</p>}
            {a.perQ.map((x) => (
              <div className="qa-row" key={x.q.id}>
                <span className="q-num">{x.no}</span>
                <div className="grow">
                  <div className="tp-title" title={x.q.label}>{cut(x.q.label, 60)}</div>
                  <div className="tp-sub">{x.n} checked{a.hardest.has(x.q.id) && <span className="tag-hard">Hard</span>}</div>
                </div>
                <div className="sbar" title={`Right ${x.right}, Partial ${x.partial}, Wrong ${x.wrong}`}>
                  <i className="r" style={{ width: pct(x.right / x.n) }} />
                  <i className="p" style={{ width: pct(x.partial / x.n) }} />
                  <i className="w" style={{ width: pct(x.wrong / x.n) }} />
                </div>
                <strong className="tp-pct">{pct(x.rightRate)}</strong>
              </div>
            ))}
          </section>

          <section className="card2 spaced">
            <div className="card2-head"><h2 className="card2-title">Merit list</h2><span className="muted small-text">Top {a.merit.length} by final marks</span></div>
            <div className="ex-scroll">
              <div className="ex-row merit ex-head"><span>#</span><span>Participant</span><span>Final marks</span><span>%</span><span>Late</span></div>
              {a.merit.map((x, i) => (
                <div className="ex-row merit" key={x.r.id}>
                  <span className={`rank r${i + 1}`}>{i + 1}</span>
                  <span className="t-title static">{x.name}</span>
                  <strong>{x.s.final} <span className="muted small-text">/ {k.total}</span></strong>
                  <span>{k.total ? Math.round((x.s.final / k.total) * 100) : 0}%</span>
                  <span className="muted small-text">{(x.r.lateSeconds || x.r.lateMinutes) > 0 ? 'Late' : '-'}</span>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}