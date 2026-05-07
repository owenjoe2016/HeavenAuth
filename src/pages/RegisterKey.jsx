import { useState, useEffect } from 'react';
import axios from 'axios';
import { useLocation, useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` }
});

const durationOptions = [
  { value: 7, label: '7 days', priceField: 'price1' },
  { value: 15, label: '15 days', priceField: 'price2' },
  { value: 30, label: '30 days', priceField: 'price3' },
  { value: 180, label: '180 days', priceField: 'price4' },
  { value: 365, label: '365 days', priceField: 'price5' }
];

export default function RegisterKey() {
  const navigate = useNavigate();
  const location = useLocation();
  const [games, setGames] = useState([]);
  const [generatedKeys, setGeneratedKeys] = useState([]);
  const [form, setForm] = useState({
    gameID: '',
    duration: 30,
    count: 1
  });

  useEffect(() => {
    axios.get(`${API_URL}/games`).then(res => {
      setGames(res.data);
      const routeGame = location.state?.gameID;
      const storedGame = localStorage.getItem('selectedGameID');
      const routeExists = res.data.some(game => game._id === routeGame);
      const storedExists = res.data.some(game => game._id === storedGame);

      if (routeExists) {
        localStorage.setItem('selectedGameID', routeGame);
        setForm(f => ({ ...f, gameID: routeGame }));
      } else if (storedExists) {
        setForm(f => ({ ...f, gameID: storedGame }));
      } else if (res.data.length > 0) {
        localStorage.setItem('selectedGameID', res.data[0]._id);
        setForm(f => ({ ...f, gameID: res.data[0]._id }));
      }
    });
  }, []);

  const downloadKeys = (keys) => {
    const fileContent = JSON.stringify(keys.map(item => ({ key: item.key })), null, 2);
    const blob = new Blob([fileContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');

    link.href = url;
    link.download = `keys-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const handleSubmit = async () => {
    if (!form.gameID) return alert("Please select a game.");
    if (!form.count || Number(form.count) < 1) return alert("Please enter a valid key count.");

    try {
      const res = await axios.post(`${API_URL}/registerKey`, form, authHeaders());

      if (res.data.success) {
        setGeneratedKeys(res.data.keys || []);
        downloadKeys(res.data.keys || []);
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

  const selectedGame = games.find(game => game._id === form.gameID);
  const selectedDuration = durationOptions.find(item => item.value === Number(form.duration));
  const currentPrice = selectedGame && selectedDuration
    ? Number(selectedGame[selectedDuration.priceField] || 0)
    : 0;

  return (
    <div className="min-h-screen p-8 bg-gray-100">
      <div className="w-full max-w-3xl p-8 mx-auto bg-white rounded-lg shadow-lg">
        <h2 className="mb-6 text-2xl font-bold text-gray-800">Register New Keys</h2>

        <div className="space-y-6">
          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">Game Selection</label>
            <select
              className="w-full p-3 border rounded"
              value={form.gameID}
              onChange={(e) => {
                localStorage.setItem('selectedGameID', e.target.value);
                setForm({ ...form, gameID: e.target.value });
              }}
            >
              {games.map(g => (
                <option key={g._id} value={g._id}>{g.gameName}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">Duration</label>
            <select
              className="w-full p-3 border rounded"
              value={form.duration}
              onChange={(e) => setForm({ ...form, duration: Number(e.target.value) })}
            >
              {durationOptions.map(option => (
                <option key={option.value} value={option.value}>{option.label}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">Price</label>
            <input
              type="text"
              readOnly
              className="w-full p-3 bg-gray-100 border rounded"
              value={currentPrice.toFixed(2)}
            />
          </div>

          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">Key Count</label>
            <input
              type="number"
              min={1}
              max={500}
              className="w-full p-3 border rounded"
              value={form.count}
              onChange={(e) => setForm({ ...form, count: Number(e.target.value) })}
            />
          </div>

          <div className="flex gap-4 mt-8">
            <button
              onClick={() => navigate('/dashboard')}
              className="w-1/2 py-3 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              className="w-1/2 py-3 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700"
            >
              Generate
            </button>
          </div>
        </div>

        {generatedKeys.length > 0 && (
          <div className="mt-8">
            <h3 className="mb-3 text-lg font-bold text-gray-800">Generated Key List</h3>
            <pre className="max-h-80 p-4 overflow-auto text-sm bg-gray-100 border rounded">
              {JSON.stringify(generatedKeys.map(item => ({ key: item.key })), null, 2)}
            </pre>
          </div>
        )}
      </div>
    </div>
  );
}
