import api from './api';

export const shippingApi = {
  getPolicy: () => api.get('/shipping/policy'),
  getQuote: (data) => api.post('/shipping/quote', data),
};
