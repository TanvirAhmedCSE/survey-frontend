import { useState } from 'react';
import { api } from '../api';
import Icon from './Icon.jsx';
import { ACCEPT, MAX_MB } from '../utils/questionTypes';

export default function QuestionInput({ q, value, onChange, slug }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  if (q.type === 'mcq')
    return (
      <div className="choices">
        {q.options.map((o, i) => (
          <label className={`choice ${value === o ? 'on' : ''}`} key={i}>
            <input type="radio" name={q.id} checked={value === o} onChange={() => onChange(o)} />
            {o}
          </label>
        ))}
      </div>
    );

  if (q.type === 'checkbox') {
    const sel = Array.isArray(value) ? value : [];
    const toggle = (o) => onChange(sel.includes(o) ? sel.filter((x) => x !== o) : [...sel, o]);
    return (
      <div className="choices">
        {q.options.map((o, i) => (
          <label className={`choice ${sel.includes(o) ? 'on' : ''}`} key={i}>
            <input type="checkbox" checked={sel.includes(o)} onChange={() => toggle(o)} />
            {o}
          </label>
        ))}
      </div>
    );
  }

  if (q.type === 'dropdown')
    return (
      <select className="q-select" value={value || ''} onChange={(e) => onChange(e.target.value)}>
        <option value="">Choose</option>
        {q.options.map((o, i) => <option key={i} value={o}>{o}</option>)}
      </select>
    );

  if (q.type === 'text')
    return <input className="q-input" maxLength={2000} placeholder="Type your answer" value={value || ''} onChange={(e) => onChange(e.target.value)} />;

  if (q.type === 'paragraph')
    return <textarea rows={4} maxLength={5000} placeholder="Type your answer" value={value || ''} onChange={(e) => onChange(e.target.value)} />;

  if (q.type === 'date' || q.type === 'time')
    return <input className="q-input" type={q.type} value={value || ''} onChange={(e) => onChange(e.target.value)} />;

  if (q.type === 'rating')
    return (
      <div className="stars" role="radiogroup" aria-label={q.label}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            type="button"
            key={n}
            className={(value || 0) >= n ? 'star on' : 'star'}
            onClick={() => onChange(n)}
            aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
          >
            <Icon name="star" size={34} fill />
          </button>
        ))}
      </div>
    );

  if (q.type === 'scale') {
    const { min = 1, max = 5, minLabel, maxLabel } = q.scale || {};
    return (
      <div className="scale">
        {minLabel && <span className="scale-lbl">{minLabel}</span>}
        {Array.from({ length: max - min + 1 }, (_, i) => min + i).map((n) => (
          <button type="button" key={n} className={`scale-btn ${value === n ? 'on' : ''}`} onClick={() => onChange(n)}>
            {n}
          </button>
        ))}
        {maxLabel && <span className="scale-lbl">{maxLabel}</span>}
      </div>
    );
  }

  if (q.type === 'file') {
    const files = Array.isArray(value) ? value : [];
    const max = q.maxFiles || 1;

    const pick = async (e) => {
      const f = e.target.files[0];
      e.target.value = '';
      if (!f) return;
      if (f.size > MAX_MB * 1048576) return setErr(`File is too large (max ${MAX_MB} MB)`);
      setErr('');
      setBusy(true);
      try {
        const r = await api.upload(`/public/surveys/${slug}/upload`, f, { auth: false });
        onChange([...files, { url: r.url, name: r.name }]);
      } catch (ex) {
        setErr(ex.message);
      } finally {
        setBusy(false);
      }
    };

    return (
      <div>
        {files.length > 0 && (
          <div className="file-list">
            {files.map((f, i) => (
              <div className="file-item" key={i}>
                <span className="row gap"><Icon name="file" size={16} />{f.name}</span>
                <button type="button" className="btn sm ghost icon-only" aria-label="Remove file" onClick={() => onChange(files.filter((_, idx) => idx !== i))}>
                  <Icon name="x" size={15} />
                </button>
              </div>
            ))}
          </div>
        )}
        {files.length < max && (
          <label className="btn">
            <Icon name={busy ? 'loader' : 'upload'} size={16} spin={busy} />
            {busy ? 'Uploading' : 'Upload file'}
            <input type="file" accept={ACCEPT} style={{ display: 'none' }} disabled={busy} onChange={pick} />
          </label>
        )}
        <p className="muted small-text file-hint">Up to {max} file(s), max {MAX_MB} MB each. Images, PDF, Word, Excel or text.</p>
        {err && <div className="err-text">{err}</div>}
      </div>
    );
  }

  return null;
}