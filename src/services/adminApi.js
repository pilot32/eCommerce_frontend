import api from './api';

export const adminApi = {
  getDashboard: () => api.get('/admin/dashboard'),
  getCustomers: (params) => api.get('/admin/customers', { params }),
  getCustomerById: (id) => api.get(`/admin/customers/${id}`),
  updateCustomerStatus: (id, data) => api.patch(`/admin/customers/${id}/status`, data),
  getReviews: (params) => api.get('/admin/reviews', { params }),
  updateReviewStatus: (id, data) => api.patch(`/admin/reviews/${id}/status`, data),
  deleteReview: (id) => api.delete(`/admin/reviews/${id}`),
  getLowStock: (params) => api.get('/admin/inventory/low-stock', { params }),
  updateInventoryStock: (productId, data) => api.patch(`/admin/inventory/${productId}/stock`, data),
};
