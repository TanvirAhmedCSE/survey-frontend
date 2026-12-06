import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../auth.jsx';
import Icon from '../components/Icon.jsx';
import Kpi from '../components/Kpi.jsx';
import ResponsesChart from '../components/ResponsesChart.jsx';
import {
  collectTimes, dailySeries, fmtDate, periodCounts, sum, surveysGrowth,
  trend, trendLabel, useOverview, weeklySeries,
} from '../utils/overview';

const TONES = ['purple', 'blue', 'green', 'orange', 'pink'];
const DAY = 86400000;

function HeroArt() {
  return (
    <svg className="hero-art" viewBox="0 0 150 160" aria-hidden="true">
      <g transform="rotate(8 75 85)">
        <rect x="32" y="22" width="86" height="116" rx="12" fill="#ffffff" />
        <rect x="56" y="12" width="38" height="20" rx="8" fill="#cfc4ff" />
        <circle cx="75" cy="17" r="4" fill="#ffffff" />
        <g fill="none" stroke="#5b3df5" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round">
          <path d="m46 55 6 6 10-12" />
          <path d="m46 80 6 6 10-12" />
          <path d="m46 105 6 6 10-12" />
        </g>
        <g stroke="#cfc4ff" strokeWidth="5" strokeLinecap="round">
          <path d="M72 55h30M72 80h30M72 105h22" />
        </g>
      </g>
    </svg>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const { loading, error, data, reload } = useOverview();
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
      growth: surveysGrowth(surveys, 30),
      daily30: dailySeries(times, 30).map((d) => d.value),
      daily7: dailySeries(times, 7).map((d) => d.value),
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
    <section className="hero">
      <div>
        <h1>Welcome back, {firstName}</h1>
        <p>Here is what is happening with your surveys.</p>
      </div>
      <HeroArt />
      <Link to="/surveys/new" className="btn light">
        <Icon name="plus" size={18} />
        Create new survey
        <Icon name="arrowRight" size={16} />
      </Link>
    </section>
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
          <h3>No surveys yet</h3>
          <p>Create your first survey to see numbers and trends here.</p>
          <Link to="/surveys/new" className="btn primary"><Icon name="plus" size={18} />Create survey</Link>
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
        <Kpi
          tone="purple" icon="clipboard" value={s.total} label="Total surveys" color="#7b57f2"
          foot={s.created30 > 0 ? { dir: 'up', text: `+${s.created30} in the last 30 days` } : { dir: 'flat', text: 'No new surveys in 30 days' }}
          spark={s.growth}
        />
        <Kpi
          tone="green" icon="users" value={s.totalResponses} label="Total responses" color="#22b573"
          foot={{ dir: s.t30.dir, text: `${t30Text} vs previous 30 days` }}
          spark={s.daily30}
        />
        <Kpi
          tone="orange" icon="send" value={s.published} label="Published surveys" color="#f58a2d"
          foot={{ dir: 'flat', text: `${s.publishedPct}% of all surveys` }}
          meter={s.publishedPct}
        />
        <Kpi
          tone="blue" icon="calendar" value={s.p7.current} label="Responses, last 7 days" color="#3b7bf2"
          foot={{ dir: s.t7.dir, text: `${trendLabel(s.t7, s.p7.current)} vs previous 7 days` }}
          spark={s.daily7}
        />
      </section>

      <section className="dash-grid">
        <div className="card2 recent">
          <div className="card2-head">
            <h2 className="card2-title"><Icon name="list" size={20} />Recent surveys</h2>
            <Link to="/surveys" className="link-more">View all<Icon name="arrowRight" size={15} /></Link>
          </div>
          {s.recent.map((x, i) => (
            <div className="rrow" key={x.id}>
              <span className={`rr-icon tone-${TONES[i % TONES.length]}`}><Icon name="clipboard" size={20} /></span>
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
            <h2 className="card2-title"><Icon name="chart" size={20} />Analytics overview</h2>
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
            {data.capped && <p className="chart-note">Chart uses your 20 most recent surveys that have responses.</p>}
          </div>
        </div>

        <div className="pair">
          <div className="card2">
            <div className="card2-head">
              <h2 className="card2-title gold"><Icon name="trophy" size={20} />Top performing surveys</h2>
              <Link to="/analytics" className="link-more">View all<Icon name="arrowRight" size={15} /></Link>
            </div>
            <div className="tp">
              {s.top.length === 0 && <p className="muted pad">Responses will rank your surveys here.</p>}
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
              <h2 className="card2-title"><Icon name="lightbulb" size={20} />Quick insights</h2>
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
                  <p>Average responses per survey</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
