import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Profile.scss';
import Container from '../components/layout/Container/Container';
import {
  getOwnedCourses,
  getLearningCourses,
  publishCourse,
  archiveCourse,
} from '../api/profileApi';

const Profile = () => {
  const navigate = useNavigate();

  const [ownedCourses, setOwnedCourses] = useState([]);
  const [learningCourses, setLearningCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionId, setActionId] = useState(null);

  const user = {
    firstName: 'Кирилл',
    lastName: 'Кречетов Кирилл Евгеньевич',
    email: 'kirill@example.com',
    phone: '+7 (999) 123-45-67',
    registrationDate: '12.05.2023',
  };

  const schedule = [
    {
      id: 1,
      day: 'Пн',
      time: '10:00',
      title: 'Аналитика в Data Science',
      type: 'Практическое занятие',
    },
    {
      id: 2,
      day: 'Ср',
      time: '12:30',
      title: 'Аналитика в Data Science',
      type: 'Практическое занятие',
    },
    {
      id: 3,
      day: 'Пт',
      time: '15:00',
      title: 'Аналитика в Data Science',
      type: 'Практическое занятие',
    },
  ];

  const fetchProfileData = async () => {
    try {
      setIsLoading(true);
      setError(null);

      const [ownedData, learningData] = await Promise.allSettled([
        getOwnedCourses(),
        getLearningCourses(),
      ]);

      if (ownedData.status === 'fulfilled' && Array.isArray(ownedData.value)) {
        setOwnedCourses(ownedData.value);
      }

      if (learningData.status === 'fulfilled' && Array.isArray(learningData.value)) {
        setLearningCourses(learningData.value);
      }
    } catch (err) {
      console.error('Ошибка загрузки профиля:', err);
      setError('Не удалось загрузить данные профиля');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProfileData();
  }, []);

  const handlePublish = async (courseId) => {
    try {
      setActionId(courseId);
      await publishCourse(courseId);
      setOwnedCourses((prev) =>
        prev.map((c) => (c.id === courseId ? { ...c, status: 'PUBLISHED' } : c))
      );
    } catch (err) {
      alert(`Ошибка публикации: ${err.message || 'Попробуйте позже'}`);
    } finally {
      setActionId(null);
    }
  };

  const handleArchive = async (courseId) => {
    const isConfirmed = window.confirm('Перенести курс в архив?');
    if (!isConfirmed) return;

    try {
      setActionId(courseId);
      await archiveCourse(courseId);
      setOwnedCourses((prev) => prev.filter((c) => c.id !== courseId));
    } catch (err) {
      alert(`Ошибка архивации: ${err.message || 'Попробуйте позже'}`);
    } finally {
      setActionId(null);
    }
  };

  const publishedCourses = ownedCourses.filter((c) => c.status === 'PUBLISHED');
  const draftCourses = ownedCourses.filter((c) => c.status === 'DRAFT' || !c.status);

  const stats = {
    newCourses: learningCourses.length,
    completedCourses: 0,
    certificates: 0,
    achievements: 0,
  };

  return (
    <div className="profile-page">
      <Container>
        <div className="profile-greeting">
          <h1>Привет, {user.firstName}!</h1>
          <p>Продолжай учиться и добиваться новых целей!</p>
        </div>

        <div className="profile-top-section">
          <div className="stats-grid">
            <div className="stat-card">
              <span className="stat-label">Мои курсы</span>
              <span className="stat-value">{stats.newCourses}</span>
              <span className="stat-sub">Активных курса</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Пройдено уроков</span>
              <span className="stat-value">{stats.completedCourses}</span>
              <span className="stat-sub">из 0</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Сертификаты</span>
              <span className="stat-value">{stats.certificates}</span>
              <span className="stat-sub">Получено</span>
            </div>
            <div className="stat-card">
              <span className="stat-label">Достижения</span>
              <span className="stat-value">{stats.achievements}</span>
              <span className="stat-sub">Баллов</span>
            </div>
          </div>

          <div className="profile-right-col">
            <div className="user-card">
              <div className="profile-avatar-large">
                <img src="https://i.pravatar.cc/150?img=11" alt="Avatar" />
              </div>
              <div className="profile-contacts">
                <div className="user-name">{user.lastName}</div>
                <span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z" />
                    <polyline points="22,6 12,13 2,6" />
                  </svg>
                  Email: {user.email}
                </span>
                <span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z" />
                  </svg>
                  Телефон: {user.phone}
                </span>
                <span>
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor">
                    <rect x="3" y="4" width="18" height="18" rx="2" ry="2" />
                    <line x1="16" y1="2" x2="16" y2="6"></line>
                    <line x1="8" y1="2" x2="8" y2="6"></line>
                    <line x1="3" y1="10" x2="21" y2="10"></line>
                  </svg>
                  Дата регистрации: {user.registrationDate}
                </span>
              </div>
            </div>
            <div className="create-course-action">
              <button
                type="button"
                className="btn-create-course"
                onClick={() => navigate('/course/create')}
              >
                Создать курс
              </button>
            </div>
          </div>
        </div>

        {error && <div style={{ color: 'red', margin: '20px 0' }}>{error}</div>}

        {!isLoading && (
          <>
            {learningCourses.length > 0 && (
              <>
                <h2 className="section-title">Продолжить обучение</h2>
                <div className="courses-grid" style={{ marginBottom: '40px' }}>
                  {learningCourses.map((course) => {
                    const progress = course.progress || 0;
                    return (
                      <div key={course.id} className="course-card">
                        <div className="course-image-placeholder" />
                        <div className="course-info">
                          <div className="course-title">{course.title}</div>
                          <div className="progress-container">
                            <div className="progress-header">
                              <span>Прогресс</span>
                              <span>{progress}%</span>
                            </div>
                            <div className="progress-bar-bg">
                              <div
                                className="progress-bar-fill"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <button
                              type="button"
                              className="btn-continue-small"
                              onClick={() => navigate(`/lesson`)}
                            >
                              Продолжить
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {learningCourses.length > 0 && schedule.length > 0 && (
              <>
                <h2 className="section-title">Ближайшие занятия</h2>
                <div className="lessons-list">
                  {schedule.map((lesson) => (
                    <div key={lesson.id} className="lesson-item">
                      <div className="lesson-date">
                        <span className="date-day">{lesson.day}</span>
                        <span className="date-time">{lesson.time}</span>
                      </div>
                      <div className="lesson-info">
                        <span className="lesson-title">{lesson.title}</span>
                        <span className="lesson-sub">{lesson.type}</span>
                      </div>
                      <button type="button" className="btn-outline-small">
                        Подключиться
                      </button>
                    </div>
                  ))}
                </div>
              </>
            )}

            {publishedCourses.length > 0 && (
              <>
                <h2 className="section-title">Мои курсы</h2>
                <div className="my-courses-grid">
                  {publishedCourses.map((course) => (
                    <div key={course.id} className="my-course-card">
                      <div className="card-image" />
                      <div className="card-content">
                        <div className="card-title">{course.title}</div>
                        <div className="card-actions-col">
                          <button
                            type="button"
                            className="card-btn-pill"
                            onClick={() => navigate(`/course/edit/${course.id}`)}
                          >
                            Редактировать
                          </button>
                          <button
                            type="button"
                            className="card-btn-pill"
                            disabled={actionId === course.id}
                            onClick={() => handleArchive(course.id)}
                          >
                            {actionId === course.id ? 'В архив...' : 'В архив'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
                <button type="button" className="btn-show-all">
                  Смотреть еще
                </button>
              </>
            )}

            {draftCourses.length > 0 && (
              <>
                <h2 className="section-title">Неопубликованные курсы</h2>
                <div className="my-courses-grid">
                  {draftCourses.map((course) => (
                    <div key={course.id} className="unpublished-card">
                      <div className="card-image" />
                      <div className="card-content">
                        <div className="card-title">
                          {course.title || 'Название курса'}
                        </div>
                        <div className="card-actions-col">
                          <button
                            type="button"
                            className="card-btn-pill"
                            onClick={() => navigate(`/course/edit/${course.id}`)}
                          >
                            Редактировать
                          </button>
                          <button
                            type="button"
                            className="card-btn-pill"
                            disabled={actionId === course.id}
                            onClick={() => handlePublish(course.id)}
                          >
                            {actionId === course.id ? 'Публикация...' : 'Опубликовать'}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </Container>
    </div>
  );
};

export default Profile;