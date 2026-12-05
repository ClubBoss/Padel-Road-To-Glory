import type { ReactNode } from 'react';
import { ATHLETE_SHEET, FRAME_HEIGHT, FRAME_WIDTH, SHEET_HEIGHT, SHEET_WIDTH, athleteFrame, heroArt, type AthletePose } from '../../game/assets/livingAthleteArt';

export function DeltaLocation({ art, title, detail, kit, pose, children }: {
  art: string;
  title: string;
  detail: string;
  kit: number;
  pose: AthletePose;
  children?: ReactNode;
}) {
  const frame = athleteFrame(heroArt(kit), pose);
  return (
    <div className="relative isolate min-h-[11rem] aspect-video overflow-hidden rounded-xl border border-[#e8a449]/30 bg-[#18252c]">
      <img className="absolute inset-0 -z-20 h-full w-full object-cover object-center [image-rendering:pixelated]" src={art} alt="" />
      <div className="absolute inset-x-0 bottom-0 -z-10 h-2/5 bg-gradient-to-t from-[#0b141b]/90 to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-xl border border-white/10" />
      <div aria-hidden="true" className="pointer-events-none absolute right-2 bottom-0 [image-rendering:pixelated] motion-safe:animate-[delta-breathe_3.8s_ease-in-out_infinite]"
        style={{
          width: FRAME_WIDTH * 2, height: FRAME_HEIGHT * 2,
          backgroundImage: `url(${ATHLETE_SHEET})`,
          backgroundSize: `${SHEET_WIDTH * 2}px ${SHEET_HEIGHT * 2}px`,
          backgroundPosition: `-${frame.x * 2}px -${frame.y * 2}px`,
        }}
      />
      <div className="absolute bottom-3 left-3 max-w-[65%] rounded-md border border-white/15 bg-[#0b141b]/95 px-3 py-2 flex flex-col gap-1">
        <p className="text-xs font-semibold text-[#f4c87a]">{detail}</p>
        <h2 className="text-xl font-bold leading-tight text-[#fdf3e3]">{title}</h2>
        {children}
      </div>
    </div>
  );
}
