import { request } from './apiClient';

export function createCourse({ title, description, tag }) {
  return request('/courses', {
    method: 'POST',
    body: JSON.stringify({ title, description, tag }),
  });
}

export function updateCourse(courseId, { title, description, tag }) {
  return request(`/courses/${courseId}`, {
    method: 'PUT',
    body: JSON.stringify({ title, description, tag }),
  });
}

export function getCourseById(courseId) {
  return request(`/owned/courses/${courseId}`);
}

export function deleteCourse(courseId) {
  return request(`/courses/${courseId}`, {
    method: 'DELETE',
  });
}

export function publishCourse(courseId) {
  return request(`/courses/${courseId}/status/publication`, {
    method: 'POST',
  });
}

export function archiveCourse(courseId) {
  return request(`/courses/${courseId}/status/archivation`, {
    method: 'POST',
  });
}

export function createModule(courseId, { title, description, orderIndex = 0 }) {
  return request(`/courses/${courseId}/modules`, {
    method: 'POST',
    body: JSON.stringify({ title, description, orderIndex }),
  });
}

export function updateModule(moduleId, { title, description, orderIndex = 0 }) {
  return request(`/modules/${moduleId}`, {
    method: 'PUT',
    body: JSON.stringify({ title, description, orderIndex }),
  });
}

export function deleteModule(moduleId) {
  return request(`/modules/${moduleId}`, {
    method: 'DELETE',
  });
}

export function publishModule(moduleId) {
  return request(`/modules/${moduleId}/publication`, {
    method: 'POST',
  });
}

export function createLesson(
  moduleId,
  { title, content, type = 'TEXT', orderIndex = 0, mandatory = true }
) {
  return request(`/modules/${moduleId}/lessons`, {
    method: 'POST',
    body: JSON.stringify({ title, content, type, orderIndex, mandatory }),
  });
}

export function updateLesson(lessonId, lessonData) {
  return request(`/lessons/${lessonId}`, {
    method: 'PUT',
    body: JSON.stringify(lessonData),
  });
}

export function deleteLesson(lessonId) {
  return request(`/lessons/${lessonId}`, {
    method: 'DELETE',
  });
}

export function publishLesson(lessonId) {
  return request(`/lessons/${lessonId}/publication`, {
    method: 'POST',
  });
}

export function createTest(moduleId, testData) {
  return request(`/modules/${moduleId}/tests`, {
    method: 'POST',
    body: JSON.stringify(testData),
  });
}

export function updateTest(testId, testData) {
  return request(`/tests/${testId}`, {
    method: 'PUT',
    body: JSON.stringify(testData),
  });
}

export function deleteTest(testId) {
  return request(`/tests/${testId}`, {
    method: 'DELETE',
  });
}

export function publishTest(testId) {
  return request(`/tests/${testId}/publication`, {
    method: 'POST',
  });
}
