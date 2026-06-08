import { useCallback, useEffect, useState } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';

const API_URL = import.meta.env.VITE_API_URL;

const authHeaders = () => ({
  headers: { Authorization: `Bearer ${localStorage.getItem('adminToken')}` }
});

const emptyForm = { version: '', downloadUrl: '' };

export default function FileManagement() {
  const navigate = useNavigate();
  const [games, setGames] = useState([]);
  const [selectedGame, setSelectedGame] = useState('');
  const [programs, setPrograms] = useState([]);
  const [forms, setForms] = useState({
    loader: emptyForm,
    main: emptyForm
  });
  const [saving, setSaving] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [message, setMessage] = useState('');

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
      const nextPrograms = res.data.programs || [];
      setPrograms(nextPrograms);
      setForms({
        loader: {
          version: nextPrograms.find(item => item.type === 'loader')?.file?.version || '',
          downloadUrl: nextPrograms.find(item => item.type === 'loader')?.file?.downloadUrl || ''
        },
        main: {
          version: '',
          downloadUrl: nextPrograms.find(item => item.type === 'main')?.file?.downloadUrl || ''
        }
      });
    } catch (err) {
      if (!handleAuthError(err)) {
        alert(err.response?.data?.message || 'Failed to load program links.');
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
    setMessage('');
  };

  const updateForm = (type, patch) => {
    setForms((current) => ({
      ...current,
      [type]: { ...current[type], ...patch }
    }));
  };

  const handleSave = async (type) => {
    if (!selectedGame) {
      return alert('Please choose a game.');
    }

    const form = forms[type] || emptyForm;
    const managesVersion = type === 'loader';

    if (managesVersion && !form.version.trim()) {
      return alert('Please enter version information.');
    }

    if (!form.downloadUrl.trim()) {
      return alert('Please enter download URL.');
    }

    try {
      new URL(form.downloadUrl.trim());
    } catch {
      return alert('Please enter a valid URL.');
    }

    try {
      setSaving((current) => ({ ...current, [type]: true }));
      setMessage('');

      await axios.post(`${API_URL}/files/programs/${type}`, {
        gameID: selectedGame,
        version: managesVersion ? form.version.trim() : undefined,
        downloadUrl: form.downloadUrl.trim()
      }, authHeaders());

      setMessage(managesVersion
        ? 'Version and download URL were saved.'
        : 'Download URL was saved.');
      await fetchPrograms();
    } catch (err) {
      if (!handleAuthError(err)) {
        alert(err.response?.data?.message || 'Program link save failed.');
      }
    } finally {
      setSaving((current) => ({ ...current, [type]: false }));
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
        alert(err.response?.data?.message || 'Failed to open download link.');
      }
    }
  };

  const selectedGameName = games.find(game => game._id === selectedGame)?.gameName || '';

  const renderProgramCard = (program) => {
    const current = program.file;
    const form = forms[program.type] || emptyForm;
    const isSaving = Boolean(saving[program.type]);
    const managesVersion = program.type === 'loader';

    return (
      <section key={program.type} className="p-6 bg-white rounded-lg shadow">
        <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-800">{program.label}</h2>
            <p className="mt-1 text-sm text-gray-500">
              Register a direct download URL for this program.
            </p>
          </div>
          <button
            type="button"
            onClick={() => handleDownload(program.type)}
            disabled={!selectedGame || !current}
            className="px-4 py-2 font-semibold text-white bg-blue-600 rounded hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Open URL
          </button>
        </div>

        <dl className="grid gap-4 p-4 mb-6 bg-gray-50 rounded md:grid-cols-3">
          {managesVersion ? (
            <div>
              <dt className="text-xs font-bold uppercase text-gray-500">Current Version</dt>
              <dd className="mt-1 text-lg font-semibold text-gray-800">{current?.version || '-'}</dd>
            </div>
          ) : (
            <div>
              <dt className="text-xs font-bold uppercase text-gray-500">Program</dt>
              <dd className="mt-1 text-lg font-semibold text-gray-800">Updater package</dd>
            </div>
          )}
          <div>
            <dt className="text-xs font-bold uppercase text-gray-500">Updated</dt>
            <dd className="mt-1 text-sm font-semibold text-gray-800">
              {current?.updatedAt ? new Date(current.updatedAt).toLocaleString() : '-'}
            </dd>
          </div>
          <div>
            <dt className="text-xs font-bold uppercase text-gray-500">Download URL</dt>
            <dd className="mt-1 text-sm font-semibold text-gray-800 truncate">
              {current?.downloadUrl || '-'}
            </dd>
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
                disabled={isSaving}
                onChange={(e) => updateForm(program.type, { version: e.target.value })}
              />
            </div>
          )}

          <div className={managesVersion ? '' : 'md:col-span-2'}>
            <label className="block mb-2 text-sm font-bold text-gray-700">Download URL</label>
            <input
              className="w-full p-3 border rounded"
              placeholder="https://files.example.com/program.zip"
              value={form.downloadUrl}
              disabled={isSaving}
              onChange={(e) => updateForm(program.type, { downloadUrl: e.target.value })}
            />
          </div>

          <div className="flex items-end">
            <button
              type="button"
              onClick={() => handleSave(program.type)}
              disabled={isSaving || !selectedGame}
              className="w-full px-5 py-3 font-semibold text-white bg-green-600 rounded hover:bg-green-700 disabled:cursor-not-allowed disabled:opacity-60 md:w-auto"
            >
              {isSaving ? 'Saving...' : 'Save'}
            </button>
          </div>
        </div>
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
              Loading program links...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
