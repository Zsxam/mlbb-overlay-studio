import React, { useEffect, useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Gamepad2,
  Paintbrush,
  Radio,
  RotateCcw,
} from 'lucide-react';
import { LayoutEditor } from '@/components/LayoutEditor';
import { MatchControls } from '@/components/MatchControls';
import { ScoreboardRenderer } from '@/components/ScoreboardRenderer';
import { useOverlayStore } from '@/hooks/useOverlayStore';

type Tab = 'operator' | 'designer';

export const ControlPanelPage: React.FC = () => {
  const { state, mode, updateMatch, updateTheme, resetAll, uploadImage } = useOverlayStore();
  const [tab, setTab] = useState<Tab>('operator');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    document.body.classList.remove('obs-overlay');
    document.body.classList.add('studio-ui');
  }, []);

  const overlayUrl = `${window.location.origin}/overlay/scoreboard`;

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(overlayUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      window.prompt('Copy OBS Browser Source URL:', overlayUrl);
    }
  };

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-200 flex flex-col">
      {/* Studio Header */}
      <header className="sticky top-0 z-30 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur px-4 lg:px-6 py-3">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-sky-500 to-indigo-600 flex items-center justify-center font-black text-white text-sm shadow-lg shadow-sky-500/20">
              ML
            </div>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-white leading-tight">
                MLBB Overlay Studio
              </h1>
              <div className="flex items-center gap-2 text-[11px] text-slate-400">
                <span
                  className={`inline-flex items-center gap-1 font-medium ${
                    mode === 'ws' ? 'text-emerald-400' : 'text-amber-400'
                  }`}
                >
                  <Radio size={11} className={mode === 'ws' ? 'animate-pulse' : ''} />
                  {mode === 'ws'
                    ? 'Live WebSocket Sync'
                    : mode === 'connecting'
                      ? 'Connecting...'
                      : 'Local Browser Mode'}
                </span>
                <span>•</span>
                <span>1920×1080 OBS Ready</span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="hidden sm:flex items-center rounded-lg bg-slate-900 border border-slate-800 pl-3 pr-1 py-1 text-xs">
              <span className="text-slate-400 mr-2 font-mono">{overlayUrl}</span>
              <button
                type="button"
                onClick={handleCopyUrl}
                className="inline-flex items-center gap-1 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-200 font-medium cursor-pointer"
              >
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                {copied ? 'Copied' : 'Copy OBS URL'}
              </button>
            </div>

            <a
              href="/overlay/scoreboard"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-sky-500 hover:bg-sky-400 text-slate-950 text-xs font-bold transition"
            >
              <ExternalLink size={14} />
              Open Overlay
            </a>

            <button
              type="button"
              onClick={() => {
                if (window.confirm('Reset all match data and layout back to defaults?')) {
                  resetAll();
                }
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium cursor-pointer"
              title="Reset everything to default"
            >
              <RotateCcw size={13} />
              Reset
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 lg:px-6 py-5 space-y-5">
        {/* Live Preview Strip (shown in Operator tab so operator always sees live output) */}
        {tab === 'operator' && (
          <section className="space-y-1.5">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-semibold uppercase tracking-wider text-slate-300">
                Live Broadcast Preview
              </span>
              <span>Theme: {state.theme.name}</span>
            </div>
            <div className="w-full h-32 sm:h-40 rounded-xl overflow-hidden border border-slate-800 checkerboard-bg relative">
              <div className="w-full aspect-video">
                <ScoreboardRenderer match={state.match} theme={state.theme} />
              </div>
            </div>
          </section>
        )}

        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 border-b border-slate-800 pb-3">
          <button
            type="button"
            onClick={() => setTab('operator')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              tab === 'operator'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Gamepad2 size={16} />
            Match Operator
          </button>
          <button
            type="button"
            onClick={() => setTab('designer')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-semibold transition cursor-pointer ${
              tab === 'designer'
                ? 'bg-sky-500/15 text-sky-300 border border-sky-500/40'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
            }`}
          >
            <Paintbrush size={16} />
            Visual Layout & Theme Editor
          </button>
        </div>

        {/* Active Workspace */}
        {tab === 'operator' ? (
          <MatchControls
            match={state.match}
            onUpdate={updateMatch}
            onUploadImage={uploadImage}
          />
        ) : (
          <LayoutEditor
            match={state.match}
            theme={state.theme}
            onUpdateTheme={updateTheme}
            onUploadImage={uploadImage}
          />
        )}
      </main>
    </div>
  );
};
