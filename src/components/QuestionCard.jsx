import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';

const TYPE_LABEL = { mcq: 'Multiple choice', text: 'Short text', rating: 'Star rating (1-5)' };

function defaultVal(src) {
  if (!src) return '';
  if (src.type === 'mcq') return src.options?.[0] ?? '';
  if (src.type === 'rating') return '1';
  return '';
}

export default function QuestionCard({ q, index, all, onChange, onDelete }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: q.id,
  });
  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
    opacity: isDragging ? 0.6 : 1,
  };

  const earlier = all.slice(0, index);
  const cond = q.condition;
  const op = cond && 'notEquals' in cond ? 'notEquals' : 'equals';
  const val = cond ? cond[op] ?? '' : '';
  const src = cond && earlier.find((p) => p.id === cond.questionId);

  const setCond = (questionId, operator, value) =>
    onChange({ condition: { questionId, [operator]: value } });

  const setOption = (i, v) =>
    onChange({ options: q.options.map((o, idx) => (idx === i ? v : o)) });

  return (
    <div className="card q" ref={setNodeRef} style={style}>
      <div className="row between">
        <div className="row gap">
          <span className="handle" title="Drag to reorder" {...attributes} {...listeners}>⠿</span>
          <strong>Q{index + 1}</strong>
          <span className="badge">{TYPE_LABEL[q.type]}</span>
        </div>
        <button className="btn danger sm" onClick={onDelete}>Delete</button>
      </div>

      <input
        placeholder="Question text"
        value={q.label}
        onChange={(e) => onChange({ label: e.target.value })}
      />

      {q.type === 'mcq' && (
        <div className="options">
          {q.options.map((o, i) => (
            <div className="row gap" key={i}>
              <span className="muted">○</span>
              <input value={o} onChange={(e) => setOption(i, e.target.value)} />
              <button
                className="btn ghost sm"
                disabled={q.options.length <= 2}
                onClick={() => onChange({ options: q.options.filter((_, idx) => idx !== i) })}
              >✕</button>
            </div>
          ))}
          <button
            className="btn sm"
            onClick={() => onChange({ options: [...q.options, `Option ${q.options.length + 1}`] })}
          >+ Add option</button>
        </div>
      )}

      {q.type === 'text' && <div className="muted">Respondent will see a text box.</div>}
      {q.type === 'rating' && <div className="muted">Respondent will see ★★★★★</div>}

      <div className="row gap wrap footer">
        <label className="check">
          <input
            type="checkbox"
            checked={!!q.required}
            onChange={(e) => onChange({ required: e.target.checked })}
          /> Required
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
          /> Show only if...
        </label>
      </div>

      {cond && (
        <div className="row gap wrap cond">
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
          {src?.type === 'mcq' ? (
            <select value={val} onChange={(e) => setCond(cond.questionId, op, e.target.value)}>
              {src.options.map((o, i) => <option key={i} value={o}>{o}</option>)}
            </select>
          ) : src?.type === 'rating' ? (
            <select value={val} onChange={(e) => setCond(cond.questionId, op, e.target.value)}>
              {[1, 2, 3, 4, 5].map((n) => <option key={n} value={String(n)}>{n}</option>)}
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
