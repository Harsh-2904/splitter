// PRODUCT register: header, dropzone, processing, error.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ModeToggle, QualityToggle, type SplitMode, type QualityTier } from './ModeToggle';

export function Chip({
  label,
  value,
  tone,
}: {
  label: string;
  value: string;
  tone?: 'accent' | '';
}) {
  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 7,
        fontSize: 12.5,
        color: 'var(--fg-muted)',
        whiteSpace: 'nowrap',
      }}
    >
      <span style={{ color: 'var(--fg-faint)' }}>{label}</span>
      <span
        className="mono-data"
        style={{ color: tone === 'accent' ? 'var(--accent)' : 'var(--fg)' }}
      >
        {value}
      </span>
    </span>
  );
}

export function Dot({ on }: { on: boolean }) {
  return (
    <span
      style={{
        width: 6,
        height: 6,
        borderRadius: '50%',
        background: on ? 'var(--accent)' : 'var(--fg-faint)',
        display: 'inline-block',
      }}
    />
  );
}

export function ToolHeader({ right }: { right: ReactNode }) {
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '14px 20px',
        borderBottom: '1px solid var(--line)',
      }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          fontSize: 12.5,
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
          color: 'var(--fg-muted)',
          whiteSpace: 'nowrap',
        }}
      >
        <span>The tool</span>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>{right}</div>
    </div>
  );
}

function WaveGlyph() {
  const bars = [10, 22, 14, 30, 18, 38, 24, 30, 16, 24, 12];
  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 4,
        height: 44,
      }}
    >
      {bars.map((h, i) => (
        <span
          key={i}
          style={{
            width: 3,
            height: h,
            background: i === 5 ? 'var(--accent)' : 'var(--fg-faint)',
            display: 'block',
          }}
        />
      ))}
    </div>
  );
}

export function Dropzone({
  backend,
  modelCached,
  modelSizeLabel,
  mode,
  setMode,
  tier,
  setTier,
  onFile,
}: {
  backend: string | null;
  modelCached: boolean;
  modelSizeLabel: string;
  mode: SplitMode;
  setMode: (m: SplitMode) => void;
  tier: QualityTier;
  setTier: (t: QualityTier) => void;
  onFile: (file: File) => void;
}) {
  const [over, setOver] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);

  return (
    <div style={{ padding: 'var(--s5)' }}>
      <div
        style={{
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          marginBottom: 'var(--s4)',
          flexWrap: 'wrap',
          gap: 'var(--s3)',
        }}
      >
        <div>
          <div
            style={{
              fontSize: 12.5,
              letterSpacing: '0.06em',
              textTransform: 'uppercase',
              color: 'var(--fg-muted)',
            }}
          >
            Output
          </div>
          <div style={{ fontSize: 13.5, color: 'var(--fg-faint)', marginTop: 5 }}>
            {mode === 'stems'
              ? 'Four stems — vocals, drums, bass, other'
              : 'Two tracks — clean vocals and instrumental'}
          </div>
        </div>
        <ModeToggle mode={mode} setMode={setMode} />
      </div>

      {mode === 'vocal' && (
        <div
          style={{
            display: 'flex',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
            marginBottom: 'var(--s4)',
            flexWrap: 'wrap',
            gap: 'var(--s3)',
          }}
        >
          <div>
            <div
              style={{
                fontSize: 12.5,
                letterSpacing: '0.06em',
                textTransform: 'uppercase',
                color: 'var(--fg-muted)',
              }}
            >
              Quality
            </div>
            <div style={{ fontSize: 13.5, color: 'var(--fg-faint)', marginTop: 5 }}>
              {tier === 'best'
                ? 'Best — htdemucs, same model as the paid tools. Slower.'
                : 'Faster — a lighter model. Quicker, a little more bleed.'}
            </div>
          </div>
          <QualityToggle tier={tier} setTier={setTier} />
        </div>
      )}

      <div
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const f = e.dataTransfer.files?.[0];
          if (f) onFile(f);
        }}
        onClick={() => inputRef.current?.click()}
        style={{
          border: `1px ${over ? 'solid' : 'dashed'} ${over ? 'var(--accent)' : 'var(--line)'}`,
          background: over
            ? 'color-mix(in oklab, var(--accent) 7%, var(--bg-sink))'
            : 'var(--bg-sink)',
          padding: 'var(--s6) var(--s5)',
          textAlign: 'center',
          cursor: 'pointer',
          transition: 'border-color 160ms var(--ease), background 160ms var(--ease)',
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="audio/*"
          style={{ display: 'none' }}
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) onFile(f);
          }}
        />
        <WaveGlyph />
        <div
          style={{
            fontFamily: 'var(--serif)',
            fontSize: 28,
            letterSpacing: '-0.01em',
            marginTop: 'var(--s3)',
          }}
        >
          {over ? 'Release to load' : 'Drop an audio file'}
        </div>
        <div style={{ fontSize: 14.5, color: 'var(--fg-muted)', marginTop: 10 }}>
          mp3 or wav, up to a few minutes
        </div>
        <div style={{ display: 'inline-flex', gap: 'var(--s2)', marginTop: 'var(--s4)' }}>
          <button
            className="btn btn-primary"
            onClick={(e) => {
              e.stopPropagation();
              inputRef.current?.click();
            }}
          >
            Choose a file
          </button>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginTop: 'var(--s3)',
          flexWrap: 'wrap',
          gap: 'var(--s2)',
        }}
      >
        <div style={{ display: 'flex', gap: 'var(--s4)' }}>
          <Chip label="backend" value={backend || 'detecting…'} tone={backend ? 'accent' : ''} />
          <Chip
            label="model"
            value={modelCached ? 'cached' : `downloads once (${modelSizeLabel})`}
          />
        </div>
        <div style={{ fontSize: 12.5, color: 'var(--fg-faint)' }}>
          Best on desktop. Audio never leaves this page.
        </div>
      </div>
    </div>
  );
}

export function ProcessingPanel({
  phase,
  backend,
  filename,
  progress,
  segmentInfo,
  loaded,
  total,
  elapsed,
  logs,
}: {
  phase: 'decoding' | 'loading-model' | 'separating';
  backend: string | null;
  filename: string;
  progress: number;
  segmentInfo: string;
  loaded: number;
  total: number;
  elapsed: number;
  logs: string[];
}) {
  const [showLogs, setShowLogs] = useState(false);
  const logRef = useRef<HTMLPreElement | null>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [logs, showLogs]);

  const phaseLabel: Record<typeof phase, string> = {
    decoding: 'Decoding audio',
    'loading-model': 'Loading model',
    separating: 'Separating',
  };

  let pct: number | null;
  if (phase === 'separating') pct = progress;
  else if (phase === 'loading-model' && total > 0) pct = loaded / total;
  else pct = null;

  return (
    <div style={{ padding: 'var(--s5)' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <Dot on />
          <span style={{ fontFamily: 'var(--serif)', fontSize: 26, letterSpacing: '-0.01em' }}>
            {phaseLabel[phase]}
          </span>
        </div>
        <span className="mono-data" style={{ fontSize: 13, color: 'var(--fg-muted)' }}>
          {filename}
        </span>
      </div>

      <div style={{ marginTop: 'var(--s4)' }}>
        <div
          style={{
            height: 4,
            background: 'var(--line-soft)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          {pct == null ? (
            <div className="indet" style={{ position: 'absolute', inset: 0 }} />
          ) : (
            <div
              style={{
                position: 'absolute',
                left: 0,
                top: 0,
                bottom: 0,
                width: `${Math.max(2, pct * 100)}%`,
                background: 'var(--accent)',
                transition: 'width 180ms var(--ease)',
              }}
            />
          )}
        </div>
        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            marginTop: 12,
            fontSize: 13,
            gap: 16,
          }}
        >
          <span className="mono-data" style={{ color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}>
            {phase === 'separating' && `${(progress * 100).toFixed(1)}%  ·  segment ${segmentInfo}`}
            {phase === 'loading-model' && total > 0 && `${loaded.toFixed(1)} / ${total.toFixed(1)} MB`}
            {phase === 'loading-model' && !total && 'fetching weights…'}
            {phase === 'decoding' && 'reading & resampling to 44.1kHz stereo'}
          </span>
          <span className="mono-data" style={{ color: 'var(--fg-faint)', whiteSpace: 'nowrap' }}>
            {(elapsed / 1000).toFixed(1)}s · {backend ?? '—'}
          </span>
        </div>
      </div>

      <div
        style={{
          marginTop: 'var(--s4)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}
      >
        <p style={{ margin: 0, fontSize: 13.5, color: 'var(--fg-faint)', maxWidth: 460, lineHeight: 1.5 }}>
          {phase === 'loading-model'
            ? 'The model is fetched once and cached in this browser. Later runs skip this step.'
            : 'Keep this tab open. All computation is happening on your device.'}
        </p>
        <button
          className="btn"
          style={{ padding: '7px 12px', fontSize: 12.5 }}
          onClick={() => setShowLogs((s) => !s)}
        >
          {showLogs ? 'Hide details' : 'Show details'}
        </button>
      </div>

      {showLogs && (
        <pre
          ref={logRef}
          className="logwell mono-data"
          style={{
            marginTop: 'var(--s3)',
            maxHeight: 200,
            overflow: 'auto',
            background: 'var(--bg-sink)',
            border: '1px solid var(--line-soft)',
            padding: 14,
            fontSize: 12,
            lineHeight: 1.7,
            color: 'var(--fg-muted)',
            whiteSpace: 'pre-wrap',
            fontFamily: 'var(--sans)',
          }}
        >
          {logs.join('\n')}
        </pre>
      )}
    </div>
  );
}

export function Notice({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div style={{ padding: 'var(--s5)' }}>
      <div style={{ fontFamily: 'var(--serif)', fontSize: 22, letterSpacing: '-0.01em' }}>{title}</div>
      <p
        style={{
          margin: 'var(--s2) 0 0',
          fontSize: 14.5,
          color: 'var(--fg-muted)',
          lineHeight: 1.55,
          maxWidth: 560,
        }}
      >
        {children}
      </p>
    </div>
  );
}

export function ErrorPanel({ error, onReset }: { error: string; onReset: () => void }) {
  return (
    <div style={{ padding: 'var(--s5)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ width: 6, height: 6, borderRadius: '50%', background: 'var(--bad)' }} />
        <span style={{ fontFamily: 'var(--serif)', fontSize: 26, letterSpacing: '-0.01em' }}>
          Something stopped
        </span>
      </div>
      <p
        className="mono-data"
        style={{
          marginTop: 'var(--s3)',
          fontSize: 13.5,
          color: 'var(--bad)',
          background: 'color-mix(in oklab, var(--bad) 8%, transparent)',
          border: '1px solid color-mix(in oklab, var(--bad) 30%, transparent)',
          padding: '12px 14px',
        }}
      >
        {error}
      </p>
      <button className="btn" style={{ marginTop: 'var(--s3)' }} onClick={onReset}>
        Try another file
      </button>
    </div>
  );
}
