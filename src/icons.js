// One visual vocabulary at 24px. Keep essential details legible at toolbar sizes.
const worker = `<path d="M10.7 4 9 2 7.8 1m5.5 3L15 2l1.2-1M11 10 7 8 5.6 5 4 4m9 6 4-2 1.4-3L20 4M11 11 6 12l-3 3m10-4 5 1 3 3m-10-2-4 3-1 5-1 1m8-9 4 3 1 5 1 1"/>
  <g fill="currentColor" stroke-width=".7">
  <ellipse cx="12" cy="5.8" rx="2.7" ry="2.4"/>
  <ellipse cx="12" cy="10.8" rx="1.9" ry="2.3"/>
  <circle cx="12" cy="14.2" r=".7"/>
  <ellipse cx="12" cy="19.1" rx="3.2" ry="4"/>
  </g>`;

const paths = {
  menu: 'M3 6h18M3 12h18M3 18h18',
  sugar: 'M12 2C10 6 5 10 5 15a7 7 0 0 0 14 0c0-5-5-9-7-13ZM8.5 15A3.5 3.5 0 0 0 12 18.5',
  protein: 'M6 9C6 2 18 2 18 9m-6 0v12M5 9h14v5a7 7 0 0 1-14 0ZM8.8 5 7 2m8.2 3L17 2M5 11 2 8m3 6H1.5M6 18l-3 3m16-10 3-3m-3 6h3.5M18 18l3 3',
  brood: 'M8 8C6 2 17 0 20 9M6 9C2 9-1 21 5 21s5-12 1-12ZM16 11c-5 1-7 11 0 10s6-11 0-10ZM10 6l.8-.7',
  pause: 'M7.5 4v16m9-16v16',
  play: 'M6 3 21 12 6 21Z',
  close: 'M5 5l14 14M5 19 19 5',
  journal: 'M3.5 18a2.5 2.5 0 0 1 2.5-2.5h14v-13H6a2.5 2.5 0 0 0-2.5 2.5v13.5A2.5 2.5 0 0 0 6 21h14M18.5 16v5M8 3v12m4-8h4',
  home: 'M2 16c3 0 3-10 10-10s7 10 10 10M2 19h20M9 16v-1a3 3 0 0 1 6 0v1',
  exit: 'M2 20Q4 14 9 14h6q5 0 7 6M12 17V3M7 8l5-5 5 5',
  inspect: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0ZM15 15l6 6M10 7h.01M10 10v3',
  auto: 'M21 11a9 9 0 0 0-16-4L3 10m0-6v6h6M3 13a9 9 0 0 0 16 4l2-3m0 6v-6h-6',
  help: 'M3 9h5L19 4v15L8 14H3ZM7 14l2 7h3l-1.5-5.8M22 10v3',
  retreat: 'M12 5 5 12l7 7M20 5l-7 7 7 7',
  scent: 'M3 7h10a2.5 2.5 0 1 0-2.5-2.5M2 12h17a3 3 0 1 0-3-3M5 17h8a2.5 2.5 0 1 1-2.5 2.5',
  food: 'M12 8C4 4-1 12 6 20c2 2 4 1 6 .5 2 .5 4 1.5 6-.5C25 12 20 4 12 8ZM12 9Q11 5 8 3m4 4q0-5 7-5-1 5-7 5ZM7 12l-.3 1',
  dig: 'M13 4l3.5-3L23 7.5 20 11Z M16.5 7.5 8 16 M2 22q0-8 5-11l6 6q-3 5-11 5Z',
  feed: 'M2 15h3l3-2h6c3 0 2 4 0 4h-4m5 0 5-3q3-1 2 2l-7 5H9l-4-2H2M12 2c0 1-3.5 4-3.5 6a3.5 3.5 0 0 0 7 0C15.5 6 12 3 12 2Z',
  move: 'M12 2v20M2 12h20M8 6l4-4 4 4M8 18l4 4 4-4M6 8l-4 4 4 4M18 8l4 4-4 4',
  cancel: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM5.3 5.3l13.4 13.4',
  map: 'M2 5l7-3 6 3 7-3v17l-7 3-6-3-7 3ZM9 2v17M15 5v17',
  follow: 'M20 12a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM12 1v5m0 12v5M1 12h5m12 0h5M14 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z',
  sound: 'M2 9h4l6-5v16l-6-5H2ZM16 8q4 4 0 8m3-11q7 7 0 14',
  guide: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM9 9a3 3 0 1 1 4 3c-1 .4-1 1-1 2m0 3h.01',
  eye: 'M1.5 12q10.5-14 21 0-10.5 14-21 0ZM15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0Z',
  order: 'M5 22V3q3-2 8 0t7 0v10q-2 2-7 0t-8 0',
};

export function icon(name) {
  let shape;
  if (name === 'ant') shape = worker;
  else if (name === 'workers') shape = `<g stroke-width="2.2" transform="translate(-.1 1) scale(.59)">${worker}</g>
    <g stroke-width="2.2" transform="translate(10 8.5) scale(.59)">${worker}</g>`;
  else shape = `<path d="${paths[name] || paths.guide}"/>`;
  const weight = name === 'pause' ? 3.4 : name === 'ant' ? 1.1 : 1.7;
  return `<svg xmlns="http://www.w3.org/2000/svg" aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" stroke="currentColor" stroke-width="${weight}" stroke-linejoin="round" stroke-linecap="round" fill="${name === 'play' ? 'currentColor' : 'none'}">${shape}</svg>`;
}
