import { useState, useEffect } from 'react';
import axios from 'axios';
import { Link, useNavigate } from 'react-router-dom';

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
          className="px-3 py-1 bg-gray-200 rounded disabled:cursor-not-allowed disabled:opacity-50"
        >
          Prev
        </button>
        <span>Page {page} / {totalPages}</span>
        <button
          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          disabled={page >= totalPages}
          className="px-3 py-1 bg-gray-200 rounded disabled:cursor-not-allowed disabled:opacity-50"
        >
          Next
        </button>
      </div>
      <button
        onClick={() => navigate('/register', { state: { gameID: selectedGame } })}
        className="px-6 py-2 font-bold text-white bg-green-600 rounded hover:bg-green-700"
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
  const [selectedKey, setSelectedKey] = useState(null);
  const [histories, setHistories] = useState([]);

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
      if (selectedKey && !res.data.keys.some(item => item._id === selectedKey._id)) {
        setSelectedKey(null);
        setHistories([]);
      }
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

  const fetchKeyHistory = async (keyData) => {
    try {
      setSelectedKey(keyData);
      const res = await axios.post(
        `${API_URL}/keyHistory`,
        { keyID: keyData._id },
        authHeaders()
      );
      setHistories(res.data.histories || []);
    } catch (err) {
      console.error("fetchKeyHistory error:", err);
      alert(err.response?.data?.message || "Failed to load key history.");
    }
  };

  const clearKeyHistory = async () => {
    if (!selectedKey) return;
    if (!confirm("Are you sure you want to clear all history for this key?")) return;

    try {
      await axios.post(
        `${API_URL}/clearKeyHistory`,
        { keyID: selectedKey._id },
        authHeaders()
      );
      setHistories([]);
    } catch (err) {
      console.error("clearKeyHistory error:", err);
      alert(err.response?.data?.message || "Failed to clear key history.");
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
            <Link className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700" to="/games">
              Game
            </Link>
            <Link
              className="px-4 py-2 font-semibold text-white bg-slate-700 rounded hover:bg-slate-800"
              to="/statistics"
              state={{ gameID: selectedGame }}
            >
              Statistics
            </Link>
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

        {selectedKey && (
          <div className="p-4 mb-4 bg-white rounded-lg shadow">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div>
                <h2 className="text-xl font-bold text-gray-800">Key History</h2>
                <p className="font-mono text-sm text-gray-600">{selectedKey.key}</p>
              </div>
              <button
                onClick={clearKeyHistory}
                className="px-4 py-2 font-bold text-white bg-red-600 rounded hover:bg-red-700"
              >
                Clear History
              </button>
            </div>

            <div className="overflow-hidden border rounded">
              <table className="w-full text-left border-collapse">
                <thead className="bg-gray-100">
                  <tr>
                    <th className="p-3 font-semibold text-gray-600">Login time</th>
                    <th className="p-3 font-semibold text-gray-600">Last check time</th>
                    <th className="p-3 font-semibold text-gray-600">Token</th>
                  </tr>
                </thead>
                <tbody>
                  {histories.map(history => (
                    <tr key={history._id} className="border-t">
                      <td className="p-3 text-sm">{new Date(history.loginTime).toLocaleString()}</td>
                      <td className="p-3 text-sm">{new Date(history.lastCheckTime).toLocaleString()}</td>
                      <td className="p-3 font-mono text-xs text-gray-600 break-all">{history.token}</td>
                    </tr>
                  ))}
                  {histories.length === 0 && (
                    <tr>
                      <td colSpan={3} className="p-5 text-sm text-center text-gray-500">
                        No history found for this key.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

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
                      onClick={() => fetchKeyHistory(k)}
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
                      className="px-3 py-1 text-xs text-white bg-red-500 rounded hover:bg-red-600"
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
