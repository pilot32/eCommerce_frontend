import api from './api';

/**
 * Order endpoints. Mirrors the existing *Api.js service style.
 */
export const orderApi = {
  getMine: () => api.get('/orders/me'),
  getAll: (params) => api.get('/orders', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  track: (data) => api.post('/orders/track', data),
  create: (data, idempotencyKey) => api.post('/orders', data, {
    headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : undefined,
  }),
  updateStatus: (id, data) => api.patch(`/orders/${id}/status`, data),
  updatePaymentStatus: (id, data) => api.patch(`/orders/${id}/payment-status`, data),
  cancel: (id, data) => api.patch(`/orders/${id}/cancel`, data || {}),
  requestReturn: (id, data) => api.post(`/orders/${id}/returns`, data),
  getMyReturns: () => api.get('/orders/returns/me'),
};
