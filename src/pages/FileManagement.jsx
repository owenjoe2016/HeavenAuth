import { useCallback, useEffect, useMemo, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` }
});

const formatBytes = (bytes) => {
  if (!bytes) return '0 B';

  const units = ['B', 'KB', 'MB', 'GB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  const value = bytes / (1024 ** index);

  return `${value.toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
};

const emptyForm = { version: '', file: null };

export default function FileManagement() {
  const navigate = useNavigate();
  const [games, setGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState('');
  const [programs, setPrograms] = useState([]);
  const [forms, setForms] = useState({
    loader: emptyForm,
    main: emptyForm
  });
  const [uploading, setUploading] = useState({});
  const [progress, setProgress] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');
  const maxUploadLabel = useMemo(() => '45 MB', []);

  const handleAuthError = useCallback((err) => {
    if (err.response?.status === 401 || err.response?.status === 403) {
      alert('Session expired. Please login again.');
      localStorage.removeItem('adminToken');
      navigate('/login');
      return true;
    }

    return false;
  }, [navigate]);

  useEffect(() => {
    const fetchGames = async () => {
      try {
        const res = await axios.get(`${API_URL}/games`);
        const items = res.data || [];
        setGames(items);

        const storedGame = localStorage.getItem('selectedGameID');
        const storedExists = items.some(game => game._id === storedGame);
        const ark = items.find(game => game.gameName === 'ARK');
        const nextGame = storedExists
          ? storedGame
          : (ark?._id || items[0]?._id || '');

        if (nextGame) {
          setSelectedGame(nextGame);
          localStorage.setItem('selectedGameID', nextGame);
        }
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to load games.');
      }
    };

    fetchGames();
  }, []);

  const fetchPrograms = useCallback(async () => {
    if (!selectedGame) return;

    try {
      setIsLoading(true);
      const res = await axios.get(`${API_URL}/files/programs`, {
        ...authHeaders(),
        params: { gameID: selectedGame }
      });
      setPrograms(res.data.programs || []);
    } catch (err) {
      if (!handleAuthError(err)) {
        alert(err.response?.data?.message || 'Failed to load program files.');
      }
    } finally {
      setIsLoading(false);
    }
  }, [handleAuthError, selectedGame]);

  useEffect(() => {
    fetchPrograms();
  }, [fetchPrograms]);

  const handleGameChange = (gameID) => {
    setSelectedGame(gameID);
    localStorage.setItem('selectedGameID', gameID);
    setPrograms([]);
    setForms({
      loader: emptyForm,
      main: emptyForm
    });
    setProgress({});
    setMessage('');
  };

  const updateForm = (type, patch) => {
    setForms((current) => ({
      ...current,
      [type]: { ...current[type], ...patch }
    }));
  };

  const handleUpload = async (type) => {
    if (!selectedGame) {
      return alert('Please choose a game.');
    }

    const form = forms[type] || emptyForm;
    const managesVersion = type === 'loader';

    if (managesVersion && !form.version.trim()) {
      return alert('Please enter version information.');
    }

    if (!form.file) {
      return alert('Please choose a zip file.');
    }

    if (!form.file.name.toLowerCase().endsWith('.zip')) {
      return alert('Only zip files can be uploaded.');
    }

    if (form.file.size > 45 * 1024 * 1024) {
      return alert('File size must be 45MB or less.');
    }

    try {
      setUploading((current) => ({ ...current, [type]: true }));
      setProgress((current) => ({ ...current, [type]: 0 }));
      setMessage('');

      const formData = new FormData();
      formData.append('gameID', selectedGame);
      if (managesVersion) {
        formData.append('version', form.version.trim());
      }
      formData.append('file', form.file);

      await axios.post(`${API_URL}/files/programs/${type}/upload`, formData, {
        ...authHeaders(),
        onUploadProgress: (event) => {
          if (!event.total) return;
          setProgress((current) => ({
            ...current,
            [type]: Math.round((event.loaded * 100) / event.total)
          }));
        }
      });

      updateForm(type, emptyForm);
      setMessage(managesVersion
        ? 'Upload completed and version information was updated.'
        : 'Upload completed.');
      await fetchPrograms();
    } catch (err) {
      if (!handleAuthError(err)) {
        alert(err.response?.data?.message || 'Program upload failed.');
      }
    } finally {
      setUploading((current) => ({ ...current, [type]: false }));
    }
  };

  const handleDownload = async (type) => {
    if (!selectedGame) {
      return alert('Please choose a game.');
    }

    try {
      const res = await axios.get(`${API_URL}/files/programs/${type}/download-url`, {
        ...authHeaders(),
        params: { gameID: selectedGame }
      });
      window.open(res.data.url, '_blank', 'noopener,noreferrer');
    } catch (err) {
      if (!handleAuthError(err)) {
        alert(err.response?.data?.message || 'Failed to create download link.');
      }
    }
  };

  const selectedGameName = games.find(game => game._id === selectedGame)?.gameName || '';

  const renderProgramCard = (program) => {
    const current = program.file;
    const form = forms[program.type] || emptyForm;
    const isUploading = Boolean(uploading[program.type]);
    const currentProgress = progress[program.type] || 0;
    const managesVersion = program.type === 'loader';

    return (
      <section key={program.type} className="p-6 bg-white rounded-lg shadow">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">{program.label}</h2>
            <p className="mt-1 text-sm text-gray-500">
              Stored as <span className="font-mono">{program.expectedFileName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleDownload(program.type)}
            disabled={!selectedGame || !current}
            className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Download
          </button>
        </div>

        <dl className="grid gap-4 p-4 mb-6 bg-gray-50 rounded md:grid-cols-4">
          {managesVersion ? (
            <div>
              <dt className="text-xs font-bold uppercase text-gray-500">Current Version</dt>
              <dd className="mt-1 text-lg font-semibold text-gray-800">{current?.version || '-'}</dd>
            </div>
          ) : (
            <div>
              <dt className="text-xs font-bold uppercase text-gray-500">Program</dt>
              <dd className="mt-1 text-lg font-semibold text-gray-800">Main package</dd>
            </div>
          )}
          <div>
            <dt className="text-xs font-bold uppercase text-gray-500">File Size</dt>
            <dd className="mt-1 text-lg font-semibold text-gray-800">{formatBytes(current?.size)}</dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase text-gray-500">Updated</dt>
            <dd className="mt-1 text-sm font-semibold text-gray-800">
              {current?.updatedAt ? new Date(current.updatedAt).toLocaleString() : '-'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase text-gray-500">Limit</dt>
            <dd className="mt-1 text-lg font-semibold text-gray-800">{maxUploadLabel}</dd>
          </div>
        </dl>

        <div className="grid gap-4 md:grid-cols-[180px_1fr_auto]">
          {managesVersion && (
            <div>
              <label className="block mb-2 text-sm font-bold text-gray-700">Version</label>
              <input
                className="w-full p-3 border rounded"
                placeholder="1.0.0"
                value={form.version}
                disabled={isUploading}
                onChange={(e) => updateForm(program.type, { version: e.target.value })}
              />
            </div>
          )}

          <div>
            <label className="block mb-2 text-sm font-bold text-gray-700">Zip File</label>
            <label className="flex items-center w-full gap-3 p-3 bg-gray-100 border rounded cursor-pointer hover:bg-gray-200">
              <span className="px-3 py-1 text-sm font-semibold text-gray-700 bg-white border rounded">
                Choose
              </span>
              <span className="min-w-0 text-sm text-gray-600 truncate">
                {form.file ? `${form.file.name} (${formatBytes(form.file.size)})` : 'No file selected'}
              </span>
              <input
                type="file"
                accept=".zip,application/zip,application/x-zip-compressed"
                className="hidden"
                disabled={isUploading}
                onChange={(e) => updateForm(program.type, { file: e.target.files?.[0] || null })}
              />
            </label>
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => handleUpload(program.type)}
              disabled={isUploading || !selectedGame}
              className="w-full px-5 py-3 font-semibold text-white bg-green-600 rounded hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 md:w-auto"
            >
              {isUploading ? `Uploading ${currentProgress}%` : 'Upload'}
            </button>
          </div>
        </div>

        {isUploading && (
          <div className="h-2 mt-4 overflow-hidden bg-gray-200 rounded">
            <div
              className="h-full transition-all bg-green-600"
              style={{ width: `${currentProgress}%` }}
            />
          </div>
        )}
      </section>
    );
  };

  return (
    <div className="min-h-screen p-8 bg-gray-100">
      <div className="max-w-6xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <h1 className="text-3xl font-bold text-gray-800">Program File Management</h1>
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
              onClick={() => navigate('/dashboard')}
            >
              Key Management
            </button>
            <button
              className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700"
              onClick={() => navigate('/games')}
            >
              Game
            </button>
          </div>
        </div>

        {message && (
          <div className="p-4 mb-6 text-sm font-semibold text-green-800 bg-green-100 rounded">
            {message}
          </div>
        )}

        {selectedGameName && (
          <div className="p-4 mb-6 text-sm font-semibold text-gray-700 bg-white rounded shadow">
            Managing files for {selectedGameName}
          </div>
        )}

        <div className="grid gap-6">
          {programs.map(renderProgramCard)}
          {isLoading && (
            <div className="p-6 text-sm text-center text-gray-500 bg-white rounded-lg shadow">
              Loading program files...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
