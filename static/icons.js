const paths = {
  expand:'M9 3H3v6M15 3h6v6M3 15v6h6M21 15v6h-6',
  collapse:'M3 9h6V3M21 9h-6V3M9 21v-6H3M15 21v-6h6',
  progress:"M3 3v18h18M6 15l4-5 4 3 6-8",download:"M12 3v12m-5-5 5 5 5-5M4 16v5h16v-5",
  trophy:"M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3v2q0 5 5 5m9-7h4v2q0 5-5 5M12 14v6m-5 1h10",
  sun:"M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5",
  moon:"M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z",
  heart:"M12 21 3.8 12.6C-1 6 6 0 12 6.4 18 0 25 6 20.2 12.6Z",
  calendar:'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4M17 3v4M3 10h18M8 14h1M13 14h1M8 17h1',
  machines:'m4 8 4-4 3 3-4 4zM2 5l3-3M5 5 4 4m5 5 6 6m-2 2 4-4 3 3-4 4zM19 19l1 1m-1 2 3-3',
  history:'M3 11a9 9 0 1 1 2 7M3 5v6h6M12 7v5l3 2',
  pin:'M19 10C19 15 12 22 12 22S5 15 5 10a7 7 0 1 1 14 0ZM14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  clock:'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7V12L15 14',
  next:'m9 6 6 6-6 6',prev:'m15 6-6 6 6 6',down:'m6 9 6 6 6-6',
  check:'m4 12 5 5L20 6',play:'M6 4 20 12 6 20Z',plus:'M5 12h14M12 5v14',minus:'M5 12h14',
  close:'m6 6 12 12M18 6 6 18',edit:'M13 6 5 14l-1 6 6-1 8-8zm1-1 2-2q1-1 2 0l3 3q1 1 0 2l-2 2',
  search:'M18 10a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0ZM16 16l5 5',
  bars:'M5 20v-6m7 6V4m7 16V9',arrow:'M3 12h18m-7-7 7 7-7 7',
  bolt:'M13 2 4 14h7l-1 8 10-13h-8z', trash:'M3 6h18m-15 0 1 15h10l1-15M9 6V3h6v3m-5 4v7m4-7v7',
  camera:'M4 7h3l2-3h6l2 3h3q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V9q0-2 2-2M16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
};
export function icon(name,size=20) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="${name==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${paths[name]}"/></svg>`;
}
