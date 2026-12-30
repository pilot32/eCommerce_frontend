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
  getInventoryHistory: (productId) => api.get(`/admin/inventory/${productId}/history`),
  getReturns: (params) => api.get('/admin/returns', { params }),
  updateReturnStatus: (id, data) => api.patch(`/admin/returns/${id}/status`, data),
  getInquiries: (params) => api.get('/admin/inquiries', { params }),
  updateInquiryStatus: (id, data) => api.patch(`/admin/inquiries/${id}`, data),
  getNewsletterSubscribers: (params) => api.get('/admin/newsletter', { params }),
  getAuditLogs: (params) => api.get('/admin/audit-logs', { params }),
  getSales: () => api.get('/admin/sales'),
  previewSale: (data, id) => api.post(id ? `/admin/sales/${id}/preview` : '/admin/sales/preview', data),
  saveSale: (data, id) => id ? api.put(`/admin/sales/${id}`, data) : api.post('/admin/sales', data),
  changeSaleState: (id, action) => api.post(`/admin/sales/${id}/${action}`),
};
