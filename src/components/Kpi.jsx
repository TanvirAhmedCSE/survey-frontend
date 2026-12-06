import Icon from './Icon.jsx';

// One figure in the stats strip: label, big number, short comparison.
export default function Kpi({ value, label, foot, meter }) {
  return (
    <div className="kpi">
      <span className="kpi-label">{label}</span>
      <strong className="kpi-value">{value}</strong>
      {meter !== undefined && <div className="meter"><span style={{ width: `${meter}%` }} /></div>}
      <span className={`kpi-foot ${foot.dir}`}>
        {foot.dir !== 'flat' && <Icon name={foot.dir === 'up' ? 'arrowUp' : 'arrowDown'} size={14} />}
        {foot.text}
      </span>
    </div>
  );
}
