const API_BASE = import.meta.env.VITE_API_URL || '/api';

let vkParamsHeader: string | null = null;

export function setVkLaunchParams(params: Record<string, string | number | boolean>) {
  const entries = Object.entries(params)
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([k, v]) => {
      const key = k.startsWith('vk_') || k === 'sign' ? k : `vk_${k}`;
      return `${key}=${v}`;
    });
  vkParamsHeader = entries.join('&');
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options?.headers as Record<string, string> || {}),
  };
  if (vkParamsHeader) {
    headers['X-VK-Params'] = vkParamsHeader;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || `HTTP ${res.status}`);
  }
  return res.json();
}

// ── Users ──
export const getMyProfile = () => request<any>('/users/me');
export const updateMyProfile = (data: { firstName?: string; lastName?: string; track?: string; notificationsEnabled?: boolean }) =>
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
export const getIncomingExchange = () => request<any | null>('/exchange/incoming');
export const skipIncomingExchange = (assignmentId: number) =>
  request<any>(`/exchange/incoming/${assignmentId}/skip`, { method: 'POST', body: JSON.stringify({}) });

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

// ── Admin API ──
export const adminGetUsers = () => request<any[]>('/admin/users');
export const adminCreateEvent = (data: Record<string, unknown>) =>
  request<any>('/admin/events', { method: 'POST', body: JSON.stringify(data) });
export const adminUpdateEvent = (id: number, data: Record<string, unknown>) =>
  request<any>(`/admin/events/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const adminDeleteEvent = (id: number) =>
  request<any>(`/admin/events/${id}`, { method: 'DELETE' });

export const adminGetTasks = () => request<any[]>('/admin/tasks');
export const adminCreateTask = (data: Record<string, unknown>) =>
  request<any>('/admin/tasks', { method: 'POST', body: JSON.stringify(data) });
export const adminUpdateTask = (id: number, data: Record<string, unknown>) =>
  request<any>(`/admin/tasks/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const adminDeleteTask = (id: number) =>
  request<any>(`/admin/tasks/${id}`, { method: 'DELETE' });
export const adminGetPendingSubmissions = () => request<any[]>('/admin/submissions/pending');
export const adminReviewSubmission = (id: number, data: { status: string; adminComment?: string }) =>
  request<any>(`/admin/submissions/${id}/review`, { method: 'PATCH', body: JSON.stringify(data) });

export const adminGetReflections = () => request<any[]>('/admin/reflections');
export const adminCreateReflection = (data: Record<string, unknown>) =>
  request<any>('/admin/reflections', { method: 'POST', body: JSON.stringify(data) });
export const adminUpdateReflection = (id: number, data: Record<string, unknown>) =>
  request<any>(`/admin/reflections/${id}`, { method: 'PATCH', body: JSON.stringify(data) });
export const adminDeleteReflection = (id: number) =>
  request<any>(`/admin/reflections/${id}`, { method: 'DELETE' });

export const adminGetPendingExchange = () => request<any[]>('/admin/exchange/pending');
export const adminModerateExchange = (id: number, status: string) =>
  request<any>(`/admin/exchange/${id}/moderate`, { method: 'PATCH', body: JSON.stringify({ status }) });

export const adminAdjustPoints = (data: { userId: number; points: number; comment: string }) =>
  request<any>('/admin/points/adjust', { method: 'POST', body: JSON.stringify(data) });

export const adminGetBroadcasts = () => request<any[]>('/admin/broadcasts');
export const adminCreateBroadcast = (data: Record<string, unknown>) =>
  request<any>('/admin/broadcasts', { method: 'POST', body: JSON.stringify(data) });

export const adminGetSettings = () => request<Record<string, unknown>>('/admin/settings');
export const adminUpdateSettings = (settings: Record<string, unknown>) =>
  request<any>('/admin/settings', { method: 'PATCH', body: JSON.stringify({ settings }) });

export const adminExportCsv = (entity: string) =>
  fetch(`${API_BASE}/admin/export/${entity}`, {
    headers: vkParamsHeader ? { 'X-VK-Params': vkParamsHeader } : {},
  });
