import { request } from './apiClient';

export async function getCatalogCourses() {
  const courses = [];
  let cursorId;

  do {
    const page = await request(cursorId == null ? '/catalog' : `/catalog?cursorId=${cursorId}`);
    courses.push(...page.content);
    cursorId = page.hasNext ? page.nextCursor : null;
  } while (cursorId != null);

  return courses;
}

export function getCourseDetails(courseId) {
  return request(`/catalog/${courseId}`);
}
