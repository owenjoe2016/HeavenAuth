import { useEffect, useState } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

export default function Login() {
  const [form, setForm] = useState({ userID: '', userPasswd: '' });
  const [games, setGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState('');
  const navigate = useNavigate();

  useEffect(() => {
    const fetchGames = async () => {
      try {
        const res = await axios.get(`${API_URL}/games`);
        setGames(res.data);

        const storedGame = localStorage.getItem('selectedGameID');
        const storedExists = res.data.some(game => game._id === storedGame);
        const ark = res.data.find(game => game.gameName === 'ARK');

        if (storedExists) {
          setSelectedGame(storedGame);
        } else if (ark) {
          setSelectedGame(ark._id);
        } else if (res.data.length > 0) {
          setSelectedGame(res.data[0]._id);
        }
      } catch (err) {
        console.error("fetchGames error:", err);
      }
    };

    fetchGames();
  }, []);

  const handleLogin = async (e) => {
    e.preventDefault();

    if (!selectedGame) {
      return alert("Please select a game.");
    }

    try {
      const res = await axios.post(`${API_URL}/login`, form);
      if (res.data.success) {
        localStorage.setItem('adminToken', res.data.token);
        localStorage.setItem('selectedGameID', selectedGame);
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
            <label className="block text-sm font-medium text-gray-400">Game</label>
            <select
              className="w-full p-3 mt-1 text-white bg-gray-700 rounded focus:outline-none focus:ring-2 focus:ring-blue-500"
              value={selectedGame}
              onChange={(e) => setSelectedGame(e.target.value)}
            >
              {games.map(game => (
                <option key={game._id} value={game._id}>{game.gameName}</option>
              ))}
            </select>
          </div>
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
