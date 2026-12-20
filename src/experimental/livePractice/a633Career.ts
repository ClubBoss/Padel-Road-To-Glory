import { crownMasteryEnabled } from '../livingWorld7/crownMasteryFlag';

export const A633_CAREER_FLAG = 'a633Career1';
export const hasA633CareerMark = (value: unknown): boolean =>
  Boolean(value && typeof value === 'object' && Object.hasOwn(value, 'a633CareerV1'));

export function a633CareerEnabled(pathname: string, hostname: string, query: URLSearchParams) {
  return crownMasteryEnabled(pathname, hostname, query) &&
    query.getAll(A633_CAREER_FLAG).length === 1 && query.get(A633_CAREER_FLAG) === '1';
}
