const ART = {
  Economics: (
    <>
      <g fill="#fff" stroke="none" fillOpacity=".6">
        <rect x="110" y="100" width="18" height="40" rx="3" />
        <rect x="136" y="80" width="18" height="60" rx="3" />
        <rect x="162" y="58" width="18" height="82" rx="3" />
        <rect x="188" y="34" width="18" height="106" rx="3" />
      </g>
      <polyline points="104,86 134,62 160,70 214,16" />
      <polyline points="196,14 214,16 212,34" />
      <circle cx="60" cy="56" r="28" />
      <circle cx="60" cy="56" r="21" strokeWidth="1.5" />
      <text x="60" y="68" textAnchor="middle" fontSize="34" fontWeight="700" fill="#fff" stroke="none">$</text>
    </>
  ),
  Science: (
    <>
      <path d="M40 24h24M44 24v38L24 108q-6 14 8 14h40q14 0 8-14L60 62V24" />
      <path d="M31 96h42" />
      <circle cx="48" cy="82" r="3" />
      <circle cx="58" cy="74" r="2" />
      <g transform="translate(170 80)">
        <ellipse rx="52" ry="18" />
        <ellipse rx="52" ry="18" transform="rotate(60)" />
        <ellipse rx="52" ry="18" transform="rotate(120)" />
        <circle r="6" fill="#fff" stroke="none" />
      </g>
    </>
  ),
  Math: (
    <>
      <text x="30" y="56" fontSize="44" fontWeight="700" fill="#fff" stroke="none">π</text>
      <path d="M22 132V84l50 48Z" />
      <path d="M22 120h12v12" strokeWidth="2" />
      <path d="M104 20v112M104 76h120" />
      <path d="M104 76c14-44 28-44 42 0s28 44 42 0" />
      <text x="206" y="44" textAnchor="middle" fontSize="34" fontWeight="700" fill="#fff" stroke="none">∑</text>
    </>
  ),
  Health: (
    <>
      <path d="M40 22v36M22 40h36" strokeWidth="6" />
      <polyline points="20,108 74,108 86,108 98,66 112,140 126,90 136,108 224,108" />
      <path d="M170 78C150 62 140 52 140 40a15 15 0 0 1 30-4a15 15 0 0 1 30 4c0 12-10 22-30 38z" />
    </>
  ),
  Education: (
    <>
      <path d="M120 56l50-24 50 24-50 24z" />
      <path d="M140 68v22c0 10 60 10 60 0V68" />
      <path d="M220 56v30" />
      <circle cx="220" cy="90" r="4" fill="#fff" stroke="none" />
      <path d="M18 80c18-8 34-8 46 0v44c-12-8-28-8-46 0z" />
      <path d="M64 80c12-8 28-8 46 0v44c-18-8-34-8-46 0z" />
      <text x="170" y="142" textAnchor="middle" fontSize="30" fontWeight="700" fill="#fff" stroke="none">A+</text>
    </>
  ),
  Technology: (
    <>
      <path d="M20 40h50l16 16h40M151 56h17" />
      <circle cx="146" cy="56" r="5" />
      <path d="M20 90h34l14-14h30" />
      <circle cx="98" cy="76" r="5" />
      <path d="M20 130h70l14-14h46" />
      <circle cx="154" cy="116" r="5" />
      <rect x="168" y="28" width="52" height="52" rx="6" />
      <rect x="182" y="42" width="24" height="24" rx="3" />
      <path d="M180 20v8M194 20v8M208 20v8M180 80v8M194 80v8M208 80v8" />
      <text x="196" y="142" textAnchor="middle" fontSize="28" fontWeight="700" fill="#fff" stroke="none">{'</>'}</text>
    </>
  ),
  Nature: (
    <>
      <path d="M0 132l46-62 28 34 24-30 60 58" />
      <circle cx="196" cy="44" r="14" />
      {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
        <line key={a} x1="0" y1="-22" x2="0" y2="-30" transform={`translate(196 44) rotate(${a})`} />
      ))}
      <path d="M30 70C30 40 56 24 84 28C86 56 66 80 30 70Z" />
      <path d="M32 68L70 40" />
    </>
  ),
  Business: (
    <>
      <rect x="150" y="26" width="62" height="86" rx="8" />
      <path d="M168 20h26v14h-26z" />
      <path d="M162 56l6 6 10-12M186 58h18M162 84l6 6 10-12M186 86h18" />
      <path d="M24 40h72a10 10 0 0 1 10 10v30a10 10 0 0 1-10 10H60L42 106V90H24a10 10 0 0 1-10-10V50a10 10 0 0 1 10-10z" />
      <path d="M30 56h60M30 72h40" />
    </>
  ),
};

// Decorative line art for the top-right corner of a survey header.
export default function HeroArt({ category, logo }) {
  if (category === 'Custom')
    return logo ? <img className="hero-logo" src={logo} alt="" /> : null;
  return (
    <svg className="hero-art" viewBox="0 0 240 160" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
      <g opacity=".35" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" strokeLinejoin="round">
        {ART[category] || ART.Business}
      </g>
    </svg>
  );
}