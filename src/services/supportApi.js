import api from './api';

export const supportApi = {
  submitContact: (data) => api.post('/contact', data),
  subscribeNewsletter: (data) => api.post('/newsletter/subscribe', data),
  unsubscribeNewsletter: (data) => api.post('/newsletter/unsubscribe', data),
};
