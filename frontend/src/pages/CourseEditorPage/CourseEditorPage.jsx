import { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  createModule,
  updateModule,
  deleteModule,
  publishModule,
  createLesson,
  updateLesson,
  publishLesson,
  deleteLesson,
  createTest,
  publishTest,
  deleteTest,
} from '../../api/courseApi';
import styles from './CourseEditorPage.module.scss';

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

  const [selectedLessonId, setSelectedLessonId] = useState('');
  const [tests, setTests] = useState([]);

  const [isLoading, setIsLoading] = useState(false);

  function handleBackClick() {
    navigate(-1);
  }

  function handleTabChange(tab) {
    setActiveTab(tab);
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

  function handleCancelModule() {
    setIsModuleFormVisible(false);
    setEditingModuleId(null);
    setModuleTitle('');
    setModuleDesc('');
    setModuleError('');
  }

  function handleModuleTitleChange(e) {
    setModuleTitle(e.target.value);
    if (moduleError) setModuleError('');
  }

  function handleModuleDescChange(e) {
    setModuleDesc(e.target.value);
  }

  async function handleSaveModule() {
    if (!moduleTitle.trim()) {
      setModuleError('Незаполнено обязательное поле: Название');
      return;
    }
    try {
      setIsLoading(true);
      if (editingModuleId) {
        await updateModule(editingModuleId, {
          title: moduleTitle.trim(),
          description: moduleDesc.trim(),
          orderIndex: 0,
        });
        setModules((prev) =>
          prev.map((m) =>
            m.id === editingModuleId
              ? { ...m, title: moduleTitle.trim(), description: moduleDesc.trim() }
              : m
          )
        );
      } else {
        const res = await createModule(courseId, {
          title: moduleTitle.trim(),
          description: moduleDesc.trim(),
          orderIndex: modules.length,
        });
        const created = {
          id: res?.moduleId || res?.id || Date.now(),
          title: moduleTitle.trim(),
          description: moduleDesc.trim(),
        };
        setModules((prev) => [...prev, created]);
        if (!selectedModuleId) {
          setSelectedModuleId(String(created.id));
        }
      }
      setIsModuleFormVisible(false);
      setEditingModuleId(null);
      setModuleTitle('');
      setModuleDesc('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePublishModuleClick() {
    if (!editingModuleId) {
      await handleSaveModule();
      return;
    }
    try {
      setIsLoading(true);
      await publishModule(editingModuleId);
      setIsModuleFormVisible(false);
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeleteModuleClick(id) {
    try {
      setIsLoading(true);
      await deleteModule(id);
      setModules((prev) => prev.filter((m) => m.id !== id));
      if (selectedModuleId === String(id)) {
        setSelectedModuleId('');
      }
      if (editingModuleId === id) {
        setIsModuleFormVisible(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSelectModule(e) {
    setSelectedModuleId(e.target.value);
  }

  function handleOpenAddLesson() {
    if (!selectedModuleId && modules.length > 0) {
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

  function handleCancelLesson() {
    setIsLessonFormVisible(false);
    setEditingLessonId(null);
    setLessonTitle('');
    setLessonDesc('');
    setLessonContent('');
    setLessonError('');
  }

  function handleLessonTitleChange(e) {
    setLessonTitle(e.target.value);
    if (lessonError) setLessonError('');
  }

  function handleLessonDescChange(e) {
    setLessonDesc(e.target.value);
  }

  function handleLessonContentChange(e) {
    setLessonContent(e.target.value);
  }

  async function handleSaveLesson() {
    if (!lessonTitle.trim()) {
      setLessonError('Незаполнено обязательное поле: Название');
      return;
    }
    const currentModuleId = selectedModuleId || (modules[0] && String(modules[0].id));
    try {
      setIsLoading(true);
      if (editingLessonId) {
        await updateLesson(editingLessonId, {
          title: lessonTitle.trim(),
          description: lessonDesc.trim(),
          content: lessonContent.trim(),
          type: 'TEXT',
          orderIndex: 0,
          mandatory: true,
        });
        setLessons((prev) =>
          prev.map((l) =>
            l.id === editingLessonId
              ? {
                  ...l,
                  title: lessonTitle.trim(),
                  description: lessonDesc.trim(),
                  content: lessonContent.trim(),
                }
              : l
          )
        );
      } else {
        const res = await createLesson(currentModuleId, {
          title: lessonTitle.trim(),
          content: lessonContent.trim(),
          type: 'TEXT',
          orderIndex: lessons.length,
          mandatory: true,
        });
        const createdId = res?.lessonId || res?.id || Date.now();
        const created = {
          id: createdId,
          moduleId: currentModuleId,
          title: lessonTitle.trim(),
          description: lessonDesc.trim(),
          content: lessonContent.trim(),
        };
        setLessons((prev) => [...prev, created]);
        if (!selectedLessonId) {
          setSelectedLessonId(String(createdId));
        }
      }
      setIsLessonFormVisible(false);
      setEditingLessonId(null);
      setLessonTitle('');
      setLessonDesc('');
      setLessonContent('');
    } catch (err) {
      console.error(err);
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
    try {
      setIsLoading(true);
      let targetId = editingLessonId;
      if (!targetId) {
        const res = await createLesson(currentModuleId, {
          title: lessonTitle.trim(),
          content: lessonContent.trim(),
          type: 'TEXT',
          orderIndex: lessons.length,
          mandatory: true,
        });
        targetId = res?.lessonId || res?.id || Date.now();
        const created = {
          id: targetId,
          moduleId: currentModuleId,
          title: lessonTitle.trim(),
          description: lessonDesc.trim(),
          content: lessonContent.trim(),
        };
        setLessons((prev) => [...prev, created]);
        if (!selectedLessonId) {
          setSelectedLessonId(String(targetId));
        }
      }
      await publishLesson(targetId);
      setIsLessonFormVisible(false);
      setEditingLessonId(null);
      setLessonTitle('');
      setLessonDesc('');
      setLessonContent('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeleteLesson(id) {
    try {
      setIsLoading(true);
      await deleteLesson(id);
      setLessons((prev) => prev.filter((l) => l.id !== id));
      if (selectedLessonId === String(id)) {
        setSelectedLessonId('');
      }
      if (editingLessonId === id) {
        setIsLessonFormVisible(false);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSelectLesson(e) {
    setSelectedLessonId(e.target.value);
  }

  function handleAddTestCard() {
    const targetLessonId = selectedLessonId || (lessons[0] && String(lessons[0].id));
    const newTest = {
      tempId: Date.now(),
      id: null,
      lessonId: targetLessonId,
      title: '',
      description: '',
      type: 'SINGLE',
      options: [
        { id: Date.now() + 1, text: '', isCorrect: false },
        { id: Date.now() + 2, text: '', isCorrect: false },
      ],
      error: '',
    };
    setTests((prev) => [...prev, newTest]);
  }

  function handleTestFieldChange(tempId, field, value) {
    setTests((prev) =>
      prev.map((item) =>
        item.tempId === tempId ? { ...item, [field]: value, error: '' } : item
      )
    );
  }

  function handleTestTypeChange(tempId, type) {
    setTests((prev) =>
      prev.map((item) => {
        if (item.tempId !== tempId) return item;
        const resetOptions = item.options.map((opt) => ({ ...opt, isCorrect: false }));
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
        const nextOptions = item.options.map((opt) =>
          opt.id === optId ? { ...opt, text } : opt
        );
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
        return {
          ...item,
          options: item.options.filter((opt) => opt.id !== optId),
        };
      })
    );
  }

  async function handleSaveTest(test) {
    if (!test.title.trim()) {
      setTests((prev) =>
        prev.map((t) =>
          t.tempId === test.tempId
            ? { ...t, error: 'Незаполнено обязательное поле: Название' }
            : t
        )
      );
      return;
    }
    try {
      setIsLoading(true);
      const activeModuleId = selectedModuleId || (modules[0] && modules[0].id);
      const payload = {
        title: test.title.trim(),
        description: test.description.trim(),
        orderIndex: tests.length,
        questions: [
          {
            title: test.title.trim(),
            orderIndex: 0,
            type: test.type === 'SINGLE' ? 'SINGLE_CHOICE' : 'MULTIPLE_CHOICE',
            options: test.options.map((opt, idx) => ({
              text: opt.text.trim(),
              isCorrect: opt.isCorrect,
              orderIndex: idx,
            })),
          },
        ],
      };
      const res = await createTest(activeModuleId, payload);
      const createdId = res.testId || res.id || test.tempId;
      setTests((prev) =>
        prev.map((item) =>
          item.tempId === test.tempId ? { ...item, id: createdId } : item
        )
      );
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handlePublishTest(test) {
    try {
      setIsLoading(true);
      let targetId = test.id;
      if (!targetId) {
        const activeModuleId = selectedModuleId || (modules[0] && modules[0].id);
        const payload = {
          title: test.title.trim(),
          description: test.description.trim(),
          orderIndex: tests.length,
          questions: [
            {
              title: test.title.trim(),
              orderIndex: 0,
              type: test.type === 'SINGLE' ? 'SINGLE_CHOICE' : 'MULTIPLE_CHOICE',
              options: test.options.map((opt, idx) => ({
                text: opt.text.trim(),
                isCorrect: opt.isCorrect,
                orderIndex: idx,
              })),
            },
          ],
        };
        const res = await createTest(activeModuleId, payload);
        targetId = res.testId || res.id || test.tempId;
      }
      await publishTest(targetId);
      setTests((prev) =>
        prev.map((item) =>
          item.tempId === test.tempId ? { ...item, id: targetId } : item
        )
      );
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  }

  async function handleDeleteTest(test) {
    if (test.id) {
      try {
        await deleteTest(test.id);
      } catch (err) {
        console.error(err);
        return;
      }
    }
    setTests((prev) => prev.filter((item) => item.tempId !== test.tempId));
  }

  function handleCancelTest(test) {
    setTests((prev) => prev.filter((item) => item.tempId !== test.tempId));
  }

  const currentLessons = lessons.filter(
    (l) => !selectedModuleId || String(l.moduleId) === String(selectedModuleId)
  );

  const currentTests = tests.filter(
    (t) => !selectedLessonId || String(t.lessonId) === String(selectedLessonId)
  );

  return (
    <div className={styles.container}>
      <div className={styles.pageHeader}>
        <h1 className={styles.pageTitle}>Редактирование курса</h1>
        <button
          type="button"
          className={styles.backButton}
          onClick={handleBackClick}
        >
          Назад
        </button>
      </div>

      <div className={styles.whiteCard}>
        <div className={styles.tabsNav}>
          {['Модуль', 'Урок', 'Тест'].map((tab) => (
            <button
              key={tab}
              type="button"
              className={`${styles.tabButton} ${
                activeTab === tab ? styles.tabActive : ''
              }`}
              onClick={() => handleTabChange(tab)}
            >
              {tab}
            </button>
          ))}
        </div>

        {activeTab === 'Модуль' && (
          <div className={styles.tabContent}>
            <button
              type="button"
              className={styles.addPillButton}
              onClick={handleOpenAddModule}
            >
              + Добавить модуль
            </button>

            <div className={styles.plashkasList}>
              {modules.map((m) => (
                <div key={m.id} className={styles.plashka}>
                  <span className={styles.plashkaTitle}>{m.title}</span>
                  <div className={styles.plashkaActions}>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() => handleEditModuleClick(m)}
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#8257e5"
                        strokeWidth="2"
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() => handleDeleteModuleClick(m.id)}
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="2"
                      >
                        <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            {isModuleFormVisible && (
              <div className={styles.moduleFormSection}>
                <div className={styles.formHeaderRow}>
                  <h3 className={styles.subCardTitle}>Новый модуль</h3>
                  <button
                    type="button"
                    className={styles.deleteTopButton}
                    onClick={handleCancelModule}
                  >
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="2"
                    >
                      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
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
                    onChange={handleModuleTitleChange}
                    className={`${styles.input} ${moduleError ? styles.hasError : ''}`}
                  />
                  {moduleError && (
                    <span className={styles.errorText}>{moduleError}</span>
                  )}
                </div>

                <div className={styles.field}>
                  <label className={styles.label}>Описание модуля</label>
                  <textarea
                    placeholder="Описание модуля"
                    value={moduleDesc}
                    onChange={handleModuleDescChange}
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
                  <button
                    type="button"
                    className={styles.cancelButton}
                    onClick={handleCancelModule}
                  >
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
                className={`${styles.select} ${
                  !selectedModuleId ? styles.isPlaceholder : ''
                }`}
                value={selectedModuleId}
                onChange={handleSelectModule}
              >
                <option value="" disabled>
                  Название модуля
                </option>
                {modules.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className={styles.addPillButton}
              onClick={handleOpenAddLesson}
            >
              + Добавить урок
            </button>

            <div className={styles.plashkasList}>
              {currentLessons.map((l) => (
                <div key={l.id} className={styles.plashka}>
                  <span className={styles.plashkaTitle}>{l.title}</span>
                  <div className={styles.plashkaActions}>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() => handleEditLessonClick(l)}
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#8257e5"
                        strokeWidth="2"
                      >
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
                      </svg>
                    </button>
                    <button
                      type="button"
                      className={styles.iconButton}
                      onClick={() => handleDeleteLesson(l.id)}
                    >
                      <svg
                        width="20"
                        height="20"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="2"
                      >
                        <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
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
                  <button
                    type="button"
                    className={styles.deleteTopButton}
                    onClick={handleCancelLesson}
                  >
                    <svg
                      width="22"
                      height="22"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="#ef4444"
                      strokeWidth="2"
                    >
                      <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                    </svg>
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
                        className={`${styles.input} ${
                          lessonError ? styles.hasError : ''
                        }`}
                        value={lessonTitle}
                        onChange={handleLessonTitleChange}
                      />
                      {lessonError && (
                        <span className={styles.errorText}>{lessonError}</span>
                      )}
                    </div>

                    <div className={styles.field}>
                      <label className={styles.label}>Описание урока</label>
                      <textarea
                        placeholder="Описание урока"
                        className={styles.textarea}
                        value={lessonDesc}
                        onChange={handleLessonDescChange}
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
                        onClick={handleCancelLesson}
                      >
                        Отмена
                      </button>
                    </div>
                  </div>

                  <div className={styles.gridRight}>
                    <div className={styles.field} style={{ width: '100%', height: '100%' }}>
                      <label className={styles.label}>Контент</label>
                      <textarea
                        placeholder="Контент"
                        className={styles.contentArea}
                        value={lessonContent}
                        onChange={handleLessonContentChange}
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
                className={`${styles.select} ${
                  !selectedLessonId ? styles.isPlaceholder : ''
                }`}
                value={selectedLessonId}
                onChange={handleSelectLesson}
              >
                <option value="" disabled>
                  Название урока
                </option>
                {lessons.map((l, index) => (
                  <option key={l.id} value={l.id}>
                    {l.title ? l.title : `Урок №${index + 1}`}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="button"
              className={styles.addPillButton}
              onClick={handleAddTestCard}
            >
              + Добавить тест
            </button>

            <div className={styles.cardsStack}>
              {currentTests.map((test, idx) => (
                <div key={test.tempId} className={styles.twoColCard}>
                  <div className={styles.cardHeader}>
                    <h3 className={styles.subCardTitle}>Тест №{idx + 1}</h3>
                    <button
                      type="button"
                      className={styles.deleteTopButton}
                      onClick={() => handleDeleteTest(test)}
                    >
                      <svg
                        width="22"
                        height="22"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#ef4444"
                        strokeWidth="2"
                      >
                        <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                      </svg>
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
                          className={`${styles.input} ${
                            test.error ? styles.hasError : ''
                          }`}
                          value={test.title}
                          onChange={(e) =>
                            handleTestFieldChange(
                              test.tempId,
                              'title',
                              e.target.value
                            )
                          }
                        />
                        {test.error && (
                          <span className={styles.errorText}>{test.error}</span>
                        )}
                      </div>

                      <div className={styles.field}>
                        <label className={styles.label}>Описание теста</label>
                        <textarea
                          placeholder="Описание теста"
                          className={styles.textarea}
                          value={test.description}
                          onChange={(e) =>
                            handleTestFieldChange(
                              test.tempId,
                              'description',
                              e.target.value
                            )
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
                      <label className={styles.label}>Вопросы</label>
                      <div className={styles.questionsContainer}>
                        <div className={styles.typesRow}>
                          <label className={styles.typeLabel}>
                            <input
                              type="checkbox"
                              checked={test.type === 'SINGLE'}
                              onChange={() =>
                                handleTestTypeChange(test.tempId, 'SINGLE')
                              }
                              className={styles.checkboxInput}
                            />
                            <span>Один вариант ответа</span>
                          </label>

                          <label className={styles.typeLabel}>
                            <input
                              type="checkbox"
                              checked={test.type === 'MULTIPLE'}
                              onChange={() =>
                                handleTestTypeChange(test.tempId, 'MULTIPLE')
                              }
                              className={styles.checkboxInput}
                            />
                            <span>Несколько вариантов ответа</span>
                          </label>
                        </div>

                        <button
                          type="button"
                          className={styles.addQuestionButton}
                          onClick={() => handleAddTestOption(test.tempId)}
                        >
                          + Добавить вопрос
                        </button>

                        <div className={styles.optionsStack}>
                          {test.options.map((opt) => (
                            <div key={opt.id} className={styles.optionRow}>
                              <button
                                type="button"
                                className={`${styles.customChoiceButton} ${
                                  test.type === 'SINGLE'
                                    ? styles.radioCircle
                                    : styles.checkSquare
                                } ${opt.isCorrect ? styles.choiceSelected : ''}`}
                                onClick={() =>
                                  handleToggleTestOptionCorrect(
                                    test.tempId,
                                    opt.id
                                  )
                                }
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
                                placeholder="Введите вопрос"
                                className={styles.optionInput}
                                value={opt.text}
                                onChange={(e) =>
                                  handleTestOptionTextChange(
                                    test.tempId,
                                    opt.id,
                                    e.target.value
                                  )
                                }
                              />

                              <button
                                type="button"
                                className={styles.optionDeleteBtn}
                                onClick={() =>
                                  handleDeleteTestOption(test.tempId, opt.id)
                                }
                              >
                                <svg
                                  width="20"
                                  height="20"
                                  viewBox="0 0 24 24"
                                  fill="none"
                                  stroke="#ef4444"
                                  strokeWidth="2"
                                >
                                  <path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
                                </svg>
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