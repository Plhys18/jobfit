import { useState, useEffect, useCallback, useRef } from 'react';
import { FileText, Upload, Star, Trash2, Plus, Eye, X } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { api } from '../services/api/client';
import type { Resume } from '../types';

pdfjsLib.GlobalWorkerOptions.workerSrc = new URL(
  'pdfjs-dist/build/pdf.worker.min.mjs',
  import.meta.url,
).href;

export function Resumes() {
  const [resumes, setResumes] = useState<Resume[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [resumeText, setResumeText] = useState('');
  const [fileName, setFileName] = useState('');
  const [notes, setNotes] = useState('');
  const [uploading, setUploading] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const [previewId, setPreviewId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  const extractFromFile = async (file: File) => {
    setExtracting(true);
    setFileName(file.name.replace(/\.[^.]+$/, ''));
    try {
      if (file.name.endsWith('.md') || file.type === 'text/markdown') {
        const text = await file.text();
        setResumeText(text);
      } else if (file.type === 'application/pdf') {
        const buffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: buffer }).promise;
        const pages = await Promise.all(
          Array.from({ length: pdf.numPages }, (_, i) =>
            pdf.getPage(i + 1).then((p) => p.getTextContent()).then((c) =>
              (c.items as any[]).map((item) => item.str).join(' ')
            )
          )
        );
        setResumeText(pages.join('\n\n'));
      } else if (file.type.startsWith('image/')) {
        const base64 = await new Promise<string>((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve((reader.result as string).split(',')[1]);
          reader.readAsDataURL(file);
        });
        const { data } = await api.post('/resumes/extract-image', { base64, mimeType: file.type });
        setResumeText(data.text);
      }
      setShowForm(true);
    } finally {
      setExtracting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) extractFromFile(file);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) extractFromFile(file);
  };

  const handleSave = async () => {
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
      setShowForm(false);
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
        {resumes.length > 0 && !showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="flex items-center gap-2 px-4 py-2.5 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
          >
            <Plus size={16} />
            Add Resume
          </button>
        )}
      </div>

      {/* Upload / Add form */}
      {(showForm || resumes.length === 0) && !loading && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
          {showForm && (
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-gray-900">Add New Resume</h3>
              <button onClick={() => { setShowForm(false); setResumeText(''); setFileName(''); setNotes(''); }} className="text-gray-400 hover:text-gray-600">
                <X size={18} />
              </button>
            </div>
          )}

          {/* Drop zone */}
          {!resumeText && (
            <div
              onDrop={handleDrop}
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
                dragOver ? 'border-primary-400 bg-primary-50' : 'border-gray-200 hover:border-primary-300 hover:bg-gray-50'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.md,.jpg,.jpeg"
                className="hidden"
                onChange={handleFileChange}
              />
              {extracting ? (
                <div className="space-y-2">
                  <div className="w-8 h-8 border-2 border-primary-500 border-t-transparent rounded-full animate-spin mx-auto" />
                  <p className="text-sm text-gray-500">Extracting text...</p>
                </div>
              ) : (
                <div className="space-y-2">
                  <Upload className="mx-auto text-gray-300" size={36} />
                  <p className="font-medium text-gray-700">Drop your resume here or click to browse</p>
                  <p className="text-sm text-gray-400">PDF, Markdown, JPG supported</p>
                </div>
              )}
            </div>
          )}

          {/* Paste / edit area */}
          {!resumeText && (
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-100" />
              </div>
              <div className="relative flex justify-center text-xs text-gray-400 uppercase">
                <span className="bg-white px-2">or paste text</span>
              </div>
            </div>
          )}

          {resumeText && (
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
          )}

          <div>
            <textarea
              value={resumeText}
              onChange={(e) => setResumeText(e.target.value)}
              placeholder="...or paste your resume text directly here"
              rows={resumeText ? 12 : 4}
              className="w-full border border-gray-300 rounded-lg px-3 py-3 text-sm font-mono focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
            />
          </div>

          {resumeText && (
            <>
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
                  onClick={handleSave}
                  disabled={!resumeText.trim() || uploading}
                  className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors"
                >
                  <Upload size={14} />
                  {uploading ? 'Saving...' : 'Save Resume'}
                </button>
                <button
                  onClick={() => { setResumeText(''); setFileName(''); }}
                  className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors"
                >
                  Clear
                </button>
              </div>
            </>
          )}
        </div>
      )}

      {/* Resume list */}
      {!loading && resumes.length > 0 && (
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
