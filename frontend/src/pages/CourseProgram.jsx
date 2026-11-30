import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { request } from '../api/apiClient';
import { getCourse, inOrder, playerPath, send, usePageData } from '../api/profile';
import { COURSE_CATEGORIES } from '../utils/categories';
import '../styles/CourseProgram.scss';

function CourseForm({ course, disabled, onSaved, onSaving }) {
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function save(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const body = {
      title: values.get('title').trim(),
      description: values.get('description').trim(),
      tag: values.get('tag') || null,
    };
    setBusy(true);
    onSaving?.(true);
    setError('');
    try {
      const result = await send(
        course ? `/courses/${course.id}` : '/courses',
        course ? 'PUT' : 'POST',
        body
      );
      if (course) onSaved();
      else navigate(`/program/${result.courseId}/owned`, { replace: true });
    } catch (error) {
      setError(error.message);
    } finally {
      setBusy(false);
      onSaving?.(false);
    }
  }

  return (
    <form className="course-form" onSubmit={save}>
      <fieldset disabled={busy || disabled}>
        <label>
          Название
          <input name="title" required minLength={2} maxLength={100} defaultValue={course?.title} />
        </label>
        <label>
          Описание
          <textarea name="description" maxLength={500} defaultValue={course?.description} />
        </label>
        <label>
          Категория
          <select name="tag" defaultValue={course?.tag ?? ''}>
            <option value="">Без категории</option>
            {COURSE_CATEGORIES.map(({ tag, title }) => (
              <option key={tag} value={tag}>
                {title}
              </option>
            ))}
          </select>
        </label>
        <button className="btn-back" disabled={busy}>
          {course ? 'Сохранить' : 'Создать курс'}
        </button>
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}

const contentLabels = { module: 'Модуль', lesson: 'Урок', test: 'Тест' };
const statusLabels = { DRAFT: 'Черновик', PUBLISHED: 'Опубликован', ARCHIVED: 'В архиве' };

function TestFields({ test }) {
  const [questionIds, setQuestionIds] = useState(() =>
    Array.from({ length: Math.max(2, test?.questions?.length ?? 0) }, (_, index) => index)
  );
  const questions = inOrder(test?.questions);
  const nextQuestionId = useRef(questionIds.length);

  return (
    <>
      {questionIds.map((id, index) => (
        <QuestionFields
          key={id}
          id={id}
          index={index}
          question={questions[id]}
          onRemove={
            questionIds.length > 2
              ? () => setQuestionIds(questionIds.filter((item) => item !== id))
              : null
          }
        />
      ))}
      <button
        type="button"
        className="btn-back"
        disabled={questionIds.length === 50}
        onClick={() => setQuestionIds([...questionIds, nextQuestionId.current++])}
      >
        Добавить вопрос
      </button>
    </>
  );
}

function QuestionFields({ id, index, question, onRemove }) {
  const [optionIds, setOptionIds] = useState(() =>
    Array.from({ length: Math.max(2, question?.options?.length ?? 0) }, (_, index) => index)
  );
  const nextOptionId = useRef(optionIds.length);

  return (
    <fieldset className="editor-question">
      <legend>Вопрос {index + 1}</legend>
      <input name="questionId" type="hidden" value={id} />
      <label>
        Текст вопроса
        <input
          name={`question-${id}`}
          defaultValue={question?.question}
          required
          minLength={2}
          maxLength={100}
        />
      </label>
      {optionIds.map((optionId, index) => (
        <div className="editor-option" key={optionId}>
          <input type="hidden" name={`option-${id}`} value={optionId} />
          <label>
            Вариант {index + 1}
            <input
              name={`text-${id}-${optionId}`}
              defaultValue={question?.options?.[optionId]?.option}
              required
              minLength={2}
              maxLength={100}
            />
          </label>
          <label className="editor-checkbox">
            <input
              type="checkbox"
              name={`correct-${id}-${optionId}`}
              defaultChecked={question?.options?.[optionId]?.isCorrect}
            />
            Верный
          </label>
          {optionIds.length > 2 && (
            <button
              type="button"
              className="btn-back"
              aria-label={`Удалить вариант ${index + 1}`}
              onClick={() => setOptionIds(optionIds.filter((item) => item !== optionId))}
            >
              Убрать
            </button>
          )}
        </div>
      ))}
      <div className="editor-actions">
        <button
          type="button"
          className="btn-back"
          disabled={optionIds.length === 10}
          onClick={() => setOptionIds([...optionIds, nextOptionId.current++])}
        >
          Добавить вариант
        </button>
        {onRemove && (
          <button type="button" className="btn-back" onClick={onRemove}>
            Убрать вопрос
          </button>
        )}
      </div>
    </fieldset>
  );
}

function MaterialForm({ editor, item, busy, onSave, onCancel }) {
  const { kind, orderIndex } = editor;
  const [type, setType] = useState(item?.type ?? 'TEXT');

  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const read = (name) => values.get(name).trim();
    const body = { title: read('title'), orderIndex: Number(values.get('orderIndex')) };

    if (kind === 'lesson') {
      Object.assign(body, { type, content: read('content'), mandatory: values.has('mandatory') });
    } else {
      body.description = read('description');
    }
    if (kind === 'test') {
      body.questions = values.getAll('questionId').map((id, orderIndex) => ({
        question: read(`question-${id}`),
        orderIndex,
        options: values.getAll(`option-${id}`).map((optionId) => ({
          option: read(`text-${id}-${optionId}`),
          isCorrect: values.has(`correct-${id}-${optionId}`),
        })),
      }));
      if (body.questions.some(({ options }) => !options.some(({ isCorrect }) => isCorrect))) {
        onSave(null, 'Отметьте хотя бы один правильный ответ в каждом вопросе.');
        return;
      }
    }
    onSave(body);
  }

  return (
    <form id="material-editor" className="course-form editor-material-form" onSubmit={submit}>
      <h3>
        {item ? 'Редактирование' : 'Создание'} · {contentLabels[kind]}
      </h3>
      <label>
        Название
        <input name="title" defaultValue={item?.title} required minLength={2} maxLength={100} />
      </label>
      <label>
        Порядок
        <input
          name="orderIndex"
          type="number"
          min="0"
          max="2147483647"
          step="1"
          defaultValue={item?.orderIndex ?? orderIndex}
          required
        />
      </label>
      {kind === 'lesson' ? (
        <>
          <label>
            Тип материала
            <select value={type} onChange={(event) => setType(event.target.value)}>
              <option value="TEXT">Текст</option>
              <option value="VIDEO">Видео</option>
              <option value="FILE">Файл</option>
            </select>
          </label>
          <label>
            {type === 'TEXT'
              ? 'Текст урока'
              : type === 'VIDEO'
                ? 'Ссылка на видео'
                : 'Ссылка на файл'}
            {type === 'TEXT' ? (
              <textarea
                key="text"
                name="content"
                defaultValue={item?.type === type ? item.content : ''}
                required
                minLength={2}
                maxLength={10000}
                rows={6}
              />
            ) : (
              <input
                key={type}
                name="content"
                type="url"
                pattern="https?://.+"
                defaultValue={item?.type === type ? item.content : ''}
                required
                maxLength={10000}
              />
            )}
          </label>
          <label className="editor-checkbox">
            <input type="checkbox" name="mandatory" defaultChecked={item?.mandatory ?? true} />
            Обязательный урок
          </label>
        </>
      ) : (
        <label>
          Описание
          <textarea name="description" defaultValue={item?.description} maxLength={500} />
        </label>
      )}
      {kind === 'test' && <TestFields test={item} />}
      <div className="editor-actions">
        <button className="btn-back" disabled={busy}>
          {item ? 'Сохранить' : 'Создать черновик'}
        </button>
        <button type="button" className="btn-back" disabled={busy} onClick={onCancel}>
          Отмена
        </button>
      </div>
    </form>
  );
}

function OwnedCourseEditor({ courseId }) {
  const [revision, setRevision] = useState(0);
  const [editor, setEditor] = useState(null);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const loadCourse = useCallback((signal) => getCourse('owned', courseId, signal), [courseId]);
  const { data: course, loading, error } = usePageData(revision, loadCourse);
  const loadItem = useCallback(
    async (signal) => {
      if (!editor?.id) return null;
      return request(`/owned/${editor.kind}s/${editor.id}`, { signal });
    },
    [editor]
  );
  const details = usePageData(editor, loadItem);
  const editorReady = editor && !details.loading;

  useEffect(() => {
    if (editorReady)
      document.getElementById('material-editor')?.scrollIntoView({ block: 'nearest' });
  }, [editorReady]);

  async function change(path, method, body, message) {
    setBusy(true);
    setFeedback(null);
    try {
      await send(path, method, body);
      setEditor(null);
      setRevision((value) => value + 1);
      setFeedback({ message });
    } catch (error) {
      setFeedback({ message: error.message, error: true });
    } finally {
      setBusy(false);
    }
  }

  function openEditor(kind, parent, item) {
    setFeedback(null);
    setEditor({
      kind,
      parentId: parent.id,
      id: item?.id,
      orderIndex: kind === 'module' ? parent.modules.length : parent.items.length,
    });
  }

  function saveMaterial(body, validationError) {
    if (validationError) {
      setFeedback({ message: validationError, error: true });
      return;
    }
    const { kind, id, parentId } = editor;
    const endpoint = id
      ? `/${kind}s/${id}`
      : kind === 'module'
        ? `/courses/${parentId}/modules`
        : `/modules/${parentId}/${kind}s`;
    void change(
      endpoint,
      id ? 'PUT' : 'POST',
      body,
      id ? 'Изменения сохранены.' : 'Черновик создан.'
    );
  }

  function remove(kind, item) {
    if (window.confirm(`Удалить «${item.title}»?`)) {
      void change(`/${kind}s/${item.id}`, 'DELETE', undefined, 'Материал удалён.');
    }
  }

  if (loading || error) {
    return (
      <div className="program-page">
        <div className="program-header">
          <h1>Редактор курса</h1>
          <Link className="btn-back" to="/profile">
            Назад
          </Link>
        </div>
        {loading ? (
          <p role="status">Загрузка курса…</p>
        ) : (
          <div>
            <p role="alert">{error.message}</p>
            <button className="btn-back" onClick={() => setRevision((value) => value + 1)}>
              Повторить
            </button>
          </div>
        )}
      </div>
    );
  }

  const published = course.status === 'PUBLISHED';
  const editable = course.status !== 'ARCHIVED' && !busy && !editor;
  const canPublishCourse = course.modules.length > 0;

  return (
    <div className="program-page">
      <div className="program-header">
        <h1>Курс: {course.title}</h1>
        <Link className="btn-back" to="/profile">
          Назад
        </Link>
      </div>
      <div className="editor-actions editor-toolbar">
        <span>{statusLabels[course.status]}</span>
        <Link className="btn-back" to={`/stats/${course.id}`}>
          Статистика
        </Link>
        {course.status === 'DRAFT' && (
          <button
            className="btn-back"
            disabled={!editable || !canPublishCourse}
            onClick={() =>
              change(
                `/courses/${course.id}/status/publication`,
                'POST',
                undefined,
                'Курс опубликован.'
              )
            }
          >
            Опубликовать курс
          </button>
        )}
        {published && (
          <button
            className="btn-back"
            disabled={!editable}
            onClick={() => {
              if (window.confirm(`Перевести «${course.title}» в архив?`)) {
                void change(
                  `/courses/${course.id}/status/archivation`,
                  'POST',
                  undefined,
                  'Курс переведён в архив.'
                );
              }
            }}
          >
            Перевести в архив
          </button>
        )}
      </div>
      {course.status === 'DRAFT' && !canPublishCourse && (
        <p>Для публикации добавьте хотя бы один модуль.</p>
      )}
      {course.status !== 'ARCHIVED' && (
        <CourseForm
          course={course}
          disabled={!editable}
          onSaved={() => {
            setRevision((value) => value + 1);
            setFeedback({ message: 'Курс сохранён.' });
          }}
          onSaving={setBusy}
        />
      )}
      <div className="editor-actions editor-materials-heading">
        <h2>Программа курса</h2>
        {course.status !== 'ARCHIVED' && (
          <button
            className="btn-back"
            disabled={!editable}
            onClick={() => openEditor('module', course)}
          >
            Добавить модуль
          </button>
        )}
      </div>
      {editor &&
        (details.loading ? (
          <p role="status">Загрузка материала…</p>
        ) : details.error ? (
          <div>
            <p role="alert">{details.error.message}</p>
            <button className="btn-back" onClick={() => setEditor(null)}>
              Закрыть
            </button>
          </div>
        ) : (
          <MaterialForm
            key={`${editor.kind}-${editor.parentId}-${editor.id}`}
            editor={editor}
            item={details.data}
            busy={busy}
            onSave={saveMaterial}
            onCancel={() => {
              setEditor(null);
              setFeedback(null);
            }}
          />
        ))}
      {feedback && <p role={feedback.error ? 'alert' : 'status'}>{feedback.message}</p>}
      {!course.modules.length && <p>В курсе пока нет модулей.</p>}
      <div className="modules-list editor-modules">
        {course.modules.map((module) => (
          <section key={module.id} className="module-card editor-module">
            <h3>{module.title}</h3>
            <p>{statusLabels[module.status]}</p>
            {module.description && <p>{module.description}</p>}
            {course.status !== 'ARCHIVED' && (
              <div className="editor-actions">
                <button
                  className="btn-back"
                  disabled={!editable}
                  onClick={() => openEditor('module', course, module)}
                >
                  Редактировать модуль
                </button>
                <button
                  className="btn-back"
                  disabled={!editable}
                  onClick={() => openEditor('lesson', module)}
                >
                  Добавить урок
                </button>
                <button
                  className="btn-back"
                  disabled={!editable}
                  onClick={() => openEditor('test', module)}
                >
                  Добавить тест
                </button>
                {!module.items.length && (
                  <button
                    className="btn-back"
                    disabled={!editable}
                    onClick={() => remove('module', module)}
                  >
                    Удалить модуль
                  </button>
                )}
                {published && module.status === 'DRAFT' && module.items.length > 0 && (
                  <button
                    className="btn-back"
                    disabled={!editable}
                    onClick={() =>
                      change(
                        `/modules/${module.id}/publication`,
                        'POST',
                        undefined,
                        'Модуль опубликован.'
                      )
                    }
                  >
                    Опубликовать модуль
                  </button>
                )}
              </div>
            )}
            {module.items.map((item) => (
              <div className="editor-item" key={`${item.kind}-${item.id}`}>
                <span>
                  {contentLabels[item.kind]} · {item.title} · {statusLabels[item.status]}
                </span>
                {course.status !== 'ARCHIVED' && (
                  <div className="editor-actions">
                    <button
                      className="btn-back"
                      disabled={!editable}
                      onClick={() => openEditor(item.kind, module, item)}
                    >
                      Редактировать
                    </button>
                    {published && module.status === 'PUBLISHED' && item.status === 'DRAFT' && (
                      <button
                        className="btn-back"
                        disabled={!editable}
                        onClick={() =>
                          change(
                            `/${item.kind}s/${item.id}/publication`,
                            'POST',
                            undefined,
                            'Материал опубликован.'
                          )
                        }
                      >
                        Опубликовать
                      </button>
                    )}
                    <button
                      className="btn-back"
                      disabled={!editable}
                      onClick={() => remove(item.kind, item)}
                    >
                      Удалить
                    </button>
                  </div>
                )}
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}

function ProgramContent({ courseId, mode, account, onLoginClick }) {
  const [tab, setTab] = useState('course');
  const [openModule, setOpenModule] = useState(undefined);
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState('');
  const navigate = useNavigate();
  const load = useCallback(
    async (signal) => {
      if (mode === 'owned') {
        return null;
      }
      if (mode !== 'catalog') {
        try {
          return await getCourse('learning', courseId, signal);
        } catch (error) {
          if (![401, 403, 404].includes(error.status)) throw error;
          const course = await request(`/catalog/${courseId}`, { signal });
          return { ...course, preview: true };
        }
      }
      const [course, memberships] = await Promise.all([
        request(`/catalog/${courseId}`, { signal }),
        account
          ? request('/learning/courses', { signal }).catch((error) => {
              if ([401, 403].includes(error.status)) return [];
              throw error;
            })
          : [],
      ]);
      return {
        ...course,
        preview: true,
        enrolled: memberships.some(({ id }) => String(id) === courseId),
      };
    },
    [courseId, mode, account]
  );
  const { data: course, error, loading } = usePageData(courseId, load);
  const modules = inOrder(course?.modules);
  const activeModule = openModule === undefined ? modules[0]?.id : openModule;

  async function enroll() {
    if (!account) {
      onLoginClick();
      return;
    }
    setBusy(true);
    setActionError('');
    try {
      await send(`/courses/${courseId}/enrollments`, 'POST');
      navigate(`/program/${courseId}`);
    } catch (error) {
      setActionError(error.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="program-page">
      <div className="program-header">
        <h1>{course ? `Курс: ${course.title}` : courseId === 'new' ? 'Создать курс' : 'Курс'}</h1>
        <Link className="btn-back" to={mode === 'catalog' ? '/#courses-section' : '/profile'}>
          Назад
        </Link>
      </div>
      {loading && <p role="status">Загрузка курса…</p>}
      {error && <p role="alert">{error.message}</p>}
      {!loading && !error && mode === 'owned' && <CourseForm />}
      {course && mode !== 'owned' && (
        <>
          <div className="tabs">
            <button
              className={`tab-btn ${tab === 'course' ? 'active' : ''}`}
              aria-pressed={tab === 'course'}
              onClick={() => setTab('course')}
            >
              Курс
            </button>
            {!course.preview && (
              <button
                className={`tab-btn ${tab === 'chat' ? 'active' : ''}`}
                aria-pressed={tab === 'chat'}
                onClick={() => setTab('chat')}
              >
                Чат курса
              </button>
            )}
          </div>
          {tab === 'chat' ? (
            <section>
              <h2 className="section-title">Чат курса</h2>
              <p>Чат пока недоступен.</p>
            </section>
          ) : (
            <>
              {course.preview && (
                <div className="program-preview">
                  {course.description && <p>{course.description}</p>}
                  {course.enrolled ? (
                    <Link className="btn-back" to={`/program/${courseId}`}>
                      Продолжить обучение
                    </Link>
                  ) : (
                    <button className="btn-back" disabled={busy} onClick={enroll}>
                      Записаться на курс
                    </button>
                  )}
                  {actionError && <p role="alert">{actionError}</p>}
                </div>
              )}
              <h2 className="section-title">Программа курса</h2>
              {modules.length === 0 && <p>В курсе пока нет модулей.</p>}
              <div className="modules-list">
                {modules.map((module) => (
                  <div className="module-card" key={module.id}>
                    <button
                      className="module-header"
                      aria-expanded={activeModule === module.id}
                      onClick={() => setOpenModule(activeModule === module.id ? null : module.id)}
                    >
                      <span>
                        <strong>{module.title}</strong>
                        {module.items && activeModule !== module.id && (
                          <span className="module-info">
                            Уроков: {module.lessons?.length ?? 0} · Тестов:{' '}
                            {module.tests?.length ?? 0}
                          </span>
                        )}
                      </span>
                      <span className="arrow">{activeModule === module.id ? '⌃' : '⌄'}</span>
                    </button>
                    {activeModule === module.id && (
                      <div className="lessons-list">
                        {module.items?.map((item) => (
                          <div className="lesson-row" key={`${item.kind}-${item.id}`}>
                            <span className="lesson-left">
                              <span
                                className={`dot ${item.completed ? 'dot-lesson' : 'dot-test'}`}
                                aria-label={item.completed ? 'Пройдено' : 'Не пройдено'}
                              />
                              {item.title}
                            </span>
                            <Link className="btn-watch" to={playerPath(courseId, item)}>
                              Смотреть
                            </Link>
                          </div>
                        ))}
                        {!module.items?.length && (
                          <p>
                            {module.description ||
                              (course.preview
                                ? 'Материалы доступны после записи.'
                                : 'В модуле пока нет материалов.')}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}

export default function CourseProgram({ account, onLoginClick }) {
  const { courseId, mode } = useParams();
  if (mode === 'owned' && courseId !== 'new')
    return <OwnedCourseEditor key={courseId} courseId={courseId} />;
  return (
    <ProgramContent
      key={`${courseId}-${mode}`}
      courseId={courseId}
      mode={mode}
      account={account?.sub}
      onLoginClick={onLoginClick}
    />
  );
}
