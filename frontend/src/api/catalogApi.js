import { request } from './apiClient';
export const getCatalogCourses = () => request('/catalog');
export const getCatalogCourseById = (courseId) => request(`/catalog/${courseId}`);
