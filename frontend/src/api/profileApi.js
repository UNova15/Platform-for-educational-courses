import { request } from './apiClient';

export const getOwnedCourses = () => request('/owned/courses');

export const getLearningCourses = () => request('/learning/courses');

export const publishCourse = (courseId) =>
  request(`/courses/${courseId}/status/publication`, {
    method: 'POST',
  });

export const archiveCourse = (courseId) =>
  request(`/courses/${courseId}/status/archivation`, {
    method: 'POST',
  });
