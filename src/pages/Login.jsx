import { useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

export default function Login() {
  const [form, setForm] = useState({ userID: '', userPasswd: '' });
  const navigate = useNavigate();

  const handleLogin = async (e) => {
    e.preventDefault();
    try {
      const res = await axios.post(`${API_URL}/login`, form);
      if (res.data.success) {
        localStorage.setItem('adminToken', res.data.token);
        navigate('/dashboard');
      }
    } catch (err) {
      alert('Login failed: Please check your ID or password.');
    }
  };

  return (
    <div className="flex items-center justify-center min-h-screen  bg-gray-900">
      <div className="w-full max-w-md p-8 bg-gray-800 rounded-lg shadow-lg mx-auto" >
        <h2 className="mb-6 text-3xl font-bold text-center text-white">Heaven Admin</h2>
        <form onSubmit={handleLogin} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-400">User ID</label>
            <input 
              type="text" 
              className="w-full p-3 mt-1 text-white bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              onChange={(e) => setForm({...form, userID: e.target.value})}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-400">Password</label>
            <input 
              type="password" 
              className="w-full p-3 mt-1 text-white bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              onChange={(e) => setForm({...form, userPasswd: e.target.value})}
            />
          </div>
          <button type="submit" className="w-full py-3 font-bold text-white bg-blue-600 rounded hover:bg-blue-700 transition shadow-lg">
            Log in
          </button>
        </form>
        <div className="mt-6 text-center">
          <Link to="/system" className="text-sm font-medium text-blue-400 hover:text-blue-300">
            System Management
          </Link>
        </div>
      </div>
    </div>
  );
}
