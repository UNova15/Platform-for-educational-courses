import { useCallback, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { request } from '../api/apiClient';
import { getCourse, inOrder, usePageData } from '../api/profile';
import '../styles/CourseStatistics.scss';

function duration(start, end) {
  if (!start || !end) return '—';
  const minutes = Math.max(0, Math.round((new Date(end) - new Date(start)) / 60000));
  return minutes < 1 ? 'Менее минуты' : `${minutes} мин`;
}

function Report({ test, studentId, time }) {
  const load = useCallback(
    (signal) => request(`/owned/tests/${test.id}/completed/${studentId}/answers`, { signal }),
    [test.id, studentId]
  );
  const { data, error, loading } = usePageData(studentId, load);

  return (
    <aside className="report-sidebar">
      <h3>
        Детальный отчёт
        <br />
        Студент №{studentId}
      </h3>
      <p className="report-subtitle">{test.title}</p>
      <p className="report-time">{time}</p>
      {loading && <p role="status">Загрузка отчёта…</p>}
      {error && <p role="alert">{error.message}</p>}
      {data &&
        inOrder(test.questions).map((question, index) => {
          const selected =
            data.answers.find(({ questionId }) => questionId === question.id)?.selectedOptionsIds ??
            [];
          const correct = question.options.filter((option) => option.isCorrect);
          const allCorrect =
            correct.length === selected.length && correct.every(({ id }) => selected.includes(id));
          return (
            <div className="report-question" key={question.id}>
              <p className="q-title">Вопрос {index + 1}</p>
              <p className="q-text">{question.question}</p>
              {question.options
                .filter(({ id }) => selected.includes(id))
                .map((option) => (
                  <div
                    key={option.id}
                    className={`q-answer ${option.isCorrect ? 'correct' : 'incorrect'}`}
                  >
                    {option.isCorrect ? '✓' : '✕'} {option.option}
                  </div>
                ))}
              {!selected.length && <p>Без ответа</p>}
              {!allCorrect && (
                <p className="correct-answer-text">
                  Правильный ответ: {correct.map(({ option }) => option).join(', ')}
                </p>
              )}
            </div>
          );
        })}
    </aside>
  );
}

function Results({ item, enrollments }) {
  const [studentId, setStudentId] = useState(null);
  const isTest = item.kind === 'test';
  const load = useCallback(
    async (signal) => {
      const [results, test] = await Promise.all([
        request(`/owned/${item.kind}s/${item.id}/results`, { signal }),
        isTest ? request(`/owned/tests/${item.id}`, { signal }) : null,
      ]);
      return { results, test };
    },
    [item.kind, item.id, isTest]
  );
  const { data, loading, error } = usePageData(item.id, load);
  if (loading) return <p role="status">Загрузка результатов…</p>;
  if (error) return <p role="alert">{error.message}</p>;

  const { results, test } = data;
  const questionCount = test?.questions?.length ?? 0;
  const byStudent = new Map(results.map((result) => [result.userId, result]));
  const started = enrollments.filter(({ userId }) => byStudent.has(userId));
  const completed = started.filter(({ userId }) => byStudent.get(userId).completedAt);
  const inProgress = started.length - completed.length;
  const success = enrollments.length
    ? Math.round((100 * completed.length) / enrollments.length)
    : 0;
  const cards = [
    ...(isTest ? [['Всего попыток', results.length]] : []),
    ['Успешность', `${success}%`],
    ['В процессе', isTest ? inProgress : '—'],
    ['Не приступили', isTest ? enrollments.length - started.length : '—'],
  ];
  const report = byStudent.get(studentId);

  return (
    <div className="stats-content">
      <div className={`main-stats-area ${report ? 'with-report' : ''}`}>
        <h2>Сводные данные</h2>
        <div className="summary-cards">
          {cards.map(([label, value]) => (
            <div className="summary-card" key={label}>
              <span className="card-label">{label}</span>
              <strong className="card-value">{value}</strong>
            </div>
          ))}
        </div>
        <h2>Результаты студентов</h2>
        {!enrollments.length ? (
          <p>На курс пока никто не записался.</p>
        ) : (
          <div className="stats-table-wrap">
            <table className="stats-table">
              <thead>
                <tr>
                  <th>Студент</th>
                  <th>Статус</th>
                  {isTest && <th>Результат</th>}
                  <th>Время</th>
                  {isTest && <th>Действие</th>}
                </tr>
              </thead>
              <tbody>
                {enrollments.map(({ userId }) => {
                  const result = byStudent.get(userId);
                  const time = isTest
                    ? duration(result?.startedAt, result?.completedAt)
                    : result?.completedAt
                      ? new Date(result.completedAt).toLocaleString('ru-RU', {
                          dateStyle: 'short',
                          timeStyle: 'short',
                        })
                      : '—';
                  return (
                    <tr key={userId} className={userId === studentId ? 'selected' : undefined}>
                      <td>
                        <span className="student-cell">
                          <span className="avatar-small" />
                          Студент №{userId}
                        </span>
                      </td>
                      <td>
                        {result?.completedAt
                          ? 'Пройден'
                          : result
                            ? 'В процессе'
                            : isTest
                              ? 'Не начат'
                              : 'Нет результата'}
                      </td>
                      {isTest && (
                        <td>{result?.completedAt ? `${result.score}/${questionCount}` : '—'}</td>
                      )}
                      <td>{time}</td>
                      {isTest && (
                        <td>
                          {result?.completedAt && (
                            <button
                              className="btn-view-report"
                              aria-expanded={userId === studentId}
                              onClick={() => setStudentId(userId === studentId ? null : userId)}
                            >
                              {userId === studentId ? 'Скрыть отчёт' : 'Посмотреть отчёт'}
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      {isTest && report && (
        <Report
          test={test}
          studentId={studentId}
          time={duration(report.startedAt, report.completedAt)}
        />
      )}
    </div>
  );
}

function StatisticsContent({ courseId }) {
  const [kind, setKind] = useState('lesson');
  const [selectedId, setSelectedId] = useState('');
  const load = useCallback(
    async (signal) => {
      const [course, enrollments] = await Promise.all([
        getCourse('owned', courseId, signal),
        request(`/owned/courses/${courseId}/enrollments`, { signal }),
      ]);
      return { course, enrollments };
    },
    [courseId]
  );
  const { data, loading, error } = usePageData(courseId, load);
  const items =
    data?.course.modules.flatMap((module) =>
      module.items.filter((item) => item.kind === kind && item.status === 'PUBLISHED')
    ) ?? [];
  const item = items.find(({ id }) => String(id) === selectedId) ?? items[0];

  return (
    <div className="stats-page">
      <div className="stats-header">
        <h1>Статистика курса{data && `: ${data.course.title}`}</h1>
        <Link className="btn-back" to="/profile">
          Назад
        </Link>
      </div>
      <div className="stats-tabs">
        {[
          ['lesson', 'Уроки'],
          ['test', 'Тесты'],
        ].map(([value, label]) => (
          <button
            key={value}
            className={`tab-btn ${kind === value ? 'active' : ''}`}
            aria-pressed={kind === value}
            onClick={() => {
              setKind(value);
              setSelectedId('');
            }}
          >
            {label}
          </button>
        ))}
      </div>
      {loading && <p role="status">Загрузка курса…</p>}
      {error && <p role="alert">{error.message}</p>}
      {data && !item && (
        <p>{kind === 'lesson' ? 'Нет опубликованных уроков.' : 'Нет опубликованных тестов.'}</p>
      )}
      {item && (
        <>
          <div className="select-wrapper">
            <select
              className="lesson-select"
              aria-label={kind === 'lesson' ? 'Выбрать урок' : 'Выбрать тест'}
              value={item.id}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {items.map(({ id, title }) => (
                <option key={id} value={id}>
                  {title}
                </option>
              ))}
            </select>
          </div>
          <Results key={`${kind}-${item.id}`} item={item} enrollments={data.enrollments} />
        </>
      )}
    </div>
  );
}

export default function CourseStatistics() {
  const { courseId } = useParams();
  return <StatisticsContent key={courseId} courseId={courseId} />;
}
