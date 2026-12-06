import { request } from './apiClient';

const getPrefix = (mode) => (mode === 'owner' ? '/owned' : '/learning');

export const getViewCourse = (courseId, mode) => request(`${getPrefix(mode)}/courses/${courseId}`);

export const getViewModule = (moduleId, mode) => request(`${getPrefix(mode)}/modules/${moduleId}`);

export const getViewLesson = (lessonId, mode) => request(`${getPrefix(mode)}/lessons/${lessonId}`);

export const getViewTest = (testId, mode) => request(`${getPrefix(mode)}/tests/${testId}`);

export const completeLesson = (lessonId) =>
  request(`/lessons/${lessonId}/progress`, { method: 'POST' });
