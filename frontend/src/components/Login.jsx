import { useState } from 'react';
import api from '../axios';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../context/ToastContext';
import { useAuth } from '../context/AuthContext';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();
  const { showToast } = useToast();
  const { login } = useAuth();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      console.log('1. Отправка запроса на вход...');
      const res = await api.post('/auth/login', { email, password });
      console.log('2. Ответ от /login:', res.data);

      localStorage.setItem('token', res.data.access_token);
      localStorage.setItem('user_id', res.data.user_id);

      try {
        console.log('3. Запрос данных пользователя...');
        const userRes = await api.get('/auth/me');
        console.log('4. Ответ от /me:', userRes.data);

        const userData = userRes.data;
        localStorage.setItem('user_login', userData.login);
        localStorage.setItem('user_email', userData.email);

        const tokenData = {
          access_token: res.data.access_token,
          user_id: res.data.user_id,
          login: userData.login,
          email: userData.email,
        };

        login(tokenData);
        showToast(`Добро пожаловать, ${userData.login}!`, 'success');
      } catch (userErr) {
        console.error('5. Ошибка при получении данных пользователя:', userErr);
        console.error('Статус ошибки:', userErr.response?.status);
        console.error('Детали ошибки:', userErr.response?.data);

        const fallbackLogin = email.split('@')[0];
        localStorage.setItem('user_login', fallbackLogin);
        localStorage.setItem('user_email', email);

        const tokenData = {
          access_token: res.data.access_token,
          user_id: res.data.user_id,
          login: fallbackLogin,
          email: email,
        };

        login(tokenData);
        showToast(`Добро пожаловать, ${fallbackLogin}!`, 'success');
      }

      console.log('6. Проверка просроченных задач...');
      await api.get('/projects/tasks/check-overdue');

      console.log('7. Перенаправление на /projects');
      navigate('/projects');
    } catch (err) {
      console.error('Ошибка при входе:', err);
      console.error('Статус:', err.response?.status);
      console.error('Данные ошибки:', err.response?.data);
      showToast('Неверный логин или пароль', 'error');
    }
  };

  return (
    <div className="max-w-md mx-auto">
      <div className="bg-white py-8 px-4 shadow sm:rounded-lg sm:px-10">
        <h2 className="text-2xl font-bold text-gray-900 text-center mb-6">Вход в аккаунт</h2>
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label htmlFor="email" className="block text-sm font-medium text-gray-700">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>

          <div>
            <label htmlFor="password" className="block text-sm font-medium text-gray-700">
              Пароль
            </label>
            <input
              id="password"
              type="password"
              required
              className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-blue-500 focus:border-blue-500"
              onChange={(e) => setPassword(e.target.value)}
            />
          </div>

          <div>
            <button
              type="submit"
              className="w-full flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
            >
              Войти
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
