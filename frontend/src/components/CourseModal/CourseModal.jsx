import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import { request } from '../../api/apiClient';
import { getToken } from '../../utils/auth';
import styles from './CourseModal.module.scss';

const TAG_LABELS = {
  PROGRAMMING_AND_IT: 'Программирование и IT',
  MATHEMATICS_AND_EXACT_SCIENCES: 'Математика и точные науки',
  BUSINESS_AND_CAREER: 'Бизнес и карьера',
  DESIGN_AND_CREATIVITY: 'Дизайн и творчество',
  LANGUAGES_AND_HUMANITIES: 'Языки и гуманитарные науки',
  PERSONAL_GROWTH_AND_HOBBIES: 'Личностный рост и хобби',
};

const byOrder = (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0);

const formatDate = (value) => {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString('ru-RU');
};

const Stars = ({ value }) => (
  <span className={styles.stars} aria-label={`Оценка ${value}`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <span key={n} className={n <= Math.round(value) ? styles.starOn : styles.starOff}>
        ★
      </span>
    ))}
  </span>
);

const Accordion = ({ title, children }) => {
  const [open, setOpen] = useState(false);

  return (
    <section className={styles.accordion}>
      <button
        type="button"
        className={styles.accordionHead}
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
      >
        <span>{title}</span>
        <span className={open ? `${styles.chevron} ${styles.chevronOpen}` : styles.chevron} />
      </button>
      {open && <div className={styles.accordionBody}>{children}</div>}
    </section>
  );
};

const CourseModal = ({ course, onClose }) => {
  const navigate = useNavigate();
  const [state, setState] = useState({ id: null, data: null });
  const [enrolledState, setEnrolledState] = useState({ id: null, value: false });
  const [status, setStatus] = useState('idle');
  const [error, setError] = useState('');

  useEffect(() => {
    let isCancelled = false;

    request(`/catalog/${course.id}`)
      .then((data) => {
        if (!isCancelled) setState({ id: course.id, data });
      })
      .catch(() => {
        if (!isCancelled) setState({ id: course.id, data: null });
      });

    return () => {
      isCancelled = true;
    };
  }, [course.id]);

  useEffect(() => {
    if (!getToken()) return undefined;

    let isCancelled = false;

    request('/learning/courses')
      .then((list) => {
        if (isCancelled) return;
        const isEnrolled =
          Array.isArray(list) && list.some((item) => String(item.id) === String(course.id));
        setEnrolledState({ id: course.id, value: isEnrolled });
      })
      .catch(() => {
        if (!isCancelled) setEnrolledState({ id: course.id, value: false });
      });

    return () => {
      isCancelled = true;
    };
  }, [course.id]);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
    };
  }, [onClose]);

  const full = { ...course, ...(state.id === course.id ? state.data : null) };
  const modules = [...(full.modules || [])].sort(byOrder);
  const reviews = Array.isArray(full.reviews) ? full.reviews : [];
  const hasRating = typeof full.rating === 'number';
  const teacher = full.teacher;
  const createdAt = formatDate(full.createdAt);

  const isChecking = Boolean(getToken()) && enrolledState.id !== course.id;
  const wasEnrolled = enrolledState.id === course.id && enrolledState.value;
  const isEnrolled = wasEnrolled || status === 'done';

  const handleEnroll = async () => {
    if (!getToken()) {
      setError('Войдите в аккаунт, чтобы записаться на курс.');
      return;
    }

    try {
      setStatus('saving');
      setError('');
      await request(`/courses/${course.id}/enrollments`, { method: 'POST' });
      setStatus('done');
    } catch (err) {
      setStatus('idle');
      setError(err?.backendMessage || err?.message || 'Не удалось записаться на курс');
    }
  };

  const goToCourse = () => {
    onClose();
    navigate(`/course/view/${course.id}`);
  };

  let enrollLabel = 'Записаться на курс';
  if (status === 'saving') enrollLabel = 'Запись...';
  else if (isChecking) enrollLabel = 'Проверка...';

  return createPortal(
    <div className={styles.overlay} onClick={onClose}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <button type="button" className={styles.close} onClick={onClose} aria-label="Закрыть">
          ×
        </button>

        {full.tag && <span className={styles.tag}>{TAG_LABELS[full.tag] || full.tag}</span>}

        <h2 className={styles.title}>{full.title}</h2>

        {createdAt && <p className={styles.date}>Дата создания: {createdAt}</p>}

        {hasRating && (
          <div className={styles.rating}>
            <span className={styles.ratingStar}>★</span>
            <span className={styles.ratingValue}>{String(full.rating).replace('.', ',')}</span>
            {typeof full.reviewsCount === 'number' && (
              <span className={styles.reviewsCount}>({full.reviewsCount} отзыв.)</span>
            )}
          </div>
        )}

        <Accordion title="Описание">
          {full.description || 'Описание пока не добавлено.'}
        </Accordion>

        <Accordion title="Содержание курса">
          {modules.length === 0 ? (
            'Содержание пока не добавлено.'
          ) : (
            <ul className={styles.moduleList}>
              {modules.map((m, i) => (
                <li key={m.id}>
                  Модуль {i + 1}. {m.title}
                </li>
              ))}
            </ul>
          )}
        </Accordion>

        {teacher && (
          <section className={styles.block}>
            <h3 className={styles.blockTitle}>Преподаватель</h3>
            <div className={styles.teacher}>
              <div className={styles.avatar} />
              <div>
                <p className={styles.teacherName}>{teacher.name}</p>
                {teacher.description && <p className={styles.small}>{teacher.description}</p>}
              </div>
            </div>
          </section>
        )}

        {reviews.length > 0 && (
          <section className={styles.block}>
            <h3 className={styles.blockTitle}>Отзывы</h3>
            {reviews.map((r) => (
              <div key={r.id} className={styles.review}>
                <div>
                  <p className={styles.small}>{r.author}</p>
                  <p className={styles.small}>{r.text}</p>
                </div>
                <Stars value={r.rating} />
              </div>
            ))}
          </section>
        )}

        {error && <p className={styles.error}>{error}</p>}
        {status === 'done' && <p className={styles.success}>Вы записаны на курс!</p>}
        {wasEnrolled && status !== 'done' && (
          <p className={styles.success}>Вы уже записаны на этот курс.</p>
        )}

        <div className={styles.footer}>
          {full.price != null && <span className={styles.price}>{full.price} р.</span>}

          {isEnrolled ? (
            <button type="button" className={styles.enrollBtn} onClick={goToCourse}>
              Перейти к курсу
            </button>
          ) : (
            <button
              type="button"
              className={styles.enrollBtn}
              onClick={handleEnroll}
              disabled={status === 'saving' || isChecking}
            >
              {enrollLabel}
            </button>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default CourseModal;