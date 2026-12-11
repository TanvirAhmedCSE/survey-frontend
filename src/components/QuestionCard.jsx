import { useState } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { api } from '../api';
import Icon from './Icon.jsx';
import { CHOICE_TYPES, MAX_IMAGES, MAX_MB, TYPE_META } from '../utils/questionTypes';

const OPT_ICON = { mcq: 'circle', checkbox: 'checkSquare', dropdown: 'chevronDown' };
const HINT = {
  text: 'Respondents will see a one-line box.',
  paragraph: 'Respondents will see a large text box.',
  rating: 'Respondents will pick 1 to 5 stars.',
  date: 'Respondents will pick a date.',
  time: 'Respondents will pick a time.',
};
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

function defaultVal(src) {
  if (!src) return '';
  if (CHOICE_TYPES.includes(src.type)) return src.options?.[0] ?? '';
  if (src.type === 'rating') return '1';
  if (src.type === 'scale') return String(src.scale?.min ?? 1);
  return '';
}

export default function QuestionCard({ q, index, all, isQ, tracked, onChange, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: q.id,
  });
  const [up, setUp] = useState({ busy: false, err: '' });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
    position: 'relative',
    zIndex: isDragging ? 5 : undefined,
  };

  const meta = TYPE_META[q.type] || TYPE_META.text;
  const earlier = all.slice(0, index);
  const cond = q.condition;
  const op = cond && 'notEquals' in cond ? 'notEquals' : 'equals';
  const val = cond ? cond[op] ?? '' : '';
  const src = cond && earlier.find((p) => p.id === cond.questionId);
  const numbers = src?.type === 'scale' ? range(src.scale?.min ?? 1, src.scale?.max ?? 5) : [1, 2, 3, 4, 5];
  const sc = q.scale || { min: 1, max: 5 };
  const imgs = q.images || (q.image ? [q.image] : []);

  const setCond = (questionId, operator, value) =>
    onChange({ condition: { questionId, [operator]: value } });
  const key = [].concat(q.answer ?? []);
  // keep the correct answer in step when an option is renamed or removed
  const remap = (from, to) =>
    Array.isArray(q.answer) ? q.answer.flatMap((a) => (a === from ? to ?? [] : a)) : q.answer === from ? to : q.answer;
  const setOption = (i, v) =>
    onChange({ options: q.options.map((o, idx) => (idx === i ? v : o)), answer: remap(q.options[i], v) });
  const toggleKey = (o) =>
    onChange({ answer: q.type !== 'checkbox' ? o : key.includes(o) ? key.filter((x) => x !== o) : [...key, o] });
  const setScale = (patch) => onChange({ scale: { ...sc, ...patch } });

  async function pickImage(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_MB * 1048576) return setUp({ busy: false, err: `Max ${MAX_MB} MB` });
    setUp({ busy: true, err: '' });
    try {
      const r = await api.upload('/uploads/image', f);
      onChange({ images: [...imgs, r.url], image: undefined });
      setUp({ busy: false, err: '' });
    } catch (ex) {
      setUp({ busy: false, err: ex.message });
    }
  }

  return (
    <div className="panel stack" ref={setNodeRef} style={style}>
      <div className="q-head">
        <div className="row gap">
          <span className="handle" title="Drag to reorder" {...attributes} {...listeners}>
            <Icon name="grip" size={18} />
          </span>
          <span className="q-num">{index + 1}</span>
          <span className="type-pill">
            <Icon name={meta.icon} size={13} />
            {meta.title}
          </span>
        </div>
        <button className="btn danger ghost sm icon-only" onClick={onDelete} aria-label="Delete question" title="Delete question">
          <Icon name="trash" size={16} />
        </button>
      </div>

      <input
        className="q-label-input"
        placeholder="Type your question"
        value={q.label}
        onChange={(e) => onChange({ label: e.target.value })}
      />
      <input
        className="q-desc-input"
        placeholder="Description (optional)"
        maxLength={500}
        value={q.description || ''}
        onChange={(e) => onChange({ description: e.target.value })}
      />

      {imgs.map((src, i) => (
        <div className="q-img-wrap" key={src}>
          <img className="q-img" src={src} alt="" />
          <button
            className="btn sm danger ghost"
            onClick={() => onChange({ images: imgs.filter((_, idx) => idx !== i), image: undefined })}
          >
            <Icon name="trash" size={14} />
            Remove image
          </button>
        </div>
      ))}

      {CHOICE_TYPES.includes(q.type) && (
        <div className="opt-list">
          {q.options.map((o, i) => (
            <div className="opt-row" key={i}>
              <Icon name={OPT_ICON[q.type]} size={18} className="dot" />
              <input value={o} onChange={(e) => setOption(i, e.target.value)} />
              <button
                className="btn ghost sm icon-only"
                disabled={q.options.length <= 2}
                onClick={() => onChange({ options: q.options.filter((_, idx) => idx !== i), answer: remap(o) })}
                aria-label="Remove option"
                title="Remove option"
              >
                <Icon name="x" size={16} />
              </button>
            </div>
          ))}
          <div>
            <button
              className="btn sm"
              onClick={() => onChange({ options: [...q.options, `Option ${q.options.length + 1}`] })}
            >
              <Icon name="plus" size={15} />
              Add option
            </button>
          </div>
        </div>
      )}

      {q.type === 'scale' && (
        <div className="scale-cfg">
          <select value={sc.min} onChange={(e) => setScale({ min: Number(e.target.value) })}>
            {[0, 1].map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <span>to</span>
          <select value={sc.max} onChange={(e) => setScale({ max: Number(e.target.value) })}>
            {range(2, 10).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <input placeholder="Label for lowest (optional)" maxLength={40} value={sc.minLabel || ''} onChange={(e) => setScale({ minLabel: e.target.value })} />
          <input placeholder="Label for highest (optional)" maxLength={40} value={sc.maxLabel || ''} onChange={(e) => setScale({ maxLabel: e.target.value })} />
        </div>
      )}

      {q.type === 'file' && (
        <div className="scale-cfg">
          <span>Max files</span>
          <select value={q.maxFiles || 1} onChange={(e) => onChange({ maxFiles: Number(e.target.value) })}>
            {range(1, 5).map((n) => <option key={n} value={n}>{n}</option>)}
          </select>
          <span className="muted small-text">Images, PDF, Word, Excel, text. Max {MAX_MB} MB each.</span>
        </div>
      )}

      {HINT[q.type] && (
        <div className="q-hint"><Icon name={meta.icon} size={16} />{HINT[q.type]}</div>
      )}

      {tracked && !q.notQuestion && (
        <div className="key-box">
          {CHOICE_TYPES.includes(q.type) ? (
            <div className="row gap wrap">
              <strong>Correct answer</strong>
              {q.options.map((o, i) => (
                <label className="check" key={i}>
                  <input type={q.type === 'checkbox' ? 'checkbox' : 'radio'} checked={key.includes(o)} onChange={() => toggleKey(o)} />
                  <span>{o}</span>
                </label>
              ))}
            </div>
          ) : q.type !== 'file' && (
            <label className="field">
              Correct answer{['text', 'paragraph'].includes(q.type) ? ' (optional)' : ''}
              <input
                type={['date', 'time'].includes(q.type) ? q.type : 'text'}
                value={q.answer || ''}
                onChange={(e) => onChange({ answer: e.target.value || undefined })}
              />
            </label>
          )}
          <label className="field">
            Marks
            <input type="number" min="0" max="1000" step="0.5" value={q.marks ?? ''} onChange={(e) => onChange({ marks: e.target.value === '' ? undefined : Number(e.target.value) })} />
          </label>
        </div>
      )}

      <div className="q-foot">
        <label className="check">
          <input
            type="checkbox"
            checked={!!q.required}
            onChange={(e) => onChange({ required: e.target.checked })}
          />
          <span>Required</span>
        </label>

        <label className="check">
          <input
            type="checkbox"
            checked={!!cond}
            disabled={earlier.length === 0}
            onChange={(e) =>
              e.target.checked
                ? setCond(earlier[0].id, 'equals', defaultVal(earlier[0]))
                : onChange({ condition: undefined })
            }
          />
          <span>Show only if</span>
        </label>

        {isQ && (
          <select
            className="select-sm"
            value={q.notQuestion ? q.role || 'no' : 'yes'}
            onChange={(e) => {
              const v = e.target.value;
              onChange({
                notQuestion: v === 'yes' ? undefined : true,
                role: v === 'name' || v === 'id' ? v : undefined,
              });
            }}
            aria-label="Item type"
          >
            <option value="yes">Question</option>
            <option value="no">Not Question</option>
            <option value="name">Name</option>
            <option value="id">ID</option>
          </select>
        )}

        {imgs.length < MAX_IMAGES && (
          <label className="btn sm">
            <Icon name={up.busy ? 'loader' : 'image'} size={15} spin={up.busy} />
            {up.busy ? 'Uploading' : imgs.length ? `Add image (${imgs.length}/${MAX_IMAGES})` : 'Add image'}
            <input type="file" accept="image/*" style={{ display: 'none' }} disabled={up.busy} onChange={pickImage} />
          </label>
        )}
      </div>
      {up.err && <span className="err-text">{up.err}</span>}

      {cond && (
        <div className="cond">
          <span className="cond-label">This question appears only when</span>
          <select
            value={cond.questionId}
            onChange={(e) => {
              const s = earlier.find((p) => p.id === e.target.value);
              setCond(e.target.value, op, defaultVal(s));
            }}
          >
            {earlier.map((p, i) => (
              <option key={p.id} value={p.id}>Q{i + 1}. {p.label || '(empty)'}</option>
            ))}
          </select>
          <select value={op} onChange={(e) => setCond(cond.questionId, e.target.value, val)}>
            <option value="equals">is</option>
            <option value="notEquals">is not</option>
          </select>
          {src && CHOICE_TYPES.includes(src.type) ? (
            <select value={val} onChange={(e) => setCond(cond.questionId, op, e.target.value)}>
              {src.options.map((o, i) => <option key={i} value={o}>{o}</option>)}
            </select>
          ) : src?.type === 'rating' || src?.type === 'scale' ? (
            <select value={val} onChange={(e) => setCond(cond.questionId, op, e.target.value)}>
              {numbers.map((n) => <option key={n} value={String(n)}>{n}</option>)}
            </select>
          ) : (
            <input
              placeholder="exact answer"
              value={val}
              onChange={(e) => setCond(cond.questionId, op, e.target.value)}
            />
          )}
        </div>
      )}
    </div>
  );
}