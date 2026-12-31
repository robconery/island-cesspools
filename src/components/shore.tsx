/**
 * The hero picture: a house above a bay, with the ground cut away to show the cesspool under it.
 * Drawn for this site. Decorative, so it is hidden from screen readers.
 */
export function Shore({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 1440 640" preserveAspectRatio="xMidYMax slice" className={className} aria-hidden focusable="false">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fdf9f1" />
          <stop offset="1" stopColor="#fbe3d6" />
        </linearGradient>
        <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#7cc5c4" />
          <stop offset="1" stopColor="#bfe6e1" />
        </linearGradient>
      </defs>
      <rect width="1440" height="640" fill="url(#sky)" />
      <circle cx="905" cy="168" r="62" fill="#f8dc92" />
      <path d="M0 262C170 250 290 214 430 204c80-6 140 4 210 20 150 32 250 36 440 38H0Z" fill="#c4dcdb" />
      <path d="M640 270c140-26 250-78 390-96 150-18 270 28 410 60v40H640Z" fill="#aacfcd" />
      <rect y="258" width="1440" height="170" fill="url(#sea)" />
      <g fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".75">
        <path className="swell" d="M80 296h120M330 286h70M1000 292h150M1240 302h90" />
        <path className="swell-2" d="M180 330h80M70 362h150M930 332h90M1130 344h180" />
      </g>
      <path d="M0 392c120-20 210-8 300 14 60 14 90 20 130 20h580c80 0 130-22 220-34 80-10 150-6 210 4v244H0Z" fill="#fff" opacity=".7" />
      <path d="M0 404c120-20 210-8 300 14 60 14 90 20 130 20h580c80 0 130-22 220-34 80-10 150-6 210 4v232H0Z" fill="#f3e4ca" />
      {/* the yard */}
      <path d="M340 442c70-30 230-44 390-44s300 14 370 44Z" fill="#a9c9a0" />
      <path d="M340 440c120-16 640-16 760 0l30 200H310Z" fill="#e6c9a0" />
      <path d="M322 540c130 14 260-10 400 0s280 10 396-4l12 104H310Z" fill="#cfa883" />
      <path d="M314 604c140 8 270-8 410-2 150 6 280 4 402-4l5 42H310Z" fill="#8f7568" />
      <g fill="#8f7568" opacity=".45">
        <ellipse cx="420" cy="500" rx="16" ry="9" /><ellipse cx="470" cy="582" rx="22" ry="11" /><ellipse cx="1010" cy="514" rx="18" ry="10" />
        <ellipse cx="930" cy="586" rx="24" ry="11" /><ellipse cx="540" cy="528" rx="12" ry="7" /><ellipse cx="1050" cy="578" rx="13" ry="8" />
      </g>
      {/* the cesspool, and what leaves it */}
      <path d="M646 424v32h134v22" fill="none" stroke="#12394a" strokeWidth="9" strokeLinejoin="round" />
      <rect x="742" y="474" width="92" height="112" rx="10" fill="#fdf9f1" stroke="#12394a" strokeWidth="7" />
      <path d="M746 524c14-8 28-8 42 0s28 8 42 0v52a6 6 0 0 1-6 6h-72a6 6 0 0 1-6-6Z" fill="#e98b73" />
      <rect x="732" y="464" width="112" height="14" rx="7" fill="#12394a" />
      <g fill="#e98b73">
        <circle cx="722" cy="548" r="6" /><circle cx="706" cy="570" r="5" /><circle cx="856" cy="546" r="6" /><circle cx="874" cy="568" r="5" />
        <circle cx="762" cy="606" r="6" /><circle cx="790" cy="618" r="5" /><circle cx="818" cy="604" r="6" /><circle cx="892" cy="590" r="4" /><circle cx="688" cy="594" r="4" />
      </g>
      {/* the house */}
      <g>
        <path d="M560 408h16v22h-16zM700 408h16v22h-16zM630 408h14v22h-14z" fill="#12394a" />
        <rect x="548" y="330" width="184" height="80" fill="#fff" />
        <path d="M548 346h184M548 362h184M548 378h184M548 394h184" stroke="#e7eeee" strokeWidth="2" />
        <path d="M520 334l62-62h116l62 62Z" fill="#0b6470" />
        <path d="M582 272h116l8 8H574Z" fill="#5fb5b3" />
        <rect x="566" y="350" width="38" height="34" rx="2" fill="#bfe6e1" stroke="#12394a" strokeWidth="4" />
        <rect x="676" y="350" width="38" height="34" rx="2" fill="#bfe6e1" stroke="#12394a" strokeWidth="4" />
        <rect x="624" y="348" width="32" height="62" rx="2" fill="#f6bfae" stroke="#12394a" strokeWidth="4" />
        <path d="M612 410h56v8h-56zM606 418h68v9h-68z" fill="#e7d3b1" />
      </g>
      {/* palms and a plumeria */}
      <g strokeLinecap="round" fill="none">
        <path d="M886 420c8-62 4-120-18-178" stroke="#8f7568" strokeWidth="11" />
        <g stroke="#4f9486" strokeWidth="12">
          <path d="M868 242c-34-30-68-30-94-8" /><path d="M868 242c-40-6-68 14-80 44" /><path d="M868 242c0-36 24-60 56-60" />
          <path d="M868 242c30-22 66-18 86 8" /><path d="M868 242c34 0 56 22 60 54" /><path d="M868 242c-12-34-36-50-62-50" />
        </g>
        <path d="M482 424c0-24 4-38 12-52" stroke="#8f7568" strokeWidth="8" />
      </g>
      <g fill="#7fb08f"><circle cx="478" cy="364" r="24" /><circle cx="510" cy="358" r="26" /><circle cx="494" cy="340" r="24" /></g>
      <g fill="#fff"><circle cx="472" cy="354" r="6" /><circle cx="498" cy="334" r="6" /><circle cx="518" cy="360" r="6" /><circle cx="490" cy="372" r="5" /></g>
      <g fill="#f8dc92"><circle cx="472" cy="354" r="2.5" /><circle cx="498" cy="334" r="2.5" /><circle cx="518" cy="360" r="2.5" /><circle cx="490" cy="372" r="2" /></g>
    </svg>
  );
}
