import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  DndContext, closestCenter, KeyboardSensor, PointerSensor, useSensor, useSensors,
} from '@dnd-kit/core';
import {
  SortableContext, arrayMove, sortableKeyboardCoordinates, verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { api } from '../api';
import QuestionCard from '../components/QuestionCard.jsx';
import Icon from '../components/Icon.jsx';
import { publicLink } from '../utils/logic';
import { invalidateOverview } from '../utils/overview';
import { TEMPLATES, CATEGORIES, getTemplate, heroStyle, resolveTemplate } from '../utils/templates';
import { useCustomTheme } from '../utils/useCustomTheme';
import { CHOICE_TYPES, TYPE_META } from '../utils/questionTypes';
import { useMode } from '../mode.jsx';

const pad = (n) => String(n).padStart(2, '0');
// ISO (UTC) -> value for <input type="datetime-local"> in the user's own time zone
function toLocalInput(iso) {
  const d = new Date(iso);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

const uid = () => 'q' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);

const ADD_TYPES = Object.entries(TYPE_META).map(([type, m]) => ({ type, ...m }));

function newQuestion(type) {
  return {
    id: uid(),
    type,
    label: '',
    required: false,
    ...(CHOICE_TYPES.includes(type) && { options: ['Option 1', 'Option 2'] }),
    ...(type === 'scale' && { scale: { min: 1, max: 5, minLabel: '', maxLabel: '' } }),
    ...(type === 'file' && { maxFiles: 1 }),
  };
}

// a condition may only point to an EARLIER question (backend enforces this too)
function sanitize(list) {
  return list.map((q, i) => {
    if (q.condition && !list.slice(0, i).some((p) => p.id === q.condition.questionId)) {
      const { condition, ...rest } = q;
      return rest;
    }
    return q;
  });
}

function checkQuestions(title, questions, tracked) {
  if (!title.trim()) return 'Title is required';
  for (let i = 0; i < questions.length; i++) {
    const q = questions[i];
    if (!q.label.trim()) return `Q${i + 1}: question text is empty`;
    if (CHOICE_TYPES.includes(q.type) && q.options.some((o) => !o.trim())) return `Q${i + 1}: option text is empty`;
    if (tracked && !q.notQuestion && [...CHOICE_TYPES, 'date', 'time'].includes(q.type)) {
      if (!q.answer?.length) return `Q${i + 1}: set the correct answer`;
      if (!(q.marks > 0)) return `Q${i + 1}: set the marks`;
    }
    if (q.condition) {
      const c = q.condition;
      if ((c.equals ?? c.notEquals ?? '') === '') return `Q${i + 1}: set the condition value`;
    }
  }
  return '';
}

export default function Builder() {
  const { id } = useParams();
  const { isQuestion, setMode, tr } = useMode();
  const isNew = !id;
  const nav = useNavigate();
  const [params] = useSearchParams();
  const { custom } = useCustomTheme();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [rulesOn, setRulesOn] = useState(false);
  const [rules, setRules] = useState('');
  const [questions, setQuestionsRaw] = useState([]);
  const [meta, setMeta] = useState({ slug: null, isPublished: false });
  const [loading, setLoading] = useState(!isNew);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState({ type: '', text: '' });
  const [copied, setCopied] = useState(false);
  const [slugInput, setSlugInput] = useState('');
  const [createdId, setCreatedId] = useState(null); // new survey saved but not yet navigated
  const [theme, setTheme] = useState(getTemplate(params.get('template')).id);
  const [deadlineOn, setDeadlineOn] = useState(false);
  const [deadlineAt, setDeadlineAt] = useState('');
  const [grace, setGrace] = useState(0);
  const [marking, setMarking] = useState('manual');
  const [startOn, setStartOn] = useState(false);
  const [startAt, setStartAt] = useState('');
  const [deductPct, setDeductPct] = useState('');

  const setQuestions = (fn) =>
    setQuestionsRaw((prev) => sanitize(typeof fn === 'function' ? fn(prev) : fn));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  useEffect(() => {
    if (isNew) return;
    api
      .get(`/surveys/${id}`)
      .then((s) => {
        setMode(s.isQuestion ? 'question' : 'survey');
        setTitle(s.title);
        setTheme(getTemplate(s.theme).id);
        setDescription(s.description || '');
        setRulesOn(!!s.rules);
        setRules(s.rules || '');
        setQuestionsRaw(s.questions || []);
        setMeta({ slug: s.slug, isPublished: s.isPublished });
        setSlugInput(s.slug || '');
        setDeadlineOn(!!s.deadline);
        setDeadlineAt(s.deadline ? toLocalInput(s.deadline) : '');
        setGrace(s.graceMinutes || 0);
        setMarking(s.marking || 'manual');
        setStartOn(!!s.startAt);
        setStartAt(s.startAt ? toLocalInput(s.startAt) : '');
        setDeductPct(s.lateDeductPct ? String(s.lateDeductPct) : '');
      })
      .catch((e) => setMsg({ type: 'error', text: e.message }))
      .finally(() => setLoading(false));
  }, [id, isNew]);

  const update = (qid, patch) =>
    setQuestions((list) => list.map((q) => (q.id === qid ? { ...q, ...patch } : q)));

  const onDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    setQuestions((list) => {
      const from = list.findIndex((q) => q.id === active.id);
      const to = list.findIndex((q) => q.id === over.id);
      return arrayMove(list, from, to);
    });
  };

  // returns saved survey, or null on failure
  async function save({ goToEdit = true } = {}) {
    const problem = checkQuestions(title, questions, isQuestion && marking !== 'manual');
    if (problem) {
      setMsg({ type: 'error', text: problem });
      return null;
    }
    if (deadlineOn && (!deadlineAt || Number.isNaN(new Date(deadlineAt).getTime()))) {
      setMsg({ type: 'error', text: 'Pick the deadline date and time' });
      return null;
    }
    if (rulesOn && !rules.trim()) {
      setMsg({ type: 'error', text: 'Write the rules, or turn them off' });
      return null;
    }
    if (startOn && !startAt) {
      setMsg({ type: 'error', text: 'Pick the start date and time' });
      return null;
    }
    if (startOn && deadlineOn && new Date(startAt) >= new Date(deadlineAt)) {
      setMsg({ type: 'error', text: 'Start time must be before the deadline' });
      return null;
    }
    const payload = {
      title, description, questions, theme,
      ...(isQuestion && { marking }),
      rules: rulesOn ? rules.trim() : null,
      deadline: deadlineOn ? new Date(deadlineAt).toISOString() : null,
      graceMinutes: deadlineOn && isQuestion ? grace : 0,
      startAt: startOn ? new Date(startAt).toISOString() : null,
      lateDeductPct: isQuestion && deadlineOn && grace > 0 ? Number(deductPct) || 0 : 0,
    };
    try {
      const sid = id || createdId;
      if (!sid) {
        const s = await api.post('/surveys', { ...payload, isQuestion });
        invalidateOverview();
        setCreatedId(s.id); // later saves/publish retries update this survey, not create another
        if (goToEdit) nav(`/surveys/${s.id}/edit`, { replace: true });
        return s;
      }
      const s = await api.patch(`/surveys/${sid}`, payload);
      setMeta({ slug: s.slug, isPublished: s.isPublished });
      return s;
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
      return null;
    }
  }

  async function onSave() {
    setBusy(true);
    setMsg({ type: '', text: '' });
    const s = await save();
    if (s) setMsg({ type: 'ok', text: 'Saved' });
    setBusy(false);
  }

  async function onPublish() {
    const wanted = slugInput.trim().toLowerCase();
    if (wanted && !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(wanted)) {
      setMsg({ type: 'error', text: 'Link name: only a-z, 0-9 and hyphens (e.g. customer-feedback)' });
      return;
    }
    setBusy(true);
    setMsg({ type: '', text: '' });
    const s = await save({ goToEdit: false });
    if (s) {
      try {
        const p = await api.patch(`/surveys/${s.id}/publish`, { slug: wanted || undefined });
        invalidateOverview();
        setMeta({ slug: p.slug, isPublished: true });
        setSlugInput(p.slug);
        setMsg({ type: 'ok', text: 'Published' });
        if (isNew) nav(`/surveys/${s.id}/edit`, { replace: true });
      } catch (e) {
        setMsg({ type: 'error', text: e.message });
      }
    }
    setBusy(false);
  }

  async function onUnpublish() {
    setBusy(true);
    try {
      await api.patch(`/surveys/${id}/unpublish`);
      invalidateOverview();
      setMeta((m) => ({ ...m, isPublished: false }));
      setMsg({ type: 'ok', text: 'Unpublished. The link no longer works.' });
    } catch (e) {
      setMsg({ type: 'error', text: e.message });
    }
    setBusy(false);
  }

  async function copy() {
    await navigator.clipboard.writeText(publicLink(meta.slug, isQuestion));
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }

  if (loading)
    return <div className="splash"><Icon name="loader" size={28} spin /></div>;

  return (
    <>
      <div className="builder-bar">
        <Link to="/surveys" className="back">
          <Icon name="arrowLeft" size={16} />
          {tr('All surveys')}
        </Link>
        <div className="row gap wrap">
          {msg.text && (
            <span className={`note ${msg.type === 'error' ? 'error' : 'ok'}`}>
              <Icon name={msg.type === 'error' ? 'alert' : 'check'} size={16} />
              {msg.text}
            </span>
          )}
          <button className="btn" onClick={onSave} disabled={busy}>Save</button>
          {meta.isPublished ? (
            <button className="btn" onClick={onUnpublish} disabled={busy}>Unpublish</button>
          ) : null}
          <button className="btn primary" onClick={onPublish} disabled={busy || questions.length === 0}>
            {busy ? <Icon name="loader" size={16} spin /> : null}
            {meta.isPublished ? 'Save and re-publish' : 'Publish'}
          </button>
        </div>
      </div>

      {meta.isPublished && meta.slug && (
        <div className="panel linkbox">
          <code>{publicLink(meta.slug, isQuestion)}</code>
          <div className="row gap">
            <a className="btn sm" href={publicLink(meta.slug, isQuestion)} target="_blank" rel="noreferrer">
              <Icon name="external" size={15} />
              Open
            </a>
            <button className="btn sm" onClick={copy}>
              <Icon name={copied ? 'check' : 'copy'} size={15} />
              {copied ? 'Copied' : 'Copy'}
            </button>
          </div>
        </div>
      )}

      <div className="panel stack">
        <div className="panel-title">
          Public link name<small>Optional. Use a-z, 0-9 and hyphens.</small>
        </div>
        <div className="slug-row">
          <span className="slug-prefix">{window.location.origin}/{isQuestion ? 'q' : 's'}/</span>
          <input
            placeholder="customer-feedback"
            value={slugInput}
            onChange={(e) => setSlugInput(e.target.value.toLowerCase())}
          />
        </div>
        {meta.isPublished && meta.slug && slugInput.trim() && slugInput.trim() !== meta.slug && (
          <span className="err-text">Re-publishing will change the link. The old link will stop working.</span>
        )}
      </div>

      <div className="panel stack">
        <div className="row gap wrap">
          <div className="panel-title">Theme</div>
          <span className="theme-swatch" style={heroStyle(resolveTemplate(theme, custom))} />
          <select className="select-sm" value={theme} onChange={(e) => setTheme(e.target.value)} aria-label="Theme">
            {CATEGORIES.filter((c) => c !== 'All').map((c) => (
              <optgroup key={c} label={c}>
                {TEMPLATES.filter((t) => t.category === c).map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </optgroup>
            ))}
          </select>
          {theme !== 'custom' && (
            <button
              type="button"
              className="btn sm"
              onClick={() => window.open(`/templates/${theme}/preview?from=builder`, '_blank')}
            >
              <Icon name="external" size={15} />
              Preview
            </button>
          )}
          {theme === 'custom' && (
            <button
              type="button"
              className="btn sm"
              onClick={() => window.open('/templates/custom/preview?from=builder', '_blank')}
            >
              <Icon name={custom?.logo ? 'pencil' : 'image'} size={15} />
              {custom?.logo ? 'Customize your template' : 'Set a logo'}
            </button>
          )}
        </div>
      </div>

      <div className="panel stack">
        <input className="title-input" placeholder={tr('Survey title')} value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="desc-input" placeholder="Add a short description (optional)" rows={2} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>

      <div className="panel stack">
        <div className="panel-title">Start at<small>Optional. The form opens at this time.</small></div>
        <label className="check">
          <input type="checkbox" checked={startOn} onChange={(e) => setStartOn(e.target.checked)} />
          <span>Set a start time</span>
        </label>
        {startOn && (
          <input type="datetime-local" value={startAt} onChange={(e) => setStartAt(e.target.value)} style={{ width: 'auto' }} aria-label="Start date and time" />
        )}
      </div>

      <div className="panel stack">
        <div className="panel-title">
          Deadline<small>Optional. Responses are blocked after this time.</small>
        </div>
        <label className="check">
          <input type="checkbox" checked={deadlineOn} onChange={(e) => setDeadlineOn(e.target.checked)} />
          <span>Set a deadline</span>
        </label>
        {deadlineOn && (
          <>
            <div className="row gap wrap">
              <input
                type="datetime-local"
                value={deadlineAt}
                onChange={(e) => setDeadlineAt(e.target.value)}
                style={{ width: 'auto' }}
                aria-label="Deadline date and time"
              />
              {isQuestion && (
                <select className="select-sm" value={grace} onChange={(e) => setGrace(Number(e.target.value))} aria-label="Extra time after the deadline">
                  <option value={0}>No extra time</option>
                  {Array.from({ length: 10 }, (_, i) => i + 1).map((n) => (
                    <option key={n} value={n}>+{n} minute{n > 1 ? 's' : ''} extra</option>
                  ))}
                </select>
              )}
            </div>
            {isQuestion && grace > 0 && (
              <label className="field mark-field">
                % marks deduction per extra minute
                <input type="number" min="0" max="100" step="any" placeholder="0" value={deductPct} onChange={(e) => setDeductPct(e.target.value)} />
              </label>
            )}
            <span className="muted small-text">
              {grace > 0
                ? tr(`After the deadline the form stays open for ${grace} more minute${grace > 1 ? 's' : ''}. Responses sent in that time are marked as late. After that the survey is closed.`)
                : tr('After the deadline the survey is closed and nobody can submit.')}
              {' '}Time is in your device time zone.
            </span>
            {deadlineAt && new Date(deadlineAt).getTime() < Date.now() && (
              <span className="err-text">{tr('This time is already in the past. The survey will be closed.')}</span>
            )}
          </>
        )}
      </div>

      <div className="panel stack">
        <div className="panel-title">
          Define rules<small>Optional. Shown above the form.</small>
        </div>
        <label className="check">
          <input type="checkbox" checked={rulesOn} onChange={(e) => setRulesOn(e.target.checked)} />
          <span>Add rules</span>
        </label>
        {rulesOn && (
          <textarea
            rows={8}
            maxLength={3000}
            placeholder="Write the rules here. Line breaks are kept."
            value={rules}
            onChange={(e) => setRules(e.target.value)}
          />
        )}
      </div>

      {isQuestion && (
        <div className="panel stack">
          <div className="panel-title">Marking</div>
          <select value={marking} onChange={(e) => setMarking(e.target.value)} aria-label="Marking">
            <option value="manual">Manual Marking</option>
            <option value="reveal">Track Marks and Reveal</option>
            <option value="hidden">Track Marks and Do Not Reveal</option>
          </select>
          <span className="muted small-text">
            {marking === 'manual' ? 'You give marks after checking each response.'
              : marking === 'reveal' ? 'Marks are counted automatically. Respondents see their total after submitting.'
              : 'Marks are counted automatically. Only you can see them.'}
          </span>
        </div>
      )}

      <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
        <SortableContext items={questions.map((q) => q.id)} strategy={verticalListSortingStrategy}>
          {questions.map((q, i) => (
            <QuestionCard
              key={q.id}
              q={q}
              index={i}
              all={questions}
              tracked={isQuestion && marking !== 'manual'}
              isQ={isQuestion}
              onChange={(patch) => update(q.id, patch)}
              onDelete={() => setQuestions((list) => list.filter((x) => x.id !== q.id))}
            />
          ))}
        </SortableContext>
      </DndContext>

      {questions.length === 0 && (
        <div className="empty bordered" style={{ marginBottom: '1rem', padding: '2.5rem 1rem' }}>
          <h3>No questions yet</h3>
          <p>Pick a question type below to get started.</p>
        </div>
      )}

      <div className="panel stack">
        <div className="panel-title">Add a question</div>
        <div className="add-grid">
          {ADD_TYPES.filter((t) => !isQuestion || !['rating', 'scale'].includes(t.type)).map((t) => (
            <button key={t.type} className="add-tile" onClick={() => setQuestions((l) => [...l, newQuestion(t.type)])}>
              <span className="tile-icon"><Icon name={t.icon} size={20} /></span>
              <strong>{t.title}</strong>
              <small>{t.hint}</small>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}