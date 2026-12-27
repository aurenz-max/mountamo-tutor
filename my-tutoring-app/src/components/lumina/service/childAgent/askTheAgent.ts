/**
 * Asks the child agent a grown-up's question from the "How is she doing with...?" box. The browser fetches this child's
 * records under the signed-in family and sends them with no name; the answer comes back already checked.
 */
import { analyticsApi } from '@/lib/studentAnalyticsAPI';
import { loadPlayNotes } from '../manifest/preschool-play/playNotes';
import { savedTries } from '../tries/savedTries';
import { MAX_NOTES, MAX_TRIES, validAskRequest, type AskChildRequest } from './askChildRequest';
import type { ChildAnswer } from './profileTools';

const ATTEMPTS = 500;

export type AgentReply = { answer: ChildAnswer } | { answer: null; why: string };

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export async function askTheAgent(studentId: number, question: string, signal?: AbortSignal): Promise<AgentReply> {
  const [saved, notes] = await Promise.all([
    analyticsApi.getPartTries(studentId, { limit: ATTEMPTS, responses: true }).then(r => r.attempts),
    loadPlayNotes(String(studentId)),
  ]);
  const request: AskChildRequest = {
    question: question.trim().slice(0, 200), today: today(), zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    // The newest, when there are more than one request takes.
    tries: savedTries(saved).sort((a, b) => a.at.localeCompare(b.at)).slice(-MAX_TRIES),
    notes: notes.slice(0, MAX_NOTES),
  };
  if (!validAskRequest(request)) return { answer: null, why: 'these records do not fit a question' };
  const response = await fetch('/api/lumina/ask-child', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(request), signal });
  if (!response.ok) return { answer: null, why: `the app answered ${response.status}` };
  return await response.json() as AgentReply;
}
