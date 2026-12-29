type Kind = 'home' | 'athlete' | 'matchday' | 'career';

/** Tiny original sporting reliefs, not extra controls. The tab supplies the label. */
export function DockArtwork({ kind }: { kind: Kind }) {
  return <svg className="cn-dock-art" data-dock-art={kind} width="26" height="24" viewBox="0 0 28 26"
    aria-hidden="true" focusable="false" fill="none" strokeLinejoin="round" strokeLinecap="round">
    {kind === 'home' && <>
      <path className="cn-dock-volume" d="M5 11.7 14 5l9 6.7v10.5H5z" />
      <path className="cn-dock-face" d="M2.7 11.6 14 2.9l11.3 8.7-2.3 2L14 6.9l-9 6.7z" />
      <path className="cn-dock-cut" d="M11 22.2v-7.3h6v7.3z" />
      <path className="cn-dock-glint" d="m5.6 10.1 8.4-6.4 8.4 6.4M7 15v5.1" />
    </>}
    {kind === 'athlete' && <>
      <path className="cn-dock-volume" d="M4.3 22.9v-3.4c0-4 3.1-6.1 6.5-7.1h6.4c3.4 1 6.5 3.1 6.5 7.1v3.4z" />
      <path className="cn-dock-face" d="M9.3 7.1a4.7 4.7 0 1 1 9.4 0 4.7 4.7 0 0 1-9.4 0z" />
      <path className="cn-dock-face" d="m10.8 13 3.2 3.3 3.2-3.3 2.1 1.1-5.3 5-5.3-5z" />
      <path className="cn-dock-glint" d="M6.3 21v-1.8c0-2 1.4-3.1 3.1-4M11 6.5a3 3 0 0 1 3-2.6" />
    </>}
    {kind === 'matchday' && <>
      <path className="cn-dock-volume" d="M16.3 11.5 5.1 22.7c-.5.5-.5 1 0 1.5s1 .5 1.5 0l11.2-11.3z" />
      <path className="cn-dock-face" d="M23.8 4.6c2.6 2.6 1.8 6-1 8.5-2.1 1.9-4.9 2.3-7 .2-2-2.1-1.7-4.9.2-7 2.5-2.8 5.9-3.6 7.8-1.7z" />
      <path className="cn-dock-volume" d="m11.7 11.5 11.2 11.2c.5.5.5 1 0 1.5s-1 .5-1.5 0L10.2 12.9z" />
      <path className="cn-dock-face" d="M4.2 4.6c-2.6 2.6-1.8 6 1 8.5 2.1 1.9 4.9 2.3 7 .2 2-2.1 1.7-4.9-.2-7-2.5-2.8-5.9-3.6-7.8-1.7z" />
      <path className="cn-dock-holes" d="M6.1 7.5h.1m2.9 1.4h.1m-1.5 2h.1m14.1-3.4h.1m-3 1.4h.1m1.4 2h.1" />
      <path className="cn-dock-glint" d="M4.8 6.1c1.1-1.1 2.8-.8 4.2.1M23.3 6.2c-1.1-1.1-2.8-.8-4.2.1" />
    </>}
    {kind === 'career' && <>
      <path className="cn-dock-volume" d="M7.2 7H2.9v3.1c0 3.7 2.8 5.7 6.4 5.5m11.5-8.6h4.3v3.1c0 3.7-2.8 5.7-6.4 5.5" />
      <path className="cn-dock-face" d="M6.7 4.1h14.6v7c0 4.2-2.1 6.2-5.5 7v2.5h3.7l1.3 3H7.2l1.3-3h3.7v-2.5c-3.4-.8-5.5-2.8-5.5-7z" />
      <path className="cn-dock-volume" d="M8.5 20.6h11l1.3 3H7.2z" />
      <path className="cn-dock-glint" d="M9 6.6v4.2c0 2.1.7 3.3 1.8 4.1M8.7 22h10.6" />
      <path className="cn-dock-cut" d="m14 7.4 1 2.1 2.3.3-1.7 1.5.4 2.3-2-1.1-2 1.1.4-2.3-1.7-1.5 2.3-.3z" />
    </>}
  </svg>;
}
