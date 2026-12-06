import { useState } from 'react';
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import { TEMPLATES, heroStyle, themeVars } from '../utils/templates';
import HeroArt from '../components/HeroArt.jsx';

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
  const nav = useNavigate();
  const t = TEMPLATES.find((x) => x.id === id);
  const [pick, setPick] = useState('');
  const [stars, setStars] = useState(0);
  const [text, setText] = useState('');

  if (!t) return <Navigate to="/templates" replace />;

  const d = DEMO[t.category] || DEMO.Business;
  const answered = [pick, stars, text.trim()].filter(Boolean).length;
  const pct = Math.round((answered / 3) * 100);

  return (
    <>
      <div className="tpv-bar">
        <Link to="/templates" className="back">
          <Icon name="arrowLeft" size={16} />
          All templates
        </Link>
        <span className="tpv-name">
          <strong>{t.name}</strong>
          <small>Preview only. Nothing is saved.</small>
        </span>
        <button className="btn primary" onClick={() => nav(`/surveys/new?template=${t.id}`)}>
          Use this template
          <Icon name="arrowRight" size={16} />
        </button>
      </div>

      <div className="themed-page themed" style={{ background: t.bg, ...themeVars(t) }}>
        <div className="public">
          <form onSubmit={(e) => e.preventDefault()} noValidate>
            <div className="survey-hero" style={heroStyle(t)}>
              <HeroArt category={t.category} />
              <h1>{d.title}</h1>
              <p>{d.desc}</p>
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