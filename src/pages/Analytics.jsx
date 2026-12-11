import { useEffect, useMemo, useState } from 'react';
import { useMode } from '../mode.jsx';
import { Link } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import Icon from '../components/Icon.jsx';
import Kpi from '../components/Kpi.jsx';
import ResponsesChart from '../components/ResponsesChart.jsx';
import ExamAnalytics from './ExamAnalytics.jsx';
import {
  collectTimes, dailySeries, fmtDate, periodCounts, sum, trend, trendLabel,
  useOverview, weekdaySeries,
} from '../utils/overview';

const TICK = { fill: '#656b67', fontSize: 12 };

function SurveyAnalytics() {
  const { mode, tr } = useMode();
  const { loading, error, data, reload } = useOverview(mode);
  const [range, setRange] = useState(30);
  const [surveyId, setSurveyId] = useState('');

  useEffect(() => setSurveyId(''), [mode]); 

  const a = useMemo(() => {
    if (!data) return null;
    const selected = collectTimes(data, surveyId);
    const series = dailySeries(selected, range);
    const counts = periodCounts(selected, range);
    const best = series.reduce((m, d) => (d.value > m.value ? d : m), series[0]);
    const inRange = new Set(series.map((d) => d.ms));
    const rangeTimes = selected.filter((t) => inRange.has(new Date(t).setHours(0, 0, 0, 0)));

    const rows = data.surveys.map((s) => {
      const times = data.times[s.id];
      const own = times ? periodCounts(times, range).current : null;
      return {
        survey: s,
        total: s._count.responses,
        inRange: own,
        last: times && times.length ? Math.max(...times) : null,
      };
    });
    const activeCount = rows.filter((r) => r.inRange > 0).length;
    const rangeTotalAll = sum(rows.map((r) => r.inRange || 0));
    return {
      series, counts, best, rows, activeCount, rangeTotalAll,
      t: trend(counts.current, counts.previous),
      weekday: weekdaySeries(rangeTimes),
      withData: data.surveys.filter((s) => s._count.responses > 0),
      byRange: [...rows].filter((r) => r.inRange > 0).sort((x, y) => y.inRange - x.inRange).slice(0, 8),
    };
  }, [data, range, surveyId]);

  const head = (
    <div className="page-head">
      <div>
        <h1 className="h1">Analytics</h1>
        <p className="lead">{tr('See how your surveys are performing over time.')}</p>
      </div>
      <div className="row gap wrap">
        <select className="select-sm" value={surveyId} onChange={(e) => setSurveyId(e.target.value)} aria-label={tr('Survey')}>
          <option value="">{tr('All surveys')}</option>
          {a?.withData.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}
        </select>
        <select className="select-sm" value={range} onChange={(e) => setRange(Number(e.target.value))} aria-label="Time range">
          <option value={7}>Last 7 days</option>
          <option value={30}>Last 30 days</option>
          <option value={90}>Last 90 days</option>
        </select>
      </div>
    </div>
  );

  if (error && !data)
    return <>{head}<div className="alert">{error} <button className="linkbtn" onClick={reload}>Try again</button></div></>;
  if (loading && !data) return <>{head}<div className="splash"><Icon name="loader" size={28} spin /></div></>;
  if (!a) return head;

  if (data.surveys.length === 0)
    return (
      <>
        {head}
        <div className="card2 empty">
          <span className="empty-icon"><Icon name="chart" size={26} /></span>
          <h3>Nothing to analyse yet</h3>
          <p>{tr('Publish a survey and share the link. Trends will appear here.')}</p>
          <Link to="/surveys/new" className="btn primary"><Icon name="plus" size={18} />{tr('Create survey')}</Link>
        </div>
      </>
    );

  const perDay = (a.counts.current / range).toFixed(1);
  const maxByRange = Math.max(...a.byRange.map((r) => r.inRange), 1);

  return (
    <>
      {head}

      <section className="kpis">
        <Kpi value={a.counts.current} label={`Responses, last ${range} days`}
          foot={{ dir: a.t.dir, text: `${trendLabel(a.t, a.counts.current)} vs previous ${range} days` }} />
        <Kpi value={`${a.activeCount} of ${data.surveys.length}`} label={tr('Surveys with responses')}
          foot={{ dir: 'flat', text: `In the last ${range} days` }}
          meter={Math.round((a.activeCount / data.surveys.length) * 100)} />
        <Kpi value={perDay} label="Average per day"
          foot={{ dir: 'flat', text: `Across ${range} days` }} />
        <Kpi value={a.best.value} label="Best day"
          foot={{ dir: 'flat', text: a.best.value > 0 ? a.best.label : 'No responses in this period' }} />
      </section>

      <section className="card2 spaced">
        <div className="card2-head">
          <h2 className="card2-title">Responses over time</h2>
          <span className="muted small-text">{surveyId ? tr('Selected survey') : tr('All surveys')}</span>
        </div>
        <div className="overview-body">
          <ResponsesChart series={a.series} height={300} />
          {data.capped && !surveyId && <p className="chart-note">{tr('Trends use your 20 most recent surveys that have responses.')}</p>}
        </div>
      </section>

      <section className="two-col">
        <div className="card2">
          <div className="card2-head plain">
            <h2 className="card2-title">{tr('Responses by survey')}</h2>
            <span className="muted small-text">Last {range} days</span>
          </div>
          <div className="bars-list">
            {a.byRange.length === 0 && <p className="muted pad">No responses in this period.</p>}
            {a.byRange.map((r) => (
              <Link to={`/surveys/${r.survey.id}/responses`} className="bl-row" key={r.survey.id}>
                <span className="bl-title">{r.survey.title}</span>
                <span className="bl-bar"><i style={{ width: `${(r.inRange / maxByRange) * 100}%` }} /></span>
                <strong>{r.inRange}</strong>
              </Link>
            ))}
          </div>
        </div>

        <div className="card2">
          <div className="card2-head plain">
            <h2 className="card2-title">Activity by weekday</h2>
            <span className="muted small-text">Last {range} days</span>
          </div>
          <div className="overview-body">
            <ResponsiveContainer width="100%" height={230}>
              <BarChart data={a.weekday} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
                <CartesianGrid stroke="#e1e4e0" vertical={false} />
                <XAxis dataKey="name" tick={TICK} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={TICK} axisLine={false} tickLine={false} />
                <Tooltip cursor={{ fill: '#eceeeb' }} contentStyle={{ borderRadius: 10, border: '1px solid #e1e4e0', boxShadow: 'none', fontSize: 13 }} />
                <Bar dataKey="value" name="Responses" fill="#0b7a55" radius={[6, 6, 0, 0]} maxBarSize={40} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </section>

      <section className="card2 table2 spaced">
        <div className="card2-head">
          <h2 className="card2-title">{tr('All surveys')}</h2>
        </div>
        <div className="trow thead cols-an">
          <span>{tr('Survey')}</span><span>Status</span><span>Total</span><span>Last {range} days</span><span>Last response</span><span className="right">Details</span>
        </div>
        {a.rows.map((r) => (
          <div className="trow cols-an" key={r.survey.id}>
            <div className="t-survey"><div className="grow"><span className="t-title static">{r.survey.title}</span></div></div>
            <div><span className={`status ${r.survey.isPublished ? 'on' : ''}`}><i />{r.survey.isPublished ? 'Published' : 'Draft'}</span></div>
            <div className="t-num"><strong>{r.total}</strong></div>
            <div className="t-num"><strong>{r.inRange === null ? '-' : r.inRange}</strong></div>
            <div className="t-date">{r.last ? fmtDate(r.last) : '-'}</div>
            <div className="t-actions">
              <Link to={`/surveys/${r.survey.id}/responses`} className="btn view sm">Question results<Icon name="arrowRight" size={14} /></Link>
            </div>
          </div>
        ))}
      </section>
    </>
  );
}

export default function Analytics() {
  const { mode } = useMode();
  return mode === 'question' ? <ExamAnalytics /> : <SurveyAnalytics />;
}