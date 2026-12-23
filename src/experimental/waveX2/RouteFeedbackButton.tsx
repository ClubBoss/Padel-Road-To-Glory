import { useTransition, type ComponentPropsWithoutRef, type MouseEvent } from 'react';

/** A pressed acknowledgement can paint independently of a large new tab tree.
 * The transition is only for read-only view navigation; never wrap purchases,
 * match settlement or other persisted state changes in it. Keep keyboard focus
 * and aria-current tied to the actual committed destination. */
export function RouteFeedbackButton({ fastNavigation, onClick, ...props }: ComponentPropsWithoutRef<'button'> & { fastNavigation:boolean }) {
  const [pending,startTransition]=useTransition();
  const activate=(event:MouseEvent<HTMLButtonElement>)=>{
    if(fastNavigation && event.detail!==0 && onClick)startTransition(()=>onClick(event));
    else onClick?.(event);
  };
  return <button {...props} onClick={activate} data-route-pending={pending||undefined} aria-busy={pending||undefined}/>;
}
