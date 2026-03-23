import React, { useState } from 'react';
import { LLMEngineConfig } from '../../core/llm/types';

interface SettingsViewProps {
  currentConfig: LLMEngineConfig;
  onSave: (config: LLMEngineConfig) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({ currentConfig, onSave }) => {
  const [config, setConfig] = useState<LLMEngineConfig>(currentConfig);

  const handleSave = () => {
    onSave(config);
  };

  return (
    <div className="p-4 bg-gray-50 border-b border-gray-200 shadow-sm flex flex-wrap gap-4 items-center">
      <h2 className="text-lg font-bold mr-4">⚙️ 環境設定 (Engine Settings)</h2>
      
      <div className="flex items-center gap-2">
        <label className="text-sm font-medium">Mode:</label>
        <select 
          className="border rounded p-1 text-sm bg-white"
          value={config.mode}
          onChange={(e) => setConfig({ ...config, mode: e.target.value as 'cloud' | 'local' })}
        >
          <option value="cloud">Cloud (Gemini API)</option>
          <option value="local">Local (Ollama)</option>
        </select>
      </div>

      {config.mode === 'cloud' && (
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Gemini API Key:</label>
          <input 
            type="password"
            className="border rounded p-1 text-sm bg-white w-64"
            placeholder="AIzaSy..."
            value={config.geminiApiKey || ''}
            onChange={(e) => setConfig({ ...config, geminiApiKey: e.target.value })}
          />
        </div>
      )}

      {config.mode === 'local' && (
        <div className="flex items-center gap-2">
          <label className="text-sm font-medium">Local Endpoint:</label>
          <input 
            type="text"
            className="border rounded p-1 text-sm bg-white w-64"
            placeholder="http://localhost:11434/api/generate"
            value={config.localEndpoint || ''}
            onChange={(e) => setConfig({ ...config, localEndpoint: e.target.value })}
          />
        </div>
      )}

      <div className="flex items-center gap-2">
        <label className="text-sm font-medium">Model:</label>
        <input 
          type="text"
          className="border rounded p-1 text-sm bg-white w-32"
          placeholder={config.mode === 'cloud' ? 'gemini-2.5-flash' : 'llama3'}
          value={config.modelName}
          onChange={(e) => setConfig({ ...config, modelName: e.target.value })}
        />
      </div>

      <button 
        onClick={handleSave}
        className="ml-auto bg-blue-600 hover:bg-blue-700 text-white font-semibold py-1 px-4 rounded text-sm transition-colors"
      >
        Save Configuration
      </button>
    </div>
  );
};
