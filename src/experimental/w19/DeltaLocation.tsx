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
    <div className="relative isolate min-h-[11rem] overflow-hidden rounded-xl border border-[#e8a449]/30 bg-[#18252c]">
      <img className="absolute inset-0 -z-20 h-full w-full object-cover [image-rendering:pixelated]" src={art} alt="" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#0b141b]/95 via-[#0b141b]/25 to-transparent" />
      <div className="absolute inset-0 -z-10 bg-gradient-to-r from-[#0b141b]/70 via-transparent to-transparent" />
      <div aria-hidden="true" className="pointer-events-none absolute right-2 bottom-0 [image-rendering:pixelated] motion-safe:animate-[delta-breathe_3.8s_ease-in-out_infinite]"
        style={{
          width: FRAME_WIDTH * 2, height: FRAME_HEIGHT * 2,
          backgroundImage: `url(${ATHLETE_SHEET})`,
          backgroundSize: `${SHEET_WIDTH * 2}px ${SHEET_HEIGHT * 2}px`,
          backgroundPosition: `-${frame.x * 2}px -${frame.y * 2}px`,
        }}
      />
      <div className="relative flex min-h-[11rem] max-w-[70%] flex-col justify-end gap-1 p-3.5">
        <p className="text-xs font-semibold text-[#f4c87a]">{detail}</p>
        <h2 className="text-xl font-bold leading-tight text-[#fdf3e3]">{title}</h2>
        {children}
      </div>
    </div>
  );
}
