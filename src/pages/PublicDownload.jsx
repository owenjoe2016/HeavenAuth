import { useEffect, useState } from 'react';
import axios from 'axios';

const API_URL = import.meta.env.VITE_API_URL;

export default function PublicDownload() {
  const [programs, setPrograms] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchPrograms = async () => {
      try {
        setIsLoading(true);
        setMessage('');

        const res = await axios.get(`${API_URL}/download/main/public-programs`);
        setPrograms(res.data.programs || []);
      } catch (err) {
        setMessage(err.response?.data?.message || 'Failed to load download list.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchPrograms();
  }, []);

  const handleDownload = (gameName) => {
    window.location.href = `${API_URL}/download/main/public?game=${encodeURIComponent(gameName)}`;
  };

  return (
    <div className="flex items-center justify-center min-h-screen p-6 bg-gray-100">
      <div className="w-full max-w-2xl p-8 bg-white rounded-lg shadow-lg">
        <div className="mb-8 text-center">
          <h1 className="mb-3 text-3xl font-bold text-gray-800">Main Program Download</h1>
          <p className="text-sm text-gray-500">Choose a registered game package.</p>
        </div>

        {isLoading && (
          <div className="p-6 text-sm font-semibold text-center text-gray-500 bg-gray-50 rounded">
            Loading download list...
          </div>
        )}

        {!isLoading && message && (
          <div className="p-4 text-sm font-semibold text-red-700 bg-red-50 rounded">
            {message}
          </div>
        )}

        {!isLoading && !message && programs.length === 0 && (
          <div className="p-6 text-sm font-semibold text-center text-gray-500 bg-gray-50 rounded">
            No public main programs are registered.
          </div>
        )}

        {!isLoading && !message && programs.length > 0 && (
          <div className="grid gap-4 sm:grid-cols-2">
            {programs.map(program => (
              <button
                key={program.gameID}
                type="button"
                onClick={() => handleDownload(program.gameName)}
                className="flex items-center justify-between gap-4 p-5 text-left transition bg-blue-600 rounded hover:bg-blue-700"
              >
                <span>
                  <span className="block text-xl font-bold text-white">{program.gameName}</span>
                  <span className="block mt-1 text-xs font-semibold text-blue-100">
                    {program.updatedAt ? `Updated ${new Date(program.updatedAt).toLocaleDateString()}` : 'Main program'}
                  </span>
                </span>
                <span className="px-4 py-2 text-sm font-bold text-blue-700 bg-white rounded">
                  Download
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
