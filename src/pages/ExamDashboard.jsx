import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Icon from '../components/Icon.jsx';
import Kpi from '../components/Kpi.jsx';
import { fmtDateTime } from '../utils/deadline';
import { examStats, examStatus, useExams } from '../utils/examData';

const sum = (l) => l.reduce((a, b) => a + b, 0);

export default function ExamDashboard() {
  const { user } = useAuth();
  const { loading, error, data, reload } = useExams();
  const firstName = (user.name || '').trim().split(/\s+/)[0] || 'there';

  const d = useMemo(() => {
    if (!data) return null;
    const now = Date.now();
    const items = data.exams.map((e) => ({ e, st: examStatus(e, now), k: examStats(e) }));
    const time = (x) => new Date((x.st === 'upcoming' ? x.e.detail?.startAt : x.e.detail?.deadline) || 8.64e15).getTime();
    return {
      total: items.length,
      submissions: sum(items.map((x) => x.k.rows.length)),
      pending: sum(items.map((x) => x.k.pending)),
      running: items.filter((x) => x.st === 'running').length,
      live: items
        .filter((x) => x.st === 'running' || x.st === 'upcoming')
        .sort((a, b) => (a.st === b.st ? time(a) - time(b) : a.st === 'running' ? -1 : 1)),
      toCheck: items.filter((x) => x.k.pending > 0),
      results: items.filter((x) => x.k.done.length > 0).slice(0, 5),
    };
  }, [data]);

  const hero = (
    <div className="page-head">
      <div>
        <h1 className="h1">Dashboard</h1>
        <p className="lead">Welcome back, {firstName}. Here is how your questions are doing.</p>
      </div>
      <Link to="/surveys/new" className="btn primary"><Icon name="plus" size={18} />New question</Link>
    </div>
  );

  if (error && !data)
    return <>{hero}<div className="alert">{error} <button className="linkbtn" onClick={reload}>Try again</button></div></>;
  if (loading && !data) return <>{hero}<div className="splash"><Icon name="loader" size={28} spin /></div></>;
  if (!d) return hero;

  if (d.total === 0)
    return (
      <>
        {hero}
        <div className="card2 empty">
          <span className="empty-icon"><Icon name="help" size={26} /></span>
          <h3>No questions yet</h3>
          <p>Create your first question to see results and pending checks here.</p>
          <Link to="/surveys/new" className="btn primary"><Icon name="plus" size={18} />Create question</Link>
        </div>
      </>
    );

  return (
    <>
      {hero}

      <section className="kpis">
        <Kpi value={d.total} label="Total questions" foot={{ dir: 'flat', text: 'Drafts and published' }} />
        <Kpi value={d.submissions} label="Total submissions" foot={{ dir: 'flat', text: 'All questions' }} />
        <Kpi value={d.pending} label="To check" foot={{ dir: d.pending > 0 ? 'down' : 'flat', text: d.pending > 0 ? 'Answer sheets waiting' : 'All checked' }} />
        <Kpi value={d.running} label="Running now" foot={{ dir: 'flat', text: `${d.live.length - d.running} upcoming` }} />
      </section>

      <section className="two-col" style={{ marginTop: 0 }}>
        <div className="card2">
          <div className="card2-head">
            <h2 className="card2-title">Running and upcoming exams</h2>
            <Link to="/surveys" className="link-more">View all<Icon name="arrowRight" size={15} /></Link>
          </div>
          {d.live.length === 0 && <p className="muted pad">No exam is running or scheduled.</p>}
          {d.live.map(({ e, st, k }) => (
            <div className="rrow" key={e.id}>
              <div className="grow">
                <Link to={`/surveys/${e.id}/responses`} className="rr-title">{e.title}</Link>
                <div className="rr-meta">
                  <span className={`status ${st === 'running' ? 'on' : ''}`}><i />{st === 'running' ? 'Running' : 'Upcoming'}</span>
                  {e.detail?.startAt && <span>Starts {fmtDateTime(e.detail.startAt)}</span>}
                  {e.detail?.deadline
                    ? <span>Deadline {fmtDateTime(e.detail.deadline)}{e.detail.graceMinutes > 0 && ` (+${e.detail.graceMinutes} min)`}</span>
                    : <span>No deadline</span>}
                </div>
              </div>
              <div className="rr-count"><strong>{k.rows.length}</strong><span>Submitted</span></div>
            </div>
          ))}
        </div>

        <div className="card2">
          <div className="card2-head">
            <h2 className="card2-title">Waiting to be checked</h2>
          </div>
          {d.toCheck.length === 0 && <p className="muted pad">Nothing to check right now.</p>}
          {d.toCheck.map(({ e, k }) => (
            <div className="rrow" key={e.id}>
              <div className="grow">
                <span className="rr-title" style={{ cursor: 'default' }}>{e.title}</span>
                <div className="rr-meta">{k.marking === 'manual' ? 'Manual marking' : 'Track marks, not revealed'}</div>
              </div>
              <div className="rr-count"><strong>{k.pending}</strong><span>To check</span></div>
              <Link to={`/surveys/${e.id}/responses`} className="btn view sm">Check<Icon name="arrowRight" size={14} /></Link>
            </div>
          ))}
        </div>
      </section>

      <section className="card2 spaced">
        <div className="card2-head">
          <h2 className="card2-title">Recent results</h2>
          <Link to="/analytics" className="link-more">Full analytics<Icon name="arrowRight" size={15} /></Link>
        </div>
        {d.results.length === 0 ? (
          <p className="muted pad">Results appear here after you check answer sheets.</p>
        ) : (
          <div className="ex-scroll">
            <div className="ex-row ex-head"><span>Question</span><span>Participants</span><span>Average</span><span>Highest</span><span /></div>
            {d.results.map(({ e, k }) => (
              <div className="ex-row" key={e.id}>
                <span className="t-title static">{e.title}</span>
                <strong>{k.done.length}</strong>
                <strong>{k.avg} <span className="muted small-text">/ {k.total}</span></strong>
                <strong>{k.high} <span className="muted small-text">/ {k.total}</span></strong>
                <Link to={`/surveys/${e.id}/responses`} className="btn view sm">View<Icon name="arrowRight" size={14} /></Link>
              </div>
            ))}
          </div>
        )}
      </section>
      {data.capped && <p className="chart-note">Showing data of your 15 most recent published exams.</p>}
    </>
  );
}