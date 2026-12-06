import { request } from './apiClient';

export const getLearningCourse = (id) => request(`/learning/courses/${id}`);
export const getLearningModule = (id) => request(`/learning/modules/${id}`);
export const getLearningLesson = (id) => request(`/learning/lessons/${id}`);
export const getLearningTest = (id) => request(`/learning/tests/${id}`);

export const getModuleProgress = (moduleId) =>
  request(`/me/modules/${moduleId}/progress`);

export const markLessonCompleted = (lessonId) =>
  request(`/lessons/${lessonId}/progress`, { method: 'POST' });

export const startTestAttempt = (testId) =>
  request(`/tests/${testId}/attempts`, { method: 'POST' });

export const submitTestAttempt = (testId, answers) =>
  request(`/tests/${testId}/attempts/submit`, {
    method: 'POST',
    body: JSON.stringify(answers),
  });