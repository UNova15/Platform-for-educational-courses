import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createCourse } from '../../api/courseApi';
import styles from './CourseCreatePage.module.scss';

const CATEGORIES = [
  { value: 'PROGRAMMING_AND_IT', label: 'Программирование и IT' },
  { value: 'DESIGN', label: 'Дизайн' },
  { value: 'MARKETING', label: 'Маркетинг' },
  { value: 'ANALYTICS', label: 'Аналитика' },
  { value: 'BUSINESS', label: 'Бизнес' },
  { value: 'FOREIGN_LANGUAGES', label: 'Иностранные языки' },
];

export default function CourseCreatePage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [tag, setTag] = useState('');
  const [description, setDescription] = useState('');
  const [titleError, setTitleError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  function handleBackClick() {
    navigate(-1);
  }

  function handleCancelClick() {
    navigate(-1);
  }

  function handleTitleChange(e) {
    setTitle(e.target.value);
    if (titleError) {
      setTitleError('');
    }
  }

  function handleTagChange(e) {
    setTag(e.target.value);
  }

  function handleDescriptionChange(e) {
    setDescription(e.target.value);
  }

    async function handleSubmit(e) {
    e.preventDefault();

    if (!title.trim()) {
      setTitleError('Незаполнено обязательное поле: Название');
      return;
    }

    try {
      setIsLoading(true);
      console.log('1. Отправляем запрос на создание курса...');

      const response = await createCourse({
        title: title.trim(),
        description: description.trim(),
        tag: tag || 'PROGRAMMING_AND_IT',
      });

      console.log('2. Ответ сервера:', response);

      const newCourseId = response?.courseId || response?.id;
      console.log('3. Определённый courseId:', newCourseId);

      if (newCourseId) {
        navigate(`/course/edit/${newCourseId}`);
      } else {
        alert('Курс создан, но ID не получен из ответа. Ответ: ' + JSON.stringify(response));
      }
    } catch (error) {
      console.error('Ошибка в handleSubmit:', error);
      alert(error.message || 'Ошибка создания курса');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <div className={styles.titleGroup}>
          <h1 className={styles.pageTitle}>Создание курса</h1>
          <span className={styles.draftBadge}>Черновик</span>
        </div>
        <button
          type="button"
          className={styles.backButton}
          onClick={handleBackClick}
        >
          Назад
        </button>
      </div>

      <div className={styles.whiteCard}>
        <h2 className={styles.sectionTitle}>Основная информация</h2>

        <form className={styles.form} onSubmit={handleSubmit} noValidate>
          <div className={styles.field}>
            <label className={styles.label}>
              Название курса<span className={styles.requiredStar}>*</span>
            </label>
            <input
              type="text"
              placeholder="Название курса"
              value={title}
              onChange={handleTitleChange}
              className={`${styles.input} ${titleError ? styles.hasError : ''}`}
            />
            {titleError && (
              <span className={styles.errorText}>{titleError}</span>
            )}
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Категория курса</label>
            <select
              value={tag}
              onChange={handleTagChange}
              className={`${styles.select} ${!tag ? styles.isPlaceholder : ''}`}
            >
              <option value="" disabled>
                Выберите категорию курса
              </option>
              {CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Описание курса</label>
            <textarea
              placeholder="Введите описание курса"
              value={description}
              onChange={handleDescriptionChange}
              className={styles.textarea}
            />
          </div>

          <div className={styles.buttonGroup}>
            <button
              type="submit"
              className={styles.primaryButton}
              disabled={isLoading}
            >
              Сохранить черновик
            </button>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={handleCancelClick}
            >
              Отмена
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}