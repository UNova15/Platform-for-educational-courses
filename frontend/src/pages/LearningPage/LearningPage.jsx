import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  getLearningLesson,
  getLearningTest,
  markLessonCompleted,
} from '../../api/learningApi';
import {
  calcPercent,
  hasItem,
  loadOutline,
  stepPath,
} from './outline';
import TestRunner from './TestRunner';
import styles from './LearningPage.module.scss';

const cn = (...classes) => classes.filter(Boolean).join(' ');

function CheckIcon({ size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none">
      <path
        d="M5 12.5l4.5 4.5L19 7.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ProgressBar({ value }) {
  return (
    <div className={styles.bar}>
      <div className={styles.barFill} style={{ width: `${value}%` }} />
    </div>
  );
}

export default function LearningPage({ kind }) {
  const params = useParams();
  const navigate = useNavigate();
  const itemId = Number(kind === 'lesson' ? params.lessonId : params.testId);
  const pageKey = `${kind}-${itemId}`;

  const [data, setData] = useState(null); 
  const [loadError, setLoadError] = useState('');
  const [actionError, setActionError] = useState('');
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null); 
  const [retakeId, setRetakeId] = useState(null);

  const flat = useMemo(
    () =>
      data
        ? data.outline.modules.flatMap((module, moduleIndex) =>
            module.steps.map((step, stepIndex) => ({
              step,
              module,
              moduleIndex,
              stepIndex,
            })),
          )
        : [],
    [data],
  );

  const position = flat.findIndex(({ step }) =>
    kind === 'lesson'
      ? step.lesson?.id === itemId
      : step.tests.some((t) => t.id === itemId),
  );
  const current = position >= 0 ? flat[position] : null;

  useEffect(() => {
    if (current || loadError) return undefined;

    let cancelled = false;
    const fetchItem = kind === 'lesson' ? getLearningLesson : getLearningTest;

    fetchItem(itemId)
      .then((item) => loadOutline(item.courseId))
      .then((loaded) => {
        if (cancelled) return;
        if (!hasItem(loaded.outline.modules, kind, itemId)) {
          setLoadError('Этот материал недоступен.');
        }
        setData(loaded);
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          err?.status === 403
            ? 'У вас нет доступа к курсу. Запишитесь на него на главной странице.'
            : err?.backendMessage || 'Не удалось загрузить материал.',
        );
      });

    return () => {
      cancelled = true;
    };
  }, [current, loadError, kind, itemId]);

  if (loadError) {
    return (
      <div className={styles.page}>
        <div className={styles.stateBox}>
          <p>{loadError}</p>
          <button
            type="button"
            className={styles.outlineBtn}
            onClick={() => navigate('/profile')}
          >
            В профиль
          </button>
        </div>
      </div>
    );
  }

  if (!current) {
    return (
      <div className={styles.page}>
        <p className={styles.muted}>Загрузка...</p>
      </div>
    );
  }

  const { outline, progress } = data;
  const { step, module, moduleIndex, stepIndex } = current;
  const prev = flat[position - 1];
  const next = flat[position + 1];
  const percent = calcPercent(outline.modules, progress);
  const coursePath = `/course/view/${outline.courseId}`;

  const lessonNumberOf = (mod, upToIndex) =>
    mod.steps.slice(0, upToIndex + 1).filter((s) => s.lesson).length;

  const title = step.lesson
    ? `Урок ${lessonNumberOf(module, stepIndex)}. ${step.lesson.title}`
    : step.tests[0].title;

  const activeResult = result && result.key === pageKey ? result : null;
  const resultTest = activeResult
    ? step.tests.find((t) => t.id === activeResult.testId)
    : null;

  const goNext = async () => {
    setBusy(true);
    setActionError('');
    try {
      const { lesson } = step;
      if (lesson && !progress.lessons[lesson.id]) {
        await markLessonCompleted(lesson.id);
        setData((p) => ({
          ...p,
          progress: {
            ...p.progress,
            lessons: { ...p.progress.lessons, [lesson.id]: true },
          },
        }));
      }
      navigate(next ? stepPath(next.step) : coursePath);
    } catch (err) {
      setActionError(err.backendMessage || 'Не удалось сохранить прогресс.');
    } finally {
      setBusy(false);
    }
  };

  const handleTestFinished = (test, score) => {
    setData((p) => ({
      ...p,
      progress: {
        ...p.progress,
        tests: { ...p.progress.tests, [test.id]: score },
      },
    }));
    setRetakeId(null);
    setResult({ key: pageKey, testId: test.id, score });
  };

  const renderSidebar = () => (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarHead}>
        <h2 className={styles.courseTitle}>Курс: {outline.title}</h2>
        <p className={styles.progressText}>Ваш прогресс: {percent}%</p>
        <ProgressBar value={percent} />
      </div>

      <div className={styles.sidebarBody}>
        {outline.modules.map((m, mi) => {
          if (mi !== moduleIndex) {
            return (
              <Link
                key={m.id}
                to={stepPath(m.steps[0])}
                className={styles.moduleCollapsed}
              >
                Модуль {mi + 1}. {m.title}
              </Link>
            );
          }

          return (
            <div key={m.id}>
              <h3 className={styles.moduleTitle}>
                Модуль {mi + 1}. {m.title}
              </h3>
              <ul className={styles.stepList}>
                {m.steps.map((s, si) => {
                  const isCurrent = si === stepIndex;
                  const lessonDone = s.lesson && progress.lessons[s.lesson.id];
                  return (
                    <li key={s.lesson?.id ?? `t-${s.tests[0].id}`}>
                      {s.lesson && (
                        <Link
                          to={stepPath(s)}
                          className={cn(
                            styles.lessonLink,
                            isCurrent && styles.lessonLinkActive,
                          )}
                        >
                          <span>
                            Урок {lessonNumberOf(m, si)}. {s.lesson.title}
                          </span>
                          {lessonDone && <CheckIcon size={14} />}
                        </Link>
                      )}
                      {s.tests.map((t) => {
                        const done = t.id in progress.tests;
                        return (
                          <Link
                            key={t.id}
                            to={stepPath(s.lesson ? s : { tests: [t] })}
                            className={cn(
                              styles.testItem,
                              isCurrent && styles.testItemActive,
                            )}
                          >
                            <span className={styles.testItemText}>
                              <span className={styles.testItemTitle}>
                                {t.title || 'Проверочный тест'}
                              </span>
                              <span
                                className={cn(
                                  styles.testItemStatus,
                                  done && styles.testItemStatusDone,
                                )}
                              >
                                {done ? 'Пройден' : 'Не пройден'}
                              </span>
                            </span>
                            {done && <CheckIcon />}
                          </Link>
                        );
                      })}
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}

        {next && (
          <Link to={stepPath(next.step)} className={styles.nextRow}>
            <span>Следующий урок</span>
            <span aria-hidden="true">›</span>
          </Link>
        )}
      </div>
    </aside>
  );

  const renderResult = () => (
    <>
      <section className={styles.card}>
        <div className={styles.resultHead}>
          <span className={styles.resultHeadTitle}>
            {resultTest?.title || 'Проверочный тест'}
          </span>
          <span className={styles.badge}>Пройден</span>
        </div>

        <div className={styles.resultBody}>
          <div className={styles.resultIconOuter}>
            <div className={styles.resultIconInner}>
              <CheckIcon size={30} />
            </div>
          </div>
          <h2 className={styles.resultTitle}>Тест успешно пройден!</h2>
          <p className={styles.resultText}>
            {step.lesson
              ? `Вы закрепили материал урока «${step.lesson.title}». `
              : ''}
            Продолжайте обучение — переходите к следующему шагу.
          </p>
          <p className={styles.resultScore}>
            Ваш результат: {activeResult.score}
          </p>
          <div className={styles.resultButtons}>
            {step.lesson && (
              <button
                type="button"
                className={styles.ghostBtn}
                onClick={() => setResult(null)}
              >
                Вернуться к уроку
              </button>
            )}
            <button
              type="button"
              className={styles.primaryBtn}
              disabled={busy}
              onClick={goNext}
            >
              {next ? 'Следующий урок →' : 'Завершить курс'}
            </button>
          </div>
          {actionError && <p className={styles.errorText}>{actionError}</p>}
        </div>
      </section>

      <section className={styles.summary}>
        <div>
          <h3 className={styles.summaryTitle}>Ещё один шаг в обучении</h3>
          <p className={styles.summaryText}>
            К материалам этого урока можно вернуться в любой момент.
          </p>
        </div>
        <div className={styles.summaryProgress}>
          <div className={styles.summaryProgressHead}>
            <span>Прогресс курса</span>
            <span>{percent}%</span>
          </div>
          <ProgressBar value={percent} />
        </div>
      </section>

      <div className={styles.bottomLinks}>
        {prev ? (
          <Link to={stepPath(prev.step)} className={styles.textLink}>
            ← Предыдущий урок
          </Link>
        ) : (
          <span />
        )}
        <Link to={coursePath} className={styles.textLink}>
          К содержанию курса
        </Link>
      </div>
    </>
  );

  const renderLesson = () => (
    <>
      {step.lesson && (
        <section className={styles.card}>
          <div className={styles.lessonContent}>
            {step.lesson.content || 'Содержимое урока пока не добавлено.'}
          </div>
        </section>
      )}

      <div className={styles.navRow}>
        {prev ? (
          <button
            type="button"
            className={styles.outlineBtn}
            onClick={() => navigate(stepPath(prev.step))}
          >
            Предыдущий урок
          </button>
        ) : (
          <span />
        )}
        <button
          type="button"
          className={styles.outlineBtn}
          disabled={busy}
          onClick={goNext}
        >
          {next ? 'Следующий урок' : 'Завершить курс'}
        </button>
      </div>
      {actionError && <p className={styles.errorText}>{actionError}</p>}

      {step.tests.map((test) => {
        const done = test.id in progress.tests;
        const showDone = done && retakeId !== test.id;
        return (
          <section key={test.id} className={cn(styles.card, styles.testCard)}>
            {showDone ? (
              <div className={styles.doneRow}>
                <div>
                  <h3 className={styles.testTitle}>
                    {test.title || 'Проверочный тест'}
                  </h3>
                  <p className={styles.testHint}>
                    Тест пройден. Результат: {progress.tests[test.id]}
                  </p>
                </div>
                <button
                  type="button"
                  className={styles.outlineBtn}
                  onClick={() => setRetakeId(test.id)}
                >
                  Пройти снова
                </button>
              </div>
            ) : (
              <TestRunner
                key={`${test.id}-${retakeId === test.id ? 'retake' : 'first'}`}
                test={test}
                onFinished={(score) => handleTestFinished(test, score)}
              />
            )}
          </section>
        );
      })}
    </>
  );

  return (
    <div className={styles.page}>
      <div className={styles.layout}>
        {renderSidebar()}

        <main className={styles.content}>
          <div className={styles.topRow}>
            <span className={styles.breadcrumb}>
              Модуль {moduleIndex + 1}. {module.title}
            </span>
            <button
              type="button"
              className={styles.backBtn}
              onClick={() => navigate(coursePath)}
            >
              Назад
            </button>
          </div>

          <h1 className={styles.pageTitle}>{title}</h1>

          {activeResult ? renderResult() : renderLesson()}
        </main>
      </div>
    </div>
  );
}