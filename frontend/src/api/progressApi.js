import { getLearningCourse, getLearningModule, getModuleProgress } from './learningApi';

const isVisible = (item) => item.status !== 'DRAFT';

export async function loadCourseStats(courseId) {
  const course = await getLearningCourse(courseId);
  const modules = (course.modules || []).filter(isVisible);

  const results = await Promise.allSettled(
    modules.map(async (m) => {
      const [detail, progress] = await Promise.all([
        getLearningModule(m.id),
        getModuleProgress(m.id),
      ]);
      const lessonIds = (detail.lessons || []).filter(isVisible).map((l) => String(l.id));
      const doneIds = (progress?.completedLessons || []).map((l) => String(l.lessonId ?? l.id));
      return {
        total: lessonIds.length,
        done: lessonIds.filter((id) => doneIds.includes(id)).length,
      };
    })
  );

  let total = 0;
  let done = 0;
  results.forEach((r) => {
    if (r.status !== 'fulfilled') return;
    total += r.value.total;
    done += r.value.done;
  });

  return { total, done, percent: total ? Math.round((done / total) * 100) : 0 };
}
