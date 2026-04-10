const API_BASE = (import.meta.env.VITE_API_BASE || '/api').replace(/\/$/, '');

export interface SearchResultItem {
  id: string;
  filePath: string;
  relativePath: string;
  language: string;
  type: string;
  name: string;
  code: string;
  startLine: number;
  endLine: number;
  summary: string;
  score: number;
  distance: number;
}

export interface SearchResponse {
  results: SearchResultItem[];
  meta: {
    query: string;
    totalResults: number;
    searchTimeMs: number;
    inferenceTimeMs: number;
    provider: string;
    totalQueries: number;
  };
  carbon: {
    savedPercent: number;
    savedCarbonG: number;
    localLatencyMs: number;
    cloudLatencyMs: number;
    offline: boolean;
  };
}

export interface SearchOptions {
  topK?: number;
  language?: string;
  type?: string;
}

export interface IndexResponse {
  success: boolean;
  stats: {
    totalFiles: number;
    totalChunks: number;
    languages: Record<string, number>;
    indexed: number;
    provider: string;
  };
  carbon: {
    energySavedPercent: number;
    carbonSavedG: number;
  };
  message?: string;
}

export interface IndexStatus {
  isIndexing: boolean;
  progress: number;
  total: number;
  currentFile: string;
  indexed: number;
  provider: string | null;
  needsReindex: boolean;
}

export interface HealthResponse {
  status: string;
  service: string;
  version: string;
  provider: string;
  indexProvider: string | null;
  indexCreatedAt: string | null;
  indexNeedsReindex: boolean;
  indexed: number;
  totalQueries: number;
  offline: boolean;
}

export interface CarbonResponse {
  report: {
    queryCount: number;
    localEnergyWh: number;
    cloudEnergyWh: number;
    energySavedWh: number;
    energySavedPercent: number;
    localCarbonG: number;
    cloudCarbonG: number;
    carbonSavedG: number;
    treesEquivalent: number;
    costSavedUSD: number;
    localLatencyMs: number;
    cloudLatencyMs: number;
    offlinePrivacy: boolean;
  };
  summary: string;
}

export interface PickDirectoryResponse {
  directory: string;
}

async function request<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error || 'Request failed');
  }
  return res.json();
}

export const api = {
  search: (query: string, options: SearchOptions = {}) =>
    request<SearchResponse>('/search', {
      method: 'POST',
      body: JSON.stringify({ query, ...options }),
    }),

  index: (directory: string) =>
    request<IndexResponse>('/index', {
      method: 'POST',
      body: JSON.stringify({ directory }),
    }),

  pickDirectory: () => request<PickDirectoryResponse>('/pick-directory'),

  indexStatus: () => request<IndexStatus>('/index/status'),

  clearIndex: () => request<{ success: boolean }>('/index', { method: 'DELETE' }),

  health: () => request<HealthResponse>('/health'),

  carbon: () => request<CarbonResponse>('/carbon'),
};
