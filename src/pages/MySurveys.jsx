import { useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useMode } from '../mode.jsx';
import { publicLink } from '../utils/logic';
import { fmtDate, invalidateOverview } from '../utils/overview';
import Icon from '../components/Icon.jsx';

const SORTS = {
  updated: { label: 'Recently updated', fn: () => 0 }, // API already returns newest update first
  created: { label: 'Newest first', fn: (a, b) => new Date(b.createdAt) - new Date(a.createdAt) },
  responses: { label: 'Most responses', fn: (a, b) => b._count.responses - a._count.responses },
  title: { label: 'Title A to Z', fn: (a, b) => a.title.localeCompare(b.title) },
};

export default function MySurveys() {
  const { mode, tr } = useMode();
  const [surveys, setSurveys] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [busyId, setBusyId] = useState('');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('updated');
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') || '').trim().toLowerCase();

  useEffect(() => {
    let alive = true;
    setSurveys(null);
    setError('');
    api
      .get(`/surveys?type=${mode}`)
      .then((list) => alive && setSurveys(list))
      .catch((e) => alive && setError(e.message));
    return () => {
      alive = false;
    };
  }, [mode]);

  async function remove(s) {
    if (!window.confirm(`Delete "${s.title}" and all its responses?`)) return;
    try {
      await api.del(`/surveys/${s.id}`);
      invalidateOverview();
      setSurveys((list) => list.filter((x) => x.id !== s.id));
    } catch (e) {
      setError(e.message);
    }
  }

  async function duplicate(s) {
    setBusyId(s.id);
    setError('');
    try {
      const copy = await api.post(`/surveys/${s.id}/duplicate`);
      invalidateOverview();
      setSurveys((list) => [{ ...copy, _count: { responses: 0 } }, ...list]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId('');
    }
  }

  async function copy(s) {
    await navigator.clipboard.writeText(publicLink(s.slug, s.isQuestion));
    setCopied(s.id);
    setTimeout(() => setCopied(''), 1500);
  }

  const counts = useMemo(() => {
    const list = surveys || [];
    return {
      all: list.length,
      published: list.filter((s) => s.isPublished).length,
      draft: list.filter((s) => !s.isPublished).length,
    };
  }, [surveys]);

  const rows = useMemo(() => {
    if (!surveys) return [];
    return surveys
      .filter((s) => status === 'all' || (status === 'published') === s.isPublished)
      .filter((s) => !q || s.title.toLowerCase().includes(q) || (s.description || '').toLowerCase().includes(q))
      .sort(SORTS[sort].fn);
  }, [surveys, status, sort, q]);

  const filtering = status !== 'all' || q;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">{tr('My Surveys')}</h1>
          <p className="lead">{tr('Create, share and manage all of your surveys.')}</p>
        </div>
        <Link to="/surveys/new" className="btn primary">
          <Icon name="plus" size={18} />
          {tr('New survey')}
        </Link>
      </div>

      {error && <div className="alert">{error}</div>}
      {!surveys && !error && <div className="splash"><Icon name="loader" size={28} spin /></div>}

      {surveys && surveys.length === 0 && (
        <div className="card2 empty">
          <span className="empty-icon"><Icon name="clipboard" size={26} /></span>
          <h3>{tr('No surveys yet')}</h3>
          <p>{tr('Create your first survey and share the link.')}</p>
          <Link to="/surveys/new" className="btn primary">
            <Icon name="plus" size={18} />
            {tr('Create survey')}
          </Link>
        </div>
      )}

      {surveys && surveys.length > 0 && (
        <>
          <div className="toolbar">
            <div className="seg tight">
              {[['all', 'All'], ['published', 'Published'], ['draft', 'Draft']].map(([key, label]) => (
                <button key={key} className={status === key ? 'active' : ''} onClick={() => setStatus(key)}>
                  {label} <small>{counts[key]}</small>
                </button>
              ))}
            </div>
            <div className="row gap">
              {q && (
                <button className="btn sm" onClick={() => setParams({}, { replace: true })}>
                  Search: {params.get('q')}
                  <Icon name="x" size={14} />
                </button>
              )}
              <select className="select-sm" value={sort} onChange={(e) => setSort(e.target.value)} aria-label={tr('Sort surveys')}>
                {Object.entries(SORTS).map(([key, s]) => <option key={key} value={key}>{s.label}</option>)}
              </select>
            </div>
          </div>

          <div className="card2 table2">
            <div className="trow thead">
              <span>{tr('Survey')}</span>
              <span>Status</span>
              <span>Responses</span>
              <span>Updated</span>
              <span className="right">Actions</span>
            </div>

            {rows.length === 0 && (
              <div className="empty small">
                <h3>{tr('No matching surveys')}</h3>
                <p>{filtering ? 'Try a different search or filter.' : 'Nothing to show.'}</p>
              </div>
            )}

            {rows.map((s) => (
              <div className="trow" key={s.id}>
                <div className="t-survey">
                  <div className="grow">
                    <Link to={`/surveys/${s.id}/edit`} className="t-title">{s.title}</Link>
                    <div className="t-sub">Created {fmtDate(s.createdAt)}</div>
                  </div>
                </div>
                <div>
                  <span className={`status ${s.isPublished ? 'on' : ''}`}>
                    <i />{s.isPublished ? 'Published' : 'Draft'}
                  </span>
                </div>
                <div className="t-num">
                  <strong>{s._count.responses}</strong>
                  <span className="t-mobile-label">responses</span>
                </div>
                <div className="t-date">{fmtDate(s.updatedAt)}</div>
                <div className="t-actions">
                  <Link to={`/surveys/${s.id}/edit`} className="btn sm">
                    <Icon name="pencil" size={15} />
                    Edit
                  </Link>
                  <Link to={`/surveys/${s.id}/responses`} className="btn sm">
                    <Icon name="chart" size={15} />
                    Responses
                  </Link>
                  {s.isPublished && (
                    <button className="btn sm icon-only" onClick={() => copy(s)} aria-label="Copy public link" title={copied === s.id ? 'Copied' : 'Copy public link'}>
                      <Icon name={copied === s.id ? 'check' : 'link'} size={15} />
                    </button>
                  )}
                  <button className="btn sm icon-only" disabled={busyId === s.id} onClick={() => duplicate(s)} aria-label={tr('Duplicate survey')} title="Duplicate">
                    <Icon name={busyId === s.id ? 'loader' : 'copy'} size={15} spin={busyId === s.id} />
                  </button>
                  <button className="btn sm danger icon-only" onClick={() => remove(s)} aria-label={`Delete ${s.title}`} title="Delete">
                    <Icon name="trash" size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </>
  );
}