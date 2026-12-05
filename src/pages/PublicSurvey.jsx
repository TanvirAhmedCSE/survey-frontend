import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';
import { computeVisible } from '../utils/logic';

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
      .filter((q) => visible[q.id] && q.required && (answers[q.id] === undefined || String(answers[q.id]).trim() === ''))
      .map((q) => q.id);
    setMissing(missingIds);
    if (missingIds.length) return;

    // send only visible, non-empty answers
    const payload = {};
    survey.questions.forEach((q) => {
      const v = answers[q.id];
      if (visible[q.id] && v !== undefined && String(v).trim() !== '') payload[q.id] = v;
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

  if (error) return <div className="center muted pad">{error}</div>;
  if (!survey) return <div className="center muted pad">Loading...</div>;
  if (done)
    return (
      <div className="public">
        <div className="card center">
          <h2>Thank you! 🎉</h2>
          <p className="muted">Your response has been recorded.</p>
        </div>
      </div>
    );

  return (
    <div className="public">
      <form onSubmit={submit}>
        <div className="card">
          <h1>{survey.title}</h1>
          {survey.description && <p className="muted">{survey.description}</p>}
        </div>

        {survey.questions.map((q) =>
          !visible[q.id] ? null : (
            <div className={`card ${missing.includes(q.id) ? 'invalid' : ''}`} key={q.id}>
              <label className="q-label">
                {q.label} {q.required && <span className="req">*</span>}
              </label>

              {q.type === 'mcq' &&
                q.options.map((o) => (
                  <label className="check opt" key={o}>
                    <input type="radio" name={q.id} checked={answers[q.id] === o} onChange={() => set(q.id, o)} />
                    {o}
                  </label>
                ))}

              {q.type === 'text' && (
                <textarea rows={3} maxLength={2000} value={answers[q.id] || ''} onChange={(e) => set(q.id, e.target.value)} />
              )}

              {q.type === 'rating' && (
                <div className="stars">
                  {[1, 2, 3, 4, 5].map((n) => (
                    <button
                      type="button"
                      key={n}
                      className={(answers[q.id] || 0) >= n ? 'star on' : 'star'}
                      onClick={() => set(q.id, n)}
                    >★</button>
                  ))}
                </div>
              )}

              {missing.includes(q.id) && <div className="err-text">This question is required</div>}
            </div>
          )
        )}

        {serverErrors.length > 0 && (
          <div className="alert">{serverErrors.map((m, i) => <div key={i}>{m}</div>)}</div>
        )}

        <button className="btn primary" disabled={busy}>{busy ? 'Submitting...' : 'Submit'}</button>
      </form>
    </div>
  );
}
