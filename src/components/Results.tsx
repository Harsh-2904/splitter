// PRODUCT register: 'done' state. Stem rows with real waveforms + playback + WAV download.
import { useEffect, useState } from 'react';
import { Waveform, type WaveStyle } from './Waveform';
import { ModeToggle, type SplitMode } from './ModeToggle';
import { playStem, stopStem, isPlaying } from '../audio/playback';

export type StemKey = 'vocals' | 'drums' | 'bass' | 'other' | 'instrumental';

export type StemUI = {
  key: StemKey;
  label: string;
  tag: string;
  peaks: Float32Array;
  duration: number;
  left: Float32Array;
  right: Float32Array;
};

export type StemsUI = Record<StemKey, StemUI>;

export type ResultsMeta = {
  duration: number;
  decode: number;
  total: number;
  backend: string | null;
};

function fmtTime(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

function PlayButton({ playing, onClick }: { playing: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      aria-label={playing ? 'pause' : 'play'}
      style={{
        width: 36,
        height: 36,
        flex: '0 0 36px',
        border: '1px solid var(--line)',
        background: 'transparent',
        color: 'var(--fg)',
        cursor: 'pointer',
        display: 'grid',
        placeItems: 'center',
        transition: 'border-color 160ms var(--ease), background 160ms var(--ease)',
      }}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = 'var(--fg-faint)')}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = 'var(--line)')}
    >
      {playing ? (
        <svg width="11" height="12" viewBox="0 0 11 12">
          <rect x="0" y="0" width="3.5" height="12" fill="currentColor" />
          <rect x="7.5" y="0" width="3.5" height="12" fill="currentColor" />
        </svg>
      ) : (
        <svg width="11" height="12" viewBox="0 0 11 12">
          <path d="M0 0 L11 6 L0 12 Z" fill="currentColor" />
        </svg>
      )}
    </button>
  );
}

function StemRow({
  stem,
  waveStyle,
  playing,
  playhead,
  saved,
  onPlay,
  onDownload,
}: {
  stem: StemUI;
  waveStyle: WaveStyle;
  playing: boolean;
  playhead: number;
  saved: boolean;
  onPlay: () => void;
  onDownload: () => void;
}) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: '188px 1fr 132px',
        alignItems: 'center',
        gap: 'var(--s3)',
        padding: '18px 0',
        borderTop: '1px solid var(--line-soft)',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
        <PlayButton playing={playing} onClick={onPlay} />
        <div>
          <div
            style={{
              fontFamily: 'var(--serif)',
              fontSize: 20,
              letterSpacing: '-0.01em',
              lineHeight: 1.1,
            }}
          >
            {stem.label}
          </div>
          <div
            style={{
              fontSize: 11.5,
              color: 'var(--fg-faint)',
              textTransform: 'uppercase',
              letterSpacing: '0.06em',
              marginTop: 3,
            }}
          >
            {stem.tag}
          </div>
        </div>
      </div>

      <Waveform
        peaks={stem.peaks}
        style={waveStyle}
        active={playing}
        playhead={playing ? playhead : null}
        height={56}
      />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 14 }}>
        <span className="mono-data" style={{ fontSize: 12.5, color: 'var(--fg-faint)' }}>
          {fmtTime(stem.duration)}
        </span>
        <button
          className="btn"
          style={{ padding: '7px 13px', fontSize: 12.5, minWidth: 64 }}
          onClick={onDownload}
        >
          {saved ? 'saved' : 'WAV'}
        </button>
      </div>
    </div>
  );
}

export function Results({
  filename,
  meta,
  stemsData,
  waveStyle = 'bars',
  mode,
  setMode,
  available = 'both',
  onReset,
  onDownload,
  onDownloadAll,
}: {
  filename: string;
  meta: ResultsMeta;
  stemsData: Partial<Record<StemKey, StemUI>>;
  waveStyle?: WaveStyle;
  mode: SplitMode;
  setMode: (m: SplitMode) => void;
  // 'vocalOnly' = a 2-stem (Spleeter) result: no drums/bass/other to show.
  available?: 'both' | 'vocalOnly';
  onReset: () => void;
  onDownload: (key: StemKey) => void;
  onDownloadAll: () => void;
}) {
  const [playingKey, setPlayingKey] = useState<StemKey | null>(null);
  const [playhead, setPlayhead] = useState(0);
  const [saved, setSaved] = useState<Partial<Record<StemKey | '__all', boolean>>>({});

  const effectiveMode: SplitMode = available === 'vocalOnly' ? 'vocal' : mode;

  const keys: StemKey[] =
    effectiveMode === 'stems' ? ['vocals', 'drums', 'bass', 'other'] : ['vocals', 'instrumental'];
  const list: StemUI[] = keys
    .map((k) => stemsData[k])
    .filter((s): s is StemUI => s !== undefined);

  useEffect(() => {
    return () => {
      stopStem();
    };
  }, []);

  useEffect(() => {
    stopStem();
    setPlayingKey(null);
    setPlayhead(0);
  }, [effectiveMode]);

  const togglePlay = (stem: StemUI) => {
    if (playingKey === stem.key && isPlaying(stem.key)) {
      stopStem();
      setPlayingKey(null);
      setPlayhead(0);
      return;
    }
    setPlayingKey(stem.key);
    setPlayhead(0);
    void playStem(stem.key, stem.left, stem.right, {
      onTick: (p) => setPlayhead(p),
      onEnd: () => {
        setPlayingKey(null);
        setPlayhead(0);
      },
    });
  };

  const markSaved = (key: StemKey | '__all', fn: () => void) => {
    fn();
    setSaved((s) => ({ ...s, [key]: true }));
    setTimeout(() => setSaved((s) => ({ ...s, [key]: false })), 1600);
  };

  return (
    <div className="fade" style={{ padding: 'var(--s5)' }}>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          gap: 'var(--s3)',
          flexWrap: 'wrap',
        }}
      >
        <div>
          <div
            style={{
              fontSize: 12,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: 'var(--accent)',
              marginBottom: 8,
            }}
          >
            Separated
          </div>
          <h3
            style={{
              fontFamily: 'var(--serif)',
              fontWeight: 400,
              fontSize: 30,
              letterSpacing: '-0.015em',
              margin: 0,
              maxWidth: 680,
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
            }}
          >
            {filename}
          </h3>
          <div
            className="mono-data"
            style={{
              display: 'flex',
              gap: 18,
              marginTop: 12,
              fontSize: 12.5,
              color: 'var(--fg-muted)',
              flexWrap: 'wrap',
            }}
          >
            <span>{fmtTime(meta.duration)}</span>
            <span>decode {meta.decode.toFixed(2)}s</span>
            <span>separate {meta.total.toFixed(1)}s</span>
            <span style={{ color: 'var(--fg-faint)' }}>{meta.backend ?? '—'}</span>
          </div>
        </div>
        <button className="btn" onClick={onReset}>
          New file
        </button>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 'var(--s4)',
          gap: 'var(--s3)',
          flexWrap: 'wrap',
        }}
      >
        {available === 'vocalOnly' ? (
          <span
            style={{
              fontSize: 12.5,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--fg-muted)',
            }}
          >
            Vocals + instrumental · Faster
          </span>
        ) : (
          <ModeToggle mode={mode} setMode={setMode} />
        )}
        <button className="btn btn-primary" onClick={() => markSaved('__all', onDownloadAll)}>
          {saved.__all ? 'saved all' : `Download all (${list.length})`}
        </button>
      </div>

      <div style={{ marginTop: 'var(--s3)' }}>
        {list.map((stem) => (
          <StemRow
            key={stem.key}
            stem={stem}
            waveStyle={waveStyle}
            playing={playingKey === stem.key}
            playhead={playhead}
            saved={!!saved[stem.key]}
            onPlay={() => togglePlay(stem)}
            onDownload={() => markSaved(stem.key, () => onDownload(stem.key))}
          />
        ))}
        <div style={{ borderTop: '1px solid var(--line-soft)' }} />
      </div>

      {effectiveMode === 'vocal' && (
        <p
          style={{
            marginTop: 'var(--s3)',
            fontSize: 12.5,
            color: 'var(--fg-faint)',
            lineHeight: 1.5,
            maxWidth: 560,
          }}
        >
          {available === 'vocalOnly'
            ? 'Separated with the faster lightweight model. Higher reverb or stacked harmonies will bleed more than the Best tier.'
            : 'Instrumental is drums, bass, and other summed back together. Same audio, bundled two ways.'}
        </p>
      )}
    </div>
  );
}
