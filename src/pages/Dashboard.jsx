import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';
import { publicLink } from '../utils/logic';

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

  return (
    <>
      <div className="row between">
        <h1>My Surveys</h1>
        <Link to="/surveys/new" className="btn primary">+ New Survey</Link>
      </div>
      {error && <div className="alert">{error}</div>}
      {!surveys && !error && <p className="muted">Loading...</p>}
      {surveys?.length === 0 && (
        <div className="card center muted">No surveys yet. Create your first one!</div>
      )}
      <div className="list">
        {surveys?.map((s) => (
          <div className="card row between wrap" key={s.id}>
            <div>
              <h3>{s.title}</h3>
              <span className={`badge ${s.isPublished ? 'ok' : ''}`}>
                {s.isPublished ? 'Published' : 'Draft'}
              </span>{' '}
              <span className="muted">{s._count.responses} responses</span>
            </div>
            <div className="row gap wrap">
              <Link to={`/surveys/${s.id}/edit`} className="btn">Edit</Link>
              <Link to={`/surveys/${s.id}/responses`} className="btn">Responses</Link>
              <button className="btn" disabled={busyId === s.id} onClick={() => duplicate(s)}>
                {busyId === s.id ? 'Copying...' : 'Duplicate'}
              </button>
              {s.isPublished && (
                <button className="btn" onClick={() => copy(s)}>
                  {copied === s.id ? 'Copied ✓' : 'Copy link'}
                </button>
              )}
              <button className="btn danger" onClick={() => remove(s)}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}