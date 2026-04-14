export interface SessionData {
  id: string;
  exercise: string;
  totalReps: number;
  formScore: number;
  errors: string[];
  durationSeconds: number;
  date: string;
}

export const saveSession = (session: Omit<SessionData, 'id' | 'date'>) => {
  const sessions = getSessions();
  const newSession: SessionData = {
    ...session,
    id: crypto.randomUUID(),
    date: new Date().toISOString(),
  };
  sessions.push(newSession);
  localStorage.setItem('formcheck_sessions', JSON.stringify(sessions));
  return newSession;
};

export const getSessions = (): SessionData[] => {
  const data = localStorage.getItem('formcheck_sessions');
  return data ? JSON.parse(data) : [];
};
