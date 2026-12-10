import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getViewCourse, getViewModule, getViewLesson, completeLesson } from '../api/courseViewApi';
import { getModuleProgress } from '../api/learningApi';
import LessonTest from '../components/LessonTest/LessonTest';
import styles from '../styles/LessonPlayer.module.scss';

const byOrder = (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0);

const buildItems = (detail, isVisible) => {
  const lessons = [...(detail?.lessons || [])]
    .sort(byOrder)
    .filter(isVisible)
    .map((lesson, i) => ({ ...lesson, kind: 'lesson', number: i + 1 }));

  const tests = [...(detail?.tests || [])]
    .sort(byOrder)
    .filter(isVisible)
    .map((test, i) => ({ ...test, kind: 'test', number: i + 1 }));

  return [...lessons, ...tests];
};

const LessonPlayer = () => {
  const { lessonId, testId } = useParams();
  const isTestPage = Boolean(testId);
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode');
  const courseId = searchParams.get('course');
  const isOwner = mode === 'owner';
  const navigate = useNavigate();

  const [lessonState, setLessonState] = useState({ id: null, lesson: null, error: null });
  const [course, setCourse] = useState(null);
  const [doneIds, setDoneIds] = useState([]);
  const [doneTestIds, setDoneTestIds] = useState([]);
  const [serverDone, setServerDone] = useState({ lessons: [], tests: [] });
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
    if (!lessonId) return undefined;
    let isCancelled = false;

    getViewLesson(lessonId, mode)
      .then((data) => {
        if (!isCancelled) setLessonState({ id: lessonId, lesson: data, error: null });
      })
      .catch((err) => {
        if (!isCancelled) {
          setLessonState({
            id: lessonId,
            lesson: null,
            error: err?.message || 'Не удалось загрузить урок',
          });
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [lessonId, mode]);

  useEffect(() => {
    if (!courseId) return undefined;
    let isCancelled = false;

    const isVisible = (item) => isOwner || item.status !== 'DRAFT';

    getViewCourse(courseId, mode)
      .then(async (courseData) => {
        const modules = [...(courseData?.modules || [])].sort(byOrder).filter(isVisible);
        const details = await Promise.allSettled(modules.map((m) => getViewModule(m.id, mode)));
        const progressResults = isOwner
          ? []
          : await Promise.allSettled(modules.map((m) => getModuleProgress(m.id)));
        if (isCancelled) return;

        const lessonsDone = [];
        const testsDone = [];
        progressResults.forEach((r) => {
          if (r.status !== 'fulfilled') return;
          (r.value?.completedLessons || []).forEach((l) => {
            lessonsDone.push(String(l.lessonId ?? l.id));
          });
          (r.value?.completedTests || []).forEach((t) => {
            testsDone.push(String(t.testId ?? t.id));
          });
        });
        setServerDone({ lessons: lessonsDone, tests: testsDone });

        setCourse({
          title: courseData?.title,
          modules: modules.map((m, i) => ({
            id: m.id,
            title: m.title,
            items: details[i].status === 'fulfilled' ? buildItems(details[i].value, isVisible) : [],
          })),
        });
      })
      .catch(() => {});

    return () => {
      isCancelled = true;
    };
  }, [courseId, mode, isOwner]);

  const isLoading = lessonState.id !== lessonId;
  const { lesson, error } = lessonState;

  const isDone = (item) => {
    if (item?.completed || item?.passed) return true;
    const id = String(item?.id);
    if (item?.kind === 'test') {
      return serverDone.tests.includes(id) || doneTestIds.includes(id);
    }
    return serverDone.lessons.includes(id) || doneIds.includes(id);
  };

  const flatItems = course
    ? course.modules.flatMap((m, mIndex) =>
        m.items.map((item) => ({ ...item, moduleIndex: mIndex }))
      )
    : [];
  const currentKind = isTestPage ? 'test' : 'lesson';
  const currentId = isTestPage ? testId : lessonId;
  const currentIndex = flatItems.findIndex(
    (item) => item.kind === currentKind && String(item.id) === String(currentId)
  );
  const prevItem = currentIndex > 0 ? flatItems[currentIndex - 1] : null;
  const nextItem =
    currentIndex >= 0 && currentIndex < flatItems.length - 1 ? flatItems[currentIndex + 1] : null;
  const currentEntry = currentIndex >= 0 ? flatItems[currentIndex] : null;

  const lessonItems = flatItems.filter((item) => item.kind === 'lesson');
  const doneCount = lessonItems.filter(isDone).length;
  const percent = lessonItems.length ? Math.round((doneCount / lessonItems.length) * 100) : 0;

  const buildQuery = () => {
    const params = new URLSearchParams();
    if (mode) params.set('mode', mode);
    if (courseId) params.set('course', courseId);
    const query = params.toString();
    return query ? `?${query}` : '';
  };

  const openItem = (item) => {
    const path = item.kind === 'test' ? `/test/${item.id}` : `/lesson/${item.id}`;
    navigate(`${path}${buildQuery()}`);
  };

  const goBack = () => {
    if (courseId) {
      navigate(`/course/view/${courseId}${mode ? `?mode=${mode}` : ''}`);
    } else {
      navigate(-1);
    }
  };

  const handleComplete = async () => {
    try {
      setIsSaving(true);
      setSaveError(null);
      await completeLesson(lessonId);
      setDoneIds((prev) => [...prev, String(lessonId)]);
    } catch (err) {
      setSaveError(err?.message || 'Не удалось сохранить прогресс');
    } finally {
      setIsSaving(false);
    }
  };

  const currentDone =
    Boolean(lesson?.completed) ||
    doneIds.includes(String(lessonId)) ||
    serverDone.lessons.includes(String(lessonId));

  let completeLabel = 'Завершить урок';
  if (currentDone) completeLabel = 'Урок пройден ✓';
  else if (isSaving) completeLabel = 'Сохранение...';

  const currentModuleTitle = currentEntry
    ? `Модуль ${currentEntry.moduleIndex + 1}. ${course.modules[currentEntry.moduleIndex].title}`
    : '';

  let pageTitle = lesson?.title;
  if (isTestPage) {
    pageTitle = currentEntry ? `Тест ${currentEntry.number}. ${currentEntry.title}` : 'Тест';
  } else if (lesson && currentEntry) {
    pageTitle = `Урок ${currentEntry.number}. ${lesson.title}`;
  }

  const prevLabel = prevItem?.kind === 'test' ? 'Предыдущий тест' : 'Предыдущий урок';
  const nextLabel = nextItem?.kind === 'test' ? 'Перейти к тесту' : 'Следующий урок';
  const backToLabel = prevItem?.kind === 'test' ? 'Предыдущий тест' : 'Вернуться к уроку';

  return (
    <div className={styles.layout}>
      {course && (
        <aside className={styles.sidebar}>
          <h3 className={styles.sidebarTitle}>Курс: {course.title}</h3>
          {!isOwner && (
            <>
              <p className={styles.sidebarText}>Ваш прогресс: {percent}%</p>
              <div className={styles.progressBg}>
                <div className={styles.progressFill} style={{ width: `${percent}%` }} />
              </div>
            </>
          )}

          <div className={styles.sidebarBody}>
            {course.modules.map((m, mIndex) => (
              <div key={m.id} className={styles.sidebarModule}>
                <p className={styles.moduleTitle}>
                  Модуль {mIndex + 1}. {m.title}
                </p>
                {m.items.map((item) => {
                  const done = isDone(item);
                  const isActive = item.kind === 'lesson' && String(item.id) === String(lessonId);
                  const label = item.kind === 'test' ? 'Тест' : 'Урок';
                  return (
                    <button
                      key={`${item.kind}-${item.id}`}
                      type="button"
                      className={
                        isActive
                          ? `${styles.sidebarLesson} ${styles.sidebarLessonActive}`
                          : styles.sidebarLesson
                      }
                      onClick={() => openItem(item)}
                    >
                      <span className={styles.lessonText}>
                        <span className={styles.lessonName}>
                          {label} {item.number}. {item.title}
                        </span>
                        {done && !isOwner && <span className={styles.lessonDone}>Пройден</span>}
                      </span>
                      {done && !isOwner && (
                        <svg
                          className={styles.check}
                          width="16"
                          height="16"
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        >
                          <polyline points="5 12 10 17 19 7" />
                        </svg>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </aside>
      )}

      <main className={styles.main}>
        <div className={styles.top}>
          <span className={styles.breadcrumb}>{currentModuleTitle}</span>
          <button type="button" className={styles.backButton} onClick={goBack}>
            Назад
          </button>
        </div>

        {isTestPage && (
          <>
            <h1 className={styles.title}>{pageTitle}</h1>
            <LessonTest
              key={testId}
              testId={testId}
              title={currentEntry?.title}
              backLabel={backToLabel}
              onBack={prevItem ? () => openItem(prevItem) : null}
              nextLabel={nextLabel}
              onNext={nextItem ? () => openItem(nextItem) : null}
              onFinished={() => setDoneTestIds((prev) => [...prev, String(testId)])}
            />
          </>
        )}

        {!isTestPage && isLoading && <p className={styles.message}>Загрузка...</p>}
        {!isTestPage && !isLoading && error && <p className={styles.error}>{error}</p>}

        {!isTestPage && !isLoading && lesson && (
          <>
            <h1 className={styles.title}>{pageTitle}</h1>

            <div className={styles.theory}>{lesson.content || 'В уроке пока нет содержимого.'}</div>

            {saveError && <p className={styles.error}>{saveError}</p>}

            <div className={styles.nav}>
              <button
                type="button"
                className={styles.navButton}
                disabled={!prevItem}
                onClick={() => prevItem && openItem(prevItem)}
              >
                {prevLabel}
              </button>

              <div className={styles.actions}>
                {!isOwner && (
                  <button
                    type="button"
                    className={styles.completeButton}
                    disabled={isSaving || currentDone}
                    onClick={handleComplete}
                  >
                    {completeLabel}
                  </button>
                )}
                <button
                  type="button"
                  className={styles.navButton}
                  disabled={!nextItem}
                  onClick={() => nextItem && openItem(nextItem)}
                >
                  {nextLabel}
                </button>
              </div>
            </div>
          </>
        )}
      </main>
    </div>
  );
};

export default LessonPlayer;
