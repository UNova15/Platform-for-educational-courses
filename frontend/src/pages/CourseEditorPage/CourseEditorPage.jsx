import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  getCourseById,
  createModule,
  updateModule,
  deleteModule,
  publishModule,
  createLesson,
  updateLesson,
  publishLesson,
  deleteLesson,
  createTest,
  updateTest,
  publishTest,
  deleteTest,
} from '../../api/courseApi';
import { getViewModule } from '../../api/courseViewApi';
import styles from './CourseEditorPage.module.scss';

const byOrder = (a, b) => (a.orderIndex ?? 0) - (b.orderIndex ?? 0);

function normalizeLesson(lesson, moduleId) {
  return {
    id: lesson.id,
    moduleId: String(moduleId),
    title: lesson.title || '',
    description: lesson.description || '',
    content: lesson.content || '',
    orderIndex: lesson.orderIndex ?? 0,
    status: lesson.status || null,
  };
}

function normalizeTest(test, moduleId) {
  const question = [...(test.questions || [])].sort(byOrder)[0];
  const options = [...(question?.options || [])].sort(byOrder).map((opt, i) => ({
    id: opt.id ?? `${test.id}-${i}`,
    text: opt.text || '',
    isCorrect: Boolean(opt.isCorrect),
  }));

  return {
    tempId: `srv-${test.id}`,
    id: test.id,
    moduleId: String(moduleId),
    title: test.title || '',
    description: test.description || '',
    orderIndex: test.orderIndex ?? 0,
    status: test.status || null,
    type: question?.type === 'MULTIPLE_CHOICE' ? 'MULTIPLE' : 'SINGLE',
    options:
      options.length >= 2
        ? options
        : [
            { id: `${test.id}-a`, text: '', isCorrect: true },
            { id: `${test.id}-b`, text: '', isCorrect: false },
          ],
    error: '',
  };
}

function buildTestPayload(test, orderIndex) {
  return {
    title: test.title.trim(),
    description: test.description.trim(),
    orderIndex,
    questions: [
      {
        title: test.title.trim(),
        orderIndex: 0,
        type: test.type === 'SINGLE' ? 'SINGLE_CHOICE' : 'MULTIPLE_CHOICE',
        options: test.options.map((opt, idx) => ({
          text: opt.text.trim() || `Вариант ${idx + 1}`,
          isCorrect: opt.isCorrect,
          orderIndex: idx,
        })),
      },
    ],
  };
}

function StatusBadge({ status }) {
  if (!status) return null;
  const isPublished = status === 'PUBLISHED';
  return (
    <span
      className={`${styles.statusBadge} ${isPublished ? styles.statusPublished : styles.statusDraft}`}
    >
      {isPublished ? 'Опубликован' : 'Черновик'}
    </span>
  );
}

function EditIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#8257e5" strokeWidth="2">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
    </svg>
  );
}

function TrashIcon({ size = 20 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2">
      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
    </svg>
  );
}

export default function CourseEditorPage() {
  const { courseId } = useParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState('Модуль');

  const [modules, setModules] = useState([]);
  const [isModuleFormVisible, setIsModuleFormVisible] = useState(false);
  const [editingModuleId, setEditingModuleId] = useState(null);
  const [moduleTitle, setModuleTitle] = useState('');
  const [moduleDesc, setModuleDesc] = useState('');
  const [moduleError, setModuleError] = useState('');

  const [selectedModuleId, setSelectedModuleId] = useState('');
  const [lessons, setLessons] = useState([]);
  const [isLessonFormVisible, setIsLessonFormVisible] = useState(false);
  const [editingLessonId, setEditingLessonId] = useState(null);
  const [lessonTitle, setLessonTitle] = useState('');
  const [lessonDesc, setLessonDesc] = useState('');
  const [lessonContent, setLessonContent] = useState('');
  const [lessonError, setLessonError] = useState('');

  const [tests, setTests] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [pageError, setPageError] = useState('');

  useEffect(() => {
    if (!courseId) return;

    let isCancelled = false;

    async function loadCourseData() {
      try {
        const courseData = await getCourseById(courseId);
        const loadedModules = [...(courseData?.modules || [])].sort(byOrder);

        const details = await Promise.allSettled(
          loadedModules.map((m) => getViewModule(m.id, 'owner'))
        );
        if (isCancelled) return;

        const loadedLessons = [];
        const loadedTests = [];
        let hasFailedModule = false;

        loadedModules.forEach((m, i) => {
          if (details[i].status !== 'fulfilled') {
            hasFailedModule = true;
            return;
          }
          const detail = details[i].value;
          [...(detail?.lessons || [])]
            .sort(byOrder)
            .forEach((l) => loadedLessons.push(normalizeLesson(l, m.id)));
          [...(detail?.tests || [])]
            .sort(byOrder)
            .forEach((t) => loadedTests.push(normalizeTest(t, m.id)));
        });

        setModules(loadedModules);
        setLessons(loadedLessons);
        setTests(loadedTests);
        setSelectedModuleId((current) =>
          current || (loadedModules[0] ? String(loadedModules[0].id) : '')
        );
        if (hasFailedModule) {
          setPageError('Не удалось загрузить уроки и тесты некоторых модулей.');
        }
      } catch (err) {
        if (isCancelled) return;
        console.error('Ошибка при загрузке курса:', err);
        setPageError('Не удалось загрузить данные курса. Проверьте авторизацию.');
      }
    }

    loadCourseData();

    return () => {
      isCancelled = true;
    };
  }, [courseId]);

  function handleBackClick() {
    navigate('/profile');
  }

  function handleTabChange(tab) {
    setActiveTab(tab);
  }

  /* ---------- Модули ---------- */

  function resetModuleForm() {
    setIsModuleFormVisible(false);
    setEditingModuleId(null);
    setModuleTitle('');
    setModuleDesc('');
    setModuleError('');
  }

  function handleOpenAddModule() {
    setEditingModuleId(null);
    setModuleTitle('');
    setModuleDesc('');
    setModuleError('');
    setIsModuleFormVisible(true);
  }

  function handleEditModuleClick(m) {
    setEditingModuleId(m.id);
    setModuleTitle(m.title);
    setModuleDesc(m.description || '');
    setModuleError('');
    setIsModuleFormVisible(true);
  }

  async function persistModule() {
    const data = { title: moduleTitle.trim(), description: moduleDesc.trim() };

    if (editingModuleId) {
      const existing = modules.find((m) => m.id === editingModuleId);
      await updateModule(editingModuleId, { ...data, orderIndex: existing?.orderIndex ?? 0 });
      setModules((prev) => prev.map((m) => (m.id === editingModuleId ? { ...m, ...data } : m)));
      return editingModuleId;
    }

    const orderIndex = modules.length;
    const res = await createModule(courseId, { ...data, orderIndex });
    const id = res?.moduleId ?? res?.id;
    if (id == null) throw new Error('Сервер не вернул id модуля. Обновите страницу.');

    setModules((prev) => [...prev, { id, ...data, orderIndex, status: 'DRAFT' }]);
    setSelectedModuleId((current) => current || String(id));
    return id;
  }

  async function handleSaveModule() {
    if (!moduleTitle.trim()) {
      setModuleError('Незаполнено обязательное поле: Название');
      return;
    }
    try {
      setIsLoading(true);
      await persistModule();
      resetModuleForm();
    } catch (err) {
      alert(`Ошибка при сохранении модуля: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePublishModuleClick() {
    if (!moduleTitle.trim()) {
      setModuleError('Незаполнено обязательное поле: Название');
      return;
    }
    try {
      setIsLoading(true);
      const id = await persistModule();
      await publishModule(id);
      setModules((prev) => prev.map((m) => (m.id === id ? { ...m, status: 'PUBLISHED' } : m)));
      resetModuleForm();
    } catch (err) {
      alert(`Ошибка при публикации модуля: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeleteModuleClick(id) {
    if (!window.confirm('Удалить модуль?')) return;
    try {
      setIsLoading(true);
      await deleteModule(id);

      const remaining = modules.filter((m) => m.id !== id);
      setModules(remaining);
      setLessons((prev) => prev.filter((l) => String(l.moduleId) !== String(id)));
      setTests((prev) => prev.filter((t) => String(t.moduleId) !== String(id)));

      if (selectedModuleId === String(id)) {
        setSelectedModuleId(remaining[0] ? String(remaining[0].id) : '');
      }
      if (editingModuleId === id) {
        resetModuleForm();
      }
    } catch (err) {
      alert(`Ошибка при удалении модуля: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSelectModule(e) {
    setSelectedModuleId(e.target.value);
  }

  /* ---------- Уроки ---------- */

  function resetLessonForm() {
    setIsLessonFormVisible(false);
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonDesc('');
    setLessonContent('');
    setLessonError('');
  }

  function handleOpenAddLesson() {
    if (modules.length === 0) {
      alert('Сначала создайте хотя бы один модуль!');
      return;
    }
    if (!selectedModuleId) {
      setSelectedModuleId(String(modules[0].id));
    }
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonDesc('');
    setLessonContent('');
    setLessonError('');
    setIsLessonFormVisible(true);
  }

  function handleEditLessonClick(lesson) {
    setEditingLessonId(lesson.id);
    setLessonTitle(lesson.title || '');
    setLessonDesc(lesson.description || '');
    setLessonContent(lesson.content || '');
    setLessonError('');
    setIsLessonFormVisible(true);
  }

  async function persistLesson(moduleId) {
    const data = {
      title: lessonTitle.trim(),
      description: lessonDesc.trim(),
      content: lessonContent.trim(),
    };

    if (editingLessonId) {
      const existing = lessons.find((l) => l.id === editingLessonId);
      await updateLesson(editingLessonId, {
        ...data,
        type: 'TEXT',
        orderIndex: existing?.orderIndex ?? 0,
        mandatory: true,
      });
      setLessons((prev) => prev.map((l) => (l.id === editingLessonId ? { ...l, ...data } : l)));
      return editingLessonId;
    }

    const orderIndex = lessons.filter((l) => String(l.moduleId) === String(moduleId)).length;
    const res = await createLesson(moduleId, {
      ...data,
      type: 'TEXT',
      orderIndex,
      mandatory: true,
    });
    const id = res?.lessonId ?? res?.id;
    if (id == null) throw new Error('Сервер не вернул id урока. Обновите страницу.');

    setLessons((prev) => [
      ...prev,
      { id, moduleId: String(moduleId), ...data, orderIndex, status: 'DRAFT' },
    ]);
    return id;
  }

  async function handleSaveLesson() {
    if (!lessonTitle.trim()) {
      setLessonError('Незаполнено обязательное поле: Название');
      return;
    }
    const currentModuleId = selectedModuleId || (modules[0] && String(modules[0].id));
    if (!currentModuleId) {
      alert('Выберите модуль, к которому будет привязан урок!');
      return;
    }

    try {
      setIsLoading(true);
      await persistLesson(currentModuleId);
      resetLessonForm();
    } catch (err) {
      alert(`Ошибка при сохранении урока: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePublishLesson() {
    if (!lessonTitle.trim()) {
      setLessonError('Незаполнено обязательное поле: Название');
      return;
    }
    const currentModuleId = selectedModuleId || (modules[0] && String(modules[0].id));
    if (!currentModuleId) {
      alert('Выберите модуль, к которому будет привязан урок!');
      return;
    }

    try {
      setIsLoading(true);
      const id = await persistLesson(currentModuleId);
      await publishLesson(id);
      setLessons((prev) => prev.map((l) => (l.id === id ? { ...l, status: 'PUBLISHED' } : l)));
      resetLessonForm();
    } catch (err) {
      alert(`Ошибка при публикации урока: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeleteLesson(id) {
    if (!window.confirm('Удалить урок?')) return;
    try {
      setIsLoading(true);
      await deleteLesson(id);
      setLessons((prev) => prev.filter((l) => l.id !== id));
      if (editingLessonId === id) {
        resetLessonForm();
      }
    } catch (err) {
      alert(`Ошибка при удалении урока: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  /* ---------- Тесты ---------- */

  function handleAddTestCard() {
    if (modules.length === 0) {
      alert('Сначала создайте хотя бы один модуль для привязки теста!');
      return;
    }
    const targetModuleId = selectedModuleId || String(modules[0].id);
    const now = Date.now();
    const newTest = {
      tempId: now,
      id: null,
      moduleId: targetModuleId,
      title: '',
      description: '',
      orderIndex: 0,
      status: null,
      type: 'SINGLE',
      options: [
        { id: now + 1, text: '', isCorrect: true },
        { id: now + 2, text: '', isCorrect: false },
      ],
      error: '',
    };
    setTests((prev) => [...prev, newTest]);
  }

  function handleTestFieldChange(tempId, field, value) {
    setTests((prev) =>
      prev.map((item) => (item.tempId === tempId ? { ...item, [field]: value, error: '' } : item))
    );
  }

  function handleTestTypeChange(tempId, type) {
    setTests((prev) =>
      prev.map((item) => {
        if (item.tempId !== tempId) return item;
        const resetOptions = item.options.map((opt, i) => ({ ...opt, isCorrect: i === 0 }));
        return { ...item, type, options: resetOptions };
      })
    );
  }

  function handleAddTestOption(testTempId) {
    setTests((prev) =>
      prev.map((item) => {
        if (item.tempId !== testTempId) return item;
        return {
          ...item,
          options: [...item.options, { id: Date.now(), text: '', isCorrect: false }],
        };
      })
    );
  }

  function handleTestOptionTextChange(testTempId, optId, text) {
    setTests((prev) =>
      prev.map((item) => {
        if (item.tempId !== testTempId) return item;
        const nextOptions = item.options.map((opt) => (opt.id === optId ? { ...opt, text } : opt));
        return { ...item, options: nextOptions };
      })
    );
  }

  function handleToggleTestOptionCorrect(testTempId, optId) {
    setTests((prev) =>
      prev.map((item) => {
        if (item.tempId !== testTempId) return item;
        let nextOptions;
        if (item.type === 'SINGLE') {
          nextOptions = item.options.map((opt) => ({
            ...opt,
            isCorrect: opt.id === optId,
          }));
        } else {
          nextOptions = item.options.map((opt) =>
            opt.id === optId ? { ...opt, isCorrect: !opt.isCorrect } : opt
          );
        }
        return { ...item, options: nextOptions };
      })
    );
  }

  function handleDeleteTestOption(testTempId, optId) {
    setTests((prev) =>
      prev.map((item) => {
        if (item.tempId !== testTempId) return item;
        if (item.options.length <= 2) {
          alert('В вопросе должно быть минимум 2 варианта ответа!');
          return item;
        }
        return {
          ...item,
          options: item.options.filter((opt) => opt.id !== optId),
        };
      })
    );
  }

  async function persistTest(test) {
    if (!test.title.trim()) {
      setTests((prev) =>
        prev.map((t) =>
          t.tempId === test.tempId ? { ...t, error: 'Незаполнено обязательное поле: Название' } : t
        )
      );
      return null;
    }

    if (!test.options.some((opt) => opt.isCorrect)) {
      alert('Отметьте хотя бы один правильный ответ!');
      return null;
    }

    const targetModuleId = test.moduleId || selectedModuleId || (modules[0] && modules[0].id);
    if (!targetModuleId) {
      alert('Сначала создайте и выберите модуль для теста!');
      return null;
    }

    if (test.id) {
      await updateTest(test.id, buildTestPayload(test, test.orderIndex ?? 0));
      return test.id;
    }

    const orderIndex = tests.filter((t) => String(t.moduleId) === String(targetModuleId)).length;
    const res = await createTest(targetModuleId, buildTestPayload(test, orderIndex));
    const id = res?.testId ?? res?.id;
    if (id == null) throw new Error('Сервер не вернул id теста. Обновите страницу.');

    setTests((prev) =>
      prev.map((item) =>
        item.tempId === test.tempId ? { ...item, id, orderIndex, status: 'DRAFT' } : item
      )
    );
    return id;
  }

  async function handleSaveTest(test) {
    try {
      setIsLoading(true);
      const id = await persistTest(test);
      if (id) alert('Тест успешно сохранён!');
    } catch (err) {
      alert(`Ошибка сохранения теста: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePublishTest(test) {
    try {
      setIsLoading(true);
      const id = await persistTest(test);
      if (!id) return;
      await publishTest(id);
      setTests((prev) =>
        prev.map((item) =>
          item.tempId === test.tempId ? { ...item, id, status: 'PUBLISHED' } : item
        )
      );
      alert('Тест успешно опубликован!');
    } catch (err) {
      alert(`Ошибка публикации теста: ${err.message}`);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeleteTest(test) {
    if (test.id) {
      if (!window.confirm('Удалить тест?')) return;
      try {
        await deleteTest(test.id);
      } catch (err) {
        alert(`Ошибка удаления: ${err.message}`);
        return;
      }
    }
    setTests((prev) => prev.filter((item) => item.tempId !== test.tempId));
  }

  async function handleCancelTest(test) {
    if (!test.id) {
      setTests((prev) => prev.filter((item) => item.tempId !== test.tempId));
      return;
    }

    // Сохранённый тест: откатываем несохранённые правки к версии с сервера
    try {
      const detail = await getViewModule(test.moduleId, 'owner');
      const fresh = (detail?.tests || []).find((t) => t.id === test.id);
      if (fresh) {
        setTests((prev) =>
          prev.map((item) =>
            item.tempId === test.tempId
              ? { ...normalizeTest(fresh, test.moduleId), tempId: test.tempId }
              : item
          )
        );
      }
    } catch {
      // оставляем форму как есть
    }
  }

  const currentLessons = lessons.filter(
    (l) => !selectedModuleId || String(l.moduleId) === String(selectedModuleId)
  );
  const currentTests = tests.filter(
    (t) => !selectedModuleId || String(t.moduleId) === String(selectedModuleId)
  );

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Редактирование курса</h1>
        <button type="button" className={styles.backButton} onClick={handleBackClick}>
          Назад
        </button>
      </div>

      {pageError && (
        <div style={{ color: 'red', marginLeft: '80px', marginBottom: '16px', fontSize: '18px' }}>
          {pageError}
        </div>
      )}

      <div className={styles.whiteCard}>
        <div className={styles.tabsNav}>
          {['Модуль', 'Урок', 'Тест'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`${styles.tabButton} ${activeTab === tab ? styles.tabActive : ''}`}
              onClick={() => handleTabChange(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'Модуль' && (
          <div className={styles.tabContent}>
            <button type="button" className={styles.addPillButton} onClick={handleOpenAddModule}>
              + Добавить модуль
            </button>

            <div className={styles.plashkasList}>
              {modules.map((m) => (
                <div key={m.id} className={styles.plashka}>
                  <div className={styles.plashkaMain}>
                    <span className={styles.plashkaTitle}>{m.title}</span>
                    <StatusBadge status={m.status} />
                  </div>
                  <div className={styles.plashkaActions}>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() => handleEditModuleClick(m)}
                    >
                      <EditIcon />
                    </button>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() => handleDeleteModuleClick(m.id)}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {isModuleFormVisible && (
              <div className={styles.moduleFormSection}>
                <div className={styles.formHeaderRow}>
                  <h3 className={styles.subCardTitle}>
                    {editingModuleId ? 'Редактирование модуля' : 'Новый модуль'}
                  </h3>
                  <button type="button" className={styles.deleteTopButton} onClick={resetModuleForm}>
                    <TrashIcon size={22} />
                  </button>
                </div>

                <h4 className={styles.sectionTitle}>Основная информация</h4>

                <div className={styles.field}>
                  <label className={styles.label}>
                    Название модуля<span className={styles.requiredStar}>*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="Название модуля"
                    value={moduleTitle}
                    onChange={(e) => {
                      setModuleTitle(e.target.value);
                      if (moduleError) setModuleError('');
                    }}
                    className={`${styles.input} ${moduleError ? styles.hasError : ''}`}
                  />
                  {moduleError && <span className={styles.errorText}>{moduleError}</span>}
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Описание модуля</label>
                  <textarea
                    placeholder="Описание модуля"
                    value={moduleDesc}
                    onChange={(e) => setModuleDesc(e.target.value)}
                    className={styles.textarea}
                  />
                </div>

                <div className={styles.buttonGroup}>
                  <button
                    type="button"
                    className={styles.primaryButton}
                    onClick={handleSaveModule}
                    disabled={isLoading}
                  >
                    Сохранить черновик
                  </button>
                  <button
                    type="button"
                    className={styles.outlineButton}
                    onClick={handlePublishModuleClick}
                    disabled={isLoading}
                  >
                    Опубликовать
                  </button>
                  <button type="button" className={styles.cancelButton} onClick={resetModuleForm}>
                    Отмена
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'Урок' && (
          <div className={styles.tabContent}>
            <div className={styles.selectWrapper}>
              <select
                className={`${styles.select} ${!selectedModuleId ? styles.isPlaceholder : ''}`}
                value={selectedModuleId}
                onChange={handleSelectModule}
              >
                <option value="" disabled>
                  Выберите модуль
                </option>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <button type="button" className={styles.addPillButton} onClick={handleOpenAddLesson}>
              + Добавить урок
            </button>

            <div className={styles.plashkasList}>
              {currentLessons.map((l) => (
                <div key={l.id} className={styles.plashka}>
                  <div className={styles.plashkaMain}>
                    <span className={styles.plashkaTitle}>{l.title}</span>
                    <StatusBadge status={l.status} />
                  </div>
                  <div className={styles.plashkaActions}>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() => handleEditLessonClick(l)}
                    >
                      <EditIcon />
                    </button>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() => handleDeleteLesson(l.id)}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {isLessonFormVisible && (
              <div className={styles.twoColCard}>
                <div className={styles.cardHeader}>
                  <h3 className={styles.subCardTitle}>
                    {editingLessonId ? 'Редактирование урока' : 'Новый урок'}
                  </h3>
                  <button type="button" className={styles.deleteTopButton} onClick={resetLessonForm}>
                    <TrashIcon size={22} />
                  </button>
                </div>

                <div className={styles.gridColumns}>
                  <div className={styles.gridLeft}>
                    <h4 className={styles.sectionTitle}>Основная информация</h4>

                    <div className={styles.field}>
                      <label className={styles.label}>
                        Название урока<span className={styles.requiredStar}>*</span>
                      </label>
                      <input
                        type="text"
                        placeholder="Название урока"
                        className={`${styles.input} ${lessonError ? styles.hasError : ''}`}
                        value={lessonTitle}
                        onChange={(e) => {
                          setLessonTitle(e.target.value);
                          if (lessonError) setLessonError('');
                        }}
                      />
                      {lessonError && <span className={styles.errorText}>{lessonError}</span>}
                    </div>

                    <div className={styles.field}>
                      <label className={styles.label}>Описание урока</label>
                      <textarea
                        placeholder="Описание урока"
                        className={styles.textarea}
                        value={lessonDesc}
                        onChange={(e) => setLessonDesc(e.target.value)}
                      />
                    </div>

                    <div className={styles.buttonGroup}>
                      <button
                        type="button"
                        className={styles.primaryButton}
                        onClick={handleSaveLesson}
                        disabled={isLoading}
                      >
                        Сохранить черновик
                      </button>
                      <button
                        type="button"
                        className={styles.outlineButton}
                        onClick={handlePublishLesson}
                        disabled={isLoading}
                      >
                        Опубликовать
                      </button>
                      <button
                        type="button"
                        className={styles.cancelButton}
                        onClick={resetLessonForm}
                      >
                        Отмена
                      </button>
                    </div>
                  </div>

                  <div className={styles.gridRight}>
                    <div className={styles.field} style={{ width: '100%', height: '100%' }}>
                      <label className={styles.label}>Контент</label>
                      <textarea
                        placeholder="Контент урока"
                        className={styles.contentArea}
                        value={lessonContent}
                        onChange={(e) => setLessonContent(e.target.value)}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'Тест' && (
          <div className={styles.tabContent}>
            <div className={styles.selectWrapper}>
              <select
                className={`${styles.select} ${!selectedModuleId ? styles.isPlaceholder : ''}`}
                value={selectedModuleId}
                onChange={handleSelectModule}
              >
                <option value="" disabled>
                  Выберите модуль для тестов
                </option>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <button type="button" className={styles.addPillButton} onClick={handleAddTestCard}>
              + Добавить тест
            </button>

            <div className={styles.cardsStack}>
              {currentTests.map((test, idx) => (
                <div key={test.tempId} className={styles.twoColCard}>
                  <div className={styles.cardHeader}>
                    <div className={styles.plashkaMain}>
                      <h3 className={styles.subCardTitle}>Тест №{idx + 1}</h3>
                      <StatusBadge status={test.status} />
                    </div>
                    <button
                      type="button"
                      className={styles.deleteTopButton}
                      onClick={() => handleDeleteTest(test)}
                    >
                      <TrashIcon size={22} />
                    </button>
                  </div>

                  <div className={styles.gridColumns}>
                    <div className={styles.gridLeft}>
                      <h4 className={styles.sectionTitle}>Основная информация</h4>

                      <div className={styles.field}>
                        <label className={styles.label}>
                          Название теста<span className={styles.requiredStar}>*</span>
                        </label>
                        <input
                          type="text"
                          placeholder="Название теста"
                          className={`${styles.input} ${test.error ? styles.hasError : ''}`}
                          value={test.title}
                          onChange={(e) =>
                            handleTestFieldChange(test.tempId, 'title', e.target.value)
                          }
                        />
                        {test.error && <span className={styles.errorText}>{test.error}</span>}
                      </div>

                      <div className={styles.field}>
                        <label className={styles.label}>Описание теста</label>
                        <textarea
                          placeholder="Описание теста"
                          className={styles.textarea}
                          value={test.description}
                          onChange={(e) =>
                            handleTestFieldChange(test.tempId, 'description', e.target.value)
                          }
                        />
                      </div>

                      <div className={styles.buttonGroup}>
                        <button
                          type="button"
                          className={styles.primaryButton}
                          onClick={() => handleSaveTest(test)}
                          disabled={isLoading}
                        >
                          Сохранить черновик
                        </button>
                        <button
                          type="button"
                          className={styles.outlineButton}
                          onClick={() => handlePublishTest(test)}
                          disabled={isLoading}
                        >
                          Опубликовать
                        </button>
                        <button
                          type="button"
                          className={styles.cancelButton}
                          onClick={() => handleCancelTest(test)}
                        >
                          Отмена
                        </button>
                      </div>
                    </div>

                    <div className={styles.gridRight}>
                      <label className={styles.label}>Варианты ответа</label>
                      <div className={styles.questionsContainer}>
                        <div className={styles.typesRow}>
                          <label className={styles.typeLabel}>
                            <input
                              type="checkbox"
                              checked={test.type === 'SINGLE'}
                              onChange={() => handleTestTypeChange(test.tempId, 'SINGLE')}
                              className={styles.checkboxInput}
                            />
                            <span>Один вариант</span>
                          </label>

                          <label className={styles.typeLabel}>
                            <input
                              type="checkbox"
                              checked={test.type === 'MULTIPLE'}
                              onChange={() => handleTestTypeChange(test.tempId, 'MULTIPLE')}
                              className={styles.checkboxInput}
                            />
                            <span>Несколько вариантов</span>
                          </label>
                        </div>

                        <button
                          type="button"
                          className={styles.addQuestionButton}
                          onClick={() => handleAddTestOption(test.tempId)}
                        >
                          + Добавить вариант ответа
                        </button>

                        <div className={styles.optionsStack}>
                          {test.options.map((opt) => (
                            <div key={opt.id} className={styles.optionRow}>
                              <button
                                type="button"
                                className={`${styles.customChoiceButton} ${
                                  test.type === 'SINGLE' ? styles.radioCircle : styles.checkSquare
                                } ${opt.isCorrect ? styles.choiceSelected : ''}`}
                                onClick={() => handleToggleTestOptionCorrect(test.tempId, opt.id)}
                              >
                                {opt.isCorrect && (
                                  <svg
                                    width="12"
                                    height="12"
                                    viewBox="0 0 24 24"
                                    fill="none"
                                    stroke="#8257e5"
                                    strokeWidth="3"
                                  >
                                    <polyline points="20 6 9 17 4 12" />
                                  </svg>
                                )}
                              </button>

                              <input
                                type="text"
                                placeholder="Текст ответа"
                                className={styles.optionInput}
                                value={opt.text}
                                onChange={(e) =>
                                  handleTestOptionTextChange(test.tempId, opt.id, e.target.value)
                                }
                              />

                              <button
                                type="button"
                                className={styles.optionDeleteBtn}
                                onClick={() => handleDeleteTestOption(test.tempId, opt.id)}
                              >
                                <TrashIcon />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}