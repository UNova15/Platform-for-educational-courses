import { request } from './apiClient';

const getPrefix = (mode) => (mode === 'owner' ? '/owned' : '/learning');

export const getViewCourse = (courseId, mode) => request(`${getPrefix(mode)}/courses/${courseId}`);

export const getViewModule = (moduleId, mode) => request(`${getPrefix(mode)}/modules/${moduleId}`);