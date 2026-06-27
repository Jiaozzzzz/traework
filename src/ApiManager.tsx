import { useState } from 'react';
import { X, Save, Wifi, Image, Video, RefreshCw, Check } from 'lucide-react';
import type { ApiConfig } from './types';
import { testSeedreamConfig, testSeedanceConfig, fetchAvailableModels } from './api';

interface ApiManagerProps {
  config: ApiConfig;
  onChange: (config: ApiConfig) => void;
  onClose: () => void;
}

export function ApiManager({ config, onChange, onClose }: ApiManagerProps) {
  const [draft, setDraft] = useState<ApiConfig>(config);
  const [testingSeedream, setTestingSeedream] = useState(false);
  const [testingSeedance, setTestingSeedance] = useState(false);
  const [loadingSeedreamModels, setLoadingSeedreamModels] = useState(false);
  const [loadingSeedanceModels, setLoadingSeedanceModels] = useState(false);
  const [seedreamResult, setSeedreamResult] = useState<{ ok: boolean; message: string } | null>(null);
  const [seedanceResult, setSeedanceResult] = useState<{ ok: boolean; message: string } | null>(null);

  const handleTestSeedream = async () => {
    setTestingSeedream(true);
    setSeedreamResult(null);
    const result = await testSeedreamConfig(draft);
    setSeedreamResult(result);
    setTestingSeedream(false);
  };

  const handleTestSeedance = async () => {
    setTestingSeedance(true);
    setSeedanceResult(null);
    const result = await testSeedanceConfig(draft);
    setSeedanceResult(result);
    setTestingSeedance(false);
  };

  const handleFetchSeedreamModels = async () => {
    if (!draft.seedreamApiKey) {
      setSeedreamResult({ ok: false, message: '请先输入 API Key' });
      return;
    }
    setLoadingSeedreamModels(true);
    setSeedreamResult(null);
    try {
      const models = await fetchAvailableModels(draft.seedreamBaseUrl, draft.seedreamApiKey, 'image');
      setDraft({ ...draft, availableSeedreamModels: models });
      setSeedreamResult({ ok: true, message: `获取到 ${models.length} 个可用模型` });
    } catch (e) {
      setSeedreamResult({ ok: false, message: '获取模型列表失败' });
    }
    setLoadingSeedreamModels(false);
  };

  const handleFetchSeedanceModels = async () => {
    if (!draft.seedanceApiKey) {
      setSeedanceResult({ ok: false, message: '请先输入 API Key' });
      return;
    }
    setLoadingSeedanceModels(true);
    setSeedanceResult(null);
    try {
      const models = await fetchAvailableModels(draft.seedanceBaseUrl, draft.seedanceApiKey, 'video');
      setDraft({ ...draft, availableSeedanceModels: models });
      setSeedanceResult({ ok: true, message: `获取到 ${models.length} 个可用模型` });
    } catch (e) {
      setSeedanceResult({ ok: false, message: '获取模型列表失败' });
    }
    setLoadingSeedanceModels(false);
  };

  const handleSave = () => {
    onChange(draft);
    localStorage.setItem('spriteforge_api_config', JSON.stringify(draft));
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div
        className="modal-content"
        style={{ maxWidth: '620px', maxHeight: '90vh', overflow: 'auto' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h3 className="modal-title">API 配置</h3>
          <button onClick={onClose} className="icon-btn">
            <X size={18} />
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px', padding: '4px' }}>
          <div className="glass-card" style={{ padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Image size={18} className="text-accent" />
              <span className="form-label" style={{ margin: 0, fontSize: '0.95rem' }}>
                Seedream 生图 API
              </span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginBottom: '12px' }}>
              火山引擎豆包 Seedream 图片生成模型
            </p>
            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label className="form-label">API Key</label>
              <input
                type="password"
                value={draft.seedreamApiKey}
                onChange={(e) => setDraft({ ...draft, seedreamApiKey: e.target.value, availableSeedreamModels: [] })}
                className="text-input"
                placeholder="输入火山引擎 API Key"
              />
            </div>
            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label className="form-label">Base URL</label>
              <input
                type="text"
                value={draft.seedreamBaseUrl}
                onChange={(e) => setDraft({ ...draft, seedreamBaseUrl: e.target.value, availableSeedreamModels: [] })}
                className="text-input"
              />
            </div>
            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label className="form-label">Model</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <select
                  value={draft.seedreamModel}
                  onChange={(e) => setDraft({ ...draft, seedreamModel: e.target.value })}
                  className="select-input"
                  style={{ flex: 1 }}
                >
                  <option value={draft.seedreamModel}>{draft.seedreamModel}</option>
                  {draft.availableSeedreamModels
                    .filter(m => m !== draft.seedreamModel)
                    .map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                </select>
                <button
                  onClick={handleFetchSeedreamModels}
                  disabled={loadingSeedreamModels || !draft.seedreamApiKey}
                  className={`icon-btn ${loadingSeedreamModels || !draft.seedreamApiKey ? 'btn-disabled' : ''}`}
                  style={{ padding: '8px 12px', gap: '6px' }}
                  title="查询可用模型"
                >
                  <RefreshCw size={14} className={loadingSeedreamModels ? 'spinner' : ''} />
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={handleTestSeedream}
                disabled={testingSeedream || !draft.seedreamApiKey}
                className={`icon-btn ${testingSeedream || !draft.seedreamApiKey ? 'btn-disabled' : ''}`}
                style={{ padding: '6px 14px', fontSize: '0.8rem', gap: '6px' }}
              >
                <Wifi size={14} className={testingSeedream ? 'spinner' : ''} />
                {testingSeedream ? '测试中...' : '测试连接'}
              </button>
              {loadingSeedreamModels && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                  <RefreshCw size={12} className="spinner" /> 查询模型中...
                </span>
              )}
              {seedreamResult && (
                <span style={{ fontSize: '0.75rem', color: seedreamResult.ok ? '#10b981' : '#ef4444' }}>
                  {seedreamResult.ok ? <Check size={12} /> : '✕'} {seedreamResult.message}
                </span>
              )}
            </div>
          </div>

          <div className="glass-card" style={{ padding: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Video size={18} className="text-accent" />
              <span className="form-label" style={{ margin: 0, fontSize: '0.95rem' }}>
                Seedance 生视频 API
              </span>
            </div>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-dim)', marginBottom: '12px' }}>
              火山引擎豆包 Seedance 视频生成模型
            </p>
            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label className="form-label">API Key</label>
              <input
                type="password"
                value={draft.seedanceApiKey}
                onChange={(e) => setDraft({ ...draft, seedanceApiKey: e.target.value, availableSeedanceModels: [] })}
                className="text-input"
                placeholder="输入火山引擎 API Key"
              />
            </div>
            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label className="form-label">Base URL</label>
              <input
                type="text"
                value={draft.seedanceBaseUrl}
                onChange={(e) => setDraft({ ...draft, seedanceBaseUrl: e.target.value, availableSeedanceModels: [] })}
                className="text-input"
              />
            </div>
            <div className="form-group" style={{ marginBottom: '10px' }}>
              <label className="form-label">Model</label>
              <div style={{ display: 'flex', gap: '8px' }}>
                <select
                  value={draft.seedanceModel}
                  onChange={(e) => setDraft({ ...draft, seedanceModel: e.target.value })}
                  className="select-input"
                  style={{ flex: 1 }}
                >
                  <option value={draft.seedanceModel}>{draft.seedanceModel}</option>
                  {draft.availableSeedanceModels
                    .filter(m => m !== draft.seedanceModel)
                    .map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                </select>
                <button
                  onClick={handleFetchSeedanceModels}
                  disabled={loadingSeedanceModels || !draft.seedanceApiKey}
                  className={`icon-btn ${loadingSeedanceModels || !draft.seedanceApiKey ? 'btn-disabled' : ''}`}
                  style={{ padding: '8px 12px', gap: '6px' }}
                  title="查询可用模型"
                >
                  <RefreshCw size={14} className={loadingSeedanceModels ? 'spinner' : ''} />
                </button>
              </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
              <button
                onClick={handleTestSeedance}
                disabled={testingSeedance || !draft.seedanceApiKey}
                className={`icon-btn ${testingSeedance || !draft.seedanceApiKey ? 'btn-disabled' : ''}`}
                style={{ padding: '6px 14px', fontSize: '0.8rem', gap: '6px' }}
              >
                <Wifi size={14} className={testingSeedance ? 'spinner' : ''} />
                {testingSeedance ? '测试中...' : '测试连接'}
              </button>
              {loadingSeedanceModels && (
                <span style={{ fontSize: '0.75rem', color: 'var(--text-dim)' }}>
                  <RefreshCw size={12} className="spinner" /> 查询模型中...
                </span>
              )}
              {seedanceResult && (
                <span style={{ fontSize: '0.75rem', color: seedanceResult.ok ? '#10b981' : '#ef4444' }}>
                  {seedanceResult.ok ? <Check size={12} /> : '✕'} {seedanceResult.message}
                </span>
              )}
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '10px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid var(--border-light)' }}>
          <button onClick={handleSave} className="btn-primary" style={{ flex: 1, padding: '10px' }}>
            <Save size={16} /> 保存配置
          </button>
          <button onClick={onClose} className="icon-btn" style={{ padding: '10px 20px' }}>
            取消
          </button>
        </div>
      </div>
    </div>
  );
}
