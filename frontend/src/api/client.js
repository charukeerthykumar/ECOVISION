// Use a same-origin API by default (local Vite proxy or a reverse proxy).
// Set VITE_API_BASE_URL when the frontend and backend are deployed separately.
const configuredApiBase = (import.meta.env.VITE_API_BASE_URL || '/api').trim();
export const API_BASE = `${configuredApiBase.replace(/\/$/, '')}`;

async function parseResponse(res) {
  const contentType = res.headers.get('content-type') || '';
  if (!res.ok) {
    let detail = `Request failed (${res.status})`;
    if (contentType.includes('application/json')) {
      try {
        const data = await res.json();
        detail = data.detail || detail;
      } catch {
        // ignore JSON parse error
      }
    }
    throw new Error(detail);
  }
  return contentType.includes('application/json') ? res.json() : res.text();
}

export async function fetchHealth() {
  const res = await fetch(`${API_BASE}/health`);
  return parseResponse(res);
}

export async function fetchModelInfo() {
  const res = await fetch(`${API_BASE}/model/info`);
  return parseResponse(res);
}

export async function fetchDiagnostics() {
  const res = await fetch(`${API_BASE}/diagnostics`);
  return parseResponse(res);
}

export async function fetchDashboard() {
  const res = await fetch(`${API_BASE}/dashboard`);
  return parseResponse(res);
}

export async function detectImage(file, { confThreshold, iouThreshold = 0.7, saveHistory, requestKey }) {
  const form = new FormData();
  form.append('file', file);
  form.append('conf_threshold', String(confThreshold));
  form.append('iou_threshold', String(iouThreshold));
  form.append('save_history', String(saveHistory));
  if (requestKey) {
    form.append('request_key', requestKey);
  }
  const res = await fetch(`${API_BASE}/detect/image`, {
    method: 'POST',
    body: form,
  });
  return parseResponse(res);
}

export async function detectWebcamFrame(
  blob,
  { confThreshold, iouThreshold = 0.7, saveHistory = false, includeAnnotated = false, requestKey }
) {
  const form = new FormData();
  form.append('file', blob, 'frame.jpg');
  form.append('conf_threshold', String(confThreshold));
  form.append('iou_threshold', String(iouThreshold));
  form.append('save_history', String(saveHistory));
  form.append('include_annotated', String(includeAnnotated));
  if (requestKey) {
    form.append('request_key', requestKey);
  }
  const res = await fetch(`${API_BASE}/detect/frame`, {
    method: 'POST',
    body: form,
  });
  return parseResponse(res);
}

export async function probeWebcam(cameraIndex = 0) {
  const res = await fetch(`${API_BASE}/webcam/probe?camera_index=${cameraIndex}`);
  return parseResponse(res);
}

export async function fetchSegregationGuides() {
  const res = await fetch(`${API_BASE}/segregation`);
  return parseResponse(res);
}

export async function fetchHistory(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      params.set(k, String(v));
    }
  });
  const res = await fetch(`${API_BASE}/history?${params.toString()}`);
  return parseResponse(res);
}

export async function fetchHistoryDetail(id) {
  const res = await fetch(`${API_BASE}/history/${id}`);
  return parseResponse(res);
}

export async function deleteHistoryRecord(id) {
  const res = await fetch(`${API_BASE}/history/${id}`, { method: 'DELETE' });
  return parseResponse(res);
}

export async function clearHistoryRecords() {
  const res = await fetch(`${API_BASE}/history`, { method: 'DELETE' });
  return parseResponse(res);
}

export function getHistoryExportUrl(filters = {}) {
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([k, v]) => {
    if (v !== undefined && v !== null && String(v).trim() !== '') {
      params.set(k, String(v));
    }
  });
  return `${API_BASE}/history/export?${params.toString()}`;
}

export function getDemoImageUrl(filename) {
  return `${API_BASE}/demo-images/${encodeURIComponent(filename)}`;
}

export function getEvaluationAssetUrl(filename) {
  return `${API_BASE}/evaluation-assets/${encodeURIComponent(filename)}`;
}

export async function fetchAnalytics({ startDate, endDate } = {}) {
  const params = new URLSearchParams();
  if (startDate) params.set('start_date', startDate);
  if (endDate) params.set('end_date', endDate);
  const res = await fetch(`${API_BASE}/analytics?${params.toString()}`);
  return parseResponse(res);
}

export const CATEGORY_COLORS = {
  cardboard: '#B45309',
  glass: '#0284C7',
  'kitchen waste': '#059669',
  metal: '#475569',
  paper: '#2563EB',
  plastic: '#0D9488',
  rubber: '#7C3AED',
};

export function formatCategoryName(name) {
  if (!name) return '';
  return String(name)
    .split(' ')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}
