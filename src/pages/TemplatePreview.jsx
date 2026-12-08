import { useEffect, useState } from 'react';
import { Link, Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import Icon from '../components/Icon.jsx';
import HeroArt from '../components/HeroArt.jsx';
import { useCustomTheme } from '../utils/useCustomTheme';
import { CUSTOM_COLOR, TEMPLATES, heroStyle, resolveTemplate, themeVars } from '../utils/templates';
import { useMode } from '../mode.jsx';

const PRESETS = ['#0b7a55', '#1d4ed8', '#7c3aed', '#be123c', '#c2410c', '#0e7490', '#1f2937', '#15803d'];

const DEMO = {
  Business: { title: 'Customer Feedback', desc: 'Tell us about your experience with our service.', q: 'Did you use our service?', opts: ['Yes', 'No'] },
  Economics: { title: 'Household Spending Survey', desc: 'Help us understand how families manage their income.', q: 'How do you mostly save money?', opts: ['Bank account', 'Cash at home', 'Investments'] },
  Science: { title: 'Science Fair Feedback', desc: 'Share what you thought about the experiments.', q: 'Which area interested you most?', opts: ['Physics', 'Chemistry', 'Biology'] },
  Math: { title: 'Math Class Survey', desc: 'Help us improve how we teach mathematics.', q: 'Which topic do you find hardest?', opts: ['Algebra', 'Geometry', 'Statistics'] },
  Health: { title: 'Patient Experience', desc: 'Your feedback helps us provide better care.', q: 'Did you visit us in the last month?', opts: ['Yes', 'No'] },
  Education: { title: 'Course Evaluation', desc: 'Tell us how this course went for you.', q: 'How did you attend the course?', opts: ['In person', 'Online'] },
  Technology: { title: 'Product Usability Survey', desc: 'Help us make our app easier to use.', q: 'Which device do you use most?', opts: ['Phone', 'Laptop', 'Tablet'] },
  Nature: { title: 'Park Visitor Survey', desc: 'Tell us about your visit to the park.', q: 'How often do you visit?', opts: ['Weekly', 'Monthly', 'Rarely'] },
};

export default function TemplatePreview() {
  const { id } = useParams();
  const { tr } = useMode();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const fromBuilder = params.get('from') === 'builder';
  const { custom, loaded, save } = useCustomTheme();
  const isCustom = id === 'custom';
  const [pick, setPick] = useState('');
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');
  const [color, setColor] = useState(null); // color being chosen, saved after a short pause
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  useEffect(() => {
    if (color === null || color === custom?.color) return;
    const h = setTimeout(() => save({ color }).catch((e) => setErr(e.message)), 500);
    return () => clearTimeout(h);
  }, [color]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!TEMPLATES.some((x) => x.id === id)) return <Navigate to="/templates" replace />;
  if (isCustom && !loaded)
    return <div className="splash"><Icon name="loader" size={28} spin /></div>;

  const current = color ?? custom?.color ?? CUSTOM_COLOR;
  const t = resolveTemplate(id, isCustom ? { ...custom, color: current } : null);
  const d = DEMO[t.category] || DEMO.Business;
  const answered = [pick, stars, text.trim()].filter(Boolean).length;
  const pct = Math.round((answered / 3) * 100);

  async function onLogo(e) {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > 5 * 1048576) return setErr('Logo is too large (max 5 MB)');
    setBusy(true);
    setErr('');
    try {
      const r = await api.upload('/uploads/image', f);
      await save({ logo: r.url });
    } catch (ex) {
      setErr(ex.message);
    } finally {
      setBusy(false);
    }
  }

  async function done() {
    // The color change is saved after a 500ms debounce, so save it now before closing the tab
    if (color !== null && color !== custom?.color) {
      try { await save({ color }); } catch { /* ignore */ }
    }
    window.close();
    setTimeout(() => nav('/templates'), 300); // fallback if the tab does not close
  }

  return (
    <>
      <div className="tpv-bar">
        {fromBuilder ? (
          <span />
        ) : (
          <Link to="/templates" className="back">
            <Icon name="arrowLeft" size={16} />
            All templates
          </Link>
        )}
        <span className="tpv-name">
          <strong>{t.name}</strong>
          <small>{isCustom ? 'Changes of header color and logo are saved automatically.' : 'Preview only. Nothing is saved.'}</small>
        </span>
        {fromBuilder ? (
          <button className="btn primary" onClick={done}>
            {isCustom ? 'Done' : 'Close'}
            <Icon name={isCustom ? 'clipboard' : 'x'} size={16} />
          </button>
        ) : (
          <button className="btn primary" onClick={() => nav(`/surveys/new?template=${t.id}`)}>
            Use this template
            <Icon name="arrowRight" size={16} />
          </button>
        )}
      </div>

      {isCustom && (
        <div className="custom-bar">
          <div className="row gap wrap">
            <strong>Header color</strong>
            {PRESETS.map((c) => (
              <button
                key={c}
                type="button"
                className={`color-dot ${current.toLowerCase() === c ? 'on' : ''}`}
                style={{ background: c }}
                aria-label={c}
                onClick={() => setColor(c)}
              />
            ))}
            <input type="color" value={current} onChange={(e) => setColor(e.target.value)} aria-label="Pick any color" />
          </div>
          <div className="row gap wrap">
            <strong>Logo</strong>
            <img className="logo-thumb" src={t.logo} alt="" />
            <label className="btn sm">
              <Icon name={busy ? 'loader' : 'upload'} size={15} spin={busy} />
              {busy ? 'Uploading' : 'Change logo'}
              <input type="file" accept="image/*" style={{ display: 'none' }} disabled={busy} onChange={onLogo} />
            </label>
          </div>
          {err && <span className="err-text">{err}</span>}
        </div>
      )}

      <div className="themed-page themed" style={{ background: t.bg, ...themeVars(t) }}>
        <div className="public">
          <form onSubmit={(e) => e.preventDefault()} noValidate>
            <div className={`survey-hero ${t.logo ? 'has-logo' : ''}`} style={heroStyle(t)}>
              <HeroArt category={t.category} logo={t.logo} />
              <h1>{tr(d.title)}</h1>
              <p>{tr(d.desc)}</p>
            </div>

            <div className="progress-wrap">
              <div className="progress-text">
                <span>{answered} of 3 answered</span>
                <span>{pct}%</span>
              </div>
              <div className="progress"><span style={{ width: `${pct}%` }} /></div>
            </div>

            <div className="qcard">
              <label className="q-label">{d.q}<span className="req-tag">Required</span></label>
              <div className="choices">
                {d.opts.map((o) => (
                  <label className={`choice ${pick === o ? 'on' : ''}`} key={o}>
                    <input type="radio" name="demo" checked={pick === o} onChange={() => setPick(o)} />
                    {o}
                  </label>
                ))}
              </div>
            </div>

            <div className="qcard">
              <label className="q-label">How would you rate your experience?</label>
              <div className="stars">
                {[1, 2, 3, 4, 5].map((n) => (
                  <button type="button" key={n} className={stars >= n ? 'star on' : 'star'} onClick={() => setStars(n)} aria-label={`${n} stars`}>
                    <Icon name="star" size={34} fill />
                  </button>
                ))}
              </div>
            </div>

            <div className="qcard">
              <label className="q-label">Any other comments?</label>
              <textarea rows={3} placeholder="Type your answer" value={text} onChange={(e) => setText(e.target.value)} />
            </div>

            <div className="submit-row">
              <button type="button" className="btn primary block">Submit response</button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}