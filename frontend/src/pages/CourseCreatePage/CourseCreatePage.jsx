import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { createCourse } from '../../api/courseApi';
import styles from './CourseCreatePage.module.scss';

export default function CourseCreatePage() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [tag, setTag] = useState('PROGRAMMING_AND_IT');
  const [titleError, setTitleError] = useState('');
  const [apiError, setApiError] = useState('');
  const [loading, setLoading] = useState(false);

  function handleTitleChange(event) {
    setTitle(event.target.value);
    if (titleError) setTitleError('');
    if (apiError) setApiError('');
  }

  function handleDescriptionChange(event) {
    setDescription(event.target.value);
  }

  function handleTagChange(event) {
    setTag(event.target.value);
  }

  function handleBack() {
    navigate('/profile');
  }

  function handleCancel() {
    navigate('/profile');
  }

  async function handleSaveDraft() {
    if (!title.trim()) {
      setTitleError('Незаполнено обязательное поле: Название');
      return;
    }

    setLoading(true);
    setApiError('');

    try {
      const payload = {
        title: title.trim(),
        description: description.trim(),
        tag: tag,
      };

      const result = await createCourse(payload);
      const newCourseId = result.courseId || result.id;

      if (newCourseId) {
        navigate(`/course/edit/${newCourseId}`);
      } else {
        navigate('/profile');
      }
    } catch (err) {
      setApiError(err.message || 'Ошибка сохранения черновика');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className={styles.container}>
      <header className={styles.pageHeader}>
        <div className={styles.titleGroup}>
          <h1 className={styles.pageTitle}>Создание курса</h1>
          <span className={styles.draftBadge}>Черновик</span>
        </div>
        <button type="button" className={styles.backButton} onClick={handleBack}>
          Назад
        </button>
      </header>

      <div className={styles.whiteCard}>
        <h2 className={styles.sectionTitle}>Основная информация</h2>

        <div className={styles.form}>
          <div className={styles.field}>
            <label className={styles.label}>
              Название курса
              <span className={styles.requiredStar}>*</span>
            </label>
            <input
              type="text"
              className={`${styles.input} ${titleError ? styles.hasError : ''}`}
              placeholder="Название курса"
              value={title}
              onChange={handleTitleChange}
              disabled={loading}
            />
            {titleError && <span className={styles.errorText}>{titleError}</span>}
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Категория курса</label>
            <select
              className={`${styles.select} ${!tag ? styles.isPlaceholder : ''}`}
              value={tag}
              onChange={handleTagChange}
              disabled={loading}
            >
              <option value="PROGRAMMING_AND_IT">Программирование и IT</option>
              <option value="MATHEMATICS_AND_EXACT_SCIENCES">Математика и точные науки</option>
              <option value="BUSINESS_AND_CAREER">Бизнес и карьера</option>
              <option value="DESIGN_AND_CREATIVITY">Дизайн и творчество</option>
              <option value="LANGUAGES_AND_HUMANITIES">Языки и гуманитарные науки</option>
              <option value="PERSONAL_GROWTH_AND_HOBBIES">Личностный рост и хобби</option>
            </select>
          </div>

          <div className={styles.field}>
            <label className={styles.label}>Описание курса</label>
            <textarea
              className={styles.textarea}
              placeholder="Введите описание курса"
              value={description}
              onChange={handleDescriptionChange}
              disabled={loading}
            />
          </div>

          {apiError && <span className={styles.errorText}>{apiError}</span>}

          <div className={styles.buttonGroup}>
            <button
              type="button"
              className={styles.primaryButton}
              onClick={handleSaveDraft}
              disabled={loading}
            >
              {loading ? 'Сохранение...' : 'Сохранить черновик'}
            </button>
            <button
              type="button"
              className={styles.cancelButton}
              onClick={handleCancel}
              disabled={loading}
            >
              Отмена
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
