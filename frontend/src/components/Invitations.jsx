import { useEffect, useState } from 'react';
import api from '../axios';
import { useToast } from '../context/ToastContext';
import { useNavigate } from 'react-router-dom';

function Invitations() {
  const [invites, setInvites] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const navigate = useNavigate();

  const fetchInvites = async () => {
    try {
      const res = await api.get('/invitations/my-invitations');
      console.log('Приглашения:', res.data);
      setInvites(res.data);
    } catch (err) {
      console.error('Ошибка при загрузке приглашений');
      showToast('Ошибка при загрузке приглашений', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResponse = async (id, status, projectId) => {
    try {
      await api.patch(`/invitations/${id}`, { status });
      showToast(
        status === 'Yes' ? 'Приглашение принято!' : 'Приглашение отклонено',
        status === 'Yes' ? 'success' : 'warning'
      );

      if (status === 'Yes') {
        navigate(`/projects/${projectId}`);
      } else {
        fetchInvites();
      }
    } catch (err) {
      showToast('Ошибка при ответе на приглашение', 'error');
    }
  };

  useEffect(() => {
    fetchInvites();
  }, []);

  if (loading)
    return (
      <div className="flex justify-center items-center py-12">
        <div className="text-gray-500">Загрузка...</div>
      </div>
    );

  return (
    <div>
      <h2 className="text-3xl font-bold text-gray-900 mb-6">Входящие приглашения</h2>

      {invites.length === 0 ? (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-8 text-center">
          <p className="text-gray-500">У вас нет новых приглашений.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {invites.map((inv) => (
            <div key={inv.id} className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
              <div className="mb-4">
                <p className="text-gray-900 text-lg font-medium">
                  Приглашение в проект{' '}
                  <span className="text-blue-600 font-bold">"{inv.project_title}"</span>
                </p>
                <p className="text-gray-600 mt-1">
                  От пользователя: <span className="font-medium">{inv.sender_login}</span>
                </p>
                <p className="text-gray-500 text-sm mt-1">
                  Получено: {new Date(inv.created_at).toLocaleString()}
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => handleResponse(inv.id, 'Yes', inv.project_id)}
                  className="px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 transition-colors"
                >
                  Принять и перейти к проекту
                </button>
                <button
                  onClick={() => handleResponse(inv.id, 'No', null)}
                  className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 transition-colors"
                >
                  Отклонить
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default Invitations;
