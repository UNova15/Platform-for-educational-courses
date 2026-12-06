import { useRef, useState } from 'react';
import { startTestAttempt, submitTestAttempt } from '../../api/learningApi';
import styles from './LearningPage.module.scss';

export default function TestRunner({ test, onFinished }) {
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [selected, setSelected] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const started = useRef(false);

  const { questions } = test;

  if (questions.length === 0) {
    return <p className={styles.muted}>В этом тесте пока нет вопросов.</p>;
  }

  const question = questions[index];
  const isLast = index === questions.length - 1;

  const toggle = (optionId) => {
    setSelected((prev) => {
      if (!question.multiple) return [optionId];
      return prev.includes(optionId)
        ? prev.filter((id) => id !== optionId)
        : [...prev, optionId];
    });
  };

  const submitAnswer = async (optionIds) => {
    const nextAnswers = { ...answers, [question.id]: optionIds };
    setBusy(true);
    setError('');

    try {
      if (!started.current) {
        try {
          await startTestAttempt(test.id);
        } catch (err) {
          if (err.status !== 409) throw err;
        }
        started.current = true;
      }

      if (!isLast) {
        setAnswers(nextAnswers);
        setIndex((i) => i + 1);
        setSelected([]);
        return;
      }

      const payload = questions.map((q) => {
        const ids = nextAnswers[q.id] ?? [];
        return {
          questionId: q.id,
          selectedOptions: ids,
          selectedOptionsIds: ids,
        };
      });

      const result = await submitTestAttempt(test.id, payload);
      onFinished(result?.score ?? 0);
    } catch (err) {
      setError(
        err.backendMessage || 'Не удалось отправить ответ. Попробуйте ещё раз.',
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <h3 className={styles.testTitle}>{test.title || 'Проверочный тест'}</h3>
      <p className={styles.testHint}>
        {test.description ||
          'Ответьте на вопросы, чтобы закрепить материал урока'}
      </p>

      <p className={styles.questionCounter}>
        Вопрос {index + 1} из {questions.length}
      </p>
      <p className={styles.questionText}>{question.text}</p>

      <div className={styles.options}>
        {question.options.map((option) => (
          <label key={option.id} className={styles.option}>
            <input
              type={question.multiple ? 'checkbox' : 'radio'}
              name={`question-${question.id}`}
              checked={selected.includes(option.id)}
              onChange={() => toggle(option.id)}
            />
            <span>{option.text}</span>
          </label>
        ))}
      </div>

      {question.multiple && (
        <p className={styles.testHint}>Можно выбрать несколько вариантов</p>
      )}
      {error && <p className={styles.errorText}>{error}</p>}

      <div className={styles.testActions}>
        <button
          type="button"
          className={styles.answerBtn}
          disabled={busy || selected.length === 0}
          onClick={() => submitAnswer(selected)}
        >
          {busy ? 'Отправка...' : isLast ? 'Завершить тест' : 'Ответить'}
        </button>
        <button
          type="button"
          className={styles.skipBtn}
          disabled={busy}
          onClick={() => submitAnswer([])}
        >
          Пропустить вопрос
        </button>
      </div>
    </div>
  );
}