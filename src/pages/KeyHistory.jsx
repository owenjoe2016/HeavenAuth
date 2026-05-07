import { useEffect, useState } from 'react';
import axios from 'axios';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` }
});

const formatDateTime = (value) => {
  if (!value) return '-';
  return new Date(value).toLocaleString();
};

const getEventLabel = (history) => {
  if (history.eventType === 'login' && Number(history.checkCount || 0) > 0) {
    return 'login + check';
  }

  return history.eventType || 'login';
};

export default function KeyHistory() {
  const { keyID } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const [histories, setHistories] = useState([]);
  const [keyText, setKeyText] = useState(location.state?.key || '');

  const fetchHistory = async () => {
    try {
      const res = await axios.post(`${API_URL}/keyHistory`, { keyID }, authHeaders());
      setHistories(res.data.histories || []);

      if (!keyText && res.data.histories?.length > 0) {
        setKeyText(res.data.histories[0].key);
      }
    } catch (err) {
      console.error("fetchKeyHistory error:", err);
      alert(err.response?.data?.message || "Failed to load key history.");
    }
  };

  useEffect(() => {
    fetchHistory();
  }, [keyID]);

  const clearHistory = async () => {
    if (!confirm("Are you sure you want to clear all history for this key?")) return;

    try {
      await axios.post(`${API_URL}/clearKeyHistory`, { keyID }, authHeaders());
      setHistories([]);
    } catch (err) {
      console.error("clearKeyHistory error:", err);
      alert(err.response?.data?.message || "Failed to clear key history.");
    }
  };

  const goBackToKeys = () => {
    if (location.state?.gameID) {
      localStorage.setItem('selectedGameID', location.state.gameID);
    }
    navigate('/dashboard');
  };

  return (
    <div className="min-h-screen p-8 bg-gray-100">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-800">Key History</h1>
            <p className="mt-2 font-mono text-sm text-gray-600">{keyText || keyID}</p>
          </div>
          <div className="flex gap-3">
            <button
              onClick={clearHistory}
              className="px-4 py-2 font-semibold text-white bg-red-600 rounded hover:bg-red-700"
            >
              Clear History
            </button>
            <button
              onClick={goBackToKeys}
              className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700"
            >
              Back to Key List
            </button>
          </div>
        </div>

        <div className="overflow-hidden bg-white rounded-lg shadow">
          <table className="w-full text-left border-collapse">
            <thead className="bg-gray-200">
              <tr>
                <th className="p-4 font-semibold text-gray-600">Key</th>
                <th className="p-4 font-semibold text-gray-600">Type</th>
                <th className="p-4 font-semibold text-gray-600">Status</th>
                <th className="p-4 font-semibold text-gray-600">Login time</th>
                <th className="p-4 font-semibold text-gray-600">Last check time</th>
                <th className="p-4 font-semibold text-gray-600">Check count</th>
                <th className="p-4 font-semibold text-gray-600">Token changed</th>
                <th className="p-4 font-semibold text-gray-600">Token</th>
                <th className="p-4 font-semibold text-gray-600">Current token</th>
              </tr>
            </thead>
            <tbody>
              {histories.map(history => (
                <tr key={history._id} className="border-b hover:bg-gray-50">
                  <td className="p-4 font-mono text-xs">{history.key}</td>
                  <td className="p-4 text-sm font-semibold">{getEventLabel(history)}</td>
                  <td className="p-4 text-sm">
                    <span className={history.status === 'token_mismatch' ? 'text-red-600' : 'text-green-700'}>
                      {history.status || 'success'}
                    </span>
                  </td>
                  <td className="p-4 text-sm">{formatDateTime(history.loginTime)}</td>
                  <td className="p-4 text-sm">{formatDateTime(history.lastCheckTime)}</td>
                  <td className="p-4 text-sm">{history.checkCount || 0}</td>
                  <td className="p-4 text-sm">{history.tokenChanged ? 'Yes' : 'No'}</td>
                  <td className="p-4 font-mono text-xs break-all">{history.token}</td>
                  <td className="p-4 font-mono text-xs break-all">{history.currentToken || '-'}</td>
                </tr>
              ))}
              {histories.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-6 text-sm text-center text-gray-500">
                    No history found for this key.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
