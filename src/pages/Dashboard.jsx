import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import { useMode } from '../mode.jsx';
import Icon from '../components/Icon.jsx';
import Kpi from '../components/Kpi.jsx';
import ResponsesChart from '../components/ResponsesChart.jsx';
import ExamDashboard from './ExamDashboard.jsx';
import {
  collectTimes, dailySeries, fmtDate, periodCounts, sum,
  trend, trendLabel, useOverview, weeklySeries,
} from '../utils/overview';

const DAY = 86400000;

function SurveyDashboard() {
  const { user } = useAuth();
  const { mode, tr } = useMode();
  const { loading, error, data, reload } = useOverview(mode);
  const [range, setRange] = useState(30);
  const firstName = (user.name || '').trim().split(/\s+/)[0] || 'there';

  const s = useMemo(() => {
    if (!data) return null;
    const surveys = data.surveys;
    const times = collectTimes(data);
    const now = Date.now();
    const total = surveys.length;
    const totalResponses = sum(surveys.map((x) => x._count.responses));
    const created30 = surveys.filter((x) => now - new Date(x.createdAt).getTime() < 30 * DAY).length;
    const published = surveys.filter((x) => x.isPublished).length;
    const p30 = periodCounts(times, 30);
    const p7 = periodCounts(times, 7);
    return {
      surveys, times, total, totalResponses, created30, published,
      publishedPct: total ? Math.round((published / total) * 100) : 0,
      p30, t30: trend(p30.current, p30.previous),
      p7, t7: trend(p7.current, p7.previous),
      weekly: weeklySeries(times, 6),
      avg: total ? (totalResponses / total).toFixed(1) : '0',
      recent: surveys.slice(0, 5),
      top: [...surveys].filter((x) => x._count.responses > 0).sort((a, b) => b._count.responses - a._count.responses).slice(0, 3),
    };
  }, [data]);

  const chart = useMemo(() => {
    if (!s) return null;
    return { series: dailySeries(s.times, range), counts: periodCounts(s.times, range) };
  }, [s, range]);

  const hero = (
    <div className="page-head">
      <div>
        <h1 className="h1">Dashboard</h1>
        <p className="lead">Welcome back, {firstName}. {tr('Here is how your surveys are doing.')}</p>
      </div>
      <Link to="/surveys/new" className="btn primary">
        <Icon name="plus" size={18} />
        {tr('New survey')}
      </Link>
    </div>
  );

  if (error && !data)
    return (
      <>
        {hero}
        <div className="alert">{error} <button className="linkbtn" onClick={reload}>Try again</button></div>
      </>
    );
  if (loading && !data) return <>{hero}<div className="splash"><Icon name="loader" size={28} spin /></div></>;
  if (!s) return hero;

  if (s.total === 0)
    return (
      <>
        {hero}
        <div className="card2 empty">
          <span className="empty-icon"><Icon name="clipboard" size={26} /></span>
          <h3>{tr('No surveys yet')}</h3>
          <p>{tr('Create your first survey to see numbers and trends here.')}</p>
          <Link to="/surveys/new" className="btn primary"><Icon name="plus" size={18} />{tr('Create survey')}</Link>
        </div>
      </>
    );

  const t30Text = trendLabel(s.t30, s.p30.current);
  const rangeTrend = trend(chart.counts.current, chart.counts.previous);
  const weeklyMax = Math.max(...s.weekly, 1);

  return (
    <>
      {hero}

      <section className="kpis">
        <Kpi value={s.total} label={tr('Total surveys')}
          foot={s.created30 > 0 ? { dir: 'up', text: `+${s.created30} in the last 30 days` } : { dir: 'flat', text: tr('No new surveys in 30 days') }}
        />
        <Kpi value={s.totalResponses} label="Total responses"
          foot={{ dir: s.t30.dir, text: `${t30Text} vs previous 30 days` }}
        />
        <Kpi value={s.published} label={tr('Published surveys')}
          foot={{ dir: 'flat', text: tr(`${s.publishedPct}% of all surveys`) }}
          meter={s.publishedPct}
        />
        <Kpi value={s.p7.current} label="Responses, last 7 days"
          foot={{ dir: s.t7.dir, text: `${trendLabel(s.t7, s.p7.current)} vs previous 7 days` }}
        />
      </section>

      <section className="dash-grid">
        <div className="card2 recent">
          <div className="card2-head">
            <h2 className="card2-title">{tr('Recent surveys')}</h2>
            <Link to="/surveys" className="link-more">View all<Icon name="arrowRight" size={15} /></Link>
          </div>
          {s.recent.map((x) => (
            <div className="rrow" key={x.id}>
              <div className="grow">
                <Link to={`/surveys/${x.id}/edit`} className="rr-title">{x.title}</Link>
                <div className="rr-meta">
                  Created {fmtDate(x.createdAt)}
                  <span className={`status ${x.isPublished ? 'on' : ''}`}><i />{x.isPublished ? 'Published' : 'Draft'}</span>
                </div>
              </div>
              <div className="rr-count"><strong>{x._count.responses}</strong><span>Responses</span></div>
              <Link to={`/surveys/${x.id}/responses`} className="btn view sm">View<Icon name="arrowRight" size={14} /></Link>
            </div>
          ))}
        </div>

        <div className="card2 overview">
          <div className="card2-head">
            <h2 className="card2-title">Analytics overview</h2>
            <select className="select-sm" value={range} onChange={(e) => setRange(Number(e.target.value))} aria-label="Time range">
              <option value={7}>Last 7 days</option>
              <option value={30}>Last 30 days</option>
              <option value={90}>Last 90 days</option>
            </select>
          </div>
          <div className="overview-body">
            <div className="overview-top">
              <div>
                <strong className="big">{chart.counts.current}</strong>
                <span className="muted"> responses</span>
              </div>
              <span className={`badge-trend ${rangeTrend.dir}`}>
                {rangeTrend.dir !== 'flat' && <Icon name={rangeTrend.dir === 'up' ? 'arrowUp' : 'arrowDown'} size={13} />}
                {trendLabel(rangeTrend, chart.counts.current)}
              </span>
            </div>
            <ResponsesChart series={chart.series} />
            {data.capped && <p className="chart-note">{tr('Chart uses your 20 most recent surveys that have responses.')}</p>}
          </div>
        </div>

        <div className="pair">
          <div className="card2">
            <div className="card2-head">
              <h2 className="card2-title gold">{tr('Top performing surveys')}</h2>
              <Link to="/analytics" className="link-more">View all<Icon name="arrowRight" size={15} /></Link>
            </div>
            <div className="tp">
              {s.top.length === 0 && <p className="muted pad">{tr('Responses will rank your surveys here.')}</p>}
              {s.top.map((x, i) => {
                const share = s.totalResponses ? Math.round((x._count.responses / s.totalResponses) * 100) : 0;
                return (
                  <Link to={`/surveys/${x.id}/responses`} className="tp-row" key={x.id}>
                    <span className={`rank r${i + 1}`}>{i + 1}</span>
                    <div className="grow">
                      <div className="tp-title">{x.title}</div>
                      <div className="tp-sub">{x._count.responses} responses</div>
                    </div>
                    <div className="tp-bar"><span style={{ width: `${share}%` }} /></div>
                    <strong className="tp-pct">{share}%</strong>
                  </Link>
                );
              })}
              {s.top.length > 0 && <p className="tp-foot">Share of all responses</p>}
            </div>
          </div>

          <div className="card2 insights">
            <div className="card2-head plain">
              <h2 className="card2-title">Quick insights</h2>
            </div>
            <div className="ins-body">
              <div>
                <div className={`ins-big ${s.t30.dir}`}>
                  <Icon name={s.t30.dir === 'down' ? 'trendDown' : 'trendUp'} size={22} />
                  {t30Text}
                </div>
                <p>Responses vs previous 30 days</p>
              </div>
              <div className="ins-bars" aria-hidden="true">
                {s.weekly.map((v, i) => (
                  <span key={i} className={i === s.weekly.length - 1 ? 'now' : ''} style={{ height: `${Math.max(8, (v / weeklyMax) * 100)}%` }} />
                ))}
              </div>
              <div className="ins-avg">
                <Icon name="users" size={18} />
                <div>
                  <strong>{s.avg}</strong>
                  <p>{tr('Average responses per survey')}</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

export default function Dashboard() {
  const { mode } = useMode();
  return mode === 'question' ? <ExamDashboard /> : <SurveyDashboard />;
}