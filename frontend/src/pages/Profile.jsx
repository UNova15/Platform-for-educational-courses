import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import '../styles/Profile.scss';
import Container from '../components/layout/Container/Container';
import {
  getOwnedCourses,
  getLearningCourses,
  publishCourse,
  archiveCourse,
} from '../api/profileApi';
import { loadCourseStats } from '../api/progressApi';

const EMPTY_COURSE_MESSAGE =
  'Курс не может быть опубликован, так как он пустой. Добавьте в него хотя бы один модуль и урок перед публикацией.';

const Profile = () => {
  const navigate = useNavigate();

  const [ownedCourses, setOwnedCourses] = useState([]);
  const [learningCourses, setLearningCourses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionId, setActionId] = useState(null);
  const [courseStats, setCourseStats] = useState({});
  const [modalData, setModalData] = useState({
    isOpen: false,
    title: '',
    message: '',
    courseId: null,
  });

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

  useEffect(() => {
    let isCancelled = false;

    Promise.allSettled([getOwnedCourses(), getLearningCourses()]).then(
      ([ownedResult, learningResult]) => {
        if (isCancelled) return;

        if (ownedResult.status === 'fulfilled' && Array.isArray(ownedResult.value)) {
          setOwnedCourses(ownedResult.value);
        }
        if (learningResult.status === 'fulfilled' && Array.isArray(learningResult.value)) {
          setLearningCourses(learningResult.value);
        }
        if (ownedResult.status === 'rejected' && learningResult.status === 'rejected') {
          setError('Не удалось загрузить данные профиля');
        }

        setIsLoading(false);
      }
    );

    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    if (learningCourses.length === 0) return undefined;
    let isCancelled = false;

    Promise.all(
      learningCourses.map((c) =>
        loadCourseStats(c.id)
          .then((s) => [c.id, s])
          .catch(() => [c.id, null])
      )
    ).then((entries) => {
      if (isCancelled) return;
      setCourseStats(Object.fromEntries(entries.filter(([, s]) => s)));
    });

    return () => {
      isCancelled = true;
    };
  }, [learningCourses]);

  const openOwnerCourse = (courseId) => navigate(`/course/view/${courseId}?mode=owner`);
  const openLearningCourse = (courseId) => navigate(`/course/view/${courseId}`);

  const handleCardKeyDown = (e, openCourse) => {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault();
      openCourse();
    }
  };

  const closeModal = () => setModalData((prev) => ({ ...prev, isOpen: false }));

  const handlePublish = async (courseId) => {
    try {
      setActionId(courseId);
      await publishCourse(courseId);
      setOwnedCourses((prev) =>
        prev.map((c) => (c.id === courseId ? { ...c, status: 'PUBLISHED' } : c))
      );
    } catch (err) {
      const message = err?.message || '';
      const isEmptyCourse = !message || message.includes('400');
      setModalData({
        isOpen: true,
        title: 'Нельзя опубликовать курс',
        message: isEmptyCourse ? EMPTY_COURSE_MESSAGE : message,
        courseId,
      });
    } finally {
      setActionId(null);
    }
  };

  const handleArchive = async (courseId) => {
    if (!window.confirm('Перенести курс в архив?')) return;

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

  const isCourseCompleted = (courseId) => {
    const s = courseStats[courseId];
    return Boolean(s) && s.total > 0 && s.done >= s.total;
  };

  const activeCourses = learningCourses.filter((c) => !isCourseCompleted(c.id));
  const completedCourses = learningCourses.filter((c) => isCourseCompleted(c.id));

  const statsList = Object.values(courseStats);

  const stats = {
    newCourses: activeCourses.length,
    completedLessons: statsList.reduce((sum, s) => sum + s.done, 0),
    totalLessons: statsList.reduce((sum, s) => sum + s.total, 0),
    certificates: 0,
    achievements: 0,
  };

  const renderLearningCard = (course) => {
    const completed = isCourseCompleted(course.id);
    const progress = courseStats[course.id]?.percent ?? course.progress ?? 0;

    return (
      <div
        key={course.id}
        className="course-card"
        role="button"
        tabIndex={0}
        style={{ cursor: 'pointer' }}
        onClick={() => openLearningCourse(course.id)}
        onKeyDown={(e) => handleCardKeyDown(e, () => openLearningCourse(course.id))}
      >
        <div className="course-image-placeholder" />
        <div className="course-info">
          <div className="course-title">{course.title}</div>
          <div className="progress-container">
            <div className="progress-header">
              <span>Прогресс</span>
              <span>{progress}%</span>
            </div>
            <div className="progress-bar-bg">
              <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
            </div>
            <button
              type="button"
              className="btn-continue-small"
              onClick={(e) => {
                e.stopPropagation();
                openLearningCourse(course.id);
              }}
            >
              {completed ? 'Открыть' : 'Продолжить'}
            </button>
          </div>
        </div>
      </div>
    );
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
              <span className="stat-value">{stats.completedLessons}</span>
              <span className="stat-sub">из {stats.totalLessons}</span>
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
            {activeCourses.length > 0 && (
              <>
                <h2 className="section-title">Продолжить обучение</h2>
                <div className="courses-grid" style={{ marginBottom: '40px' }}>
                  {activeCourses.map(renderLearningCard)}
                </div>
              </>
            )}

            {completedCourses.length > 0 && (
              <>
                <h2 className="section-title">Завершённые курсы</h2>
                <div className="courses-grid" style={{ marginBottom: '40px' }}>
                  {completedCourses.map(renderLearningCard)}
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
                    <div
                      key={course.id}
                      className="my-course-card"
                      role="button"
                      tabIndex={0}
                      style={{ cursor: 'pointer' }}
                      onClick={() => openOwnerCourse(course.id)}
                      onKeyDown={(e) => handleCardKeyDown(e, () => openOwnerCourse(course.id))}
                    >
                      <div className="card-image" />
                      <div className="card-content">
                        <div className="card-title">{course.title}</div>
                        <div className="card-actions-col">
                          <button
                            type="button"
                            className="card-btn-pill"
                            onClick={(e) => {
                              e.stopPropagation();
                              navigate(`/course/edit/${course.id}`);
                            }}
                          >
                            Редактировать
                          </button>
                          <button
                            type="button"
                            className="card-btn-pill"
                            disabled={actionId === course.id}
                            onClick={(e) => {
                              e.stopPropagation();
                              handleArchive(course.id);
                            }}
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
                        <div className="card-title">{course.title || 'Название курса'}</div>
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

      {modalData.isOpen && (
        <div className="modal-overlay" onClick={closeModal}>
          <div className="modal-window" onClick={(e) => e.stopPropagation()}>
            <div className="modal-icon-alert">!</div>
            <h3 className="modal-title">{modalData.title}</h3>
            <p className="modal-message">{modalData.message}</p>
            <div className="modal-actions">
              <button
                type="button"
                className="modal-btn-primary"
                onClick={() => navigate(`/course/edit/${modalData.courseId}`)}
              >
                Перейти в редактор
              </button>
              <button type="button" className="modal-btn-secondary" onClick={closeModal}>
                Закрыть
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
