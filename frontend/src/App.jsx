import { BrowserRouter as Router, Routes, Route, Link, useNavigate } from 'react-router-dom';
import Register from './components/Register';
import Login from './components/Login';
import CreateProject from './components/CreateProject';
import ProjectsList from './components/ProjectsList';
import ProjectDetails from './components/ProjectDetails';
import Invitations from './components/Invitations';
import DeadlineNotifications from './components/DeadlineNotifications';
import { useAuth } from './context/AuthContext';
import { useToast } from './context/ToastContext';

function Navigation() {
  const { isAuthenticated, user, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    showToast('Вы вышли из системы', 'info');
    navigate('/');
  };

  return (
    <nav className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-50">
      <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          <div className="flex space-x-8">
            <Link
              to="/"
              className="inline-flex items-center px-1 pt-1 text-gray-900 hover:text-gray-600"
            >
              Главная
            </Link>

            {!isAuthenticated ? (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center px-1 pt-1 text-gray-900 hover:text-gray-600"
                >
                  Регистрация
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center px-1 pt-1 text-gray-900 hover:text-gray-600"
                >
                  Вход
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/projects"
                  className="inline-flex items-center px-1 pt-1 text-gray-900 hover:text-gray-600"
                >
                  Мои проекты
                </Link>
                <Link
                  to="/projects/create"
                  className="inline-flex items-center px-1 pt-1 text-gray-900 hover:text-gray-600"
                >
                  Новый проект
                </Link>
                <Link
                  to="/invitations"
                  className="inline-flex items-center px-1 pt-1 text-gray-900 hover:text-gray-600"
                >
                  Приглашения
                </Link>
              </>
            )}
          </div>

          <div className="flex items-center space-x-4">
            {isAuthenticated ? (
              <>
                <div className="flex items-center space-x-3">
                  <div className="flex items-center space-x-2">
                    <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center text-white font-semibold">
                      {user?.login?.charAt(0).toUpperCase() || 'U'}
                    </div>
                    <span className="text-gray-700 font-medium">
                      {user?.login || 'Пользователь'}
                    </span>
                  </div>
                  <button
                    onClick={handleLogout}
                    className="px-3 py-1.5 text-sm text-red-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors"
                  >
                    Выйти
                  </button>
                </div>
              </>
            ) : (
              <div className="text-gray-400 text-sm">Не авторизован</div>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}

function App() {
  const { isAuthenticated } = useAuth();

  return (
    <Router>
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navigation />

        <main className="flex-grow w-full">
          <div className="w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <Routes>
              <Route
                path="/"
                element={
                  <div>
                    <h1 className="text-4xl font-bold text-gray-900 text-center">
                      Добро пожаловать в todolist
                    </h1>
                    <p className="mt-4 text-xl text-gray-600 text-center">
                      Управляйте проектами и задачами с легкостью
                    </p>
                  </div>
                }
              />
              <Route path="/register" element={<Register />} />
              <Route path="/login" element={<Login />} />
              <Route path="/projects/create" element={<CreateProject />} />
              <Route path="/invitations" element={<Invitations />} />
              <Route
                path="/projects"
                element={
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900 mb-8">Ваши проекты</h1>
                    <ProjectsList />
                  </div>
                }
              />
              <Route path="/projects/:id" element={<ProjectDetails />} />
            </Routes>
          </div>
        </main>

        <footer className="bg-white border-t border-gray-200 mt-auto">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex flex-col items-center justify-center space-y-2">
              <p className="text-gray-500 text-sm">todolist</p>
              <p className="text-gray-400 text-sm">Кострома 2026</p>
            </div>
          </div>
        </footer>

        {isAuthenticated && <DeadlineNotifications />}
      </div>
    </Router>
  );
}

export default App;
