import { useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` }
});

const emptyForm = {
  gameName: '',
  price1: 0,
  price2: 0,
  price3: 0,
  price4: 0,
  price5: 0
};

const priceInputs = [
  { name: 'price1', label: '7 days' },
  { name: 'price2', label: '15 days' },
  { name: 'price3', label: '30 days' },
  { name: 'price4', label: '180 days' },
  { name: 'price5', label: '365 days' }
];

export default function GameManagement() {
  const navigate = useNavigate();
  const [games, setGames] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState('');

  const fetchGames = async () => {
    const res = await axios.get(`${API_URL}/games`);
    setGames(res.data);
  };

  useEffect(() => {
    fetchGames();
  }, []);

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId('');
  };

  const handleEdit = (game) => {
    setEditingId(game._id);
    setForm({
      gameName: game.gameName,
      price1: game.price1 || 0,
      price2: game.price2 || 0,
      price3: game.price3 || 0,
      price4: game.price4 || 0,
      price5: game.price5 || 0
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      if (editingId) {
        await axios.put(`${API_URL}/games/${editingId}`, form, authHeaders());
      } else {
        await axios.post(`${API_URL}/games`, form, authHeaders());
      }

      resetForm();
      fetchGames();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to save game.");
    }
  };

  const handleDelete = async (id) => {
    if (!confirm("Are you sure you want to delete this game?")) return;

    try {
      await axios.delete(`${API_URL}/games/${id}`, authHeaders());
      if (editingId === id) resetForm();
      fetchGames();
    } catch (err) {
      alert(err.response?.data?.message || "Failed to delete game.");
    }
  };

  return (
    <div className="min-h-screen p-8 bg-gray-100">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Game Management</h1>
          <div className="flex gap-3">
            <button
              className="px-4 py-2 font-semibold text-white bg-red-600 rounded hover:bg-red-700"
              onClick={() => navigate('/dashboard')}
            >
              Key Management
            </button>
            <button
              className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700"
              onClick={() => navigate('/files')}
            >
              Files
            </button>
            <button
              className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700"
              onClick={() => navigate('/statistics')}
            >
              Statistics
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 mb-6 bg-white rounded-lg shadow">
          <div className="grid gap-4 md:grid-cols-6">
            <div className="md:col-span-2">
              <label className="block mb-2 text-sm font-bold text-gray-700">Game Name</label>
              <input
                className="w-full p-3 border rounded"
                value={form.gameName}
                onChange={(e) => setForm({ ...form, gameName: e.target.value })}
              />
            </div>

            {priceInputs.map(input => (
              <div key={input.name}>
                <label className="block mb-2 text-sm font-bold text-gray-700">{input.label}</label>
                <input
                  type="number"
                  min={0}
                  step="0.01"
                  className="w-full p-3 border rounded"
                  value={form[input.name]}
                  onChange={(e) => setForm({ ...form, [input.name]: Number(e.target.value) })}
                />
              </div>
            ))}
          </div>

          <div className="flex gap-3 mt-5">
            <button className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700">
              {editingId ? 'Update Game' : 'Add Game'}
            </button>
            {editingId && (
              <button type="button" onClick={resetForm} className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700">
                Cancel Edit
              </button>
            )}
          </div>
        </form>

        <div className="overflow-hidden bg-white rounded-lg shadow">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-200">
              <tr>
                <th className="p-4 font-semibold text-gray-600">Game</th>
                {priceInputs.map(input => (
                  <th key={input.name} className="p-4 font-semibold text-gray-600">{input.label}</th>
                ))}
                <th className="p-4 font-semibold text-gray-600">Edit</th>
              </tr>
            </thead>
            <tbody>
              {games.map(game => (
                <tr key={game._id} className="border-b hover:bg-gray-50">
                  <td className="p-4 font-semibold">{game.gameName}</td>
                  {priceInputs.map(input => (
                    <td key={input.name} className="p-4">{Number(game[input.name] || 0).toFixed(2)}</td>
                  ))}
                  <td className="p-4">
                    <div className="flex gap-2">
                      <button onClick={() => handleEdit(game)} className="px-3 py-1 text-xs font-semibold text-white bg-blue-600 rounded hover:bg-blue-700">
                        Edit
                      </button>
                      <button onClick={() => handleDelete(game._id)} className="px-3 py-1 text-xs font-semibold text-white bg-red-600 rounded hover:bg-red-700">
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
