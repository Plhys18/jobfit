import { useState, useEffect, useCallback } from 'react';
import { FileText, Upload, Star, Trash2, Plus, Eye } from 'lucide-react';
import { api } from '../services/api/client';
import type { Resume } from '../types';

export function Resumes() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [showUpload, setShowUpload] = useState(false);
  const [resumeText, setResumeText] = useState('');
  const [fileName, setFileName] = useState('');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);

  const fetchResumes = useCallback(async () => {
    try {
      const { data } = await api.get('/resumes');
      setResumes(data);
    } catch {
      // silently handle
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchResumes();
  }, [fetchResumes]);

  const handleUpload = async () => {
    if (!resumeText.trim()) return;
    setUploading(true);
    try {
      await api.post('/resumes', {
        raw_text: resumeText,
        file_name: fileName || `Resume v${resumes.length + 1}`,
        notes: notes || null,
        is_active: resumes.length === 0,
      });
      setResumeText('');
      setFileName('');
      setNotes('');
      setShowUpload(false);
      await fetchResumes();
    } finally {
      setUploading(false);
    }
  };

  const setActive = async (id: string) => {
    await api.post(`/resumes/${id}/set-active`);
    await fetchResumes();
  };

  const deleteResume = async (id: string) => {
    await api.delete(`/resumes/${id}`);
    setResumes((prev) => prev.filter((r) => r.id !== id));
  };

  const previewResume = resumes.find((r) => r.id === previewId);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Resumes</h1>
          <p className="text-gray-500 mt-1">Manage and version your resumes for AI tailoring</p>
        </div>
        <button
          onClick={() => setShowUpload(true)}
          className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
        >
          <Plus size={16} />
          Add Resume
        </button>
      </div>

      {showUpload && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          <h3 className="font-semibold text-gray-900">Add New Resume</h3>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Name</label>
            <input
              type="text"
              value={fileName}
              onChange={(e) => setFileName(e.target.value)}
              placeholder={`Resume v${resumes.length + 1}`}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Resume Text</label>
            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="Paste your full resume text here..."
              rows={12}
              className="w-full border border-gray-300 rounded-lg px-3 py-3 text-sm font-mono focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Notes (optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Tailored for backend roles"
              className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
            />
          </div>
          <div className="flex gap-3">
            <button
              onClick={handleUpload}
              disabled={!resumeText.trim() || uploading}
              className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors"
            >
              <Upload size={14} />
              {uploading ? 'Saving...' : 'Save Resume'}
            </button>
            <button
              onClick={() => setShowUpload(false)}
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12 text-gray-500">Loading resumes...</div>
      ) : resumes.length === 0 && !showUpload ? (
        <div className="text-center py-16 bg-white rounded-xl border border-gray-200">
          <FileText className="mx-auto text-gray-300 mb-4" size={48} />
          <p className="text-gray-500 font-medium">No resumes yet</p>
          <p className="text-sm text-gray-400 mt-1">Add your resume to start using AI tailoring</p>
          <button
            onClick={() => setShowUpload(true)}
            className="mt-4 px-6 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
          >
            Upload Resume
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {resumes.map((resume) => (
            <div
              key={resume.id}
              className={`bg-white rounded-xl border p-5 flex items-center justify-between ${
                resume.is_active ? 'border-primary-300 ring-1 ring-primary-100' : 'border-gray-200'
              }`}
            >
              <div className="flex items-center gap-4">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${resume.is_active ? 'bg-primary-100 text-primary-600' : 'bg-gray-100 text-gray-500'}`}>
                  <FileText size={18} />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-gray-900">{resume.file_name || `Version ${resume.version_number}`}</p>
                    {resume.is_active && (
                      <span className="text-xs px-2 py-0.5 bg-primary-100 text-primary-700 rounded-full font-medium">Active</span>
                    )}
                  </div>
                  <p className="text-sm text-gray-500">
                    v{resume.version_number} — {new Date(resume.created_at).toLocaleDateString()}
                    {resume.notes && ` — ${resume.notes}`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => setPreviewId(previewId === resume.id ? null : resume.id)} className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-50 transition-colors" title="Preview">
                  <Eye size={16} />
                </button>
                {!resume.is_active && (
                  <button onClick={() => setActive(resume.id)} className="p-2 text-gray-400 hover:text-amber-500 rounded-lg hover:bg-gray-50 transition-colors" title="Set as active">
                    <Star size={16} />
                  </button>
                )}
                <button onClick={() => deleteResume(resume.id)} className="p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-gray-50 transition-colors" title="Delete">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {previewResume && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-3">Preview: {previewResume.file_name}</h3>
          <pre className="text-sm text-gray-700 whitespace-pre-wrap font-mono bg-gray-50 rounded-lg p-4 max-h-96 overflow-auto">
            {previewResume.raw_text}
          </pre>
        </div>
      )}
    </div>
  );
}
