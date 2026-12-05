import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import Icon from './Icon.jsx';

const TYPE_LABEL = { mcq: 'Multiple choice', text: 'Short text', rating: 'Star rating (1-5)' };
const TYPE_ICON = { mcq: 'list', text: 'type', rating: 'star' };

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
    position: 'relative',
    zIndex: isDragging ? 5 : undefined,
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
    <div className="panel stack" ref={setNodeRef} style={style}>
      <div className="q-head">
        <div className="row gap">
          <span className="handle" title="Drag to reorder" {...attributes} {...listeners}>
            <Icon name="grip" size={18} />
          </span>
          <span className="q-num">{index + 1}</span>
          <span className="type-pill">
            <Icon name={TYPE_ICON[q.type]} size={13} />
            {TYPE_LABEL[q.type]}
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

      {q.type === 'mcq' && (
        <div className="opt-list">
          {q.options.map((o, i) => (
            <div className="opt-row" key={i}>
              <Icon name="circle" size={18} className="dot" />
              <input value={o} onChange={(e) => setOption(i, e.target.value)} />
              <button
                className="btn ghost sm icon-only"
                disabled={q.options.length <= 2}
                onClick={() => onChange({ options: q.options.filter((_, idx) => idx !== i) })}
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

      {q.type === 'text' && (
        <div className="q-hint"><Icon name="type" size={16} />Respondents will see a text box.</div>
      )}
      {q.type === 'rating' && (
        <div className="q-hint"><Icon name="star" size={16} />Respondents will pick 1 to 5 stars.</div>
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
      </div>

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
