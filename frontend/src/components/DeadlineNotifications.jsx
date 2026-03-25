import { useState, useEffect } from 'react';
import { AlertTriangle, Clock, Calendar, X, CheckCircle } from 'lucide-react';
import api from '../axios';
import { useToast } from '../context/ToastContext';

const DeadlineNotifications = () => {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [deadlines, setDeadlines] = useState({ overdue: [], upcoming: [] });
  const { showToast } = useToast();

  const fetchDeadlines = async () => {
    try {
      const response = await api.get('/projects/tasks/deadlines');
      console.log('Данные о дедлайнах:', response.data);
      setDeadlines(response.data);

      const totalNotifications = response.data.total_overdue + response.data.total_upcoming;

      if (totalNotifications > 0) {
        const newNotifications = [];

        response.data.overdue_tasks.forEach((task) => {
          newNotifications.push({
            id: `overdue-${task.task_id}`,
            task_id: task.task_id,
            title: task.task_title,
            project: task.project_title,
            message: `Задача "${task.task_title}" в проекте "${task.project_title}" просрочена!`,
            type: 'overdue',
            deadline: task.deadline,
            hours_left: task.hours_left,
          });
        });

        response.data.upcoming_tasks.forEach((task) => {
          newNotifications.push({
            id: `upcoming-${task.task_id}`,
            task_id: task.task_id,
            title: task.task_title,
            project: task.project_title,
            message: `Задача "${task.task_title}" в проекте "${task.project_title}" будет просрочена через ${Math.abs(Math.round(task.hours_left))} часов!`,
            type: 'upcoming',
            deadline: task.deadline,
            hours_left: task.hours_left,
          });
        });

        setNotifications(newNotifications);

        if (response.data.total_overdue > 0) {
          showToast(`У вас ${response.data.total_overdue} просроченных задач!`, 'error', 5000);
        } else if (response.data.total_upcoming > 0) {
          showToast(
            `У вас ${response.data.total_upcoming} задач, срок выполнения которых истекает скоро!`,
            'warning',
            5000
          );
        }
      } else {
        setNotifications([]);
      }
    } catch (error) {
      console.error('Ошибка при загрузке дедлайнов:', error);
    }
  };

  useEffect(() => {
    fetchDeadlines();
    const interval = setInterval(fetchDeadlines, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, []);

  const removeNotification = (id) => {
    setNotifications((prev) => prev.filter((n) => n.id !== id));
  };

  const getIcon = (type) => {
    switch (type) {
      case 'overdue':
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'upcoming':
        return <Clock className="w-5 h-5 text-yellow-500" />;
      default:
        return <Calendar className="w-5 h-5 text-blue-500" />;
    }
  };

  const getBgColor = (type) => {
    switch (type) {
      case 'overdue':
        return 'bg-red-50 border-red-200';
      case 'upcoming':
        return 'bg-yellow-50 border-yellow-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  const getTextColor = (type) => {
    switch (type) {
      case 'overdue':
        return 'text-red-800';
      case 'upcoming':
        return 'text-yellow-800';
      default:
        return 'text-blue-800';
    }
  };

  if (notifications.length === 0) {
    return null;
  }

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative bg-red-500 text-white rounded-full p-3 shadow-lg hover:bg-red-600 transition-colors"
      >
        <AlertTriangle className="w-6 h-6" />
        {notifications.length > 0 && (
          <span className="absolute -top-1 -right-1 bg-yellow-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
            {notifications.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute bottom-14 right-0 w-96 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden">
          <div className="bg-gray-50 px-4 py-3 border-b border-gray-200 flex justify-between items-center">
            <h3 className="font-semibold text-gray-900">Уведомления о задачах</h3>
            <button onClick={() => setIsOpen(false)} className="text-gray-400 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="max-h-96 overflow-y-auto">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`${getBgColor(notification.type)} border-b p-4 relative`}
              >
                <div className="flex items-start gap-3">
                  <div className="flex-shrink-0">{getIcon(notification.type)}</div>
                  <div className="flex-1">
                    <p className={`text-sm font-medium ${getTextColor(notification.type)}`}>
                      {notification.message}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Дедлайн: {new Date(notification.deadline).toLocaleString()}
                    </p>
                    {notification.hours_left && notification.type === 'upcoming' && (
                      <p className="text-xs text-yellow-600 mt-1">
                        Осталось: {Math.abs(Math.round(notification.hours_left))} часов
                      </p>
                    )}
                  </div>
                  <button
                    onClick={() => removeNotification(notification.id)}
                    className="flex-shrink-0 text-gray-400 hover:text-gray-600"
                  >
                    <X className="w-3 h-3" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="bg-gray-50 px-4 py-2 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              {deadlines.total_overdue > 0 && `${deadlines.total_overdue} просрочено, `}
              {deadlines.total_upcoming > 0 && `${deadlines.total_upcoming} скоро просрочат`}
              {deadlines.total_overdue === 0 && deadlines.total_upcoming === 0 && 'Нет уведомлений'}
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeadlineNotifications;
