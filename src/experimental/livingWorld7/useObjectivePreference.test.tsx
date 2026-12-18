import { renderToStaticMarkup } from 'react-dom/server';
import { expect,it,vi } from 'vitest';
import { useObjectivePreference } from './useObjectivePreference';

it('reads only the authentically enabled namespace and does not write during hydration or flag-off', () => {
  const storage = {read:vi.fn(()=>({test:'remembered'})),write:vi.fn()};
  const Runner = ({enabled}: {enabled:boolean}) => {
    const saved = useObjectivePreference(enabled ? 'career-b' : undefined,1000,storage).value;
    return <p>{saved?.test ?? 'not shown'}</p>;
  };
  expect(renderToStaticMarkup(<Runner enabled={false} />)).toContain('not shown');
  expect(storage.read).not.toHaveBeenCalled();
  expect(renderToStaticMarkup(<Runner enabled />)).toContain('remembered');
  expect(storage.read).toHaveBeenCalledExactlyOnceWith('career-b');
  expect(storage.write).not.toHaveBeenCalled();
});
