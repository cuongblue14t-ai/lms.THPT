import { axiosClient } from './axiosClient';

export async function loginApi(payload) {
  const res = await axiosClient.post('/api/v1/auth/login', payload);
  return res.data.data;
}

export async function registerApi(payload) {
  const res = await axiosClient.post('/api/v1/auth/register', payload);
  return res.data.data;
}

export async function logoutApi() {
  const res = await axiosClient.post('/api/v1/auth/logout');
  return res.data.data;
}

export async function getMeApi() {
  const res = await axiosClient.get('/api/v1/auth/me');
  return res.data.data;
}

export async function changePasswordApi(payload) {
  const res = await axiosClient.patch('/api/v1/auth/change-password', payload);
  return res.data.data;
}
