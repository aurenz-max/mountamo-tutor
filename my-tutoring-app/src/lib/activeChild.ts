/**
 * The child who is playing, for requests to the backend. One login can hold several children, each with a student
 * record of their own; the backend answers as the child named in this header (`get_user_context`). `StudentContext`
 * sets it. Null means the login's own student, and no header is sent.
 */
export const CHILD_HEADER = 'X-Lumina-Child';

let active: string | null = null;
export const setActiveChild = (studentId: string | null): void => { active = studentId; };
export const childHeader = (): Record<string, string> => (active ? { [CHILD_HEADER]: active } : {});
/** A browser storage key of the child's own, for work that is saved later or picked up again. */
export const childKey = (key: string): string => (active ? `${key}:${active}` : key);
