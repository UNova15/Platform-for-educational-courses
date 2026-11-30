import { useState } from 'react';
import { Link } from 'react-router-dom';
import { fetchProfileData, getAccount, usePageData } from '../api/profile';
import { MailIcon } from '../components/modals/shared/icons';
import '../styles/Profile.scss';

function CourseSection({ title, courses, learning = false }) {
  const [expanded, setExpanded] = useState(false);
  if (!courses.length) return null;

  return (
    <section className="profile-courses">
      <h2 className="section-title">{title}</h2>
      <div className="my-courses-grid">
        {(expanded ? courses : courses.slice(0, 3)).map((course) => (
          <article key={course.id} className="my-course-card">
            <div className="card-image" />
            <div className="card-content">
              <div className="card-title">
                {learning ? <Link to={`/program/${course.id}`}>{course.title}</Link> : course.title}
              </div>
              {learning ? (
                course.progress !== undefined && (
                  <div className="progress-container">
                    <div className="progress-header">
                      <span>Прогресс</span>
                      <span>{course.progress}%</span>
                    </div>
                    <div className="progress-bar-bg">
                      <div className="progress-bar-fill" style={{ width: `${course.progress}%` }} />
                    </div>
                  </div>
                )
              ) : (
                <div className="tags-row">
                  <Link className="tag" to={`/program/${course.id}/owned`}>
                    Редактировать
                  </Link>
                  <Link className="tag" to={`/stats/${course.id}`}>
                    Статистика
                  </Link>
                </div>
              )}
            </div>
          </article>
        ))}
      </div>
      {courses.length > 3 && (
        <button className="btn-main-action" onClick={() => setExpanded(!expanded)}>
          {expanded ? 'Свернуть' : 'Смотреть все'}
        </button>
      )}
    </section>
  );
}

function ProfileContent({ account, onLoginClick }) {
  const { data, error, loading } = usePageData(account.sub, fetchProfileData);
  const courses = data?.courses ?? [];
  const owned = data?.owned ?? [];
  const hasProgress = courses.every((course) => course.completedLessons !== undefined);
  const completed = courses.reduce((total, course) => total + (course.completedLessons ?? 0), 0);
  const lessons = courses.reduce((total, course) => total + (course.totalLessons ?? 0), 0);

  return (
    <div className="profile-page">
      <div className="profile-greeting">
        <h1>Привет, {account.login}!</h1>
        <p>Продолжай учиться и добиваться новых целей!</p>
      </div>
      <div className="profile-top-section">
        <div className="stats-grid">
          {[
            ['Мои курсы', data ? owned.length : '—'],
            [
              'Пройдено уроков',
              data && hasProgress ? completed : '—',
              data && hasProgress ? `из ${lessons}` : '',
            ],
            ['Сертификаты', '—'],
            ['Достижения', '—'],
          ].map(([label, value, detail]) => (
            <div className="stat-card" key={label}>
              <span className="stat-label">{label}</span>
              <span className="stat-value">{value}</span>
              {detail && <span className="stat-sub">{detail}</span>}
            </div>
          ))}
        </div>
        <div className="profile-right-col">
          <div className="user-card">
            <div className="profile-avatar-large" aria-hidden="true">
              {account.login?.[0]?.toUpperCase()}
            </div>
            <div className="profile-contacts">
              <div className="user-name">{account.login}</div>
              <dl className="profile-contact-list">
                <div>
                  <dt>
                    <MailIcon />
                    Email
                  </dt>
                  <dd>{account.email ?? '—'}</dd>
                </div>
                <div>
                  <dt>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                      <path d="M7 3H4a1 1 0 0 0-1 1c0 9.4 7.6 17 17 17a1 1 0 0 0 1-1v-3l-5-2-2 2a14 14 0 0 1-7-7l2-2z" />
                    </svg>
                    Телефон
                  </dt>
                  <dd>—</dd>
                </div>
                <div>
                  <dt>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" aria-hidden="true">
                      <rect x="3" y="5" width="18" height="16" rx="2" />
                      <path d="M7 3v4m10-4v4M3 10h18" />
                    </svg>
                    Дата регистрации
                  </dt>
                  <dd>
                    {account.registeredAt
                      ? new Date(account.registeredAt).toLocaleDateString('ru-RU')
                      : '—'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
          <div className="create-course-action">
            <Link className="btn-create-course" to="/program/new/owned">
              Создать курс
            </Link>
          </div>
        </div>
      </div>
      {loading && <p role="status">Загрузка курсов…</p>}
      {error && <p role="alert">{error.message}</p>}
      {[401, 403].includes(error?.status) && (
        <button className="btn-main-action" onClick={onLoginClick}>
          Войти снова
        </button>
      )}
      {data && !courses.length && !owned.length && <p>У вас пока нет курсов.</p>}
      <CourseSection title="Продолжить обучение" courses={courses} learning />
      <CourseSection
        title="Мои курсы"
        courses={owned.filter(({ status }) => status === 'PUBLISHED')}
      />
      <CourseSection
        title="Неопубликованные курсы"
        courses={owned.filter(({ status }) => status === 'DRAFT')}
      />
      <CourseSection
        title="Архивные курсы"
        courses={owned.filter(({ status }) => status === 'ARCHIVED')}
      />
      <Link className="btn-main-action" to="/#courses-section">
        Найти курс
      </Link>
    </div>
  );
}

export default function Profile({ onLoginClick }) {
  const account = getAccount();
  return account ? (
    <ProfileContent
      key={localStorage.getItem('accessToken')}
      account={account}
      onLoginClick={onLoginClick}
    />
  ) : (
    <div className="profile-page">
      <h1>Профиль</h1>
      <button className="btn-main-action" onClick={onLoginClick}>
        Войти
      </button>
    </div>
  );
}
