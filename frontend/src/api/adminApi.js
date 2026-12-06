import { axiosClient } from './axiosClient';

export async function getAdminStatsApi() {
  const res = await axiosClient.get('/api/v1/users/stats');
  return res.data.data;
}

export async function getUsersApi(params) {
  const res = await axiosClient.get('/api/v1/users', { params });
  return res.data;
}

export async function createUserApi(payload) {
  const res = await axiosClient.post('/api/v1/users', payload);
  return res.data.data;
}

export async function updateUserApi(id, payload) {
  const res = await axiosClient.patch(`/api/v1/users/${id}`, payload);
  return res.data.data;
}

export async function toggleUserStatusApi(id, isActive) {
  const res = await axiosClient.patch(`/api/v1/users/${id}/status`, { isActive });
  return res.data.data;
}

export async function deleteUserApi(id) {
  const res = await axiosClient.delete(`/api/v1/users/${id}`);
  return res.data.data;
}

export async function getClassesApi(params) {
  const res = await axiosClient.get('/api/v1/classes', { params });
  return res.data;
}

export async function createClassApi(payload) {
  const res = await axiosClient.post('/api/v1/classes', payload);
  return res.data.data;
}

export async function updateClassApi(id, payload) {
  const res = await axiosClient.patch(`/api/v1/classes/${id}`, payload);
  return res.data.data;
}

export async function deleteClassApi(id) {
  const res = await axiosClient.delete(`/api/v1/classes/${id}`);
  return res.data.data;
}

export async function getClassStudentsApi(classId, params) {
  const res = await axiosClient.get(`/api/v1/classes/${classId}/students`, { params });
  return res.data;
}

export async function enrollStudentApi(classId, studentId) {
  const res = await axiosClient.post(`/api/v1/classes/${classId}/students`, { studentId });
  return res.data.data;
}

export async function removeStudentApi(classId, studentId) {
  const res = await axiosClient.delete(`/api/v1/classes/${classId}/students/${studentId}`);
  return res.data.data;
}

export async function getSubjectsApi(params) {
  const res = await axiosClient.get('/api/v1/subjects', { params });
  return res.data;
}

export async function createSubjectApi(payload) {
  const res = await axiosClient.post('/api/v1/subjects', payload);
  return res.data.data;
}

export async function updateSubjectApi(id, payload) {
  const res = await axiosClient.patch(`/api/v1/subjects/${id}`, payload);
  return res.data.data;
}

export async function deleteSubjectApi(id) {
  const res = await axiosClient.delete(`/api/v1/subjects/${id}`);
  return res.data.data;
}

export async function getTeachingAssignmentsApi(params) {
  const res = await axiosClient.get('/api/v1/teaching-assignments', { params });
  return res.data;
}

export async function createTeachingAssignmentApi(payload) {
  const res = await axiosClient.post('/api/v1/teaching-assignments', payload);
  return res.data.data;
}

export async function updateTeachingAssignmentApi(id, payload) {
  const res = await axiosClient.patch(`/api/v1/teaching-assignments/${id}`, payload);
  return res.data.data;
}

export async function deleteTeachingAssignmentApi(id) {
  const res = await axiosClient.delete(`/api/v1/teaching-assignments/${id}`);
  return res.data.data;
}
