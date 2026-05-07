import { useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { Link, useLocation } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` }
});

const formatDateInput = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
};

const getDefaultRange = () => {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth(), 1);
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);

  return {
    startDate: formatDateInput(start),
    endDate: formatDateInput(end)
  };
};

export default function Statistics() {
  const location = useLocation();
  const defaultRange = useMemo(() => getDefaultRange(), []);
  const [games, setGames] = useState([]);
  const [filters, setFilters] = useState({
    gameID: '',
    startDate: defaultRange.startDate,
    endDate: defaultRange.endDate
  });
  const [keys, setKeys] = useState([]);
  const [totalPrice, setTotalPrice] = useState(0);

  useEffect(() => {
    axios.get(`${API_URL}/games`).then(res => {
      setGames(res.data);

      const routeGame = location.state?.gameID;
      const storedGame = localStorage.getItem('selectedGameID');
      const routeExists = res.data.some(game => game._id === routeGame);
      const storedExists = res.data.some(game => game._id === storedGame);

      if (routeExists) {
        localStorage.setItem('selectedGameID', routeGame);
        setFilters(prev => ({ ...prev, gameID: routeGame }));
      } else if (storedExists) {
        setFilters(prev => ({ ...prev, gameID: storedGame }));
      } else if (res.data.length > 0) {
        localStorage.setItem('selectedGameID', res.data[0]._id);
        setFilters(prev => ({ ...prev, gameID: res.data[0]._id }));
      }
    });
  }, []);

  const fetchStatistics = async () => {
    const res = await axios.post(`${API_URL}/statistics`, filters, authHeaders());
    setKeys(res.data.keys || []);
    setTotalPrice(res.data.totalPrice || 0);
  };

  useEffect(() => {
    if (filters.gameID) fetchStatistics();
  }, [filters.gameID, filters.startDate, filters.endDate]);

  return (
    <div className="min-h-screen p-8 bg-gray-100">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Statistics</h1>
          <div className="flex gap-3">
            <Link
              className="px-4 py-2 font-semibold text-white rounded shadow"
              style={{ backgroundColor: '#1d4ed8', color: '#ffffff' }}
              to="/dashboard"
            >
              Key Management
            </Link>
            <Link
              className="px-4 py-2 font-semibold text-white rounded shadow"
              style={{ backgroundColor: '#111827', color: '#ffffff' }}
              to="/games"
            >
              Game
            </Link>
          </div>
        </div>

        <div className="grid gap-4 p-4 mb-4 bg-white rounded-lg shadow md:grid-cols-3">
          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">Game</label>
            <select
              className="w-full p-3 border rounded"
              value={filters.gameID}
              onChange={(e) => {
                localStorage.setItem('selectedGameID', e.target.value);
                setFilters({ ...filters, gameID: e.target.value });
              }}
            >
              {games.map(game => (
                <option key={game._id} value={game._id}>{game.gameName}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">Start Date</label>
            <input
              type="date"
              className="w-full p-3 border rounded"
              value={filters.startDate}
              onChange={(e) => setFilters({ ...filters, startDate: e.target.value })}
            />
          </div>
          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">End Date</label>
            <input
              type="date"
              className="w-full p-3 border rounded"
              value={filters.endDate}
              onChange={(e) => setFilters({ ...filters, endDate: e.target.value })}
            />
          </div>
        </div>

        <div className="overflow-hidden bg-white rounded-lg shadow">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-200">
              <tr>
                <th className="p-4 font-semibold text-gray-600">Key</th>
                <th className="p-4 font-semibold text-gray-600">Creation date</th>
                <th className="p-4 font-semibold text-gray-600">Duration</th>
                <th className="p-4 font-semibold text-gray-600">Price</th>
              </tr>
            </thead>
            <tbody>
              {keys.map(item => (
                <tr key={item._id} className="border-b hover:bg-gray-50">
                  <td className="p-4 font-mono text-sm">{item.key}</td>
                  <td className="p-4 text-sm">{new Date(item.createDate).toLocaleDateString()}</td>
                  <td className="p-4 text-sm">{item.duration} days</td>
                  <td className="p-4 text-sm">{Number(item.price || 0).toFixed(2)}</td>
                </tr>
              ))}
              {keys.length === 0 && (
                <tr>
                  <td colSpan={4} className="p-6 text-sm text-center text-gray-500">
                    No keys found for this period.
                  </td>
                </tr>
              )}
            </tbody>
            <tfoot className="bg-gray-100">
              <tr>
                <td colSpan={3} className="p-4 font-bold text-right text-gray-800">Total Price</td>
                <td className="p-4 font-bold text-gray-800">{Number(totalPrice).toFixed(2)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </div>
  );
}
