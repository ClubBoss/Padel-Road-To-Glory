import { ALPHA_TEST_FILE } from './alphaTest';
import { useEffect, useRef, useState } from 'react';
import { AlertTriangle, Download, FolderOpen, ShieldCheck, Undo2 } from 'lucide-react';
import { formatCashCents } from '../../core/economy/ledger';
import { FILE_LIMIT, MAIN_FILE, TRIAL_FILE, type CareerFileProblem, type CareerFiles, type CareerGlance, type FoundCareer } from '../liveSettlement/careerFile';
import './careerFile.css';

const TROUBLE: Record<Exclude<CareerFileProblem, 'foreign'>, string> = {
  damaged: 'This copy is damaged and cannot be opened. Try another one.',
  main: 'This is a copy of your main career. Go back to that career, then restore it there.',
  living: 'This is a copy of the Living home trial. Open the trial, then restore it there.',
  version: 'This copy comes from another version of the game. Update the game, then try again.',
};
const many = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
export const glanceLine = (it: CareerGlance): string => `${many(it.sets, 'set')}, ${many(it.titles, 'title')}, ${formatCashCents(it.cashCents)}`;
const day = (at: number) => at > 0 ? new Date(at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : '';

/** The share sheet is the one way to Files from an iPhone home-screen icon; elsewhere a plain download is what people expect. */
const byShareSheet = () => /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.userAgent.includes('Macintosh') && navigator.maxTouchPoints > 1;
type Sent = 'shared' | 'downloaded' | 'cancelled' | 'again';
export async function deliver({ name, text }: { name: string; text: string }, share = byShareSheet()): Promise<Sent> {
  const file = new File([text], name, { type: 'application/json' });
  if (share && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return 'shared'; }
    catch (error) {
      const why = error instanceof DOMException ? error.name : '';
      if (why === 'AbortError') return 'cancelled';
      // The tap was "used up" while the career was being read; the next tap has the file at hand.
      if (why === 'NotAllowedError') return 'again';
    }
  }
  const url = URL.createObjectURL(file), link = document.createElement('a');
  link.href = url; link.download = name; document.body.append(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
  return 'downloaded';
}
const SENT: Record<Sent, string> = { shared: 'Copy made. Keep it where you will find it.', downloaded: 'Copy saved. Look in Downloads.', cancelled: '', again: 'The copy is ready. Tap Save a copy once more.' };

/** Save the career to a file and bring it back. English only for now, like all new text. */
export function CareerFile({ files, recovery = false }: { files: CareerFiles; /** The career on this phone does not open: a copy of it as stored, or the way back from an earlier one. */ recovery?: boolean }) {
  const [busy, setBusy] = useState(false), [note, setNote] = useState<{ text: string; bad?: true }>();
  const [asked, setAsked] = useState<{ found: FoundCareer; now?: CareerGlance }>(), [before, setBefore] = useState<FoundCareer>();
  const [current, setCurrent] = useState<CareerGlance>();
  const ready = useRef<{ name: string; text: string } | undefined>(undefined), picker = useRef<HTMLInputElement>(null), open = useRef<HTMLButtonElement>(null), previous = useRef<HTMLButtonElement>(null), origin = useRef<'open' | 'previous'>('open'), question = useRef<HTMLDivElement>(null), said = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    let on = true;
    void files.before().then(it => { if (on) setBefore(it); }).catch(() => {});
    if (!recovery && typeof files.now === 'function') {
      void files.now().then(it => { if (on) setCurrent(it); }).catch(() => {});
    }
    return () => { on = false; };
  }, [files, recovery]);
  useEffect(() => { if (asked) { question.current?.scrollIntoView({ block: 'nearest' }); question.current?.focus({ preventScroll: true }); } }, [asked]);

  // The answer appears under the buttons, which may be the last thing on a small screen.
  useEffect(() => { if (note) said.current?.scrollIntoView({ block: 'nearest' }); }, [note]);

  const run = async (work: () => Promise<void>, failed: string) => {
    if (busy) return;
    setBusy(true); setNote(undefined);
    try { await work(); } catch { setNote({ text: failed, bad: true }); } finally { setBusy(false); }
  };
  const save = () => run(async () => {
    const copy = ready.current ?? await files.save(); ready.current = undefined;
    const sent = await deliver(copy);
    if (sent === 'again') ready.current = copy;
    if (SENT[sent]) setNote({ text: SENT[sent] });
  }, 'The copy could not be made. Try again.');
  const ask = async (found: FoundCareer) => setAsked({ found, now: typeof files.now === 'function' ? await files.now().catch(() => undefined) : undefined });
  const pick = (file: File | undefined) => file && run(async () => {
    setAsked(undefined);
    const found = file.size > FILE_LIMIT ? { problem: 'foreign' as const } : files.read(await file.text());
    if ('problem' in found) setNote({ text: found.problem === 'foreign' ? `This file is not a career copy. Look for one named ${files.alpha ? ALPHA_TEST_FILE : files.rated ? 'padel-rating-test' : files.trial ? TRIAL_FILE : MAIN_FILE}.` : TROUBLE[found.problem], bad: true }); else await ask(found);
  }, 'This file could not be read. Try again.');
  const restore = (found: FoundCareer) => run(async () => {
    // The rating TEST also refuses while a started match waits to be finished or forfeited.
    if (!await files.restore(found)) { setAsked(undefined); setNote({ text: files.rated ? 'Not restored. Nothing was changed. If a match is under way, finish or forfeit it first.' : 'The career could not be restored. Nothing was changed.', bad: true }); }
  }, 'The career could not be restored. Nothing was changed.');

  const replaces = asked?.now;
  const expectedFile = files.alpha ? ALPHA_TEST_FILE : files.rated ? 'padel-rating-test' : files.trial ? TRIAL_FILE : MAIN_FILE;
  const cancel = () => { setAsked(undefined); requestAnimationFrame(() => ((origin.current === 'previous' ? previous.current : null) ?? open.current)?.focus()); };
  return <section className="cw-file" data-testid="cw-file" aria-label="Career copy" aria-busy={busy}>
    <div className="cw-file-head">
      <h3 tabIndex={-1}><ShieldCheck size={16} aria-hidden="true" />{files.trial ? 'Living home trial copy' : 'Career copy'}</h3>
      <span className="cw-file-scope">{files.alpha ? 'Unified Alpha TEST' : files.rated ? 'Rating TEST' : files.trial ? 'Living trial' : 'Main career'}</span>
    </div>
    <p className="cw-file-lead">{recovery ? 'Save a copy of the career stored here first. Have an earlier copy? Restore brings it back.' : files.trial ? 'The trial is stored separately. Save a copy before changing phones or clearing browser data.' : 'Your career is stored on this device. Save a copy before changing phones or clearing browser data.'}</p>
    {!recovery && current && <div className="cw-file-current" data-testid="cw-file-current">
      <small>On this device</small>
      <strong>{current.name}</strong>
      <span>{glanceLine(current)}</span>
    </div>}
    <div className="cw-file-row">
      <button type="button" className="cw-file-save-btn" data-testid="cw-file-save" disabled={busy} onClick={() => void save()}><Download size={18} aria-hidden="true" />Save a copy</button>
      <button type="button" className="cw-file-open-btn" data-testid="cw-file-open" ref={open} disabled={busy} onClick={() => { origin.current = 'open'; picker.current?.click(); }}><FolderOpen size={18} aria-hidden="true" />Restore</button>
    </div>
    <p className="cw-file-compat" data-testid="cw-file-compat">
      Choose a saved {expectedFile} JSON file. Restoring shows a preview first{!recovery && current && current.sets > 0 ? ' and keeps an undo copy' : ''}.
    </p>
    <input ref={picker} type="file" hidden data-testid="cw-file-input" accept="application/json,.json,text/plain,.txt" onChange={e => { const file = e.target.files?.[0]; e.target.value = ''; void pick(file); }} />
    <p role="status" ref={said} className={note?.bad ? 'is-bad' : undefined} hidden={!note}>{note?.text}</p>
    {asked && <div className="cw-file-ask" role="group" aria-labelledby="cw-file-question" tabIndex={-1} ref={question} data-testid="cw-file-ask">
      <div className="cw-file-ask-head">
        <AlertTriangle size={18} aria-hidden="true" />
        <strong id="cw-file-question">{replaces ? files.trial ? 'Replace your trial career?' : 'Replace your career?' : 'Restore this career?'}</strong>
      </div>
      <dl>
        <div data-side="copy"><dt>From the copy</dt><dd><b>{asked.found.glance.name}</b><span>{glanceLine(asked.found.glance)}</span>{day(asked.found.glance.savedAt) && <small>Saved {day(asked.found.glance.savedAt)}</small>}</dd></div>
        {replaces && <div data-side="phone"><dt>On this phone</dt><dd><b>{replaces.name}</b><span>{glanceLine(replaces)}</span><small>{replaces.sets > 0 ? 'You can bring it back here later.' : 'No undo for a career with no sets. Save a copy first to keep it.'}</small></dd></div>}
      </dl>
      {recovery && <p data-testid="cw-file-kept">The career that did not open stays stored in this browser.</p>}
      <div className="cw-file-row">
        <button type="button" data-testid="cw-file-cancel" disabled={busy} onClick={cancel}>Cancel</button>
        <button type="button" className="is-main" data-testid="cw-file-confirm" disabled={busy} onClick={() => void restore(asked.found)}>{replaces ? 'Replace' : 'Restore'}</button>
      </div>
    </div>}
    {before && !asked && <button type="button" className="cw-file-before" data-testid="cw-file-before" ref={previous} disabled={busy} onClick={() => { origin.current = 'previous'; void run(() => ask(before), 'Try again.'); }}>
      <Undo2 size={18} aria-hidden="true" /><span><strong>Bring back the replaced career</strong><small>{glanceLine(before.glance)}</small></span>
    </button>}
  </section>;
}
