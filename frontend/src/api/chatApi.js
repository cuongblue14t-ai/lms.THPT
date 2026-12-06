import { axiosClient } from './axiosClient';

export async function getChatSessionsApi(params) {
  const res = await axiosClient.get('/api/v1/chat/sessions', { params });
  return res.data;
}

export async function createChatSessionApi(payload) {
  const res = await axiosClient.post('/api/v1/chat/sessions', payload);
  return res.data.data;
}

export async function getChatMessagesApi(sessionId, params) {
  const res = await axiosClient.get(`/api/v1/chat/sessions/${sessionId}/messages`, { params });
  return res.data;
}

export async function sendChatMessageApi(sessionId, content) {
  const res = await axiosClient.post(
    `/api/v1/chat/sessions/${sessionId}/messages`,
    { content },
    { timeout: 35000 },
  );
  return res.data.data;
}

export async function deleteChatSessionApi(sessionId) {
  const res = await axiosClient.delete(`/api/v1/chat/sessions/${sessionId}`);
  return res.data.data;
}
