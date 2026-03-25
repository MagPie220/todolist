import { useEffect, useState } from 'react';
import api from '../axios';
import { Link } from 'react-router-dom';
import { useToast } from '../context/ToastContext';

function ProjectsList() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    const fetchProjects = async () => {
      try {
        await api.get('/projects/tasks/check-overdue');

        const response = await api.get('/projects');
        console.log('Проекты:', response.data);
        setProjects(response.data);
      } catch (error) {
        console.error('Ошибка при загрузке проектов:', error);
        showToast('Ошибка при загрузке проектов', 'error');
        if (error.response?.status === 401) {
          window.location.href = '/login';
        }
      } finally {
        setLoading(false);
      }
    };

    fetchProjects();
  }, []);

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="text-gray-500">Загрузка...</div>
      </div>
    );
  }

  if (projects.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500">У вас пока нет проектов.</p>
        <Link to="/projects/create" className="mt-4 inline-block text-blue-600 hover:text-blue-700">
          Создать первый проект →
        </Link>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <Link
          key={project.id}
          to={`/projects/${project.id}`}
          className="block bg-white rounded-lg shadow-sm hover:shadow-md transition-shadow duration-200 border border-gray-200 overflow-hidden"
        >
          <div className="p-6">
            <h3 className="text-xl font-semibold text-gray-900 mb-2">{project.title}</h3>
            <div className="space-y-1">
              <p className="text-sm text-gray-500">
                <span className="font-medium">Автор:</span> {project.author?.login || 'Неизвестен'}
              </p>
              {project.author_id && (
                <p className="text-xs text-gray-400">ID проекта: {project.id}</p>
              )}
            </div>
          </div>
        </Link>
      ))}
    </div>
  );
}

export default ProjectsList;
