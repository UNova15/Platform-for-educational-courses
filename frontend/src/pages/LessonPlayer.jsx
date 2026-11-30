import { useCallback, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { request } from '../api/apiClient';
import { getCourse, inOrder, playerPath, send, usePageData } from '../api/profile';
import '../styles/LessonPlayer.scss';

function ProgressBar({ progress }) {
  return (
    <div
      className="progress-bar-bg"
      role="progressbar"
      aria-label="Прогресс курса"
      aria-valuenow={progress}
    >
      <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
    </div>
  );
}

function LessonMaterial({ lesson }) {
  if (lesson.type === 'TEXT') return <p className="lesson-text">{lesson.content}</p>;
  let url;
  try {
    url = new URL(lesson.content, window.location.origin);
  } catch {
    url = null;
  }

  if (!url || !['http:', 'https:'].includes(url.protocol)) {
    return <p>Материал недоступен.</p>;
  }

  return (
    <a className="btn-outline" href={url.href} target="_blank" rel="noreferrer">
      {lesson.type === 'VIDEO' ? 'Открыть видео' : 'Открыть файл'}
    </a>
  );
}

function Test({ test, previousLesson, next, courseId, onCompleted, beforeStart, inline = false }) {
  const [attempt, setAttempt] = useState(null);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const questions = inOrder(attempt?.questions ?? test.questions);

  async function act(action) {
    setBusy(true);
    setError('');
    try {
      if (action === 'start') {
        await beforeStart?.();
        await send(`/tests/${test.id}/attempts`, 'POST');
        setAttempt(await request(`/learning/tests/${test.id}`));
      } else {
        const payload = questions.map(({ id }) => ({
          questionId: id,
          selectedOptions: answers[id],
        }));
        const response = await send(`/tests/${test.id}/attempts/submit`, 'POST', payload);
        setResult(response);
        onCompleted();
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
    }
  }

  function toggle(questionId, optionId) {
    setAnswers((current) => {
      const selected = current[questionId] ?? [];
      return {
        ...current,
        [questionId]: selected.includes(optionId)
          ? selected.filter((id) => id !== optionId)
          : [...selected, optionId],
      };
    });
  }

  if (test.completed || result) {
    const score = result?.score ?? test.score;
    const allCorrect = score === questions.length;
    return (
      <div className="success-screen">
        <div className="success-icon" aria-hidden="true">
          ✓
        </div>
        <h2>{allCorrect ? 'Тест успешно пройден!' : 'Тест завершён'}</h2>
        {score !== undefined && (
          <p>
            Результат: {score} из {questions.length}
          </p>
        )}
        <div className="success-buttons">
          {inline ? (
            <button
              className="btn-outline"
              onClick={() => document.getElementById('lesson-material').scrollIntoView()}
            >
              Вернуться к уроку
            </button>
          ) : (
            <Link
              className="btn-outline"
              to={previousLesson ? playerPath(courseId, previousLesson) : `/program/${courseId}`}
            >
              {previousLesson ? 'Вернуться к уроку' : 'К содержанию курса'}
            </Link>
          )}
          {next && (
            <Link className="btn-primary" to={playerPath(courseId, next)}>
              {next.kind === 'lesson' ? 'Следующий урок' : 'Следующий тест'} →
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <section className="test-block">
      <h3>Проверочный тест</h3>
      {test.description && <p className="test-sub">{test.description}</p>}
      {!attempt ? (
        <button className="btn-outline" disabled={busy} onClick={() => act('start')}>
          Начать тест
        </button>
      ) : (
        <form
          onSubmit={(event) => {
            event.preventDefault();
            void act('submit');
          }}
        >
          {questions.map((question) => (
            <fieldset className="options" key={question.id}>
              <legend className="question-text">{question.question}</legend>
              {question.options.map(({ id, option }) => (
                <label key={id}>
                  <input
                    type="checkbox"
                    checked={answers[question.id]?.includes(id) ?? false}
                    onChange={() => toggle(question.id, id)}
                  />
                  {option}
                </label>
              ))}
            </fieldset>
          ))}
          <button
            className="btn-outline"
            disabled={busy || !questions.every(({ id }) => answers[id]?.length)}
          >
            Ответить
          </button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
    </section>
  );
}

function Player({ courseId, kind, itemId }) {
  const navigate = useNavigate();
  const [completedHere, setCompletedHere] = useState(false);
  const [inlineCompleted, setInlineCompleted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const isLesson = kind === 'lesson';
  const load = useCallback(
    async (signal) => {
      if (!['lesson', 'test'].includes(kind)) throw new Error('Материал не найден.');
      const [course, lesson] = await Promise.all([
        getCourse('learning', courseId, signal),
        isLesson ? request(`/learning/lessons/${itemId}`, { signal }) : null,
      ]);
      const module = course.modules.find(({ items }) =>
        items.some((item) => item.kind === kind && String(item.id) === itemId)
      );
      if (!module || (lesson && String(lesson.courseId) !== courseId)) {
        throw new Error('Материал не найден в этом курсе.');
      }

      const index = module.items.findIndex(
        (item) => item.kind === kind && String(item.id) === itemId
      );
      const current = module.items[index];
      const next = module.items[index + 1];

      async function loadTest(summary) {
        if (!summary.completed) return summary;
        const test = await request(`/learning/tests/${summary.id}`, { signal });
        return { ...summary, ...test };
      }

      const material = lesson ?? { ...(await loadTest(current)), moduleId: module.id };
      const inlineTest = isLesson && next?.kind === 'test' ? await loadTest(next) : null;
      return { course, material, inlineTest };
    },
    [courseId, kind, itemId, isLesson]
  );
  const { data, loading, error } = usePageData(itemId, load);
  const programUrl = `/program/${courseId}`;

  if (loading || error) {
    return (
      <div className="lesson-layout">
        <Link className="btn-outline" to={programUrl}>
          Назад
        </Link>
        {loading ? <p role="status">Загрузка материала…</p> : <p role="alert">{error.message}</p>}
      </div>
    );
  }

  const { course, material, inlineTest } = data;
  const items = course.modules.flatMap((module) => module.items);
  const index = items.findIndex((item) => item.kind === kind && item.id === material.id);
  const current = items[index];
  const previousLesson = items
    .slice(0, Math.max(0, index))
    .findLast((item) => item.kind === 'lesson');
  const next = index >= 0 ? items[index + 1] : null;
  const module = course.modules.find(({ id }) => id === material.moduleId);
  const completedCount =
    items.filter(({ completed }) => completed).length +
    Number(completedHere && !current?.completed) +
    Number(inlineCompleted && !next?.completed);
  const progress = items.length ? Math.round((100 * completedCount) / items.length) : 0;

  async function completeLesson() {
    if (!current?.completed && !completedHere) {
      await send(`/lessons/${itemId}/progress`, 'POST');
      setCompletedHere(true);
    }
  }

  async function continueCourse() {
    setBusy(true);
    setActionError('');
    try {
      await completeLesson();
      if (next) navigate(playerPath(courseId, next));
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="lesson-layout">
      <aside className="lesson-sidebar">
        <div className="sidebar-header">
          <h3>Курс: {course.title}</h3>
          <p>Ваш прогресс: {progress}%</p>
          <ProgressBar progress={progress} />
        </div>
        {course.modules.map(({ id, title, items }) => (
          <div className="sidebar-module" key={id}>
            <p className="module-title">{title}</p>
            {items.map((item) => {
              const active = item.id === material.id && item.kind === kind;
              return (
                <Link
                  key={`${item.kind}-${item.id}`}
                  className={`sidebar-lesson ${active ? 'active' : ''}`}
                  aria-current={active ? 'page' : undefined}
                  to={playerPath(courseId, item)}
                >
                  {item.title}
                  {(item.completed ||
                    (active && completedHere) ||
                    (item.kind === 'test' && item.id === inlineTest?.id && inlineCompleted)) &&
                    ' ✓'}
                </Link>
              );
            })}
          </div>
        ))}
      </aside>
      <div className="lesson-main">
        <div className="lesson-top">
          <span className="breadcrumb">{module?.title}</span>
          <Link className="btn-back-small" to={programUrl}>
            Назад
          </Link>
        </div>
        <h1 className="lesson-title">{material.title}</h1>
        {isLesson ? (
          <>
            <div id="lesson-material" className="theory-block">
              <LessonMaterial lesson={material} />
            </div>
            <div className="lesson-nav">
              {previousLesson && (
                <Link className="btn-outline" to={playerPath(courseId, previousLesson)}>
                  Предыдущий урок
                </Link>
              )}
              {(next || !(current?.completed || completedHere)) && (
                <button className="btn-outline" disabled={busy} onClick={continueCourse}>
                  {next
                    ? next.kind === 'lesson'
                      ? 'Следующий урок'
                      : 'Перейти к тесту'
                    : 'Завершить урок'}
                </button>
              )}
              {!next && (current?.completed || completedHere) && (
                <Link className="btn-outline" to={programUrl}>
                  К содержанию курса
                </Link>
              )}
            </div>
            {actionError && <p role="alert">{actionError}</p>}
            {inlineTest && (
              <Test
                test={{ ...inlineTest, completed: next.completed, score: next.score }}
                previousLesson={current}
                next={items[index + 2]}
                courseId={courseId}
                beforeStart={completeLesson}
                inline
                onCompleted={() => setInlineCompleted(true)}
              />
            )}
          </>
        ) : (
          <Test
            test={{ ...material, completed: current?.completed, score: current?.score }}
            previousLesson={previousLesson}
            next={next}
            courseId={courseId}
            onCompleted={() => setCompletedHere(true)}
          />
        )}
        {((completedHere && !isLesson) || inlineCompleted) && (
          <div className="next-step-banner">
            <div>
              <h4>Ещё один шаг в обучении</h4>
              <p>К материалам курса можно вернуться в любой момент.</p>
            </div>
            <div className="banner-progress">
              <span>Прогресс курса · {progress}%</span>
              <ProgressBar progress={progress} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function LessonPlayer() {
  const { courseId, kind, itemId } = useParams();
  return (
    <Player key={`${courseId}-${kind}-${itemId}`} courseId={courseId} kind={kind} itemId={itemId} />
  );
}
