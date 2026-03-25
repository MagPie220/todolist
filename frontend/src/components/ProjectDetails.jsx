import { useParams, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import api from '../axios';
import { useToast } from '../context/ToastContext';

function ProjectDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [project, setProject] = useState(null);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState('');
  const [taskData, setTaskData] = useState({
    title: '',
    description: '',
    executor_id: '',
    deadline: '',
  });
  const [dateError, setDateError] = useState('');

  const currentUserId = parseInt(localStorage.getItem('user_id'));
  const isCaptain = project && project.author_id === currentUserId;

  const fetchProject = async () => {
    try {
      const response = await api.get(`/projects/${id}`);
      setProject(response.data);
      console.log('Данные проекта обновлены:', response.data.tasks?.length, 'задач');
    } catch (error) {
      console.error('Ошибка загрузки проекта:', error.response?.status);
      showToast('Ошибка при загрузке проекта', 'error');
      if (error.response?.status === 401) {
        navigate('/login');
      }
    } finally {
      setLoading(false);
    }
  };

  const checkAndUpdateOverdue = async () => {
    try {
      const response = await api.get('/projects/tasks/check-overdue');
      if (response.data.updated_count > 0) {
        console.log(`Обновлено ${response.data.updated_count} просроченных задач`);
        await fetchProject();
      }
    } catch (error) {
      console.error('Ошибка при проверке просроченных задач:', error);
    }
  };

  useEffect(() => {
    fetchProject();

    checkAndUpdateOverdue();

    const interval = setInterval(() => {
      console.log('Автоматическая проверка просроченных задач...');
      checkAndUpdateOverdue();
    }, 30000);

    return () => clearInterval(interval);
  }, [id]);

  const handleSendInvite = async () => {
    if (!inviteEmail) {
      showToast('Введите Email!', 'warning');
      return;
    }
    try {
      const userRes = await api.get(`/auth/search?email=${inviteEmail}`);
      const recipientId = userRes.data.id;

      await api.post('/invitations/invite', {
        recipient_id: parseInt(recipientId),
        project_id: parseInt(id),
      });

      showToast('Приглашение успешно отправлено!', 'success');
      setInviteEmail('');
    } catch (err) {
      showToast(err.response?.data?.detail || 'Ошибка при отправке инвайта', 'error');
    }
  };

  const validateDeadline = (deadlineDate) => {
    const currentDate = new Date();
    const selectedDate = new Date(deadlineDate);

    currentDate.setHours(0, 0, 0, 0);
    selectedDate.setHours(0, 0, 0, 0);

    if (selectedDate < currentDate) {
      setDateError('Дедлайн не может быть раньше текущей даты!');
      return false;
    }
    setDateError('');
    return true;
  };

  const handleDeadlineChange = (e) => {
    const value = e.target.value;
    setTaskData({ ...taskData, deadline: value });
    if (value) {
      validateDeadline(value);
    } else {
      setDateError('');
    }
  };

  const getMinDateTime = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    const hours = String(now.getHours()).padStart(2, '0');
    const minutes = String(now.getMinutes()).padStart(2, '0');
    return `${year}-${month}-${day}T${hours}:${minutes}`;
  };

  const handleCreateTask = async (e) => {
    e.preventDefault();

    if (!taskData.deadline) {
      showToast('Укажите дату дедлайна!', 'warning');
      return;
    }

    if (!validateDeadline(taskData.deadline)) {
      showToast('Дедлайн не может быть раньше текущей даты!', 'error');
      return;
    }

    try {
      await api.post(`/projects/${id}/tasks`, {
        ...taskData,
        executor_id: taskData.executor_id ? parseInt(taskData.executor_id) : null,
        project_id: parseInt(id),
        deadline: new Date(taskData.deadline).toISOString(),
        started_at: new Date().toISOString(),
        status: 'Process',
      });
      showToast('Задача успешно создана!', 'success');
      setIsModalOpen(false);
      setTaskData({ title: '', description: '', executor_id: '', deadline: '' });
      setDateError('');
      await checkAndUpdateOverdue();
      fetchProject();
    } catch (err) {
      showToast(err.response?.data?.detail || 'Ошибка при создании задачи', 'error');
    }
  };

  const handleCompleteTask = async (taskId) => {
    try {
      await checkAndUpdateOverdue();

      const response = await api.get(`/projects/${id}`);
      const updatedProject = response.data;

      const task = updatedProject?.tasks?.find((t) => t.id === taskId);

      if (task && task.status === 'Overdue') {
        showToast('Невозможно завершить просроченную задачу', 'error');
        setProject(updatedProject);
        return;
      }

      await api.patch(`/projects/tasks/${taskId}/complete`);
      showToast('Задача завершена!', 'success');
      fetchProject();
    } catch (err) {
      console.error('Ошибка:', err);
      showToast(err.response?.data?.detail || 'Ошибка доступа', 'error');
    }
  };

  const handleDeleteTask = async (taskId) => {
    if (!confirm('Вы уверены, что хотите удалить эту задачу? Это действие нельзя отменить.')) {
      return;
    }

    try {
      await checkAndUpdateOverdue();

      await api.delete(`/projects/tasks/${taskId}`);
      showToast('Задача успешно удалена!', 'success');
      fetchProject();
    } catch (err) {
      console.error('Ошибка при удалении задачи:', err);
      showToast(err.response?.data?.detail || 'Ошибка при удалении задачи', 'error');
    }
  };

  const handleAssignExecutor = async (taskId, executorId) => {
    try {
      await api.patch(`/projects/tasks/${taskId}/assign`, {
        executor_id: executorId ? parseInt(executorId) : null,
      });
      showToast('Ответственный назначен', 'success');
      fetchProject();
    } catch (err) {
      showToast(
        err.response?.data?.detail || 'Только капитан может менять ответственного',
        'error'
      );
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-gray-500">Загрузка данных...</div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="flex justify-center items-center min-h-screen">
        <div className="text-gray-500">Проект не найден</div>
      </div>
    );
  }

  return (
    <div className="w-full bg-gray-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <button
          onClick={() => navigate('/projects')}
          className="mb-6 inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors"
        >
          К списку проектов
        </button>

        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6 mb-8">
          <div className="flex justify-between items-start flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{project.title}</h1>
              <p className="text-gray-600">
                <span className="font-medium">Капитан:</span> {project.author?.login} (ID:{' '}
                {project.author_id})
              </p>
              <p className="text-gray-500 text-sm mt-1">Участников: {project.users?.length || 0}</p>
            </div>
            {isCaptain && (
              <button
                onClick={() => setIsModalOpen(true)}
                className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
              >
                + Создать задачу
              </button>
            )}
          </div>

          {isCaptain && (
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <h4 className="text-sm font-medium text-blue-900 mb-3">Пригласить участника:</h4>
              <div className="flex gap-3 flex-wrap">
                <input
                  type="email"
                  placeholder="Email пользователя"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                />
                <button
                  onClick={handleSendInvite}
                  className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Отправить приглашение
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-2">
                Приглашение будет отправлено пользователю с указанным email.
              </p>
            </div>
          )}
        </div>

        <div className="mt-8">
          <h3 className="text-2xl font-bold text-gray-900 mb-4">
            Задачи проекта ({project.tasks?.length || 0})
          </h3>

          {!project.tasks || project.tasks.length === 0 ? (
            <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
              <p className="text-gray-500">В этом проекте пока нет задач.</p>
              {isCaptain && (
                <button
                  onClick={() => setIsModalOpen(true)}
                  className="mt-4 px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors"
                >
                  Создать первую задачу
                </button>
              )}
            </div>
          ) : (
            <div className="space-y-4">
              {project.tasks.map((task) => (
                <div
                  key={task.id}
                  className={`bg-white rounded-lg shadow-sm border p-6 transition-all ${
                    task.status === 'Ready'
                      ? 'border-green-200 bg-green-50'
                      : task.status === 'Overdue'
                        ? 'border-red-200 bg-red-50'
                        : 'border-gray-200 hover:shadow-md'
                  }`}
                >
                  <div className="flex justify-between items-start mb-3 flex-wrap gap-2">
                    <h4 className="text-xl font-semibold text-gray-900">{task.title}</h4>
                    <span
                      className={`px-2 py-1 text-xs font-medium rounded-full ${
                        task.status === 'Ready'
                          ? 'bg-green-100 text-green-800'
                          : task.status === 'Overdue'
                            ? 'bg-red-100 text-red-800'
                            : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {task.status === 'Ready'
                        ? '✓ Завершена'
                        : task.status === 'Overdue'
                          ? '⚠ Просрочена'
                          : 'В процессе'}
                    </span>
                  </div>

                  <p className="text-gray-600 mb-3">{task.description || 'Нет описания'}</p>

                  <div className="flex flex-wrap gap-4 mb-4 text-sm">
                    <p className="text-gray-500">
                      <span className="font-medium">Дедлайн:</span>{' '}
                      {new Date(task.deadline).toLocaleString()}
                    </p>
                    {task.started_at && (
                      <p className="text-gray-500">
                        <span className="font-medium">Создана:</span>{' '}
                        {new Date(task.started_at).toLocaleString()}
                      </p>
                    )}
                  </div>

                  <div className="border-t border-gray-200 pt-4 mb-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-gray-700">Ответственный:</span>
                      {isCaptain ? (
                        <select
                          value={task.executor_id || ''}
                          onChange={(e) => handleAssignExecutor(task.id, e.target.value)}
                          className="px-2 py-1 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                        >
                          <option value="">-- Не назначен --</option>
                          <option value={project.author_id}>{project.author?.login} (Автор)</option>
                          {project.users &&
                            project.users.map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.login}
                              </option>
                            ))}
                        </select>
                      ) : (
                        <span className="text-gray-600">
                          {task.executor_id
                            ? project.users?.find((u) => u.id == task.executor_id)?.login ||
                              (project.author_id == task.executor_id
                                ? project.author?.login
                                : 'Неизвестно')
                            : 'Не назначен'}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex gap-3">
                    {task.status === 'Process' &&
                      (isCaptain || task.executor_id === currentUserId) && (
                        <button
                          onClick={() => handleCompleteTask(task.id)}
                          className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                        >
                          Завершить задачу
                        </button>
                      )}

                    {isCaptain && (
                      <button
                        onClick={() => handleDeleteTask(task.id)}
                        className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                      >
                        Удалить задачу
                      </button>
                    )}
                  </div>

                  {task.status === 'Overdue' && (
                    <div className="mt-3 text-sm text-red-600 bg-red-100 p-2 rounded flex items-center gap-2">
                      <span></span>
                      <span>Задача просрочена! Завершить невозможно.</span>
                    </div>
                  )}

                  {task.status === 'Ready' && (
                    <div className="mt-3 text-sm text-green-600 bg-green-100 p-2 rounded flex items-center gap-2">
                      <span></span>
                      <span>Задача выполнена!</span>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {isModalOpen && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <form
              onSubmit={handleCreateTask}
              className="bg-white rounded-lg shadow-xl max-w-md w-full p-6"
            >
              <h2 className="text-2xl font-bold text-gray-900 mb-4">Новая задача</h2>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Название <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    type="text"
                    placeholder="Введите название задачи"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    onChange={(e) => setTaskData({ ...taskData, title: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Описание</label>
                  <textarea
                    placeholder="Опишите задачу подробнее"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    rows="3"
                    onChange={(e) => setTaskData({ ...taskData, description: e.target.value })}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Исполнитель
                  </label>
                  <select
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500"
                    onChange={(e) => setTaskData({ ...taskData, executor_id: e.target.value })}
                  >
                    <option value="">-- Не назначен --</option>
                    <option value={project.author_id}>{project.author?.login} (Автор)</option>
                    {project.users &&
                      project.users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.login}
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Дедлайн <span className="text-red-500">*</span>
                  </label>
                  <input
                    required
                    type="datetime-local"
                    min={getMinDateTime()}
                    className={`w-full px-3 py-2 border rounded-md focus:outline-none focus:ring-blue-500 focus:border-blue-500 ${
                      dateError ? 'border-red-500' : 'border-gray-300'
                    }`}
                    onChange={handleDeadlineChange}
                    value={taskData.deadline}
                  />
                  {dateError && (
                    <p className="text-red-500 text-xs mt-1 flex items-center gap-1">
                      <span></span>
                      {dateError}
                    </p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    Укажите дату и время, до которого нужно выполнить задачу.
                  </p>
                </div>
              </div>

              <div className="flex gap-3 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setDateError('');
                    setTaskData({ title: '', description: '', executor_id: '', deadline: '' });
                  }}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 transition-colors"
                >
                  Отмена
                </button>
                <button
                  type="submit"
                  disabled={!!dateError}
                  className={`flex-1 px-4 py-2 rounded-md transition-colors ${
                    dateError
                      ? 'bg-gray-400 cursor-not-allowed'
                      : 'bg-blue-600 hover:bg-blue-700 text-white'
                  }`}
                >
                  Создать задачу
                </button>
              </div>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}

export default ProjectDetails;
