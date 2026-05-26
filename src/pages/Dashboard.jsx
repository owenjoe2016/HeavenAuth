import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem("adminToken")}` }
});

const ControlBar = ({
  selectedGame,
  limit,
  setLimit,
  page,
  setPage,
  search,
  setSearch,
  navigate,
  totalPages
}) => (
  <div className="flex flex-wrap items-center justify-between gap-4 p-4 mb-4 bg-white rounded-lg shadow">
    <div className="flex flex-wrap items-center gap-4">
      <select
        className="p-2 border rounded"
        value={limit}
        onChange={(e) => {
          setLimit(Number(e.target.value));
          setPage(1);
        }}
      >
        <option value={10}>10</option>
        <option value={20}>20</option>
        <option value={50}>50</option>
      </select>

      <input
        type="text"
        className="p-2 border rounded"
        placeholder="Search key..."
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          setPage(1);
        }}
      />
    </div>

    <div className="flex flex-wrap gap-4">
      <div className="flex items-center gap-2">
        <button
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page <= 1}
          className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Prev
        </button>
        <span>Page {page} / {totalPages}</span>
        <button
          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages}
          className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
      <button
        onClick={() => navigate('/register', { state: { gameID: selectedGame } })}
        className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700"
      >
        New...
      </button>
    </div>
  </div>
);

export default function Dashboard() {
  const navigate = useNavigate();
  const [keys, setKeys] = useState([]);
  const [games, setGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState('');
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [total, setTotal] = useState(0);

  const totalPages = Math.max(1, Math.ceil(total / limit));

  useEffect(() => {
    const fetchGames = async () => {
      try {
        const res = await axios.get(`${API_URL}/games`);
        setGames(res.data);
        const storedGame = localStorage.getItem('selectedGameID');
        const storedExists = res.data.some(game => game._id === storedGame);
        const ark = res.data.find(g => g.gameName === 'ARK');

        if (storedExists) {
          setSelectedGame(storedGame);
        } else if (ark) {
          setSelectedGame(ark._id);
          localStorage.setItem('selectedGameID', ark._id);
        } else if (res.data.length > 0) {
          setSelectedGame(res.data[0]._id);
          localStorage.setItem('selectedGameID', res.data[0]._id);
        }
      } catch (err) {
        console.error("fetchGames error:", err);
        alert("Failed to load games.");
      }
    };

    fetchGames();
  }, []);

  const fetchKeys = async () => {
    if (!selectedGame) return;

    try {
      const res = await axios.post(
        `${API_URL}/keys`,
        { gameID: selectedGame, page, limit, search },
        authHeaders()
      );
      setKeys(res.data.keys);
      setTotal(res.data.total || 0);
    } catch (err) {
      console.error("fetchKeys error:", err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        alert("Session expired. Please login again.");
        localStorage.removeItem("adminToken");
        navigate('/login');
      } else {
        alert(err.response ? "Server error occurred." : "Network error.");
      }
    }
  };

  useEffect(() => {
    fetchKeys();
  }, [selectedGame, page, limit, search]);

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete it?')) return;

    try {
      await axios.post(`${API_URL}/deleteKey`, { id }, authHeaders());
      fetchKeys();
    } catch (err) {
      console.error("deleteKey error:", err);
      if (err.response?.status === 401 || err.response?.status === 403) {
        alert("Session expired. Please login again.");
        localStorage.removeItem("adminToken");
        navigate("/login");
      } else {
        alert("Failed to delete key.");
      }
    }
  };

  const handleGameChange = (gameID) => {
    setSelectedGame(gameID);
    localStorage.setItem('selectedGameID', gameID);
    setPage(1);
    setSearch('');
  };

  return (
    <div className="min-h-screen p-8 bg-gray-100">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <h1 className="text-3xl font-bold text-gray-800">
            Authentication Key Management
          </h1>
          <div className="flex gap-3">
            <select
              className="px-3 py-2 font-semibold bg-white border rounded"
              value={selectedGame}
              onChange={(e) => handleGameChange(e.target.value)}
            >
              {games.map(game => (
                <option key={game._id} value={game._id}>{game.gameName}</option>
              ))}
            </select>
            <button
              className="px-4 py-2 font-semibold text-white bg-red-600 rounded hover:bg-red-700"
              onClick={() => navigate('/games')}
            >
              Game
            </button>
            <button
              className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700"
              onClick={() => navigate('/files')}
            >
              Files
            </button>
            <button
              className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700"
              onClick={() => navigate('/statistics', { state: { gameID: selectedGame } })}
            >
              Statistics
            </button>
          </div>
        </div>

        <ControlBar
          selectedGame={selectedGame}
          limit={limit}
          setLimit={setLimit}
          page={page}
          setPage={setPage}
          search={search}
          setSearch={setSearch}
          navigate={navigate}
          totalPages={totalPages}
        />

        <div className="overflow-hidden bg-white rounded-lg shadow">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-200">
              <tr>
                <th className="p-4 font-semibold text-gray-600">Key</th>
                <th className="p-4 font-semibold text-gray-600">Creation date</th>
                <th className="p-4 font-semibold text-gray-600">First login</th>
                <th className="p-4 font-semibold text-gray-600">Duration</th>
                <th className="p-4 font-semibold text-gray-600">Price</th>
                <th className="p-4 font-semibold text-gray-600">Token</th>
                <th className="p-4 font-semibold text-gray-600">Edit</th>
              </tr>
            </thead>
            <tbody>
              {keys.map(k => (
                <tr key={k._id} className="border-b hover:bg-gray-50">
                  <td className="p-4">
                    <button
                      onClick={() => navigate(`/key-history/${k._id}`, { state: { key: k.key, gameID: selectedGame } })}
                      className="font-mono text-sm text-blue-600 hover:text-blue-800 hover:underline"
                    >
                      {k.key}
                    </button>
                  </td>
                  <td className="p-4 text-sm">{new Date(k.createDate).toLocaleDateString()}</td>
                  <td className="p-4 text-sm text-blue-600">
                    {k.startDate ? new Date(k.startDate).toLocaleDateString() : '-'}
                  </td>
                  <td className="p-4 text-sm">{k.duration} days</td>
                  <td className="p-4 text-sm">{Number(k.price || 0).toFixed(2)}</td>
                  <td className="p-4 font-mono text-xs text-gray-500 truncate max-w-[100px]">{k.token}</td>
                  <td className="p-4">
                    <button
                      onClick={() => handleDelete(k._id)}
                      className="px-3 py-1 text-xs font-semibold text-white bg-red-600 rounded hover:bg-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
              {keys.length === 0 && (
                <tr>
                  <td colSpan={7} className="p-6 text-sm text-center text-gray-500">
                    No keys found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <ControlBar
          selectedGame={selectedGame}
          limit={limit}
          setLimit={setLimit}
          page={page}
          setPage={setPage}
          search={search}
          setSearch={setSearch}
          navigate={navigate}
          totalPages={totalPages}
        />
      </div>
    </div>
  );
}
