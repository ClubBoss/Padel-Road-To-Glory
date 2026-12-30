import { useEffect, useRef, useState } from 'react';
import { PadelMatchRenderer } from '../integratedMatch/PadelMatchRenderer';
import { computeCourtStageRect } from '../integratedMatch/courtProjection';
import type { PadelSpritePack } from '../integratedMatch/spriteAtlas';
import type { CourtSpectacle } from '../careerWorld/courtSpectacle';
import type { Highlight } from './highlightFrames';

export function CourtHighlight({ clip, pack, hallArt, stands, reduced, close }: {
  clip: Highlight; pack: PadelSpritePack; hallArt?: HTMLImageElement; stands: CourtSpectacle;
  reduced: boolean; close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const position = useRef(reduced ? clip.frames.length - 1 : 0);
  const [playing, setPlaying] = useState(!reduced);
  const progress = useRef<HTMLProgressElement>(null);
  useEffect(() => {
    const sheet = dialog.current;
    sheet?.showModal();
    return () => sheet?.close();
  }, []);
  useEffect(() => {
    const surface = canvas.current, context = surface?.getContext('2d');
    if (!surface || !context) return;
    const renderer = new PadelMatchRenderer(), { frames } = clip;
    const paint = () => {
      const w = surface.clientWidth, h = surface.clientHeight;
      if (w < 1 || h < 1) return;
      const scale = Math.min(2, devicePixelRatio || 1);
      if (surface.width !== Math.round(w * scale) || surface.height !== Math.round(h * scale)) {
        surface.width = Math.round(w * scale);
        surface.height = Math.round(h * scale);
      }
      context.setTransform(scale, 0, 0, scale, 0, 0);
      if (progress.current) progress.current.value = position.current;
      const { frame, tick } = frames[Math.floor(position.current)]!;
      renderer.render(context, frame, pack, w, h, computeCourtStageRect(w, h, 'Cplus'), {
        locale: 'en', reducedMotion: reduced, showContactOverlay: false, elapsedSec: tick / 60,
        ballNameplateGap: true, ballNameplateCutout: true, paintedHall: true, hallArt, spectacle: stands.layers(frame, reduced, true),
      });
    };
    let id = 0, previous: number | undefined;
    const step = (now: number) => {
      if (previous !== undefined) position.current = Math.min(frames.length - 1, position.current + Math.min(100, now - previous) * .015);
      if (previous !== undefined) stands.advance(Math.min(100, now - previous));
      previous = now;
      paint();
      if (position.current < frames.length - 1) id = requestAnimationFrame(step);
      else setPlaying(false);
    };
    paint();
    const observer = new ResizeObserver(paint);
    observer.observe(surface);
    if (playing) id = requestAnimationFrame(step);
    return () => { cancelAnimationFrame(id); observer.disconnect(); };
  }, [clip, pack, hallArt, stands, reduced, playing]);
  return <dialog ref={dialog} className="court-highlight" aria-labelledby="court-highlight-title"
    onCancel={event => { event.preventDefault(); close(); }}>
    <header><h2 id="court-highlight-title">{clip.label}</h2><button type="button" autoFocus onClick={close}>Close</button></header>
    <canvas ref={canvas} aria-label="Replay of a rally from this set" />
    <progress ref={progress} aria-label="Replay progress" max={clip.frames.length - 1} value={position.current} />
    <footer>
      {clip.finish && <span className="court-highlight-finish" data-finish-kind={clip.finish.startsWith('Winning') ? 'winner' : 'error'}>{clip.finish}</span>}
      <button type="button" onClick={() => {
        if (position.current >= clip.frames.length - 1) position.current = 0;
        setPlaying(!playing);
      }}>{playing ? 'Pause' : 'Play replay'}</button>
    </footer>
  </dialog>;
}
