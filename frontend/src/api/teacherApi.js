import { axiosClient } from './axiosClient';

function triggerBlobDownload(blobData, fallbackName) {
  const url = window.URL.createObjectURL(new Blob([blobData]));
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', fallbackName || 'tai-lieu');
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.URL.revokeObjectURL(url);
}

export async function getTeacherDashboardApi() {
  const res = await axiosClient.get('/api/v1/courses/dashboard/teacher');
  return res.data.data;
}

export async function getMyTeachingAssignmentsApi(params) {
  const res = await axiosClient.get('/api/v1/teaching-assignments/my', { params });
  return res.data;
}

export async function getCoursesApi(params) {
  const res = await axiosClient.get('/api/v1/courses', { params });
  return res.data;
}

export async function getCourseDetailApi(courseId) {
  const res = await axiosClient.get(`/api/v1/courses/${courseId}`);
  return res.data.data;
}

export async function createCourseApi(payload) {
  const res = await axiosClient.post('/api/v1/courses', payload);
  return res.data.data;
}

export async function updateCourseApi(courseId, payload) {
  const res = await axiosClient.patch(`/api/v1/courses/${courseId}`, payload);
  return res.data.data;
}

export async function deleteCourseApi(courseId) {
  const res = await axiosClient.delete(`/api/v1/courses/${courseId}`);
  return res.data.data;
}

export async function getCourseLessonsApi(courseId, params) {
  const res = await axiosClient.get(`/api/v1/courses/${courseId}/lessons`, { params });
  return res.data;
}

export async function createLessonApi(courseId, payload) {
  const res = await axiosClient.post(`/api/v1/courses/${courseId}/lessons`, payload);
  return res.data.data;
}

export async function updateLessonApi(lessonId, payload) {
  const res = await axiosClient.patch(`/api/v1/lessons/${lessonId}`, payload);
  return res.data.data;
}

export async function deleteLessonApi(lessonId) {
  const res = await axiosClient.delete(`/api/v1/lessons/${lessonId}`);
  return res.data.data;
}

export async function getCourseMaterialsApi(courseId, params) {
  const res = await axiosClient.get(`/api/v1/courses/${courseId}/materials`, { params });
  return res.data;
}

export async function uploadMaterialApi(courseId, formData) {
  const res = await axiosClient.post(`/api/v1/courses/${courseId}/materials`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}

export async function downloadMaterialApi(materialId, fileName) {
  const res = await axiosClient.get(`/api/v1/materials/${materialId}/download`, {
    responseType: 'blob',
  });
  triggerBlobDownload(res.data, fileName);
}

export async function deleteMaterialApi(materialId) {
  const res = await axiosClient.delete(`/api/v1/materials/${materialId}`);
  return res.data.data;
}

export async function getCourseAssignmentsApi(courseId, params) {
  const res = await axiosClient.get(`/api/v1/courses/${courseId}/assignments`, { params });
  return res.data;
}

export async function createAssignmentApi(courseId, payload) {
  const res = await axiosClient.post(`/api/v1/courses/${courseId}/assignments`, payload);
  return res.data.data;
}

export async function updateAssignmentApi(assignmentId, payload) {
  const res = await axiosClient.patch(`/api/v1/assignments/${assignmentId}`, payload);
  return res.data.data;
}

export async function deleteAssignmentApi(assignmentId) {
  const res = await axiosClient.delete(`/api/v1/assignments/${assignmentId}`);
  return res.data.data;
}

export async function getAssignmentSubmissionsApi(assignmentId, params) {
  const res = await axiosClient.get(`/api/v1/assignments/${assignmentId}/submissions`, { params });
  return res.data;
}

export async function gradeSubmissionApi(submissionId, payload) {
  const res = await axiosClient.patch(`/api/v1/submissions/${submissionId}/grade`, payload);
  return res.data.data;
}

export async function downloadSubmissionApi(submissionId, fileName) {
  const res = await axiosClient.get(`/api/v1/submissions/${submissionId}/download`, {
    responseType: 'blob',
  });
  triggerBlobDownload(res.data, fileName);
}

export async function getCourseQuizzesApi(courseId, params) {
  const res = await axiosClient.get(`/api/v1/courses/${courseId}/quizzes`, { params });
  return res.data;
}

export async function getQuizDetailApi(quizId) {
  const res = await axiosClient.get(`/api/v1/quizzes/${quizId}`);
  return res.data.data;
}

export async function createQuizApi(courseId, payload) {
  const res = await axiosClient.post(`/api/v1/courses/${courseId}/quizzes`, payload);
  return res.data.data;
}

export async function updateQuizApi(quizId, payload) {
  const res = await axiosClient.patch(`/api/v1/quizzes/${quizId}`, payload);
  return res.data.data;
}

export async function deleteQuizApi(quizId) {
  const res = await axiosClient.delete(`/api/v1/quizzes/${quizId}`);
  return res.data.data;
}

export async function createQuizFromTxtApi(courseId, formData) {
  const res = await axiosClient.post(`/api/v1/courses/${courseId}/quizzes/import`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return res.data.data;
}

export async function importQuizQuestionsTxtApi(quizId, payload) {
  const isFormData = payload instanceof FormData;
  const res = await axiosClient.post(`/api/v1/quizzes/${quizId}/questions/import`, payload, {
    headers: isFormData ? { 'Content-Type': 'multipart/form-data' } : undefined,
  });
  return res.data.data;
}

export async function addQuestionApi(quizId, payload) {
  const res = await axiosClient.post(`/api/v1/quizzes/${quizId}/questions`, payload);
  return res.data.data;
}

export async function deleteQuestionApi(questionId) {
  const res = await axiosClient.delete(`/api/v1/questions/${questionId}`);
  return res.data.data;
}

export async function getQuizAttemptsApi(quizId, params) {
  const res = await axiosClient.get(`/api/v1/quizzes/${quizId}/attempts`, { params });
  return res.data;
}

export async function getCourseStudentsProgressApi(courseId, params) {
  const res = await axiosClient.get(`/api/v1/progress/courses/${courseId}/students`, { params });
  return res.data;
}
