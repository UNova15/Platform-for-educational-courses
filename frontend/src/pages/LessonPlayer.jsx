import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import Container from '../components/layout/Container/Container';
import {
  getViewCourse,
  getViewModule,
  getViewLesson,
  completeLesson,
} from '../api/courseViewApi';
import styles from '../styles/LessonPlayer.module.scss';

const byOrder = (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0);

const LessonPlayer = () => {
  const { lessonId } = useParams();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode');
  const courseId = searchParams.get('course');
  const isOwner = mode === 'owner';
  const navigate = useNavigate();

  const [lessonState, setLessonState] = useState({ id: null, lesson: null, error: null });
  const [course, setCourse] = useState(null);
  const [doneIds, setDoneIds] = useState([]);
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState(null);

  useEffect(() => {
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
        if (isCancelled) return;

        setCourse({
          title: courseData?.title,
          modules: modules.map((m, i) => ({
            id: m.id,
            title: m.title,
            lessons:
              details[i].status === 'fulfilled'
                ? [...(details[i].value?.lessons || [])].sort(byOrder).filter(isVisible)
                : [],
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

  const isDone = (item) => Boolean(item?.completed) || doneIds.includes(String(item?.id));

  const flatLessons = course
    ? course.modules.flatMap((m, mIndex) =>
        m.lessons.map((l) => ({ ...l, moduleId: m.id, moduleIndex: mIndex }))
      )
    : [];
  const currentIndex = flatLessons.findIndex((l) => String(l.id) === String(lessonId));
  const prevLesson = currentIndex > 0 ? flatLessons[currentIndex - 1] : null;
  const nextLesson =
    currentIndex >= 0 && currentIndex < flatLessons.length - 1
      ? flatLessons[currentIndex + 1]
      : null;
  const currentEntry = currentIndex >= 0 ? flatLessons[currentIndex] : null;

  const doneCount = flatLessons.filter(isDone).length;
  const percent = flatLessons.length ? Math.round((doneCount / flatLessons.length) * 100) : 0;

  const buildQuery = () => {
    const params = new URLSearchParams();
    if (mode) params.set('mode', mode);
    if (courseId) params.set('course', courseId);
    const query = params.toString();
    return query ? `?${query}` : '';
  };

  const openLesson = (id) => navigate(`/lesson/${id}${buildQuery()}`);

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

  const currentDone = isDone(lesson) || doneIds.includes(String(lessonId));

  let completeLabel = 'Отметить пройденным';
  if (currentDone) completeLabel = 'Урок пройден ✓';
  else if (isSaving) completeLabel = 'Сохранение...';

  const currentModuleTitle = currentEntry
    ? `Модуль ${currentEntry.moduleIndex + 1}. ${course.modules[currentEntry.moduleIndex].title}`
    : '';

  return (
    <Container>
      <div className={styles.layout}>
        {course && (
          <aside className={styles.sidebar}>
            <h3 className={styles.sidebarTitle}>Курс: {course.title}</h3>
            {!isOwner && (
              <>
                <p className={styles.sidebarText}>
                  Ваш прогресс: {percent}% ({doneCount} из {flatLessons.length})
                </p>
                <div className={styles.progressBg}>
                  <div className={styles.progressFill} style={{ width: `${percent}%` }} />
                </div>
              </>
            )}

            {course.modules.map((m, mIndex) => (
              <div key={m.id} className={styles.sidebarModule}>
                <p className={styles.moduleTitle}>
                  Модуль {mIndex + 1}. {m.title}
                </p>
                {m.lessons.map((l, lIndex) => (
                  <button
                    key={l.id}
                    type="button"
                    className={
                      String(l.id) === String(lessonId)
                        ? `${styles.sidebarLesson} ${styles.sidebarLessonActive}`
                        : styles.sidebarLesson
                    }
                    onClick={() => openLesson(l.id)}
                  >
                    <span className={isDone(l) ? `${styles.dot} ${styles.dotDone}` : styles.dot} />
                    Урок {lIndex + 1}. {l.title}
                  </button>
                ))}
              </div>
            ))}
          </aside>
        )}

        <main className={styles.main}>
          <div className={styles.top}>
            <span className={styles.breadcrumb}>{currentModuleTitle}</span>
            <button type="button" className={styles.backButton} onClick={goBack}>
              Назад
            </button>
          </div>

          {isLoading && <p className={styles.message}>Загрузка...</p>}
          {!isLoading && error && <p className={styles.error}>{error}</p>}

          {!isLoading && lesson && (
            <>
              <h1 className={styles.title}>{lesson.title}</h1>

              <div className={styles.theory}>
                {lesson.content || 'В уроке пока нет содержимого.'}
              </div>

              {saveError && <p className={styles.error}>{saveError}</p>}

              <div className={styles.nav}>
                <button
                  type="button"
                  className={styles.outlineButton}
                  disabled={!prevLesson}
                  onClick={() => prevLesson && openLesson(prevLesson.id)}
                >
                  Предыдущий урок
                </button>

                <div className={styles.actions}>
                  {!isOwner && (
                    <button
                      type="button"
                      className={styles.outlineButton}
                      disabled={isSaving || currentDone}
                      onClick={handleComplete}
                    >
                      {completeLabel}
                    </button>
                  )}
                  <button
                    type="button"
                    className={styles.primaryButton}
                    disabled={!nextLesson}
                    onClick={() => nextLesson && openLesson(nextLesson.id)}
                  >
                    Следующий урок
                  </button>
                </div>
              </div>

              {course && !isOwner && (
                <div className={styles.banner}>
                  <div>
                    <h4 className={styles.bannerTitle}>Ещё один шаг в обучении</h4>
                    <p className={styles.bannerText}>
                      К материалам этого урока можно вернуться в любой момент.
                    </p>
                  </div>
                  <div className={styles.bannerProgress}>
                    <span>Прогресс курса: {percent}%</span>
                    <div className={styles.progressBg}>
                      <div className={styles.progressFill} style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </main>
      </div>
    </Container>
  );
};

export default LessonPlayer;