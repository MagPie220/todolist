import { useState } from 'react';
import api from '../axios';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';

export default function CreateProject() {
  const [title, setTitle] = useState('');
  const navigate = useNavigate();
  const { showToast } = useToast();

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/projects/create', { title });

      showToast('Проект успешно создан!', 'success');
      navigate('/projects');
    } catch (err) {
      const errorMsg = err.response?.data?.detail || 'Ошибка при создании';
      showToast(errorMsg, 'error');
      if (err.response?.status === 401) {
        navigate('/login');
      }
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
        <h2 className="text-2xl font-bold text-gray-900 text-center mb-6">Создать новый проект</h2>
        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label htmlFor="title" className="block text-sm font-medium text-gray-700">
              Название проекта
            </label>
            <input
              id="title"
              type="text"
              required
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </div>

          <div>
            <button
              type="submit"
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Создать
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
