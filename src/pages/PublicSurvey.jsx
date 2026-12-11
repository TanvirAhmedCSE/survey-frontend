import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { computeVisible } from '../utils/logic';
import { deadlineState, fmtCountdown, fmtDateTime, fmtLate } from '../utils/deadline';
import { resolveTemplate, heroStyle, themeVars } from '../utils/templates';
import Icon from '../components/Icon.jsx';
import HeroArt from '../components/HeroArt.jsx';
import QuestionInput from '../components/QuestionInput.jsx';
import { word } from '../mode.jsx';

const isEmpty = (v) => v === undefined || String(v).trim() === '';

export default function PublicSurvey() {
  const { slug } = useParams();
  const [survey, setSurvey] = useState(null);
  const [answers, setAnswers] = useState({});
  const [error, setError] = useState('');
  const [serverErrors, setServerErrors] = useState([]);
  const [missing, setMissing] = useState([]);
  const [busy, setBusy] = useState(false);
  const tr = (s) => word(survey?.isQuestion, s);
  const [done, setDone] = useState(false);
  const [lateSec, setLateSec] = useState(0);
  const [score, setScore] = useState(null);
  const [offset, setOffset] = useState(0); // server time minus device time
  const [now, setNow] = useState(Date.now());
  const [closedByServer, setClosedByServer] = useState(false);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    api
      .get(`/public/surveys/${slug}`, { auth: false })
      .then((s) => {
        if (s.serverNow) setOffset(new Date(s.serverNow).getTime() - Date.now());
        setSurvey(s);
      })
      .catch((e) => setError(e.message));
  }, [slug, reload]);

  // tick every second when there is a deadline or a pending start time
  useEffect(() => {
    if (!survey?.deadline && !survey?.notStarted) return;
    const h = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(h);
  }, [survey]);

  const waitMs = survey?.notStarted ? new Date(survey.startAt).getTime() - (now + offset) : null;
  useEffect(() => {
    if (waitMs !== null && waitMs <= 0) setReload((n) => n + 1); // open automatically
  }, [waitMs]);

  const visible = useMemo(
    () => (survey ? computeVisible(survey.questions, answers) : {}),
    [survey, answers]
  );

  // warn before closing/refreshing the tab if something is answered but not submitted yet
  useEffect(() => {
    const dirty = !done && !closedByServer && Object.values(answers).some((v) => !isEmpty(v));
    if (!dirty) return;
    const warn = (e) => {
      e.preventDefault();
      e.returnValue = ''; // required by some browsers to show the dialog
    };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [answers, done, closedByServer]);

  const set = (id, v) => setAnswers((a) => ({ ...a, [id]: v }));

  async function submit(e) {
    e.preventDefault();
    setServerErrors([]);

    const missingIds = survey.questions
      .filter((q) => visible[q.id] && q.required && isEmpty(answers[q.id]))
      .map((q) => q.id);
    setMissing(missingIds);
    if (missingIds.length) return;

    // send only visible, non-empty answers
    const payload = {};
    survey.questions.forEach((q) => {
      const v = answers[q.id];
      if (visible[q.id] && !isEmpty(v)) payload[q.id] = v;
    });

    setBusy(true);
    try {
      const r = await api.post(`/public/surveys/${slug}/submit`, { answers: payload }, { auth: false });
      setLateSec(r?.lateSeconds || 0);
      setScore(r?.score || null);
      setDone(true);
    } catch (err) {
      if (err.code === 'SURVEY_CLOSED') {
        setClosedByServer(true);
        return;
      }
      if (err.code === 'SURVEY_NOT_STARTED') {
        setReload((n) => n + 1);
        return;
      }
      setServerErrors(err.errors || [err.message]);
    } finally {
      setBusy(false);
    }
  }

  if (error)
    return (
      <div className="public">
        <div className="empty bordered">
          <span className="empty-icon"><Icon name="alert" size={26} /></span>
          <h3>{tr('Survey unavailable')}</h3>
          <p>{error}</p>
        </div>
      </div>
    );
  if (!survey)
    return <div className="splash"><Icon name="loader" size={28} spin /></div>;
  if (done)
    return (
      <div className="public">
        <div className="panel done">
          <span className="done-mark"><Icon name="check" size={30} /></span>
          <h2 className="h2">Thank you</h2>
          {score && <p className="h2">Your marks: {score.final} / {score.total}</p>}
          {score?.deducted > 0 && <p className="muted">{score.deducted.toFixed(2)} marks deducted for late submission.</p>}
          <p className="muted">
            Your response has been recorded
            {lateSec > 0 && <strong> ({fmtLate(lateSec)} late)</strong>}
            . You can close this page.
          </p>
        </div>
      </div>
    );

  if (survey.notStarted)
    return (
      <div className="public">
        <div className="empty bordered">
          <span className="empty-icon"><Icon name="clock" size={26} /></span>
          <h3>{survey.title}</h3>
          <p>Starts at: <strong>{fmtDateTime(survey.startAt)}</strong></p>
          {survey.deadline && (
            <p>
              Deadline: <strong>{fmtDateTime(survey.deadline)}</strong>
              {survey.graceMinutes > 0 && ` (+${survey.graceMinutes} min extra time)`}
            </p>
          )}
          <p>Opens in <strong>{fmtCountdown(Math.max(0, waitMs))}</strong></p>
        </div>
      </div>
    );

  const dl = deadlineState(survey.deadline, survey.graceMinutes, now + offset);

  if (closedByServer || dl.state === 'closed')
    return (
      <div className="public">
        <div className="empty bordered">
          <span className="empty-icon"><Icon name="clock" size={26} /></span>
          <h3>{tr('This survey is closed')}</h3>
          <p>
            {survey.deadline
              ? `The deadline was ${fmtDateTime(survey.deadline)}${survey.graceMinutes ? ` (+${survey.graceMinutes} min extra time)` : ''}. Responses are no longer accepted.`
              : 'Responses are no longer accepted.'}
          </p>
        </div>
      </div>
    );

  const shown = survey.questions.filter((q) => visible[q.id]);
  const answered = shown.filter((q) => !isEmpty(answers[q.id])).length;
  const pct = shown.length ? Math.round((answered / shown.length) * 100) : 0;
  const t = resolveTemplate(survey.theme, survey.custom);

  return (
    <div className="themed-page themed" style={{ background: t.bg, ...themeVars(t) }}>
      <div className="public">
        <form onSubmit={submit} noValidate>
          <div className={`survey-hero ${t.logo ? 'has-logo' : ''}`} style={heroStyle(t)}>
            <HeroArt category={t.category} logo={t.logo} />
            <h1>{survey.title}</h1>
            {survey.description && <p>{survey.description}</p>}
          </div>

          {survey.deadline && (
            <div className={`alert ${dl.state === 'late' ? '' : 'is-info'}`}>
              {dl.state === 'late' ? (
                <>
                  The deadline has passed. If you submit now, your response will be counted as{' '}
                  <strong>late submission</strong>.
                  {' '}This form closes in <strong>{fmtCountdown(dl.msLeft)}</strong>.
                </>
              ) : (
                <>
                  Closes on <strong>{fmtDateTime(survey.deadline)}</strong>
                  {survey.graceMinutes > 0 && ` (+${survey.graceMinutes} min extra time, counted as late)`}.
                  {' '}Time left: <strong>{fmtCountdown(dl.msLeft)}</strong>
                </>
              )}
            </div>
          )}

          {survey.rules && (
            <div className="panel rules-card">
              <p className="rules-text">{survey.rules}</p>
            </div>
          )}

          {shown.length > 0 && (
            <div className="progress-wrap">
              <div className="progress-text">
                <span>{answered} of {shown.length} form completed</span>
                <span>{pct}%</span>
              </div>
              <div className="progress"><span style={{ width: `${pct}%` }} /></div>
            </div>
          )}

          {survey.questions.map((q) =>
            !visible[q.id] ? null : (
              <div className={`qcard ${missing.includes(q.id) ? 'invalid' : ''}`} key={q.id}>
                <label className="q-label">
                  {q.label}
                  {q.required && <span className="req-tag">Required</span>}
                </label>

                {q.description && <p className="q-desc">{q.description}</p>}
                {(q.images || (q.image ? [q.image] : [])).map((src, i) => (
                  <img className="q-img" src={src} alt="" key={i} />
                ))}
                <QuestionInput q={q} value={answers[q.id]} onChange={(v) => set(q.id, v)} slug={slug} />

                {missing.includes(q.id) && (
                  <div className="err-text">This question is required.</div>
                )}
              </div>
            )
          )}

          {serverErrors.length > 0 && (
            <div className="alert">{serverErrors.map((m, i) => <div key={i}>{m}</div>)}</div>
          )}

          <div className="submit-row">
            <button className="btn primary block" disabled={busy}>
              {busy ? <Icon name="loader" spin /> : null}
              {busy ? 'Submitting' : 'Submit response'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}