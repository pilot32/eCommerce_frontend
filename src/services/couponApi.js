
import api from './api';

export const couponApi = {
  getAvailable: () => api.get('/customer/coupons'),
  validate: (data) => api.post('/customer/coupons/validate', data),
  getAll: (params) => api.get('/coupon', { params }),
  getById: (id) => api.get(`/coupon/${id}`),
  create: (data) => api.post('/coupon', data),
  update: (id, data) => api.patch(`/coupon/${id}`, data),
  updateStatus: (id, data) => api.patch(`/coupon/${id}/status`, data),
  delete: (id) => api.delete(`/coupon/${id}`),
};
