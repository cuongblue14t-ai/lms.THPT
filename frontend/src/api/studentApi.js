import { axiosClient } from './axiosClient';

export async function getStudentDashboardApi() {
  const res = await axiosClient.get('/api/v1/progress/student/dashboard');
  return res.data.data;
}

export async function getStudentCoursesProgressApi(params) {
  const res = await axiosClient.get('/api/v1/progress/student/courses', { params });
  return res.data;
}

export async function getMySubmissionApi(assignmentId) {
  const res = await axiosClient.get(`/api/v1/assignments/${assignmentId}/my-submission`);
  return res.data.data;
}

export async function submitAssignmentApi(assignmentId, formData) {
  const res = await axiosClient.post(`/api/v1/assignments/${assignmentId}/submissions`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}

export async function startQuizAttemptApi(quizId) {
  const res = await axiosClient.post(`/api/v1/quizzes/${quizId}/attempts`);
  return res.data.data;
}

export async function submitQuizAttemptApi(attemptId, answers) {
  const res = await axiosClient.post(`/api/v1/quiz-attempts/${attemptId}/submit`, { answers });
  return res.data.data;
}
