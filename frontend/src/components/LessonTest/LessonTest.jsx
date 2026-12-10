import { useEffect, useState } from 'react';
import { getLearningTest, startTestAttempt, submitTestAttempt } from '../../api/learningApi';
import styles from './LessonTest.module.scss';

const byOrder = (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0);

function plural(n, forms) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
}

function normalize(test) {
  return [...(test?.questions || [])].sort(byOrder).map((q) => ({
    id: q.id,
    text: q.question ?? q.title ?? q.text ?? '',
    options: (q.options || []).map((o) => ({
      id: o.id,
      text: o.option ?? o.text ?? '',
      isCorrect: o.isCorrect === true,
    })),
  }));
}

const isMultiple = (question) => question.options.filter((o) => o.isCorrect).length > 1;

export default function LessonTest({
  testId,
  title,
  backLabel,
  onBack,
  nextLabel,
  onNext,
  onFinished,
}) {
  const [phase, setPhase] = useState('loading');
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [index, setIndex] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [score, setScore] = useState(null);

  useEffect(() => {
    let cancelled = false;

    getLearningTest(testId)
      .then((data) => {
        if (cancelled) return;
        setQuestions(normalize(data));
        setPhase('intro');
      })
      .catch((err) => {
        if (cancelled) return;
        if (err?.status === 403) {
          setError(err.backendMessage || 'У вас нет доступа к этому тесту.');
          setPhase('blocked');
        } else {
          setPhase('intro');
        }
      });

    return () => {
      cancelled = true;
    };
  }, [testId]);

  const handleStart = async () => {
    setBusy(true);
    setError('');
    try {
      await startTestAttempt(testId);
      const loaded = normalize(await getLearningTest(testId));
      if (loaded.length === 0) {
        setError('В этом тесте пока нет вопросов.');
        return;
      }
      setQuestions(loaded);
      setAnswers({});
      setIndex(0);
      setPhase('running');
    } catch (err) {
      setError(err?.backendMessage || err?.message || 'Не удалось начать попытку.');
    } finally {
      setBusy(false);
    }
  };

  const handleChoose = (question, optionId) => {
    setAnswers((prev) => {
      const current = prev[question.id] || [];
      if (!isMultiple(question)) return { ...prev, [question.id]: [optionId] };
      const next = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
      return { ...prev, [question.id]: next };
    });
  };

  const handleFinish = async () => {
    setBusy(true);
    setError('');
    try {
      const payload = questions.map((q) => {
        const ids = answers[q.id] || [];
        return { questionId: q.id, selectedOptions: ids, selectedOptionsIds: ids };
      });
      const response = await submitTestAttempt(testId, payload);
      setScore(response?.score ?? null);
      setPhase('result');
      if (onFinished) onFinished();
    } catch (err) {
      setError(err?.backendMessage || err?.message || 'Не удалось завершить попытку.');
    } finally {
      setBusy(false);
    }
  };

  if (phase === 'loading') {
    return <p className={styles.muted}>Загрузка...</p>;
  }

  if (phase === 'blocked') {
    return (
      <section className={styles.card}>
        <p className={styles.error}>{error}</p>
      </section>
    );
  }

  if (phase === 'running') {
    const total = questions.length;
    const question = questions[index];
    const selected = answers[question.id] || [];
    const answered = questions.filter((q) => (answers[q.id] || []).length > 0).length;

    return (
      <section className={styles.card}>
        <div className={styles.runHead}>
          <h2 className={styles.heading}>
            Вопрос {index + 1} из {total}
          </h2>
          <span className={styles.muted}>
            Отвечено: {answered} из {total}
          </span>
        </div>

        <div className={styles.segments}>
          {questions.map((q, i) => (
            <span
              key={q.id}
              className={`${styles.segment} ${i <= index ? styles.segmentDone : ''}`}
            />
          ))}
        </div>

        <p className={styles.question}>{question.text}</p>

        <div className={styles.options}>
          {question.options.map((option) => {
            const checked = selected.includes(option.id);
            return (
              <label
                key={option.id}
                className={`${styles.option} ${checked ? styles.optionActive : ''}`}
              >
                <input
                  type={isMultiple(question) ? 'checkbox' : 'radio'}
                  name={`question-${question.id}`}
                  checked={checked}
                  onChange={() => handleChoose(question, option.id)}
                />
                <span>{option.text}</span>
              </label>
            );
          })}
        </div>

        {isMultiple(question) && <p className={styles.muted}>Можно выбрать несколько вариантов.</p>}
        {error && <p className={styles.error}>{error}</p>}

        <div className={styles.runNav}>
          <button
            type="button"
            className={styles.outlineBtn}
            disabled={index === 0 || busy}
            onClick={() => setIndex((i) => i - 1)}
          >
            Предыдущий вопрос
          </button>
          <button
            type="button"
            className={styles.outlineBtn}
            disabled={index === total - 1 || busy}
            onClick={() => setIndex((i) => i + 1)}
          >
            Следующий вопрос
          </button>
        </div>

        <div className={styles.runFooter}>
          <div className={styles.dots}>
            {questions.map((q, i) => {
              let cls = styles.dot;
              if (i === index) cls = `${styles.dot} ${styles.dotCurrent}`;
              else if ((answers[q.id] || []).length > 0)
                cls = `${styles.dot} ${styles.dotAnswered}`;
              return (
                <button key={q.id} type="button" className={cls} onClick={() => setIndex(i)}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <button
            type="button"
            className={styles.primaryBtn}
            disabled={busy}
            onClick={handleFinish}
          >
            {busy ? 'Отправка...' : 'Завершить попытку'}
          </button>
        </div>
      </section>
    );
  }

  if (phase === 'result') {
    const total = questions.length;
    const canCheck = questions.every((q) => q.options.some((o) => o.isCorrect));
    const correct = canCheck
      ? questions.filter((q) => {
          const right = q.options.filter((o) => o.isCorrect).map((o) => o.id);
          const given = answers[q.id] || [];
          return right.length === given.length && right.every((id) => given.includes(id));
        }).length
      : null;
    const mistakes = correct === null ? null : total - correct;
    const percent = correct === null || total === 0 ? null : Math.round((correct / total) * 100);

    return (
      <section className={styles.card}>
        <h2 className={styles.heading}>Тест завершён!</h2>
        <p className={styles.muted}>Продолжайте обучение — переходите к следующему шагу.</p>

        <div className={styles.tiles}>
          {correct !== null && (
            <div className={styles.tile}>
              <div className={styles.tileValue}>
                {correct} из {total}
              </div>
              <div className={styles.tileLabel}>правильных ответов</div>
            </div>
          )}
          {percent !== null && (
            <div className={styles.tile}>
              <div className={styles.tileValue}>{percent}%</div>
              <div className={styles.tileLabel}>ваш результат</div>
            </div>
          )}
          {mistakes !== null && (
            <div className={styles.tile}>
              <div className={styles.tileValue}>{mistakes}</div>
              <div className={styles.tileLabel}>
                {plural(mistakes, ['ошибка', 'ошибки', 'ошибок'])}
              </div>
            </div>
          )}
          {score !== null && (
            <div className={styles.tile}>
              <div className={styles.tileValue}>{score}</div>
              <div className={styles.tileLabel}>баллов по версии сервера</div>
            </div>
          )}
        </div>

        <div className={styles.actions}>
          {onBack && (
            <button type="button" className={styles.outlineBtn} onClick={onBack}>
              {backLabel}
            </button>
          )}
          {onNext && (
            <button type="button" className={styles.primaryBtn} onClick={onNext}>
              {nextLabel}
            </button>
          )}
        </div>
      </section>
    );
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.heading}>Проверьте свои знания</h2>
      <p className={styles.muted}>{title || 'Проверочный тест'}</p>

      <div className={styles.tiles}>
        {questions.length > 0 && (
          <div className={styles.tile}>
            <div className={styles.tileValue}>{questions.length}</div>
            <div className={styles.tileLabel}>
              {plural(questions.length, ['вопрос', 'вопроса', 'вопросов'])}
            </div>
          </div>
        )}
        <div className={styles.tile}>
          <div className={styles.tileLabel}>Ответы можно менять до завершения попытки</div>
        </div>
      </div>

      <h3 className={styles.subTitle}>Как проходит тест</h3>
      <ul className={styles.list}>
        <li>Вопросы показываются по одному, между ними можно переключаться.</li>
        <li>Выберите ответ и нажмите «Завершить попытку», когда будете готовы.</li>
        <li>После завершения вы увидите результат.</li>
      </ul>

      {error && <p className={styles.error}>{error}</p>}

      <div className={styles.actions}>
        <button type="button" className={styles.primaryBtn} disabled={busy} onClick={handleStart}>
          {busy ? 'Запуск...' : 'Начать попытку'}
        </button>
        {onBack && (
          <button type="button" className={styles.outlineBtn} onClick={onBack}>
            {backLabel}
          </button>
        )}
      </div>
    </section>
  );
}
