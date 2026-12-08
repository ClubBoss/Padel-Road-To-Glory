import type { ReactNode } from 'react';

type ResourceProps = { cashLabel: string; cash: string; xpLabel: string; xp: number; pp?: number; visual?: boolean; careerConsolidation?: boolean };
export function MasterclassResourceStrip({ cashLabel, cash, xpLabel, xp, pp, visual, careerConsolidation }: ResourceProps) {
  return <div data-career-resources={careerConsolidation||undefined} className={"flex min-w-0 flex-wrap gap-x-4 gap-y-2 border-b border-[#a58a66]/45 bg-[#15252e] px-3 py-2.5" + (visual ? " sunny-resources" : "")}>
    <div className="flex flex-1 min-w-0 items-center gap-2">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 shrink-0" shapeRendering="crispEdges">
        <path d="M4 5h16v14H4z" fill="#614e38"/><path d="M6 3h12v2h3v14h-3v2H6v-2H3V5h3z" fill="#b18b50"/>
        <path d="M7 5h10v2h2v10h-2v2H7v-2H5V7h2z" fill="#e9c585"/><path d="M11 7h3v10h-3zM8 9h8v2H8zM8 14h8v2H8z" fill="#75573c"/>
      </svg>
      <div className="min-w-0"><span className="block text-xs text-[#d5c7b2]">{cashLabel}</span><strong data-testid="delta-cash" className="block break-words text-lg text-[#f4cc87]">{cash}</strong></div>
    </div>
    <div className="flex flex-1 min-w-0 items-center gap-2">
      <svg viewBox="0 0 24 24" aria-hidden="true" className="h-6 w-6 shrink-0" shapeRendering="crispEdges">
        <path d="M10 2h4v4h4v4h4v4h-4v4h-4v4h-4v-4H6v-4H2v-4h4V6h4z" fill="#477775"/>
        <path d="M11 5h2v4h5v2h2v2h-4v2h-3v4h-2v-5H7v-3h4z" fill="#b1d8c2"/>
      </svg>
      <div className="min-w-0"><span className="block text-xs text-[#d5c7b2]">{xpLabel}</span><strong className="block break-words text-lg text-[#d4e7ce]">{xp}</strong></div>
    </div>
    {pp !== undefined && <div className="min-w-0 flex-1">
      <span className="block text-xs text-[#d5c7b2]">PP</span>
      <strong data-testid="archive-pp" className="block break-words text-lg text-[#f4cc87]">{pp}</strong>
    </div>}
  </div>;
}

export function MasterclassGoalRibbon({ label, children, action }: { label: string; children: ReactNode; action?: ReactNode }) {
  return <div className="min-w-0 border-l-[3px] border-[#e4bb7a] bg-[#24333a] px-3 py-3">
    <p className="text-xs font-bold text-[#e4bb7a]">{label}</p>
    <p data-testid="delta-next-goal" className="mt-1 break-words text-sm leading-relaxed text-[#f9e8cb]">{children}</p>
    {action && <div className="mt-2">{action}</div>}
  </div>;
}
