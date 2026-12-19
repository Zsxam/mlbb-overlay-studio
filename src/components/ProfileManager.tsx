import React, { useEffect, useState } from 'react';
import { FolderOpen, Save, Trash2 } from 'lucide-react';
import type { OverlayState } from '@shared/types';

interface SavedProfile {
  id: string;
  name: string;
  savedAt: number;
  state: OverlayState;
}

interface ProfileManagerProps {
  currentState: OverlayState;
  onLoadProfile: (state: OverlayState) => void;
}

const PROFILES_KEY = 'zsxam:tournament-profiles:v1';

function loadProfiles(): SavedProfile[] {
  try {
    const raw = localStorage.getItem(PROFILES_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SavedProfile[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // ignore
  }
  return [];
}

export const ProfileManager: React.FC<ProfileManagerProps> = ({
  currentState,
  onLoadProfile,
}) => {
  const [profiles, setProfiles] = useState<SavedProfile[]>(() => loadProfiles());
  const [open, setOpen] = useState(false);
  const [nameInput, setNameInput] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(PROFILES_KEY, JSON.stringify(profiles));
    } catch {
      // ignore quota
    }
  }, [profiles]);

  const handleSave = () => {
    const name = nameInput.trim() || currentState.match.tournamentTitle || 'Tournament Profile';
    const next: SavedProfile = {
      id: `prof-${Date.now()}`,
      name,
      savedAt: Date.now(),
      state: structuredClone(currentState),
    };
    setProfiles((prev) => [next, ...prev]);
    setNameInput('');
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="studio-focus w-full inline-flex items-center justify-between px-3 py-2 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] text-xs font-semibold text-[var(--text-primary)] transition cursor-pointer"
      >
        <span className="inline-flex items-center gap-1.5">
          <FolderOpen size={13} className="text-[var(--accent-primary)]" />
          Profiles ({profiles.length})
        </span>
        <span className="text-[10px] text-[var(--text-muted)]">{open ? 'Tutup' : 'Kelola'}</span>
      </button>

      {open && (
        <div className="rounded-lg bg-[var(--bg-base)] border border-[var(--border-subtle)] p-2.5 space-y-2">
          <div className="flex gap-1">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="Nama profil..."
              className="studio-focus flex-1 min-w-0 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px]"
            />
            <button
              type="button"
              onClick={handleSave}
              title="Simpan state saat ini sebagai profil"
              className="studio-focus px-2 py-1 rounded bg-[#141518] text-white text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer shrink-0"
            >
              <Save size={11} />
              Save
            </button>
          </div>

          {profiles.length === 0 ? (
            <p className="text-[10px] text-[var(--text-muted)] text-center py-1">
              Belum ada profil tersimpan.
            </p>
          ) : (
            <div className="max-h-36 overflow-y-auto space-y-1">
              {profiles.map((p) => (
                <div
                  key={p.id}
                  className="flex items-center justify-between gap-1 px-2 py-1 rounded bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[11px]"
                >
                  <button
                    type="button"
                    onClick={() => onLoadProfile(p.state)}
                    className="flex-1 text-left font-semibold text-[var(--text-primary)] hover:text-[var(--accent-primary)] truncate cursor-pointer"
                    title="Klik untuk memuat profil ini"
                  >
                    {p.name}
                  </button>
                  <button
                    type="button"
                    onClick={() => setProfiles((prev) => prev.filter((item) => item.id !== p.id))}
                    className="text-[var(--text-muted)] hover:text-[#DC2626] cursor-pointer"
                    title="Hapus profil"
                  >
                    <Trash2 size={11} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
