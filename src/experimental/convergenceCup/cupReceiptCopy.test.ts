import { expect, it } from 'vitest';
import { cupEntryUnavailableCopy, cupReceiptCopy } from './cupReceiptCopy';

const en = (text: string) => text;
const ru = (_: string, text: string) => text;

it('separates a loss and new edition from advancement or a trophy', () => {
  expect(cupReceiptCopy('far', 'glass', true, en)).toEqual({ result: 'Series lost', next: 'New cup ready' });
  expect(cupReceiptCopy('near', 'overhead', true, en)).toEqual({ result: 'Semifinal won', next: 'Final ready' });
  expect(cupReceiptCopy('near', 'glass', true, en)).toEqual({ result: 'Cup won', next: 'New cup ready' });
  expect(cupReceiptCopy('far', 'glass', true, ru)).toEqual({ result: 'Серия проиграна', next: 'Новый кубок доступен' });
});

it('shows the previous result without claiming the current series is still ready once underway', () => {
  expect(cupReceiptCopy('far', 'glass', false, en)).toEqual({ result: 'Series lost', next: undefined });
  expect(cupReceiptCopy('near', 'overhead', false, ru)).toEqual({ result: 'Полуфинал выигран', next: undefined });
});

it('does not diagnose a blocked Cup bookmark as a missing title in either locale', () => {
  expect(cupEntryUnavailableCopy(en)).toEqual({
    title: 'Cup entry unavailable',
    detail: 'Entry requires your fourth club title and no unfinished career set or active tour.',
  });
  expect(cupEntryUnavailableCopy(ru)).toEqual({
    title: 'Вход в кубок недоступен',
    detail: 'Войти можно после четвёртого клубного титула, если нет незавершённого сета или активного тура.',
  });
});
