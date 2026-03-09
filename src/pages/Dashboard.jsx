import { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

// ----------------- ControlBar -----------------
const ControlBar = ({ games, selectedGame, setSelectedGame, limit, setLimit, page, setPage, search, setSearch, navigate }) => (
  <div className="flex flex-wrap items-center justify-between mb-4 p-4 bg-white rounded-lg shadow">
    <div className="flex gap-4 items-center">
      {/* game select */}
      <select 
        className="p-2 border rounded"
        value={selectedGame}
        onChange={(e) => setSelectedGame(e.target.value)}
      >
        {games.map(g => (
          <option key={g._id} value={g._id}>{g.gameName}</option>
        ))}
      </select>

      {/* per page limit */}
      <select 
        className="p-2 border rounded"
        value={limit}
        onChange={(e) => setLimit(Number(e.target.value))}
      >
        <option value={10}>10</option>
        <option value={20}>20</option>
        <option value={50}>50</option>
      </select>

      {/* 검색창 */}
      <input
        type="text"
        className="p-2 border rounded"
        placeholder="Search key..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
      />
    </div>

    <div className="flex gap-4">
      <div className="flex items-center gap-2">
         <button onClick={() => setPage(p => Math.max(1, p-1))} className="px-3 py-1 bg-gray-200 rounded">Prev</button>
         <span>Page {page}</span>
         <button onClick={() => setPage(p => p+1)} className="px-3 py-1 bg-gray-200 rounded">Next</button>
      </div>
      <button 
        onClick={() => navigate('/register')}
        className="px-6 py-2 font-bold text-white bg-green-600 rounded hover:bg-green-700"
      >
        New...
      </button>
    </div>
  </div>
);

// ----------------- Dashboard -----------------
export default function Dashboard() {
  const navigate = useNavigate();
  const [keys, setKeys] = useState([]);
  const [games, setGames] = useState([]);

  const [selectedGame, setSelectedGame] = useState('');
  const [limit, setLimit] = useState(10);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');

  // ----------------- 게임 리스트 로드 -----------------
  useEffect(() => {
    const fetchGames = async () => {
      try {
        const res = await axios.get(`${API_URL}/games`);
        setGames(res.data);
        const ark = res.data.find(g => g.gameName === 'ARK');
        if (ark) setSelectedGame(ark._id);
      } catch (err) {
        console.error("fetchGames error:", err);
        alert("Failed to load games.");
      }
    };
    fetchGames();
  }, []);

  // -----------------  -----------------
  const fetchKeys = async () => {
    if (!selectedGame) return;

    try {
      const token = localStorage.getItem("adminToken");
      const res = await axios.post(
        `${API_URL}/keys`,
        { gameID: selectedGame, page, limit,search },
        { headers: { Authorization: `Bearer ${token}` } }
      );
      setKeys(res.data.keys);
    } catch (err) {
      console.error("fetchKeys error:", err);
      if (err.response) {
        if (err.response.status === 401 || err.response.status === 403) {
          alert("Session expired. Please login again.");
          localStorage.removeItem("adminToken");
          navigate('/login');
        } else {
          alert("Server error occurred.");
        }
      } else {
        alert("Network error.");
      }
    }
  };

  useEffect(() => { fetchKeys(); }, [selectedGame, page, limit,search]);

  // ----------------------------------
  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete it?')) return;
    try {
      const token = localStorage.getItem("adminToken");
      await axios.post(
        `${API_URL}/deleteKey`,
        { id },
        { headers: { Authorization: `Bearer ${token}` } }
      );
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

  // ----------------- rendering -----------------
  return (
    <div className="min-h-screen p-8 bg-gray-100">
      <div className="max-w-6xl mx-auto">
        <h1 className="mb-8 text-3xl font-bold text-gray-800">
          Authentication Key Management
        </h1>

        {/* ControlBar top */}
        <ControlBar 
          games={games} 
          selectedGame={selectedGame} 
          setSelectedGame={setSelectedGame}
          limit={limit} 
          setLimit={setLimit}
          page={page} 
          setPage={setPage}
          search={search}
          setSearch={setSearch}
          navigate={navigate}
        />

        {/* List area */}
        <div className="bg-white rounded-lg shadow overflow-hidden">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-200">
              <tr>
                <th className="p-4 font-semibold text-gray-600">Key</th>
                <th className="p-4 font-semibold text-gray-600">Creation date</th>
                <th className="p-4 font-semibold text-gray-600">First login</th>
                <th className="p-4 font-semibold text-gray-600">Duration (days)</th>
                <th className="p-4 font-semibold text-gray-600">Token</th>
                <th className="p-4 font-semibold text-gray-600">Edit</th>
              </tr>
            </thead>
            <tbody>
              {keys
                .filter(k => !search || k.key.includes(search))
                .map(k => (
                  <tr key={k._id} className="border-b hover:bg-gray-50">
                    <td className="p-4 font-mono text-sm">{k.key}</td>
                    <td className="p-4 text-sm">{new Date(k.createDate).toLocaleDateString()}</td>
                    <td className="p-4 text-sm text-blue-600">
                      {k.startDate ? new Date(k.startDate).toLocaleDateString() : '-'}
                    </td>
                    <td className="p-4 text-sm">{k.duration}days</td>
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
            </tbody>
          </table>
        </div>

        {/* ControlBar bottom */}
        <ControlBar 
          games={games} 
          selectedGame={selectedGame} 
          setSelectedGame={setSelectedGame}
          limit={limit} 
          setLimit={setLimit}
          page={page} 
          setPage={setPage}
          search={search}
          setSearch={setSearch}
          navigate={navigate}
        />

      </div>
    </div>
  );
}