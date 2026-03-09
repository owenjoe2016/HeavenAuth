import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL ;

export default function RegisterKey() {
  const navigate = useNavigate();
  const [games, setGames] = useState([]);
  
  const [form, setForm] = useState({
    gameID: '',
    key: '',
    duration: 30 // Basic 30 days
  });

  useEffect(() => {
    axios.get(`${API_URL}/games`).then(res => {
      setGames(res.data);
      if (res.data.length > 0) setForm(f => ({ ...f, gameID: res.data[0]._id }));
    });
  }, []);

  // Generate a 32-character unique key (generated in Frontend)
  const generateKey = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
    let result = '';
    for (let i = 0; i < 32; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setForm(f => ({ ...f, key: result }));
  };

  const handleSubmit = async () => {

    if (!form.key || !form.gameID)
      return alert("Please complete game selection and key generation.");

    try {

      const token = localStorage.getItem('adminToken');

      console.log("get token:",token);

      const res = await axios.post(
        `${API_URL}/registerKey`,
        form,
        {
          headers: {
            Authorization: `Bearer ${token}`
          }
        }
      );

      if (res.data.success) {
        alert("Registration successful!");
        navigate('/dashboard');
      }

    } catch (err) {

      console.error("registerKey error:", err);

      if (err.response?.status === 401 || err.response?.status === 403) {

        alert("Session expired. Please login again.");

        localStorage.removeItem("adminToken");

        navigate("/login");

      } else {

        alert("Registration failed: " + (err.response?.data?.message || err.message));

      }

    }

  };

  return (
    <div className="flex items-center justify-center h-screen bg-gray-100">
      <div className="w-full max-w-lg p-8 bg-white rounded-lg shadow-lg">
        <h2 className="mb-6 text-2xl font-bold text-gray-800">Register a new key (Register)</h2>
        
        <div className="space-y-6">
          {/* Game Selection*/}
          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">Game Selection</label>
            <select 
              className="w-full p-3 border rounded"
              value={form.gameID}
              onChange={(e) => setForm({...form, gameID: e.target.value})}
            >
              {games.map(g => (
                <option key={g._id} value={g._id}>{g.gameName}</option>
              ))}
            </select>
          </div>

          {/* Select expiration date */}
          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">Expiration date</label>
            <select 
              className="w-full p-3 border rounded"
              value={form.duration}
              onChange={(e) => setForm({...form, duration: Number(e.target.value)})}
            >
              <option value={7}>1 week (7 days)</option>
              <option value={30}>1 month (30 days)</option>
              <option value={180}>6 months (180 days)</option>
              <option value={365}>1 year (365 days)</option>
            </select>
          </div>

          {/* Generate and display keys */}
          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">Authentication Key</label>
            <div className="flex gap-2">
              <input 
                type="text" 
                readOnly
                className="w-full p-3 bg-gray-100 border rounded font-mono text-sm"
                value={form.key}
                placeholder="Please click Generate Key"
              />
              <button 
                onClick={generateKey}
                className="px-4 py-2 text-white bg-indigo-600 rounded hover:bg-indigo-700"
              >
                Generate Key
              </button>
            </div>
          </div>

          {/* Register button*/}
          <div className="flex gap-4 mt-8">
             <button 
              onClick={() => navigate('/dashboard')}
              className="w-1/2 py-3 font-bold text-gray-700 bg-gray-200 rounded hover:bg-gray-300"
            >
              Cancel
            </button>
            <button 
              onClick={handleSubmit}
              className="w-1/2 py-3 font-bold text-white bg-blue-600 rounded hover:bg-blue-700"
            >
              Registration complete
            </button>
          </div>

        </div>
      </div>
    </div>
  );
}