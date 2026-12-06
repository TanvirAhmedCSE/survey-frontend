import Icon from './Icon.jsx';
import Sparkline from './Sparkline.jsx';

export default function Kpi({ tone, icon, value, label, foot, color, spark, meter }) {
  return (
    <div className={`kpi ${tone}`}>
      <div className="kpi-top">
        <span className="kpi-icon"><Icon name={icon} size={22} /></span>
        <div>
          <strong>{value}</strong>
          <span>{label}</span>
        </div>
      </div>
      {meter !== undefined && (
        <div className="meter"><span style={{ width: `${meter}%`, background: color }} /></div>
      )}
      <div className={`kpi-foot ${foot.dir}`}>
        {foot.dir !== 'flat' && <Icon name={foot.dir === 'up' ? 'arrowUp' : 'arrowDown'} size={14} />}
        {foot.text}
      </div>
      {spark && <Sparkline values={spark} color={color} />}
    </div>
  );
}
