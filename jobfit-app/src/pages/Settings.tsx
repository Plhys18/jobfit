import { useState } from 'react';
import { Save, Key, User, BrainCircuit } from 'lucide-react';
import { useAuthStore } from '../store/auth';
import { useAgentStore } from '../store/agent';
import type { LLMProvider } from '../types';

export function Settings() {
  const { profile } = useAuthStore();
  const { selectedProvider, setProvider } = useAgentStore();
  const [fullName, setFullName] = useState(profile?.full_name || '');
  const [bio, setBio] = useState(profile?.bio || '');
  const [targetRoles, setTargetRoles] = useState(profile?.target_roles?.join(', ') || '');
  const [saved, setSaved] = useState(false);

  const handleSaveProfile = async () => {
    // TODO: wire to API PUT /api/profile
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Settings</h1>
        <p className="text-gray-500 mt-1">Configure your JobFit preferences</p>
      </div>

      {/* Profile */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <User size={18} className="text-gray-400" />
          <h2 className="font-semibold text-gray-900">Profile</h2>
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Full Name</label>
          <input
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Bio</label>
          <textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            rows={3}
            placeholder="Brief professional summary..."
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none resize-none"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Target Roles</label>
          <input
            type="text"
            value={targetRoles}
            onChange={(e) => setTargetRoles(e.target.value)}
            placeholder="e.g. Software Engineer, Full Stack Developer"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500 outline-none"
          />
          <p className="text-xs text-gray-400 mt-1">Comma-separated list of roles you're targeting</p>
        </div>
        <button
          onClick={handleSaveProfile}
          className="flex items-center gap-2 px-4 py-2 bg-primary-600 text-white rounded-lg text-sm font-medium hover:bg-primary-700 transition-colors"
        >
          <Save size={14} />
          {saved ? 'Saved!' : 'Save Profile'}
        </button>
      </div>

      {/* AI Provider */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <BrainCircuit size={18} className="text-gray-400" />
          <h2 className="font-semibold text-gray-900">AI Provider</h2>
        </div>
        <p className="text-sm text-gray-500">
          Choose the default AI provider for analysis. You can override this per-analysis in the AI Tailor page.
        </p>
        <div className="flex gap-3">
          {(['groq', 'claude', 'openai'] as LLMProvider[]).map((provider) => (
            <button
              key={provider}
              onClick={() => setProvider(provider)}
              className={`flex-1 px-4 py-3 rounded-lg border text-sm font-medium transition-colors ${
                selectedProvider === provider
                  ? 'border-primary-500 bg-primary-50 text-primary-700'
                  : 'border-gray-200 text-gray-600 hover:border-gray-300'
              }`}
            >
              <div className="font-semibold">
                {provider === 'claude' ? 'Claude' : provider === 'groq' ? 'Groq' : 'OpenAI'}
              </div>
              <div className="text-xs text-gray-400 mt-0.5">
                {provider === 'claude'
                  ? 'claude-sonnet-4-20250514'
                  : provider === 'groq'
                    ? 'llama-3.3-70b-versatile'
                    : 'gpt-4o'}
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* API Keys */}
      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        <div className="flex items-center gap-2 mb-2">
          <Key size={18} className="text-gray-400" />
          <h2 className="font-semibold text-gray-900">API Keys</h2>
        </div>
        <p className="text-sm text-gray-500">
          API keys are configured server-side in environment variables for security. Contact your admin to update keys.
        </p>
        <div className="grid grid-cols-3 gap-4">
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-xs font-medium text-gray-500">Groq</p>
            <p className="text-sm text-gray-700 font-mono mt-1">gsk_•••••••</p>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-xs font-medium text-gray-500">Anthropic</p>
            <p className="text-sm text-gray-700 font-mono mt-1">sk-ant-•••••••</p>
          </div>
          <div className="p-3 bg-gray-50 rounded-lg">
            <p className="text-xs font-medium text-gray-500">OpenAI</p>
            <p className="text-sm text-gray-700 font-mono mt-1">sk-•••••••</p>
          </div>
        </div>
      </div>
    </div>
  );
}
