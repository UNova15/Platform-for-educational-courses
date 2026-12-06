import {
  getLearningCourse,
  getLearningLesson,
  getLearningModule,
  getLearningTest,
  getModuleProgress,
} from '../../api/learningApi';

const isPublished = (item) => !item.status || item.status === 'PUBLISHED';
const byOrder = (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0);

function normalizeTest(test) {
  return {
    ...test,
    questions: [...(test.questions || [])].sort(byOrder).map((q) => ({
      id: q.id,
      text: q.question ?? q.title ?? q.text ?? '',
      multiple: (q.options || []).filter((o) => o.isCorrect).length > 1,
      options: (q.options || []).map((o) => ({
        id: o.id,
        text: o.option ?? o.text ?? '',
      })),
    })),
  };
}

export function buildSteps(lessons, tests) {
  const rank = (item) => (item.kind === 'lesson' ? 0 : 1);
  const items = [
    ...lessons.map((l) => ({ ...l, kind: 'lesson' })),
    ...tests.map((t) => ({ ...t, kind: 'test' })),
  ].sort((a, b) => byOrder(a, b) || rank(a) - rank(b));

  const steps = [];
  items.forEach((item) => {
    if (item.kind === 'lesson') {
      steps.push({ lesson: item, tests: [] });
    } else if (steps.length > 0) {
      steps[steps.length - 1].tests.push(item);
    } else {
      steps.push({ lesson: null, tests: [item] });
    }
  });
  return steps;
}

function mergeProgress(progress, data) {
  (data?.completedLessons || []).forEach((l) => {
    progress.lessons[l.lessonId] = true;
  });
  (data?.completedTests || []).forEach((t) => {
    progress.tests[t.testId] = t.score ?? 0;
  });
}

export async function loadProgress(modules) {
  const progress = { lessons: {}, tests: {} };
  const results = await Promise.allSettled(
    modules.map((m) => getModuleProgress(m.id)),
  );
  results.forEach((r) => {
    if (r.status === 'fulfilled') mergeProgress(progress, r.value);
  });
  return progress;
}

export async function loadOutline(courseId) {
  const course = await getLearningCourse(courseId);
  const rawModules = (course.modules || []).filter(isPublished).sort(byOrder);

  const [progress, loadedModules] = await Promise.all([
    loadProgress(rawModules),
    Promise.all(
      rawModules.map(async (m) => {
        const moduleData = await getLearningModule(m.id).catch(() => ({}));

        const [lessons, tests] = await Promise.all([
          Promise.all(
            (moduleData.lessons || [])
              .filter(isPublished)
              .map((l) => getLearningLesson(l.id).catch(() => null)),
          ),
          Promise.all(
            (moduleData.tests || [])
              .filter(isPublished)
              .map((t) =>
                getLearningTest(t.id)
                  .then(normalizeTest)
                  .catch(() => null),
              ),
          ),
        ]);

        return {
          id: m.id,
          title: moduleData.title ?? m.title,
          steps: buildSteps(lessons.filter(Boolean), tests.filter(Boolean)),
        };
      }),
    ),
  ]);

  return {
    outline: {
      courseId: course.id ?? courseId,
      title: course.title,
      modules: loadedModules.filter((m) => m.steps.length > 0),
    },
    progress,
  };
}

export function hasItem(modules, kind, id) {
  return modules.some((m) =>
    m.steps.some((s) =>
      kind === 'lesson'
        ? s.lesson?.id === id
        : s.tests.some((t) => t.id === id),
    ),
  );
}

export function calcPercent(modules, progress) {
  let total = 0;
  let done = 0;
  modules.forEach((m) =>
    m.steps.forEach((s) => {
      if (s.lesson) {
        total += 1;
        if (progress.lessons[s.lesson.id]) done += 1;
      }
      s.tests.forEach((t) => {
        total += 1;
        if (t.id in progress.tests) done += 1;
      });
    }),
  );
  return total ? Math.round((done / total) * 100) : 0;
}

export const stepPath = (step) =>
  step.lesson ? `/lesson/${step.lesson.id}` : `/test/${step.tests[0].id}`;