'use client';

/**
 * "How is Ada doing with...?": the grown-up asks about letters, words or a kind of game, and gets what the saved tries
 * show: what the child knows, mixes up, is still learning and has not been asked, and one thing to try away from the
 * screen. Every line opens to the tries behind it. The answer is worked out in code (`service/progressAnswer`), with no
 * model call. It changes nothing about which day or game comes next.
 *
 * The child agent (`service/childAgent/askChild.ts`) answers what the rules cannot: a question they do not recognise
 * goes to it at once, and any other can be asked of it too. Its lines have passed code's checks and open to their tries.
 */
import React, { useMemo, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { analyticsApi, type PartTriesResponse } from '@/lib/studentAnalyticsAPI';
import { useStudent } from '../contexts/StudentContext';
import { askTheAgent, type AgentReply } from '../service/childAgent/askTheAgent';
import { PLAY_CANVASES } from '../service/manifest/preschool-play/playCanvases';
import { gameLine, gameWent, loadPlayNotes, type PlayNote } from '../service/manifest/preschool-play/playNotes';
import { answerLetters, answerWords, tryWords, type Answer, type Claim } from '../service/progressAnswer/answer';
import { firstDay } from '../service/progressAnswer/firstDay';
import { readTopic, type Topic } from '../service/progressAnswer/topic';
import { readTries, type Skill } from '../service/progressAnswer/tries';
import { LuminaButton, LuminaCallout, LuminaCard, LuminaCardContent, LuminaInput, LuminaSectionLabel, type LuminaAccent } from '../ui';

const EXAMPLES = ['SATPIN', 'Letter names', 'Letter sounds', 'Reading words', 'Counting'];
const SHOWN_TRIES = 12;

const dayWords = (on: string) => new Date(`${on}T12:00:00`).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' });
const START: Record<Skill, string> = { capital: 'capital letters', small: 'small letters by name', sound: 'letter sounds', word: 'reading words' };

const ClaimRow: React.FC<{ claim: Claim }> = ({ claim }) => {
  const [open, setOpen] = useState(false);
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)}
        className="flex w-full items-start gap-2 rounded-lg px-2 py-1.5 text-left text-slate-100 hover:bg-white/5 focus:outline-none focus-visible:ring-2 focus-visible:ring-cyan-400/40">
        <ChevronDown aria-hidden="true" className={`mt-1 h-4 w-4 shrink-0 text-slate-400 transition-transform ${open ? '' : '-rotate-90'}`} />
        <span>{claim.text}</span>
      </button>
      {open && (
        <ul className="mb-2 ml-8 space-y-1 text-sm text-slate-400" data-tries="">
          {claim.tries.slice(0, SHOWN_TRIES).map((t, i) => (
            <li key={i}>{dayWords(t.on)}, {t.game}: <span className={t.right ? 'text-emerald-200' : 'text-rose-200'}>{tryWords(t)}</span></li>
          ))}
          {claim.tries.length > SHOWN_TRIES && <li>and {claim.tries.length - SHOWN_TRIES} earlier</li>}
        </ul>
      )}
    </li>
  );
};

const Part: React.FC<{ title: string; accent: LuminaAccent; children: React.ReactNode }> = ({ title, accent, children }) => (
  <section className="space-y-1"><LuminaSectionLabel accent={accent}>{title}</LuminaSectionLabel>{children}</section>
);
const Claims: React.FC<{ title: string; accent: LuminaAccent; claims: Claim[] }> = ({ title, accent, claims }) =>
  claims.length ? <Part title={title} accent={accent}><ul>{claims.map(c => <ClaimRow key={c.text} claim={c} />)}</ul></Part> : null;

const LetterAnswer: React.FC<{ answer: Answer; skills: Skill[]; more: boolean; words: boolean }> = ({ answer, skills, more, words }) => {
  const later = skills.filter(s => !answer.tries.some(t => t.skill === s)).flatMap(s => { const day = firstDay(s); return day ? [`${START[s]} on day ${day}`] : []; });
  return (
    <div className="space-y-5">
      {!answer.tries.length && <p className="text-slate-200">Nothing is saved about this yet.</p>}
      <Claims title={words ? 'Got right' : 'Knows'} accent="emerald" claims={answer.knows} />
      <Claims title={words ? 'Missed' : 'Mixes up'} accent="rose" claims={answer.mixesUp} />
      <Claims title={words ? 'With help so far' : 'Still learning'} accent="amber" claims={answer.learning} />
      {answer.unchecked.length > 0 && (
        <Part title="Not checked yet" accent="cyan">
          <ul className="space-y-1 pl-8 text-slate-300">{answer.unchecked.map(u => <li key={u}>{u}</li>)}</ul>
          {later.length > 0 && <p className="pl-8 text-sm text-slate-400">In the play days, these games start later: {later.join(', ')}.</p>}
        </Part>
      )}
      <LuminaCallout accent="amber" label="Try this away from the screen">{answer.tryThis}</LuminaCallout>
      <p className="text-xs text-slate-500">
        From {answer.tries.length} saved {answer.tries.length === 1 ? 'try' : 'tries'}{more ? ' in the latest 500 activities' : ''}. Only first answers without help count{words ? '' : ', and "knows" takes two different days'}.
      </p>
    </div>
  );
};

const GameAnswer: React.FC<{ games: string[]; notes: PlayNote[] }> = ({ games, notes }) => {
  const played = games.flatMap(id => {
    for (const n of notes) { const g = n.games.find(x => x.id === id); if (g && gameWent(g) !== 'not-reached') return [{ id, on: n.on, g }]; }
    return [];
  });
  const title = (id: string) => PLAY_CANVASES[id].title;
  const fresh = games.filter(id => !played.some(p => p.id === id));
  return (
    <div className="space-y-4">
      <p className="text-sm text-slate-400">This answer reads letters and words only. For this, here is how each game went the last time.</p>
      {played.length ? (
        <ul className="space-y-1.5">
          {played.map(p => <li key={p.id} className="text-slate-300"><span className="font-medium text-slate-100">{title(p.id)}</span>, {dayWords(p.on)}: {gameLine(p.g)}</li>)}
        </ul>
      ) : <p className="text-slate-200">No play notes about this yet.</p>}
      {fresh.length > 0 && <p className="text-sm text-slate-400">Not in the latest play notes: {fresh.slice(0, 6).map(title).join(', ')}{fresh.length > 6 ? ` and ${fresh.length - 6} more` : ''}.</p>}
    </div>
  );
};

const AGENT_WHY: Record<string, string> = {
  'not allowed': 'The agent runs only at home for now, so this answer uses the rules alone.',
  'daily limit': 'The agent has answered all it may today. It can answer again tomorrow.',
};

const AgentAnswer: React.FC<{ reply: AgentReply | 'asking' | 'failed' }> = ({ reply }) => {
  if (reply === 'asking') return <p className="text-slate-400">The agent is reading the saved tries. This takes up to a minute.</p>;
  if (reply === 'failed' || !reply.answer) {
    const why = reply === 'failed' ? undefined : AGENT_WHY[reply.why];
    return <p className="text-slate-300">{why ?? 'The agent could not answer this time. Press Ask to try again.'}</p>;
  }
  const { lines, notes, leftOut } = reply.answer;
  return (
    <div className="space-y-3" data-agent-answer="">
      {lines.length ? (
        <ul className="space-y-1">
          {lines.map((l, i) => (
            <li key={i} className="text-slate-100">
              <p>{l.says}</p>
              {l.because.length > 0 && <p className="text-xs text-slate-500">From {l.because.length} saved {l.because.length === 1 ? 'record' : 'records'}: {l.because.slice(0, 8).join(', ')}{l.because.length > 8 ? ' and more' : ''}</p>}
            </li>
          ))}
        </ul>
      ) : <p className="text-slate-200">The agent found nothing it could say for sure.</p>}
      {notes.length > 0 && (
        <Part title="The agent noticed (not saved)" accent="purple">
          <ul className="space-y-1 pl-2 text-slate-300">{notes.map((n, i) => <li key={i}>{n.says}</li>)}</ul>
        </Part>
      )}
      <p className="text-xs text-slate-500">
        Every line was checked against the saved tries before it was shown{leftOut ? `. ${leftOut} ${leftOut === 1 ? 'line was' : 'lines were'} left out because ${leftOut === 1 ? 'it' : 'they'} did not pass` : ''}.
      </p>
    </div>
  );
};

export default function AskAboutChild({ studentId }: { studentId: number }) {
  const { children } = useStudent();
  const name = children.find(c => c.student_id === studentId)?.name;
  const [question, setQuestion] = useState('');
  const [topic, setTopic] = useState<Topic | null>(null);
  const [saved, setSaved] = useState<PartTriesResponse | null>(null);
  const [notes, setNotes] = useState<PlayNote[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [agent, setAgent] = useState<AgentReply | 'asking' | 'failed' | null>(null);
  const tries = useMemo(() => readTries(saved?.attempts ?? []), [saved]);

  const ask = async (text: string) => {
    if (!text.trim()) return;
    setQuestion(text);
    setFailed(false);
    const next = readTopic(text, PLAY_CANVASES);
    setTopic(next);
    setAgent(null);
    if (next.kind === 'unknown') void askAgent(text);
    try {
      if (next.kind === 'letters') { setSaved(null); setSaved(await analyticsApi.getPartTries(studentId)); }
      if (next.kind === 'games') { setNotes(null); setNotes(await loadPlayNotes(String(studentId))); }
    } catch {
      setFailed(true);
    }
  };

  const askAgent = async (text: string) => {
    setAgent('asking');
    try { setAgent(await askTheAgent(studentId, text)); } catch { setAgent('failed'); }
  };

  const words = topic?.kind === 'letters' && topic.letters.length === 26 && topic.skills.length === 1 && topic.skills[0] === 'word';
  const waiting = !failed && ((topic?.kind === 'letters' && !saved) || (topic?.kind === 'games' && !notes));
  return (
    <LuminaCard topAccent="cyan" data-ask-about-child="">
      <LuminaCardContent className="space-y-5 pt-6">
        <form className="space-y-3" onSubmit={e => { e.preventDefault(); void ask(question); }}>
          <label className="block space-y-2">
            <span className="text-lg font-semibold text-slate-100">How is {name ?? 'your child'} doing with...</span>
            <span className="flex gap-2">
              <LuminaInput value={question} onChange={e => setQuestion(e.target.value)} maxLength={120} placeholder="SATPIN, the letter p, counting" className="min-w-0 flex-1" />
              <LuminaButton type="submit" tone="primary">Ask</LuminaButton>
            </span>
          </label>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map(x => <LuminaButton key={x} type="button" tone="ghost" onClick={() => void ask(x)}>{x}</LuminaButton>)}
          </div>
        </form>
        <div aria-live="polite" data-answer="">
          {waiting && <p className="text-slate-400">Looking through the saved tries...</p>}
          {failed && <p className="text-rose-200">The saved tries could not load. Press Ask to try again.</p>}
          {topic?.kind === 'unknown' && !agent && <p className="text-slate-200">I can answer about letters, letter sounds, words, and the kinds of play games, like counting or shapes. I did not find &ldquo;{topic.title}&rdquo;.</p>}
          {topic?.kind === 'letters' && saved && !failed && (
            <div className="space-y-4">
              <h3 className="font-semibold text-slate-100">About {topic.title}</h3>
              <LetterAnswer answer={words ? answerWords(tries) : answerLetters(topic.letters, topic.skills, tries)} skills={topic.skills} more={saved.more} words={words} />
            </div>
          )}
          {topic?.kind === 'games' && notes && !failed && (
            <div className="space-y-4"><h3 className="font-semibold text-slate-100">About {topic.title}</h3><GameAnswer games={topic.games} notes={notes} /></div>
          )}
        </div>
        {topic && (
          <div className="space-y-3 border-t border-white/10 pt-4" aria-live="polite">
            <LuminaSectionLabel accent="purple">The agent that knows {name ?? 'your child'}</LuminaSectionLabel>
            {agent ? <AgentAnswer reply={agent} /> : (
              <LuminaButton type="button" tone="ghost" onClick={() => void askAgent(question)}>Ask the agent too</LuminaButton>
            )}
          </div>
        )}
      </LuminaCardContent>
    </LuminaCard>
  );
}
