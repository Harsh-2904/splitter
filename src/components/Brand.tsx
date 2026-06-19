// BRAND register: masthead, hero, how-it-works, footer.
import type { CSSProperties } from 'react';

const navLink: CSSProperties = {
  color: 'inherit',
  textDecoration: 'none',
  whiteSpace: 'nowrap',
  transition: 'color 160ms var(--ease)',
};

export function Wordmark({ size = 20 }: { size?: number }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
      <span style={{ fontFamily: 'var(--sans)', fontWeight: 600, fontSize: size, letterSpacing: '-0.01em' }}>
        splitter
      </span>
      <span
        style={{
          width: 5,
          height: 5,
          background: 'var(--accent)',
          display: 'inline-block',
          transform: 'translateY(-2px)',
        }}
      />
    </div>
  );
}

export type Register = 'dark' | 'light';

function RegisterToggle({ register, onToggle }: { register: Register; onToggle: () => void }) {
  const goingTo: Register = register === 'dark' ? 'light' : 'dark';
  return (
    <button
      type="button"
      aria-label={`Switch to ${goingTo} mode`}
      onClick={onToggle}
      style={{
        width: 30,
        height: 30,
        border: '1px solid var(--line)',
        background: 'transparent',
        color: 'var(--fg-muted)',
        cursor: 'pointer',
        display: 'grid',
        placeItems: 'center',
        transition: 'border-color 160ms var(--ease), color 160ms var(--ease)',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.borderColor = 'var(--fg-faint)';
        e.currentTarget.style.color = 'var(--fg)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.borderColor = 'var(--line)';
        e.currentTarget.style.color = 'var(--fg-muted)';
      }}
    >
      {register === 'dark' ? (
        // Sun (click → light)
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
          <circle cx="7" cy="7" r="2.6" fill="currentColor" />
          <g stroke="currentColor" strokeWidth="1.1" strokeLinecap="round">
            <line x1="7" y1="0.8" x2="7" y2="2.4" />
            <line x1="7" y1="11.6" x2="7" y2="13.2" />
            <line x1="0.8" y1="7" x2="2.4" y2="7" />
            <line x1="11.6" y1="7" x2="13.2" y2="7" />
            <line x1="2.4" y1="2.4" x2="3.6" y2="3.6" />
            <line x1="10.4" y1="10.4" x2="11.6" y2="11.6" />
            <line x1="2.4" y1="11.6" x2="3.6" y2="10.4" />
            <line x1="10.4" y1="3.6" x2="11.6" y2="2.4" />
          </g>
        </svg>
      ) : (
        // Moon (click → dark)
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden>
          <path
            d="M11.2 8.8 A4.6 4.6 0 0 1 5.2 2.8 A4.8 4.8 0 1 0 11.2 8.8 Z"
            fill="currentColor"
          />
        </svg>
      )}
    </button>
  );
}

export function Masthead({
  register,
  onToggleRegister,
}: {
  register: Register;
  onToggleRegister: () => void;
}) {
  return (
    <header style={{ borderBottom: '1px solid var(--line)' }}>
      <div
        className="frame"
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 64,
        }}
      >
        <Wordmark />
        <nav
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 28,
            fontSize: 13.5,
            color: 'var(--fg-muted)',
          }}
        >
          <a href="#how" style={navLink}>
            How it works
          </a>
          <a href="#privacy" style={navLink}>
            Privacy
          </a>
          <a href="#tool" style={{ ...navLink, color: 'var(--fg)' }}>
            Open the tool
          </a>
          <RegisterToggle register={register} onToggle={onToggleRegister} />
        </nav>
      </div>
    </header>
  );
}

export function Hero({ onOpen }: { onOpen: () => void }) {
  return (
    <section className="frame" style={{ paddingTop: 'var(--s7)', paddingBottom: 'var(--s6)' }}>
      <div style={{ maxWidth: 920 }}>
        <div
          className="rise"
          style={{
            fontSize: 13,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--accent)',
            marginBottom: 'var(--s3)',
          }}
        >
          Browser-based audio separation
        </div>
        <h1
          className="rise"
          style={{
            fontFamily: 'var(--serif)',
            fontWeight: 400,
            lineHeight: 1.02,
            fontSize: 'clamp(44px, 6.4vw, 92px)',
            letterSpacing: '-0.02em',
            margin: 0,
            textWrap: 'balance',
            animationDelay: '60ms',
          }}
        >
          Pull any song apart.<br />
          <span style={{ fontStyle: 'italic', color: 'var(--fg)' }}>Without it leaving your machine.</span>
        </h1>
        <p
          className="rise"
          style={{
            marginTop: 'var(--s4)',
            maxWidth: 600,
            fontSize: 19,
            lineHeight: 1.55,
            color: 'var(--fg-muted)',
            animationDelay: '120ms',
          }}
        >
          Drop in a track and separate the vocals, drums, bass, and other — or just remove the
          vocals. It runs the same model the paid tools use, except the audio is decoded and
          processed entirely in this browser. Nothing is uploaded.
        </p>
        <div
          className="rise"
          style={{
            marginTop: 'var(--s5)',
            display: 'flex',
            gap: 'var(--s2)',
            alignItems: 'center',
            animationDelay: '180ms',
          }}
        >
          <button className="btn btn-primary" style={{ padding: '13px 22px', fontSize: 15 }} onClick={onOpen}>
            Open the tool
          </button>
          <a href="#how" className="btn" style={{ padding: '13px 22px', fontSize: 15, textDecoration: 'none' }}>
            How it works
          </a>
        </div>
      </div>

      <Facts />
    </section>
  );
}

function Facts() {
  const items = [
    {
      k: 'Private by construction',
      v: 'Your file is decoded and separated locally. No upload, no account, no storage, no tracking — there is no server to send it to.',
    },
    {
      k: 'The same model',
      v: 'Runs htdemucs, the model behind the paid separators. Output quality is identical. What is slower here is processing, not the result.',
    },
    {
      k: 'Free, honestly',
      v: 'No trial, no upsell, no GPU bills to pass on to you. It can stay free because your machine does the work.',
    },
  ];
  return (
    <div id="privacy" style={{ marginTop: 'var(--s7)' }}>
      <hr className="rule" />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(3, 1fr)',
          gap: 'var(--s5)',
          paddingTop: 'var(--s4)',
        }}
      >
        {items.map((it) => (
          <div key={it.k}>
            <div
              style={{
                fontFamily: 'var(--serif)',
                fontSize: 21,
                letterSpacing: '-0.01em',
                marginBottom: 10,
              }}
            >
              {it.k}
            </div>
            <p style={{ margin: 0, fontSize: 15, lineHeight: 1.55, color: 'var(--fg-muted)' }}>{it.v}</p>
          </div>
        ))}
      </div>
    </div>
  );
}

export function HowItWorks() {
  const steps: Array<[string, string, string]> = [
    [
      '01',
      'Drop a file',
      'An mp3 or wav goes straight into the page. It is read with the Web Audio API and resampled to 44.1kHz stereo — in memory, on your device.',
    ],
    [
      '02',
      'Run the model',
      'htdemucs runs through ONNX Runtime Web, on WebGPU where available and WebAssembly as a fallback. The model downloads once, then is cached.',
    ],
    [
      '03',
      'Take the stems',
      'Four stems come back as audio you can preview and download as WAV — or collapse to a clean vocal and instrumental pair.',
    ],
  ];
  return (
    <section id="how" className="frame" style={{ paddingTop: 'var(--s6)', paddingBottom: 'var(--s6)' }}>
      <hr className="rule" />
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: '160px 1fr',
          gap: 'var(--s5)',
          paddingTop: 'var(--s4)',
        }}
      >
        <div
          style={{
            fontSize: 13,
            letterSpacing: '0.08em',
            textTransform: 'uppercase',
            color: 'var(--fg-muted)',
          }}
        >
          How it works
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--s5)' }}>
          {steps.map(([n, t, d]) => (
            <div key={n}>
              <div className="mono-data" style={{ fontSize: 13, color: 'var(--accent)', marginBottom: 12 }}>
                {n}
              </div>
              <div
                style={{
                  fontFamily: 'var(--serif)',
                  fontSize: 22,
                  marginBottom: 8,
                  letterSpacing: '-0.01em',
                }}
              >
                {t}
              </div>
              <p style={{ margin: 0, fontSize: 14.5, lineHeight: 1.55, color: 'var(--fg-muted)' }}>{d}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export function Footer() {
  return (
    <footer style={{ borderTop: '1px solid var(--line)', marginTop: 'var(--s6)' }}>
      <div
        className="frame"
        style={{
          paddingTop: 'var(--s5)',
          paddingBottom: 'var(--s5)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-end',
          flexWrap: 'wrap',
          gap: 'var(--s3)',
        }}
      >
        <div style={{ maxWidth: 460 }}>
          <Wordmark size={18} />
          <p style={{ marginTop: 12, fontSize: 14, lineHeight: 1.55, color: 'var(--fg-muted)' }}>
            A client-side audio separator. Dense mixes with heavy reverb or stacked harmonies
            will bleed between stems — that is the model's limit, stated plainly rather than hidden.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 'var(--s5)', fontSize: 13.5, color: 'var(--fg-muted)' }}>
          <div style={{ display: 'grid', gap: 8 }}>
            <a href="#tool" style={navLink}>
              Open the tool
            </a>
            <a href="#how" style={navLink}>
              How it works
            </a>
          </div>
          <div style={{ display: 'grid', gap: 8 }}>
            <span>Built by hrxtor</span>
            <span style={{ color: 'var(--fg-faint)' }}>Best on desktop</span>
          </div>
        </div>
      </div>

      <div className="frame" style={{ paddingBottom: 'var(--s5)' }}>
        <hr className="rule" style={{ marginBottom: 'var(--s3)' }} />
        <p style={{ margin: 0, fontSize: 12.5, color: 'var(--fg-faint)', lineHeight: 1.55 }}>
          Your audio is decoded and separated entirely in your browser — it is never uploaded,
          stored, or tracked. Models are downloaded once from a public CDN and cached locally.
          Provided as-is, with no warranty. © {new Date().getFullYear()} splitter.
        </p>
      </div>
    </footer>
  );
}
