const API_BASE = '/api';

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Users ──
export const getMyProfile = () => request<any>('/users/me');
export const updateMyProfile = (data: { firstName?: string; lastName?: string; track?: string }) =>
  request<any>('/users/me', { method: 'PATCH', body: JSON.stringify(data) });

// ── Events ──
export const getEvents = (params: { date?: string; all?: boolean } = {}) => {
  const qs = new URLSearchParams();
  if (params.date) qs.set('date', params.date);
  if (params.all) qs.set('all', 'true');
  return request<any[]>(`/events?${qs.toString()}`);
};
export const getCurrentEvent = () => request<any>('/events/current');

// ── Reflections ──
export const getReflections = () => request<any[]>('/reflections');
export const answerReflection = (id: number, answerText: string) =>
  request<any>(`/reflections/${id}/answer`, { method: 'POST', body: JSON.stringify({ answerText }) });

// ── Tasks ──
export const getTasks = () => request<any[]>('/tasks');
export const submitTask = (id: number, data: { answerText?: string; photos?: string[] }) =>
  request<any>(`/tasks/${id}/submit`, { method: 'POST', body: JSON.stringify(data) });
export const getTaskSubmissions = (id: number) => request<any[]>(`/tasks/${id}/submissions`);

// ── Exchange ──
export const getExchangeQuestions = (filter = 'all') => request<any[]>(`/exchange/questions?filter=${filter}`);
export const createExchangeQuestion = (text: string, scope: string) =>
  request<any>('/exchange/questions', { method: 'POST', body: JSON.stringify({ text, scope }) });
export const getExchangeQuestionDetail = (id: number) => request<any>(`/exchange/questions/${id}`);
export const answerExchangeQuestion = (id: number, answerText: string) =>
  request<any>(`/exchange/questions/${id}/answer`, { method: 'POST', body: JSON.stringify({ answerText }) });
export const reactToAnswer = (id: number) =>
  request<any>(`/exchange/answers/${id}/react`, { method: 'POST', body: JSON.stringify({}) });

// ── Rating ──
export const getTrackRating = (track?: string) => {
  const qs = track ? `?track=${encodeURIComponent(track)}` : '';
  return request<any>(`/rating/track${qs}`);
};
export const getAllRating = () => request<any>('/rating/all');
export const getMyRating = () => request<any>('/rating/me');

// ── Checkins ──
export const getCheckins = () => request<any[]>('/checkins');
export const createCheckin = (data: { emotion: string; energyLevel: number; comment?: string }) =>
  request<any>('/checkins', { method: 'POST', body: JSON.stringify(data) });

// ── NFO Day ──
export const getNfoDayQuestion = () => request<any>('/nfo-day/questions');
export const answerNfoDay = (data: { answerText: string; factors: string[] }) =>
  request<any>('/nfo-day/answer', { method: 'POST', body: JSON.stringify(data) });

// ── Diagnostics ──
export const getDiagnosticBlocks = () => request<any[]>('/diagnostics/blocks');
export const getDiagnosticProgress = () => request<any>('/diagnostics/progress');
export const saveDiagnosticAnswer = (data: { blockId: number; questionId: number; score: number }) =>
  request<any>('/diagnostics/answer', { method: 'POST', body: JSON.stringify(data) });
export const getDiagnosticResults = () => request<any[]>('/diagnostics/results');

// ── Points ──
export const getPointsHistory = () => request<any>('/points/history');

// ── Health ──
export const healthCheck = () => request<{ status: string }>('/health');