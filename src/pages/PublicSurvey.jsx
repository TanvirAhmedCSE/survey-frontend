import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { computeVisible } from '../utils/logic';
import { getTemplate, heroStyle, themeVars } from '../utils/templates';
import Icon from '../components/Icon.jsx';
import HeroArt from '../components/HeroArt.jsx';

const isEmpty = (v) => v === undefined || String(v).trim() === '';

export default function PublicSurvey() {
  const { slug } = useParams();
  const [survey, setSurvey] = useState(null);
  const [answers, setAnswers] = useState({});
  const [error, setError] = useState('');
  const [serverErrors, setServerErrors] = useState([]);
  const [missing, setMissing] = useState([]);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    api
      .get(`/public/surveys/${slug}`, { auth: false })
      .then(setSurvey)
      .catch((e) => setError(e.message));
  }, [slug]);

  const visible = useMemo(
    () => (survey ? computeVisible(survey.questions, answers) : {}),
    [survey, answers]
  );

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
      await api.post(`/public/surveys/${slug}/submit`, { answers: payload }, { auth: false });
      setDone(true);
    } catch (err) {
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
          <h3>Survey unavailable</h3>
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
          <p className="muted">Your response has been recorded. You can close this page.</p>
        </div>
      </div>
    );

  const shown = survey.questions.filter((q) => visible[q.id]);
  const answered = shown.filter((q) => !isEmpty(answers[q.id])).length;
  const pct = shown.length ? Math.round((answered / shown.length) * 100) : 0;
  const t = getTemplate(survey.theme);

  return (
    <div className="themed-page themed" style={{ background: t.bg, ...themeVars(t) }}>
      <div className="public">
        <form onSubmit={submit} noValidate>
          <div className="survey-hero" style={heroStyle(t)}>
            <HeroArt category={t.category} />
            <h1>{survey.title}</h1>
            {survey.description && <p>{survey.description}</p>}
          </div>

          {shown.length > 0 && (
            <div className="progress-wrap">
              <div className="progress-text">
                <span>{answered} of {shown.length} answered</span>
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

                {q.type === 'mcq' && (
                  <div className="choices">
                    {q.options.map((o) => (
                      <label className={`choice ${answers[q.id] === o ? 'on' : ''}`} key={o}>
                        <input type="radio" name={q.id} checked={answers[q.id] === o} onChange={() => set(q.id, o)} />
                        {o}
                      </label>
                    ))}
                  </div>
                )}

                {q.type === 'text' && (
                  <textarea rows={3} maxLength={2000} placeholder="Type your answer" value={answers[q.id] || ''} onChange={(e) => set(q.id, e.target.value)} />
                )}

                {q.type === 'rating' && (
                  <div className="stars" role="radiogroup" aria-label={q.label}>
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button
                        type="button"
                        key={n}
                        className={(answers[q.id] || 0) >= n ? 'star on' : 'star'}
                        onClick={() => set(q.id, n)}
                        aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
                      >
                        <Icon name="star" size={34} fill />
                      </button>
                    ))}
                  </div>
                )}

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