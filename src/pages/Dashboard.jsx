import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { publicLink } from '../utils/logic';
import Icon from '../components/Icon.jsx';

export default function Dashboard() {
  const [surveys, setSurveys] = useState(null);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState('');
  const [busyId, setBusyId] = useState('');

  useEffect(() => {
    api.get('/surveys').then(setSurveys).catch((e) => setError(e.message));
  }, []);

  async function remove(s) {
    if (!window.confirm(`Delete "${s.title}" and all its responses?`)) return;
    try {
      await api.del(`/surveys/${s.id}`);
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
      setSurveys((list) => [{ ...copy, _count: { responses: 0 } }, ...list]);
    } catch (e) {
      setError(e.message);
    } finally {
      setBusyId('');
    }
  }

  async function copy(s) {
    await navigator.clipboard.writeText(publicLink(s.slug));
    setCopied(s.id);
    setTimeout(() => setCopied(''), 1500);
  }

  const totalResponses = surveys ? surveys.reduce((n, s) => n + s._count.responses, 0) : 0;
  const publishedCount = surveys ? surveys.filter((s) => s.isPublished).length : 0;

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">My surveys</h1>
          <p className="lead">Build, share and review everything in one place.</p>
        </div>
        <Link to="/surveys/new" className="btn primary">
          <Icon name="plus" size={18} />
          New survey
        </Link>
      </div>

      {error && <div className="alert">{error}</div>}
      {!surveys && !error && (
        <div className="splash"><Icon name="loader" size={28} spin /></div>
      )}

      {surveys && surveys.length > 0 && (
        <div className="stats">
          <div className="stat"><small>Total surveys</small><strong>{surveys.length}</strong></div>
          <div className="stat"><small>Published</small><strong>{publishedCount}</strong></div>
          <div className="stat"><small>Responses collected</small><strong>{totalResponses}</strong></div>
        </div>
      )}

      {surveys?.length === 0 && (
        <div className="empty bordered">
          <span className="empty-icon"><Icon name="clipboard" size={26} /></span>
          <h3>No surveys yet</h3>
          <p>Create your first survey and share the link.</p>
          <Link to="/surveys/new" className="btn primary">
            <Icon name="plus" size={18} />
            Create survey
          </Link>
        </div>
      )}

      <div className="slist">
        {surveys?.map((s) => (
          <div className="srow" key={s.id}>
            <span className="srow-icon"><Icon name="clipboard" size={22} /></span>
            <div className="srow-main">
              <div className="srow-title">{s.title}</div>
              <div className="srow-meta">
                <span className={`pill ${s.isPublished ? 'ok' : 'draft'}`}>
                  {s.isPublished ? 'Published' : 'Draft'}
                </span>
                <span>{s._count.responses} {s._count.responses === 1 ? 'response' : 'responses'}</span>
              </div>
            </div>
            <div className="srow-actions">
              <Link to={`/surveys/${s.id}/edit`} className="btn sm">
                <Icon name="pencil" size={15} />
                Edit
              </Link>
              <Link to={`/surveys/${s.id}/responses`} className="btn sm">
                <Icon name="chart" size={15} />
                Responses
              </Link>
              <button className="btn sm" disabled={busyId === s.id} onClick={() => duplicate(s)}>
                <Icon name={busyId === s.id ? 'loader' : 'copy'} size={15} spin={busyId === s.id} />
                {busyId === s.id ? 'Copying' : 'Duplicate'}
              </button>
              {s.isPublished && (
                <button className="btn sm" onClick={() => copy(s)}>
                  <Icon name={copied === s.id ? 'check' : 'link'} size={15} />
                  {copied === s.id ? 'Copied' : 'Copy link'}
                </button>
              )}
              <button className="btn sm danger icon-only" onClick={() => remove(s)} aria-label={`Delete ${s.title}`} title="Delete">
                <Icon name="trash" size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
