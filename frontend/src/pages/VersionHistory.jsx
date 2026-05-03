import { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Clock, RotateCcw, Eye } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import api from '../api/api';

export default function VersionHistory() {
  const { id } = useParams();
  const navigate = useNavigate();

  const [history, setHistory] = useState([]);
  const [currentNote, setCurrentNote] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedVersionData, setSelectedVersionData] = useState(null);
  const [isRestoring, setIsRestoring] = useState(false);
  const [myPermission, setMyPermission] = useState('VIEW');

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const [versionsRes, noteRes, permRes] = await Promise.all([
          api.get(`/notes/${id}/versions`),
          api.get(`/notes/${id}`),
          api.get(`/notes/${id}/my-permission`),
        ]);
        setHistory(versionsRes.data);
        setCurrentNote(noteRes.data);
        setMyPermission(permRes.data.permission);
      } catch (err) {
        setError("Failed to load version history.");
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, [id]);

  const handleRestore = async (versionId) => {
    if (!window.confirm("Are you sure you want to restore this version? This will become the new current content.")) {
      return;
    }
    setIsRestoring(true);
    try {
      await api.post(`/notes/${id}/versions/${versionId}/restore`);
      navigate(`/notes/${id}`);
    } catch (err) {
      alert("Failed to restore version.");
      setIsRestoring(false);
    }
  };

  const handleViewVersion = async (version) => {
    if (selectedVersionData && selectedVersionData.id === version.id) {
        setSelectedVersionData(null); // toggle off
        return;
    }
    try {
        const res = await api.get(`/notes/${id}/versions/${version.id}`);
        setSelectedVersionData(res.data);
    } catch (err) {
        alert("Failed to load version content.");
    }
  };

  const parseDate = (d) => {
    const date = new Date(d);
    return date.toLocaleString('en-US', { 
        month: 'short', day: 'numeric', year: 'numeric', 
        hour: 'numeric', minute: '2-digit', hour12: true 
    });
  };

  const canEdit = myPermission === 'OWNER' || myPermission === 'EDIT';

  if (loading) return <div className="p-8 text-center bg-background min-h-screen"><p className="text-slate-500 animate-pulse mt-10">Loading history...</p></div>;
  if (error) return <div className="p-8 text-center text-red-500 bg-background min-h-screen">{error}</div>;

  return (
    <div className="min-h-screen bg-background flex flex-col">
      <Navbar />
      
      <main className="flex-1 w-full max-w-5xl mx-auto px-4 py-8">
        <div className="flex items-center gap-4 mb-6 pb-4 border-b border-border">
          <Link to={`/notes/${id}`} className="p-2 text-slate-500 hover:bg-slate-100 rounded-lg transition">
            <ArrowLeft className="w-5 h-5" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Version History</h1>
            <p className="text-slate-500 text-sm mt-1">{currentNote?.title || 'Unknown Note'}</p>
          </div>
        </div>

        {selectedVersionData && (
            <div className="mb-8 p-5 border border-indigo-200 bg-indigo-50/50 rounded-xl shadow-sm animate-in fade-in slide-in-from-top-4">
                <div className="flex justify-between items-center mb-4">
                    <div>
                        <h2 className="text-lg font-bold text-indigo-900 border-b-2 border-indigo-300 pb-1 inline-block">
                            Comparing: Version {selectedVersionData.versionNumber} vs Current
                        </h2>
                    </div>
                    <button onClick={() => setSelectedVersionData(null)} className="text-sm font-medium text-slate-500 hover:text-slate-800 bg-white px-3 py-1.5 rounded-md border shadow-sm transition">
                        Close Preview
                    </button>
                </div>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-300 max-h-[500px] overflow-y-auto prose prose-sm sm:prose max-w-none">
                        <div className="sticky top-0 bg-white pb-2 mb-4 border-b-2 border-slate-100 text-sm flex justify-between items-center">
                            <span className="font-bold text-slate-600">
                                V{selectedVersionData.versionNumber} (Read-Only)
                            </span>
                            <span className="text-slate-400 font-medium">Selected</span>
                        </div>
                        <h1 className="text-2xl font-bold mb-4">{selectedVersionData.title}</h1>
                        <div dangerouslySetInnerHTML={{ __html: selectedVersionData.content }} />
                    </div>
                    <div className="bg-white p-6 rounded-lg shadow-sm border border-green-300 ring-2 ring-green-50 max-h-[500px] overflow-y-auto prose prose-sm sm:prose max-w-none relative">
                        <div className="sticky top-0 bg-white pb-2 mb-4 border-b-2 border-slate-100 text-sm flex justify-between items-center">
                            <span className="font-bold text-green-700 flex items-center gap-1.5">
                                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                                Current Note (Read-Only)
                            </span>
                        </div>
                        <h1 className="text-2xl font-bold mb-4">{currentNote.title}</h1>
                        <div dangerouslySetInnerHTML={{ __html: currentNote.content }} />
                    </div>
                </div>
                {canEdit && (
                  <div className="mt-5 flex justify-end">
                      <button 
                          disabled={isRestoring}
                          onClick={() => handleRestore(selectedVersionData.id)}
                          className="flex items-center gap-2 px-8 py-3 bg-indigo-600 text-white font-bold rounded-lg hover:bg-indigo-700 hover:shadow-md disabled:opacity-50 transition transform hover:-translate-y-0.5"
                      >
                          <RotateCcw className="w-4 h-4" />
                          {isRestoring ? 'Restoring...' : `Restore to V${selectedVersionData.versionNumber}`}
                      </button>
                  </div>
                )}
            </div>
        )}

        <div className="relative border-l-[3px] border-slate-200 dark:border-slate-800 ml-4 py-4 space-y-8">
          {history.length === 0 && (
             <div className="pl-8 text-slate-500 font-medium">No version history available for this note. Start typing to create history!</div>
          )}
          {history.map((item, index) => {
            const isSelected = selectedVersionData?.id === item.id;
            return (
              <div key={item.id} className="relative pl-8">
                {/* Timeline marker */}
                <div className={`absolute -left-[10px] top-4 w-4 h-4 rounded-full border-2 shadow-sm ${index === 0 ? 'bg-green-100 border-green-500' : isSelected ? 'bg-indigo-100 border-indigo-500 scale-125' : 'bg-white border-slate-400'}`} style={{ transition: 'all 0.2s' }} />
                
                <div className={`bg-white p-5 rounded-xl transition-all duration-200 ${isSelected ? 'border-2 border-indigo-400 ring-4 ring-indigo-50 shadow-md transform translate-x-1' : 'border border-slate-200 shadow-sm hover:shadow hover:border-slate-300'}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-600">
                      <Clock className={`w-4 h-4 ${isSelected ? 'text-indigo-500' : 'text-slate-400'}`} />
                      <span className={isSelected ? 'text-indigo-900 font-bold' : ''}>{parseDate(item.changedAt)}</span>
                      <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold leading-none flex items-center ${isSelected ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
                        v{item.versionNumber}
                      </span>
                      {index === 0 && <span className="px-2 py-0.5 bg-green-100 text-green-700 rounded-full text-xs font-bold border border-green-200 shadow-sm">Latest</span>}
                    </div>
                    <div className="flex gap-2 self-start sm:self-auto">
                      <button 
                          onClick={() => handleViewVersion(item)}
                          className={`flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium rounded-lg transition ${isSelected ? 'bg-indigo-600 text-white shadow-sm' : 'bg-slate-50 text-slate-700 border hover:bg-slate-100 hover:text-slate-900'}`}
                      >
                          <Eye className="w-4 h-4" />
                          {isSelected ? 'Close' : 'Compare'}
                      </button>
                      {canEdit && index !== 0 && (
                          <button 
                              disabled={isRestoring}
                              onClick={() => handleRestore(item.id)}
                              className="flex items-center gap-1.5 px-3.5 py-1.5 text-sm font-medium text-indigo-600 hover:bg-indigo-50 border border-transparent hover:border-indigo-100 rounded-lg transition disabled:opacity-50"
                          >
                              <RotateCcw className="w-4 h-4" />
                              Restore
                          </button>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className={`w-9 h-9 rounded-full flex items-center justify-center text-sm font-extrabold shadow-inner ${isSelected ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-600'}`}>
                      {item.authorName.charAt(0).toUpperCase()}
                    </div>
                    <div>
                      <p className={`text-sm font-bold ${isSelected ? 'text-indigo-900' : 'text-slate-800'}`}>{item.authorName}</p>
                      <p className="text-slate-500 text-xs">Saved version of "{item.title}"</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
}
