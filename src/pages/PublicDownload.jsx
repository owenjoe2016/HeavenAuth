const API_URL = import.meta.env.VITE_API_URL;

export default function PublicDownload() {
  const handleDownload = () => {
    window.location.href = `${API_URL}/download/main/public?game=POE`;
  };

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-100">
      <button
        type="button"
        onClick={handleDownload}
        className="px-8 py-4 text-lg font-bold text-white bg-blue-600 rounded hover:bg-blue-700"
      >
        Download
      </button>
    </div>
  );
}
