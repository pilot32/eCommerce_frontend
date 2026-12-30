import api from './api';

export const authApi = {
  requestOtp: (data) => api.post('/auth/request-otp', data),
  verifyOtp: (data) => api.post('/auth/verify-otp', data),
  startSignup: (data) => api.post('/auth/signup', data),
  resendSignup: (challengeId) => api.post('/auth/signup/resend', { challengeId }),
  verifySignup: (data) => api.post('/auth/signup/verify', data),
  signInWithPassword: (data) => api.post('/auth/password-login', data),
  signInWithGoogle: (credential) => api.post('/auth/google', { credential }),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (data) => api.patch('/auth/profile', data),
};
