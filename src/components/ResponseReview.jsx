import { useState } from 'react';
import { api } from '../api';
import { invalidateExams } from '../utils/examData';
import Icon from './Icon.jsx';

export default function ResponseReview({ surveyId, response: r, questions, isQ, marking, renderAnswer, onClose, onSaved }) {
  const [marks, setMarks] = useState(() =>
    Object.fromEntries(questions.filter((q) => !q.notQuestion).map((q) => {
      const m = r.marks?.[q.id];
      return [q.id, { got: m?.got ?? '', max: m?.max ?? 0 }];
    }))
  );
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const set = (id, k, v) => setMarks((all) => ({ ...all, [id]: { ...all[id], [k]: v } }));

  const canCheck = isQ && marking !== 'reveal'; // manual and hidden only
  const locked = canCheck && !!r.checked;

  // an empty box stays "not checked" only when the question carries marks
  const saveMarks = () => {
    const body = Object.fromEntries(Object.entries(marks).map(([id, m]) => {
      const max = Number(m.max) || 0;
      return [id, { max, got: m.got === '' ? (max > 0 ? null : 0) : Number(m.got) }];
    }));
    return api.patch(`/surveys/${surveyId}/responses/${r.id}/marks`, { marks: body });
  };

  async function save() {
    setBusy(true);
    setErr('');
    try {
      await saveMarks();
      invalidateExams();
      await onSaved();
      onClose();
    } catch (e) {
      setErr(e.message);
      setBusy(false);
    }
  }

  async function markChecked() {
    if (!window.confirm('Mark this response as checked? Marks cannot be changed after this.')) return;
    setBusy(true);
    setErr('');
    try {
      await saveMarks(); // save what is typed first, so nothing is lost
      await api.patch(`/surveys/${surveyId}/responses/${r.id}/checked`);
      invalidateExams();
      await onSaved(); // reload: this response now comes back with checked = true
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="review-back">
      <div className="review" role="dialog" aria-label="Submitted form">
        <div className="row between">
          <h3 className="h3">Submitted {new Date(r.submittedAt).toLocaleString()}</h3>
          <button className="btn ghost sm icon-only" onClick={onClose} aria-label="Close"><Icon name="x" /></button>
        </div>
        {questions.map((q, i) => (
          <div className="panel stack" key={q.id}>
            <strong>{i + 1}. {q.label}</strong>
            <div className="rules-text">{renderAnswer(r.answers[q.id])}</div>
            {isQ && q.answer !== undefined && <span className="muted small-text">Correct answer: {[].concat(q.answer).join(', ')}</span>}
            {isQ && !q.notQuestion && (
              <div className="row gap wrap">
                {[['got', 'Marks received'], ['max', 'Question marks']].map(([k, label]) => (
                  <label className="field mark-field" key={k}>
                    {label}
                    <input
                      type="number" min="0" max="1000" step="0.5"
                      value={marks[q.id][k]}
                      readOnly={locked}
                      onChange={(e) => set(q.id, k, e.target.value)}
                    />
                  </label>
                ))}
              </div>
            )}
          </div>
        ))}
        {err && <div className="alert">{err}</div>}
        {isQ && <button className="btn primary block" onClick={save} disabled={busy || locked}>Save marks</button>}
        {canCheck && (
          locked ? (
            <div className="alert is-info row gap"><Icon name="check" size={16} />Checked. Marks are locked.</div>
          ) : (
            <button className="btn block" onClick={markChecked} disabled={busy}>
              <Icon name="check" size={16} />
              Mark as Checked
            </button>
          )
        )}
      </div>
    </div>
  );
}