import api from './api';

export const reviewApi = {
  getProductReviews: (productId, params) =>
    api.get(`/reviews/product/${productId}`, { params }),
  getEligibility: (productId) => api.get(`/reviews/eligibility/${productId}`),
  getMine: () => api.get('/reviews/me'),
  create: (data) => api.post('/reviews', data),
  update: (id, data) => api.patch(`/reviews/${id}`, data),
  remove: (id) => api.delete(`/reviews/${id}`),
};
