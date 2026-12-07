import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Icon from '../components/Icon.jsx';
import HeroArt from '../components/HeroArt.jsx';
import { CATEGORIES, TEMPLATES, heroStyle, resolveTemplate } from '../utils/templates';
import { useCustomTheme } from '../utils/useCustomTheme';
import { useMode } from '../mode.jsx';

export default function Templates() {
  const nav = useNavigate();
  const { tr } = useMode();
  const [cat, setCat] = useState('All');
  const { custom } = useCustomTheme();
  const list = TEMPLATES
    .filter((t) => cat === 'All' || t.category === cat)
    .map((t) => resolveTemplate(t.id, custom));

  return (
    <>
      <div className="page-head">
        <div>
          <h1 className="h1">Templates</h1>
          <p className="lead">{tr('Pick a design for your survey page. You can change it later in the builder.')}</p>
        </div>
      </div>

      <div style={{ overflowX: 'auto' }}>
        <div className="seg tight">
          {CATEGORIES.map((c) => (
            <button key={c} className={cat === c ? 'active' : ''} onClick={() => setCat(c)}>{c}</button>
          ))}
        </div>
      </div>

      <div className="tpl-grid">
        {list.map((t) => (
          <div className="tpl" key={t.id} onClick={() => nav(`/templates/${t.id}/preview`)}>
            <div className="tpl-prev" style={{ background: t.bg }}>
              <div className="tpl-hero" style={heroStyle(t)}>
                <HeroArt category={t.category} logo={t.logo} />
                <b>{tr('Survey title')}</b>
                <i />
              </div>
              <div className="tpl-card"><i /><i /></div>
              <div className="tpl-btn" style={{ background: t.accent }} />
            </div>
            <div className="tpl-info">
              <div>
                <strong>{t.name}</strong>
                <small>{t.category}</small>
              </div>
              <button className="btn primary sm" onClick={(e) => { e.stopPropagation(); nav(`/surveys/new?template=${t.id}`); }}>
                Use<Icon name="arrowRight" size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}