import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getViewTest } from '../api/courseViewApi';
import styles from '../styles/ItemView.module.scss';

const byOrder = (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0);

const TestViewPage = () => {
  const { testId } = useParams();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode');
  const courseId = searchParams.get('course');
  const isOwner = mode === 'owner';
  const navigate = useNavigate();

  const [test, setTest] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let isCancelled = false;

    getViewTest(testId, mode)
      .then((data) => {
        if (!isCancelled) setTest(data);
      })
      .catch((err) => {
        if (!isCancelled) {
          setError(err?.backendMessage || err?.message || 'Не удалось загрузить тест');
        }
      })
      .finally(() => {
        if (!isCancelled) setIsLoading(false);
      });

    return () => {
      isCancelled = true;
    };
  }, [testId, mode]);

  const goBack = () => {
    if (courseId) {
      navigate(`/course/view/${courseId}${mode ? `?mode=${mode}` : ''}`);
    } else {
      navigate(-1);
    }
  };

  const questions = [...(test?.questions || [])].sort(byOrder);

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>{test?.title || 'Тест'}</h1>
        <button type="button" className={styles.backButton} onClick={goBack}>
          Назад
        </button>
      </div>

      {isLoading && <p className={styles.message}>Загрузка...</p>}
      {error && <p className={styles.error}>{error}</p>}

      {test && questions.length === 0 && (
        <p className={styles.message}>В тесте пока нет вопросов.</p>
      )}

      {questions.map((question, qIndex) => (
        <div key={question.id ?? qIndex} className={styles.card}>
          <h2 className={styles.question}>
            {qIndex + 1}. {question.question ?? question.title ?? question.text}
          </h2>
          <ul className={styles.options}>
            {[...(question.options || [])].sort(byOrder).map((option, oIndex) => (
              <li
                key={option.id ?? oIndex}
                className={isOwner && option.isCorrect ? styles.optionCorrect : styles.option}
              >
                {option.option ?? option.text}
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
};

export default TestViewPage;
