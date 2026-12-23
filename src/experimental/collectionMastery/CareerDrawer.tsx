import { useEffect, useRef, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

/** Native disclosure; children stay mounted and their eligibility/navigation is
 * unchanged. A known deep-link event reveals the container before its own
 * destination handler runs. No selectors, DOM scanning or CSS hiding. */
export function CareerDisclosure({enabled,id,label,focusEvent,children}:{enabled:boolean;id:string;label:string;focusEvent?:string;children:ReactNode}){
  const details=useRef<HTMLDetailsElement>(null);
  useEffect(()=>{
    if(!enabled||!focusEvent)return;
    const reveal=()=>{if(details.current)details.current.open=true;};
    window.addEventListener(focusEvent,reveal,true);
    return ()=>window.removeEventListener(focusEvent,reveal,true);
  },[enabled,focusEvent]);
  if(!enabled)return <>{children}</>;
  return <details ref={details} className="x2-details" data-testid={`cm-career-disclosure-${id}`}>
    <summary><span>{label}</span><ChevronDown size={16} aria-hidden="true"/></summary>
    <div className="x2-details-body" style={{display:'grid',gap:12}}>{children}</div>
  </details>;
}
