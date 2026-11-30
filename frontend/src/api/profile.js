import { useEffect, useState } from 'react';
import { request } from './apiClient';

export function usePageData(key, load) {
  const [result, setResult] = useState(null);

  useEffect(() => {
    const controller = new AbortController();
    load(controller.signal).then(
      (data) => {
        if (!controller.signal.aborted) setResult({ key, load, data });
      },
      (error) => {
        if (!controller.signal.aborted) setResult({ key, load, error });
      }
    );
    return () => controller.abort();
  }, [key, load]);

  return result?.key === key && result.load === load ? result : { loading: true };
}

function getSavedAccount(userId) {
  try {
    return JSON.parse(localStorage.getItem(`kira.profile.${userId}`) ?? '{}') ?? {};
  } catch {
    return {};
  }
}

export function getAccount() {
  try {
    const payload = localStorage.getItem('accessToken').split('.')[1];
    const bytes = Uint8Array.from(atob(payload.replace(/-/g, '+').replace(/_/g, '/')), (letter) =>
      letter.charCodeAt(0)
    );
    const account = JSON.parse(new TextDecoder().decode(bytes));
    const saved = getSavedAccount(account.sub);
    return { ...account, email: saved.email, registeredAt: saved.registeredAt };
  } catch {
    return null;
  }
}

export function saveAccountSession(token, email, registeredAt) {
  localStorage.setItem('accessToken', token);
  const account = getAccount();
  if (!account?.sub) return;
  try {
    localStorage.setItem(
      `kira.profile.${account.sub}`,
      JSON.stringify({
        email,
        registeredAt: registeredAt ?? account.registeredAt,
      })
    );
  } catch {
    return;
  }
}

export function send(path, method, body) {
  return request(path, { method, body: body === undefined ? undefined : JSON.stringify(body) });
}

export function inOrder(items) {
  return [...(items ?? [])].sort((first, second) => first.orderIndex - second.orderIndex);
}

export async function getCourse(api, id, signal) {
  const course = await request(`/${api}/courses/${id}`, { signal });
  const modules = await Promise.all(
    inOrder(course.modules).map(async (summary) => {
      const module = await request(`/${api}/modules/${summary.id}`, { signal });
      const progress =
        api === 'learning' ? await request(`/me/modules/${summary.id}/progress`, { signal }) : {};
      const lessons = (module.lessons ?? []).map((lesson) => ({
        ...lesson,
        kind: 'lesson',
        completed: progress.completedLessons?.some(({ lessonId }) => lessonId === lesson.id),
      }));
      const tests = (module.tests ?? []).map((test) => {
        const result = progress.completedTests?.find(
          ({ testId, completedAt }) => testId === test.id && completedAt
        );
        return { ...test, kind: 'test', completed: Boolean(result), score: result?.score };
      });
      return { ...module, items: inOrder([...lessons, ...tests]) };
    })
  );
  return { ...course, modules };
}

export async function fetchProfileData(signal) {
  const [learning, owned] = await Promise.all([
    request('/learning/courses', { signal }),
    request('/owned/courses', { signal }),
  ]);
  const courses = await Promise.all(
    learning.map(async (summary) => {
      try {
        const course = await getCourse('learning', summary.id, signal);
        const items = course.modules.flatMap((module) => module.items);
        const lessons = items.filter(({ kind }) => kind === 'lesson');
        return {
          ...summary,
          completedLessons: lessons.filter(({ completed }) => completed).length,
          totalLessons: lessons.length,
          progress: items.length
            ? Math.round((100 * items.filter(({ completed }) => completed).length) / items.length)
            : 0,
        };
      } catch (error) {
        if (signal.aborted) throw error;
        return summary;
      }
    })
  );
  return { courses, owned };
}

export function playerPath(courseId, item) {
  return `/lesson/${courseId}/${item.kind}/${item.id}`;
}
