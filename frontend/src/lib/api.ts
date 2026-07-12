/**
 * Typed API client for the MSME Financial Health Score backend.
 * Reads JWT from cookie, handles 401 redirects, error toasts.
 */

import axios, { AxiosInstance, AxiosError } from 'axios';
import Cookies from 'js-cookie';

// ── Types ─────────────────────────────────────────────────

export interface RegisterRequest {
  email: string;
  password: string;
  role?: string;
}

export interface RegisterResponse {
  user_id: string;
  email: string;
  totp_uri: string;
  totp_secret: string;
  message: string;
}

export interface LoginRequest {
  email: string;
  password: string;
  totp_code: string;
}

export interface LoginResponse {
  access_token: string;
  token_type: string;
  expires_in: number;
  user_id: string;
  email: string;
  role: string;
}

export interface MSMECreateRequest {
  business_name: string;
  gstin?: string;
  pan?: string;
  business_type: string;
}

export interface MSMEProfile {
  id: string;
  owner_user_id: string;
  business_name: string;
  gstin?: string;
  pan_masked?: string;
  business_type: string;
  created_at: string;
  is_active: boolean;
  is_shared?: boolean;
}

export interface ConsentGrantRequest {
  msme_id: string;
  data_sources: string[];
  purpose?: string;
}

export interface ConsentRecord {
  id: string;
  msme_id: string;
  data_source: string;
  consent_given_at: string;
  consent_expires_at: string;
  purpose: string;
  status: string;
}

export interface SubScores {
  cash_flow: number;
  gst_compliance: number;
  upi_velocity: number;
  epfo: number;
  debt_ratio: number;
}

export interface ShapFactor {
  feature: string;
  value: number;
  impact: string;
}

export interface ScoreResponse {
  score_id: string;
  msme_id: string;
  composite_score: number;
  risk_band: string;
  sub_scores: SubScores;
  default_probability: number;
  shap_values: Record<string, number>;
  top_factors: ShapFactor[];
  claude_explanation: string;
  model_version: string;
  computed_at: string;
  eligible_loans?: LoanProduct[];
}

export interface LoanProduct {
  id: string;
  lender: string;
  name: string;
  max_amount: number;
  interest_rate: number;
  term_months: number;
  product_type: string;
}

export interface ScoreSimulationRequest {
  monthly_revenue: number;
  gst_compliance_rate: number;
  upi_inflow_ratio: number;
  upi_unique_payers: number;
  upi_txn_count: number;
  epfo_regular: number;
  employee_count: number;
  emi_to_revenue_ratio: number;
  credit_history_months: number;
  bank_balance_avg: number;
}

export interface BenchmarkResponse {
  percentile: number;
  same_type_avg: number;
  industry_average: number;
  peer_count: number;
}

export interface ScoreHistoryItem {
  id: string;
  composite_score: number;
  risk_band: string;
  sub_scores: SubScores;
  default_probability: number;
  computed_at: string;
}

export interface ScoreHistoryResponse {
  msme_id: string;
  scores: ScoreHistoryItem[];
  total: number;
}

// ── Axios Instance ────────────────────────────────────────

const rawApiUrl = process.env.NEXT_PUBLIC_API_URL || '';
const API_URL = rawApiUrl
  ? (rawApiUrl.startsWith('http://') || rawApiUrl.startsWith('https://') ? rawApiUrl : `https://${rawApiUrl}`)
  : 'http://localhost:8000';

const api: AxiosInstance = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 30000,
});

// Request interceptor: add JWT from cookie
api.interceptors.request.use((config) => {
  const token = Cookies.get('auth_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor: handle 401, 403 and errors
api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ detail?: string }>) => {
    if (error.response?.status === 401 || error.response?.status === 403) {
      Cookies.remove('auth_token', { path: '/' });
      Cookies.remove('user_data', { path: '/' });
      if (typeof window !== 'undefined') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// ── API Functions ─────────────────────────────────────────

export const authApi = {
  register: (data: RegisterRequest) =>
    api.post<RegisterResponse>('/api/v1/auth/register', data),

  login: (data: LoginRequest) =>
    api.post<LoginResponse>('/api/v1/auth/login', data),

  getAuditLogs: () =>
    api.get<any[]>('/api/v1/auth/audit-logs'),

  logoutAll: () =>
    api.post<{ status: string; message: string }>('/api/v1/auth/logout-all'),
};

export const msmeApi = {
  create: (data: MSMECreateRequest) =>
    api.post<MSMEProfile>('/api/v1/msme/', data),

  get: (id: string) =>
    api.get<MSMEProfile>(`/api/v1/msme/${id}`),

  list: () =>
    api.get<{ profiles: MSMEProfile[]; total: number }>('/api/v1/msme/'),

  update: (id: string, data: Partial<MSMEProfile>) =>
    api.put<MSMEProfile>(`/api/v1/msme/${id}`, data),

  listShared: () =>
    api.get<{ profiles: MSMEProfile[]; total: number }>('/api/v1/msme/lender/shared'),

  delete: (id: string) =>
    api.delete(`/api/v1/msme/${id}`),
};

export const consentApi = {
  grant: (data: ConsentGrantRequest) =>
    api.post<ConsentRecord[]>('/api/v1/consent/', data),

  list: (msmeId: string) =>
    api.get<{ consents: ConsentRecord[]; total: number }>(`/api/v1/consent/${msmeId}`),

  revoke: (consentId: string) =>
    api.put<ConsentRecord>(`/api/v1/consent/${consentId}/revoke`),
};

export const scoreApi = {
  compute: (msmeId: string) =>
    api.post<ScoreResponse>(`/api/v1/score/compute/${msmeId}`),

  getLatest: (msmeId: string) =>
    api.get<ScoreResponse>(`/api/v1/score/${msmeId}/latest`),

  getHistory: (msmeId: string) =>
    api.get<ScoreHistoryResponse>(`/api/v1/score/${msmeId}/history`),

  simulate: (msmeId: string, data: ScoreSimulationRequest) =>
    api.post<ScoreResponse>(`/api/v1/score/simulate/${msmeId}`, data),

  getBenchmark: (msmeId: string) =>
    api.get<BenchmarkResponse>(`/api/v1/score/${msmeId}/benchmark`),

  verifyPassport: (token: string) =>
    api.get<any>(`/api/v1/score/passport/verify-token/${token}`),
  
  getPassportDownloadUrl: (msmeId: string) =>
    `${API_URL}/api/v1/score/passport/${msmeId}`,

  simulateGeneric: (data: ScoreSimulationRequest) =>
    api.post<ScoreResponse>('/api/v1/score/simulate-generic', data),

  parseDocument: (file: File) => {
    const formData = new FormData();
    formData.append('file', file);
    return api.post<any>('/api/v1/score/parse-document', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
  },
};

export default api;
