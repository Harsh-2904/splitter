import { useEffect, useRef, useState } from 'react';
import { Masthead, Hero, HowItWorks, Footer, type Register } from './components/Brand';
import { Chip, Dot, ToolHeader, Dropzone, ProcessingPanel, ErrorPanel, Notice } from './components/Tool';
import { Results, type StemKey, type StemUI, type StemsUI, type ResultsMeta } from './components/Results';
import type { SplitMode, QualityTier } from './components/ModeToggle';
import { decodeFileTo44100Stereo } from './audio/decode';
import { encodeWavStereo } from './audio/wavEncoder';
import {
  detectBackend,
  separate,
  isModelCached,
  MODEL_URL,
  SPLEETER_VOCALS_URL,
  SPLEETER_ACCOMP_URL,
  type ExecutionBackend,
  type Engine,
  type Stem,
  type Stems,
} from './audio/separator';
import { downsampleToPeaks } from './audio/peaks';
import { isMobile, checkSupport, supportMessage } from './lib/platform';
import { friendlyError } from './lib/errors';

type Phase = 'idle' | 'decoding' | 'loading-model' | 'separating' | 'done' | 'error';

const SAMPLE_RATE = 44100;

function nowStamp(): string {
  return new Date().toISOString().substring(11, 19);
}

function buildInstrumental(s: Stems): { left: Float32Array; right: Float32Array } {
  const n = s.drums.left.length;
  const L = new Float32Array(n);
  const R = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    L[i] = s.drums.left[i] + s.bass.left[i] + s.other.left[i];
    R[i] = s.drums.right[i] + s.bass.right[i] + s.other.right[i];
  }
  return { left: L, right: R };
}

function buildStemsUI(raw: Stems): StemsUI {
  const dur = raw.vocals.left.length / SAMPLE_RATE;
  const inst = buildInstrumental(raw);
  const stem = (
    key: StemKey,
    label: string,
    tag: string,
    left: Float32Array,
    right: Float32Array,
  ): StemUI => ({
    key,
    label,
    tag,
    left,
    right,
    duration: dur,
    peaks: downsampleToPeaks(left, right),
  });
  return {
    vocals: stem('vocals', 'Vocals', 'lead + harmony', raw.vocals.left, raw.vocals.right),
    drums: stem('drums', 'Drums', 'kit + percussion', raw.drums.left, raw.drums.right),
    bass: stem('bass', 'Bass', 'low end', raw.bass.left, raw.bass.right),
    other: stem('other', 'Other', 'synths, guitars, keys', raw.other.left, raw.other.right),
    instrumental: stem(
      'instrumental',
      'Instrumental',
      'drums + bass + other',
      inst.left,
      inst.right,
    ),
  };
}

// 2-stem (Spleeter) result → just vocals + instrumental.
function buildVocal2UI(vocals: Stem, instrumental: Stem): Partial<StemsUI> {
  const dur = vocals.left.length / SAMPLE_RATE;
  const mk = (key: StemKey, label: string, tag: string, s: Stem): StemUI => ({
    key,
    label,
    tag,
    left: s.left,
    right: s.right,
    duration: dur,
    peaks: downsampleToPeaks(s.left, s.right),
  });
  return {
    vocals: mk('vocals', 'Vocals', 'lead + harmony', vocals),
    instrumental: mk('instrumental', 'Instrumental', 'everything but vocals', instrumental),
  };
}

function triggerDownload(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}

export default function App() {
  const [phase, setPhase] = useState<Phase>('idle');
  const [backend, setBackend] = useState<ExecutionBackend | null>(null);
  const [progress, setProgress] = useState(0);
  const [segmentInfo, setSegmentInfo] = useState('');
  const [loaded, setLoaded] = useState(0);
  const [total, setTotal] = useState(0);
  const [elapsed, setElapsed] = useState(0);
  const [filename, setFilename] = useState('');
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [stemsData, setStemsData] = useState<Partial<StemsUI> | null>(null);
  const [meta, setMeta] = useState<ResultsMeta | null>(null);
  const [modelCached, setModelCached] = useState(false);
  const [spleeterCached, setSpleeterCached] = useState(false);
  const [mode, setMode] = useState<SplitMode>('stems');
  const [tier, setTier] = useState<QualityTier>('best');
  const [available, setAvailable] = useState<'both' | 'vocalOnly'>('both');
  const [mobile] = useState(() => isMobile());
  const [support] = useState(() => checkSupport());
  const [register, setRegister] = useState<Register>(() => {
    if (typeof window === 'undefined') return 'dark';
    const saved = window.localStorage.getItem('splitter:register');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  });

  useEffect(() => {
    document.documentElement.setAttribute('data-register', register);
    window.localStorage.setItem('splitter:register', register);
  }, [register]);

  const elapsedTimer = useRef<number | null>(null);
  const elapsedStart = useRef(0);

  // entrance animations: enable only after mount so a backgrounded tab never
  // gets stuck on opacity:0 (mirrors the design).
  useEffect(() => {
    const id = requestAnimationFrame(() => document.documentElement.classList.add('anim'));
    return () => cancelAnimationFrame(id);
  }, []);

  // refresh "model cached?" after a successful run (and on first mount)
  useEffect(() => {
    void isModelCached(MODEL_URL).then(setModelCached);
    void Promise.all([
      isModelCached(SPLEETER_VOCALS_URL),
      isModelCached(SPLEETER_ACCOMP_URL),
    ]).then(([a, b]) => setSpleeterCached(a && b));
  }, [phase]);

  const log = (msg: string) => setLogs((prev) => [...prev, `${nowStamp()}  ${msg}`]);

  function clearElapsed() {
    if (elapsedTimer.current != null) {
      window.clearInterval(elapsedTimer.current);
      elapsedTimer.current = null;
    }
  }

  function startElapsed() {
    clearElapsed();
    elapsedStart.current = performance.now();
    setElapsed(0);
    elapsedTimer.current = window.setInterval(() => {
      setElapsed(performance.now() - elapsedStart.current);
    }, 100);
  }

  function reset() {
    clearElapsed();
    setPhase('idle');
    setBackend(null);
    setProgress(0);
    setSegmentInfo('');
    setLoaded(0);
    setTotal(0);
    setElapsed(0);
    setFilename('');
    setLogs([]);
    setError(null);
    setStemsData(null);
    setMeta(null);
    setAvailable('both');
    // mode + tier are the user's declared intent — keep them across files.
  }

  async function handleFile(file: File) {
    clearElapsed();
    setError(null);
    setStemsData(null);
    setMeta(null);
    setLogs([]);
    setProgress(0);
    setSegmentInfo('');
    setLoaded(0);
    setTotal(0);
    setFilename(file.name.replace(/\.[^.]+$/, ''));
    startElapsed();

    try {
      const detected = await detectBackend();
      setBackend(detected);
      log(`backend: ${detected}`);

      setPhase('decoding');
      log('decoding...');
      const t0 = performance.now();
      const audio = await decodeFileTo44100Stereo(file);
      const tDecode = performance.now() - t0;
      log(`decoded ${audio.durationSec.toFixed(1)}s in ${tDecode.toFixed(0)}ms`);

      const engine: Engine = mode === 'vocal' && tier === 'faster' ? 'spleeter' : 'htdemucs';
      log(`engine: ${engine}`);

      setPhase('loading-model');
      log('loading model...');
      const tSep0 = performance.now();

      const result = await separate(audio.left, audio.right, detected, engine, {
        onLoadProgress: (l, t) => {
          setLoaded(l);
          setTotal(t);
        },
        onSeparateStart: () => {
          log('model ready — separating');
          setPhase('separating');
        },
        onProgress: (p, seg, segs) => {
          setProgress(p);
          setSegmentInfo(`${seg}/${segs}`);
        },
        onLog: (phaseLabel, message) => log(`[${phaseLabel}] ${message}`),
      });
      const tTotal = performance.now() - tSep0;
      log(`separation done in ${tTotal.toFixed(0)}ms`);

      clearElapsed();
      let ui: Partial<StemsUI>;
      let dur: number;
      if (result.kind === 'vocal2') {
        ui = buildVocal2UI(result.vocals, result.instrumental);
        dur = result.vocals.left.length / SAMPLE_RATE;
        setAvailable('vocalOnly');
        setMode('vocal');
      } else {
        const full = buildStemsUI(result.stems);
        ui = full;
        dur = full.vocals.duration;
        setAvailable('both');
      }
      setStemsData(ui);
      setMeta({
        duration: dur,
        decode: tDecode / 1000,
        total: tTotal / 1000,
        backend: detected,
      });
      setPhase('done');
    } catch (e) {
      clearElapsed();
      console.error(e);
      log(`error: ${e instanceof Error ? e.message : String(e)}`);
      setError(friendlyError(e));
      setPhase('error');
    }
  }

  function downloadStem(key: StemKey) {
    const s = stemsData?.[key];
    if (!s) return;
    const blob = encodeWavStereo(s.left, s.right);
    triggerDownload(blob, `${filename}-${key}.wav`);
  }

  function downloadAll() {
    if (!stemsData) return;
    const keys: StemKey[] =
      available === 'vocalOnly'
        ? ['vocals', 'instrumental']
        : mode === 'stems'
          ? ['vocals', 'drums', 'bass', 'other']
          : ['vocals', 'instrumental'];
    keys.forEach((k, i) => {
      // stagger so the browser doesn't drop simultaneous downloads
      window.setTimeout(() => downloadStem(k), i * 120);
    });
  }

  // The engine the current Stems/Best/Faster selection will run — drives the
  // "model" chip so it reflects htdemucs (172 MB) vs Spleeter (~78 MB) honestly.
  const selectedEngine: Engine = mode === 'vocal' && tier === 'faster' ? 'spleeter' : 'htdemucs';
  const selectedCached = selectedEngine === 'spleeter' ? spleeterCached : modelCached;
  const selectedSize = selectedEngine === 'spleeter' ? '~78 MB' : '172 MB';

  function openTool() {
    const el = document.getElementById('tool');
    if (el) window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - 24, behavior: 'smooth' });
  }

  return (
    <>
      <Masthead
        register={register}
        onToggleRegister={() => setRegister((r) => (r === 'dark' ? 'light' : 'dark'))}
      />
      <Hero onOpen={openTool} />
      <HowItWorks />

      <section
        id="tool"
        className="frame"
        style={{ paddingTop: 'var(--s5)', paddingBottom: 'var(--s6)' }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'baseline',
            justifyContent: 'space-between',
            marginBottom: 'var(--s3)',
          }}
        >
          <h2
            style={{
              fontFamily: 'var(--serif)',
              fontWeight: 400,
              fontSize: 36,
              letterSpacing: '-0.02em',
              margin: 0,
              whiteSpace: 'nowrap',
            }}
          >
            The tool
          </h2>
          <span style={{ fontSize: 13, color: 'var(--fg-muted)', whiteSpace: 'nowrap' }}>
            Drop a file to begin
          </span>
        </div>

        {support ? (
          <div style={{ border: '1px solid var(--line)', background: 'var(--bg-raise)' }}>
            <Notice title="This browser can't run splitter">{supportMessage(support)}</Notice>
          </div>
        ) : (
        <>
        {mobile && (
          <div style={{ marginBottom: 'var(--s3)', border: '1px solid var(--line)', background: 'var(--bg-raise)' }}>
            <Notice title="Best on a desktop">
              splitter does all the work on your own device, and a phone usually doesn't have the
              memory to finish a full song. You can still try below, but it may stall. For a reliable
              run, open this on a computer.
            </Notice>
          </div>
        )}
        <div style={{ border: '1px solid var(--line)', background: 'var(--bg-raise)' }}>
          <ToolHeader
            right={
              <>
                <Chip label="backend" value={backend ?? '—'} tone={backend ? 'accent' : ''} />
                <Chip label="model" value={selectedCached ? 'cached' : selectedSize} />
                <span
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 7,
                    fontSize: 12.5,
                    color: 'var(--fg-muted)',
                  }}
                >
                  <Dot on={phase !== 'idle' && phase !== 'error'} />
                  {phase}
                </span>
              </>
            }
          />

          {phase === 'idle' && (
            <Dropzone
              backend={backend}
              modelCached={selectedCached}
              modelSizeLabel={selectedSize}
              mode={mode}
              setMode={setMode}
              tier={tier}
              setTier={setTier}
              onFile={handleFile}
            />
          )}
          {(phase === 'decoding' || phase === 'loading-model' || phase === 'separating') && (
            <ProcessingPanel
              phase={phase}
              backend={backend}
              filename={filename}
              progress={progress}
              segmentInfo={segmentInfo}
              loaded={loaded}
              total={total}
              elapsed={elapsed}
              logs={logs}
            />
          )}
          {phase === 'done' && stemsData && meta && (
            <Results
              filename={filename}
              meta={meta}
              stemsData={stemsData}
              mode={mode}
              setMode={setMode}
              available={available}
              onReset={reset}
              onDownload={downloadStem}
              onDownloadAll={downloadAll}
            />
          )}
          {phase === 'error' && error && <ErrorPanel error={error} onReset={reset} />}
        </div>
        </>
        )}

        <p
          style={{
            marginTop: 'var(--s3)',
            fontSize: 12.5,
            color: 'var(--fg-faint)',
            maxWidth: 620,
            lineHeight: 1.5,
          }}
        >
          Processing happens entirely on this device. The model is fetched once from a public CDN,
          cached, and reused.
        </p>
      </section>

      <Footer />
    </>
  );
}
