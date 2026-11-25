/**
 * Storefront API client — customer-facing catalogue, content, inquiries, newsletter, tracking.
 * Unlike services/api.js it never redirects on 401 (guests use these endpoints) and it
 * surfaces the server's own error message.
 */
import { API_BASE_URL } from '../config/env';
import { getAuthToken } from './api';

const BASE = `${API_BASE_URL}/api/storefront`;

async function request(path, { method = 'GET', body, params, auth = false, signal } = {}) {
  const query = params
    ? `?${new URLSearchParams(
        Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
      )}`
    : '';

  const headers = { 'Content-Type': 'application/json' };
  const token = getAuthToken();
  if (auth && token) headers.Authorization = `Bearer ${token}`;

  let response;
  try {
    response = await fetch(`${BASE}${path}${query}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error.name === 'AbortError') throw error;
    throw new Error('We could not reach the server. Please check your connection and try again.');
  }

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    const err = new Error(
      data?.error?.message || data?.message ||
        (response.status === 429 ? 'Too many attempts — please wait a few minutes.' : 'Something went wrong. Please try again.')
    );
    err.status = response.status;
    err.details = data?.error?.details || data?.details || [];
    throw err;
  }
  return data;
}

export const storefrontApi = {
  getProducts: (params, opts) => request('/products', { params, ...opts }),
  getProduct: (slug, opts) => request(`/products/${encodeURIComponent(slug)}`, opts),
  getRelated: (slug, opts) => request(`/products/${encodeURIComponent(slug)}/related`, opts),
  getCollections: (opts) => request('/collections', opts),
  getTestimonials: (opts) => request('/testimonials', opts),
  getSettings: (opts) => request('/settings', opts),
  sendInquiry: (body) => request('/inquiries', { method: 'POST', body, auth: true }),
  subscribe: (email) => request('/newsletter', { method: 'POST', body: { email } }),
  trackOrder: (orderNumber, phone) => request('/track', { method: 'POST', body: { orderNumber, phone } }),
};

export default storefrontApi;
