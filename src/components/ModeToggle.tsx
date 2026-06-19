// Shared segmented controls. Mode = Stems vs Vocals+instrumental (one htdemucs
// pass, re-bundled). Quality tier = Best (htdemucs) vs Faster (Spleeter), shown
// only in vocal-remove mode.
export type SplitMode = 'stems' | 'vocal';
export type QualityTier = 'best' | 'faster';

function Segmented<T extends string>({
  value,
  onChange,
  opts,
}: {
  value: T;
  onChange: (v: T) => void;
  opts: Array<[T, string]>;
}) {
  return (
    <div style={{ display: 'inline-flex', border: '1px solid var(--line)', padding: 2 }}>
      {opts.map(([v, label]) => {
        const on = value === v;
        return (
          <button
            key={v}
            onClick={() => onChange(v)}
            style={{
              fontFamily: 'var(--sans)',
              fontSize: 13,
              padding: '7px 14px',
              cursor: 'pointer',
              border: 0,
              whiteSpace: 'nowrap',
              background: on ? 'var(--accent)' : 'transparent',
              color: on ? 'var(--accent-ink)' : 'var(--fg-muted)',
              fontWeight: on ? 500 : 400,
              transition: 'background 160ms var(--ease), color 160ms var(--ease)',
            }}
          >
            {label}
          </button>
        );
      })}
    </div>
  );
}

export function ModeToggle({
  mode,
  setMode,
}: {
  mode: SplitMode;
  setMode: (m: SplitMode) => void;
}) {
  return (
    <Segmented
      value={mode}
      onChange={setMode}
      opts={[
        ['stems', 'Stems'],
        ['vocal', 'Vocals + instrumental'],
      ]}
    />
  );
}

export function QualityToggle({
  tier,
  setTier,
}: {
  tier: QualityTier;
  setTier: (t: QualityTier) => void;
}) {
  return (
    <Segmented
      value={tier}
      onChange={setTier}
      opts={[
        ['best', 'Best'],
        ['faster', 'Faster'],
      ]}
    />
  );
}
