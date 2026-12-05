import { useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { getViewCourse, getViewModule } from '../api/courseViewApi';
import styles from '../styles/CourseProgram.module.scss';
const byOrder = (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0);

function plural(n, forms) {
  const mod10 = n % 10;
  const mod100 = n % 100;
  if (mod10 === 1 && mod100 !== 11) return forms[0];
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 10 || mod100 >= 20)) return forms[1];
  return forms[2];
}

function buildItems(detail) {
  const lessons = [...(detail?.lessons || [])].sort(byOrder).map((lesson, i) => ({
    id: lesson.id,
    kind: 'lesson',
    label: `Урок ${i + 1}. ${lesson.title}`,
    done: Boolean(lesson.completed),
  }));

  const tests = [...(detail?.tests || [])].sort(byOrder).map((test, i) => ({
    id: test.id,
    kind: 'test',
    label: `Тест ${i + 1}. ${test.title}`,
    done: Boolean(test.completed || test.passed),
  }));

  return [...lessons, ...tests];
}

function buildInfo(items) {
  const lessonsCount = items.filter((item) => item.kind === 'lesson').length;
  const testsCount = items.length - lessonsCount;
  const parts = [];

  if (lessonsCount) {
    parts.push(`${lessonsCount} ${plural(lessonsCount, ['урок', 'урока', 'уроков'])}`);
  }
  if (testsCount) {
    parts.push(`${testsCount} ${plural(testsCount, ['тест', 'теста', 'тестов'])}`);
  }

  return parts.join(' + ');
}

export default function CourseProgram() {
  const { courseId } = useParams();
  const [searchParams] = useSearchParams();
  const mode = searchParams.get('mode');
  const navigate = useNavigate();

  const [course, setCourse] = useState(null);
  const [moduleItems, setModuleItems] = useState({});
  const [openModuleId, setOpenModuleId] = useState(null);
  const [activeTab, setActiveTab] = useState('course');
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let isCancelled = false;

    async function loadProgram() {
      try {
        const data = await getViewCourse(courseId, mode);
        const modules = [...(data.modules || [])].sort(byOrder);
        const results = await Promise.allSettled(
          modules.map((module) => getViewModule(module.id, mode))
        );
        if (isCancelled) return;

        const items = {};
        modules.forEach((module, i) => {
          items[module.id] = results[i].status === 'fulfilled' ? buildItems(results[i].value) : [];
        });

        setCourse({ ...data, modules });
        setModuleItems(items);
        setOpenModuleId(modules[0]?.id ?? null);
      } catch (err) {
        if (isCancelled) return;
        console.error('Ошибка загрузки курса:', err);
        setError('Не удалось загрузить курс');
      } finally {
        if (!isCancelled) setIsLoading(false);
      }
    }

    loadProgram();

    return () => {
      isCancelled = true;
    };
  }, [courseId, mode]);

  const handleWatch = (item) => {
  const path = item.kind === 'test' ? `/test/${item.id}` : `/lesson/${item.id}`;
  const params = new URLSearchParams();
  if (mode) params.set('mode', mode);
  params.set('course', courseId);
  navigate(`${path}?${params.toString()}`);
};

  const handleToggleModule = (moduleId) => {
    setOpenModuleId((current) => (current === moduleId ? null : moduleId));
  };

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <h1 className={styles.title}>Курс: {course?.title || ''}</h1>
        <button type="button" className={styles.backButton} onClick={() => navigate('/profile')}>
          Назад
        </button>
      </div>

      <div className={styles.tabs}>
        <button
          type="button"
          className={`${styles.tab} ${activeTab === 'course' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('course')}
        >
          Курс
        </button>
        <button
          type="button"
          className={`${styles.tab} ${activeTab === 'chat' ? styles.tabActive : ''}`}
          onClick={() => setActiveTab('chat')}
        >
          Чат курса
        </button>
      </div>

      {isLoading && <p className={styles.message}>Загрузка...</p>}
      {error && <p className={styles.error}>{error}</p>}

      {!isLoading && !error && activeTab === 'chat' && (
        <p className={styles.message}>Чат курса скоро появится.</p>
      )}

      {!isLoading && !error && activeTab === 'course' && (
        <>
          <h2 className={styles.sectionTitle}>Программа курса</h2>

          {course?.modules.length === 0 && (
            <p className={styles.message}>В курсе пока нет модулей.</p>
          )}

          <div className={styles.modulesList}>
            {course?.modules.map((module, index) => {
              const items = moduleItems[module.id] || [];
              const isOpen = openModuleId === module.id;
              const info = buildInfo(items);

              return (
                <div key={module.id} className={styles.moduleCard}>
                  <div
                    className={`${styles.moduleHeader} ${isOpen ? styles.moduleHeaderOpen : ''}`}
                    onClick={() => handleToggleModule(module.id)}
                  >
                    <div>
                      <h3 className={styles.moduleTitle}>
                        Модуль {index + 1}. {module.title}
                      </h3>
                      {!isOpen && info && <p className={styles.moduleInfo}>{info}</p>}
                    </div>

                    <svg
                      className={`${styles.arrow} ${isOpen ? styles.arrowOpen : ''}`}
                      width="24"
                      height="24"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <polyline points="6 9 12 15 18 9" />
                    </svg>
                  </div>

                  {isOpen && items.length > 0 && (
                    <div className={styles.lessonsList}>
                      {items.map((item) => (
                        <div key={`${item.kind}-${item.id}`} className={styles.lessonRow}>
                          <div className={styles.lessonLeft}>
                            <span
                              className={`${styles.dot} ${item.done ? styles.dotDone : styles.dotTodo}`}
                            />
                            <span className={styles.lessonLabel}>{item.label}</span>
                          </div>
                          <button
                            type="button"
                            className={styles.watchButton}
                            onClick={() => handleWatch(item)}
                          >
                            Смотреть
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}