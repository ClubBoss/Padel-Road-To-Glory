import { ChevronRight, House, Undo2 } from 'lucide-react';
import { openCareer } from './careerChoice';
import './comfort.css';

/** The door between the main career and the Living Home trial. The same place both ways, and it always names the career that is open. */
export function CareerSwitch({ trial }: { trial: boolean }) {
  const Icon = trial ? Undo2 : House;
  return <button type="button" className="cw-comfort-row cw-career-switch" data-testid="cw-career-switch" onClick={() => openCareer(!trial)}>
    <Icon size={24} aria-hidden="true" />
    <span><strong>{trial ? 'Back to your main career' : 'Living home trial'}</strong>
      <small>{trial ? 'You are in the Living home trial. It stays saved.' : 'A separate new career. Your main one stays saved.'}</small></span>
    <ChevronRight size={22} aria-hidden="true" />
  </button>;
}
