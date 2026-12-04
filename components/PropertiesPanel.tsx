'use client';

import React, { useState, useRef, useEffect } from 'react';
import { 
  Type, 
  Volume2, 
  VolumeX,
  Move, 
  RotateCw, 
  Layers, 
  Palette, 
  Timer, 
  ArrowLeftRight, 
  Play, 
  Settings, 
  Cpu, 
  Sparkles, 
  Zap, 
  AlignLeft, 
  AlignCenter, 
  AlignRight, 
  Maximize2, 
  Trash2,
  Shuffle,
  Plus,
  Upload,
  X
} from 'lucide-react';
import { useVideoStore, PerformanceMode } from '@/store/useVideoStore';
import { TransitionType, AspectRatioPreset, RANDOMIZABLE_TRANSITIONS, TextStylePreset } from '@/types/video';

const DEFAULT_TEXT_STYLE_PRESETS: TextStylePreset[] = [
  {
    id: 'classic',
    label: 'Clássico',
    sample: 'Título Limpo',
    style: {
      fontFamily: 'Plus Jakarta Sans',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textTransform: 'none',
      color: '#ffffff',
      strokeWidth: 0,
      textShadow: true,
      textShadowColor: 'rgba(0,0,0,0.85)',
      backgroundColor: undefined,
      letterSpacing: 0,
    },
  },
  {
    id: 'impact',
    label: 'Impacto',
    sample: 'MANCHETE',
    style: {
      fontFamily: 'Anton',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textTransform: 'uppercase',
      color: '#facc15',
      strokeColor: '#000000',
      strokeWidth: 6,
      textShadow: true,
      textShadowColor: '#000000',
      backgroundColor: undefined,
      letterSpacing: 1,
    },
  },
  {
    id: 'cinema',
    label: 'Cinema',
    sample: 'Elegante',
    style: {
      fontFamily: 'Playfair Display',
      fontWeight: 'bold',
      fontStyle: 'italic',
      textTransform: 'none',
      color: '#f8fafc',
      strokeWidth: 0,
      textShadow: true,
      textShadowColor: 'rgba(0,0,0,0.9)',
      backgroundColor: undefined,
      letterSpacing: 3,
    },
  },
  {
    id: 'handwritten',
    label: 'Manuscrito',
    sample: 'Assinatura',
    style: {
      fontFamily: 'Pacifico',
      fontWeight: 'normal',
      fontStyle: 'normal',
      textTransform: 'none',
      color: '#fbcfe8',
      strokeColor: '#831843',
      strokeWidth: 2,
      textShadow: true,
      textShadowColor: 'rgba(0,0,0,0.75)',
      backgroundColor: undefined,
      letterSpacing: 0,
    },
  },
  {
    id: 'neon',
    label: 'Neon Tech',
    sample: 'FUTURO',
    style: {
      fontFamily: 'Orbitron',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textTransform: 'uppercase',
      color: '#22d3ee',
      strokeColor: '#0284c7',
      strokeWidth: 3,
      textShadow: true,
      textShadowColor: '#06b6d4',
      backgroundColor: undefined,
      letterSpacing: 2,
    },
  },
  {
    id: 'badge',
    label: 'Tarja Escura',
    sample: 'LEGENDA',
    style: {
      fontFamily: 'Montserrat',
      fontWeight: 'bold',
      fontStyle: 'normal',
      textTransform: 'none',
      color: '#ffffff',
      strokeWidth: 0,
      textShadow: false,
      backgroundColor: '#09090b',
      letterSpacing: 0.5,
    },
  },
];

const DEFAULT_FONT_OPTIONS = [
  { id: 'builtin-jakarta', family: 'Plus Jakarta Sans', tag: 'Moderna', isCustom: false },
  { id: 'builtin-montserrat', family: 'Montserrat', tag: 'Geométrica', isCustom: false },
  { id: 'builtin-bebas', family: 'Bebas Neue', tag: 'Condensada', isCustom: false },
  { id: 'builtin-anton', family: 'Anton', tag: 'Impacto', isCustom: false },
  { id: 'builtin-oswald', family: 'Oswald', tag: 'Manchete', isCustom: false },
  { id: 'builtin-playfair', family: 'Playfair Display', tag: 'Clássica', isCustom: false },
  { id: 'builtin-pacifico', family: 'Pacifico', tag: 'Manuscrita', isCustom: false },
  { id: 'builtin-dancing', family: 'Dancing Script', tag: 'Caligrafia', isCustom: false },
  { id: 'builtin-bangers', family: 'Bangers', tag: 'Divertida', isCustom: false },
  { id: 'builtin-orbitron', family: 'Orbitron', tag: 'Futurista', isCustom: false },
  { id: 'builtin-jetbrains', family: 'JetBrains Mono', tag: 'Máquina', isCustom: false },
  { id: 'builtin-georgia', family: 'Georgia', tag: 'Editorial', isCustom: false },
];

function TransitionPreviewMini({ type }: { type: TransitionType | 'random' }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (!canvasRef.current || type === 'none') return;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animFrame: number;
    const startTime = performance.now();
    const duration = 2200;

    const render = (now: number) => {
      const elapsedTotal = now - startTime;
      const cycleIndex = Math.floor(elapsedTotal / duration);
      const activeType: TransitionType =
        type === 'random'
          ? RANDOMIZABLE_TRANSITIONS[cycleIndex % RANDOMIZABLE_TRANSITIONS.length]
          : type;

      const elapsed = elapsedTotal % duration;
      const progress = Math.min(1, Math.max(0, elapsed / 1700));

      const w = canvas.width;
      const h = canvas.height;

      // Draw Scene A (Indigo)
      ctx.save();
      const gradA = ctx.createLinearGradient(0, 0, w, h);
      gradA.addColorStop(0, '#1e1b4b');
      gradA.addColorStop(1, '#312e81');
      ctx.fillStyle = gradA;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#c7d2fe';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CLIPE 1', w / 2, h / 2);
      ctx.restore();

      // Clip and draw Scene B (Emerald)
      ctx.save();
      if (activeType === 'crossfade') {
        ctx.globalAlpha = progress;
      } else if (activeType === 'fade-to-black') {
        ctx.globalAlpha = progress < 0.5 ? 0 : (progress - 0.5) * 2;
      } else if (activeType === 'fade-to-white') {
        ctx.globalAlpha = progress < 0.5 ? 0 : (progress - 0.5) * 2;
      } else if (activeType === 'wipe-left') {
        ctx.beginPath();
        ctx.rect(0, 0, w * progress, h);
        ctx.clip();
      } else if (activeType === 'wipe-right') {
        ctx.beginPath();
        ctx.rect(w * (1 - progress), 0, w * progress, h);
        ctx.clip();
      } else if (activeType === 'wipe-up') {
        ctx.beginPath();
        ctx.rect(0, 0, w, h * progress);
        ctx.clip();
      } else if (activeType === 'wipe-down') {
        ctx.beginPath();
        ctx.rect(0, h * (1 - progress), w, h * progress);
        ctx.clip();
      } else if (activeType === 'zoom') {
        ctx.beginPath();
        const rw = w * progress;
        const rh = h * progress;
        ctx.rect((w - rw) / 2, (h - rh) / 2, rw, rh);
        ctx.clip();
      } else if (activeType === 'funnel') {
        ctx.beginPath();
        const maxR = Math.hypot(w, h) / 1.7;
        ctx.arc(w / 2, h / 2, maxR * progress, 0, Math.PI * 2);
        ctx.clip();
      } else if (activeType === 'star') {
        ctx.beginPath();
        const cx = w / 2;
        const cy = h / 2;
        const spikes = 5;
        const outerRadius = (Math.hypot(w, h) / 1.7) * progress;
        const innerRadius = outerRadius / 2.5;
        let rot = (Math.PI / 2) * 3;
        const step = Math.PI / spikes;
        ctx.moveTo(cx, cy - outerRadius);
        for (let i = 0; i < spikes; i++) {
          let x = cx + Math.cos(rot) * outerRadius;
          let y = cy + Math.sin(rot) * outerRadius;
          ctx.lineTo(x, y);
          rot += step;
          x = cx + Math.cos(rot) * innerRadius;
          y = cy + Math.sin(rot) * innerRadius;
          ctx.lineTo(x, y);
          rot += step;
        }
        ctx.lineTo(cx, cy - outerRadius);
        ctx.closePath();
        ctx.clip();
      } else if (activeType === 'puzzle') {
        ctx.beginPath();
        const cols = 5;
        const rows = 3;
        const blockW = w / cols;
        const blockH = h / rows;
        const total = cols * rows;
        const count = Math.ceil(progress * total);
        for (let i = 0; i < count; i++) {
          const r = Math.floor(i / cols);
          const c = i % cols;
          ctx.rect(c * blockW, r * blockH, blockW, blockH);
        }
        ctx.clip();
      }

      const gradB = ctx.createLinearGradient(0, 0, w, h);
      gradB.addColorStop(0, '#065f46');
      gradB.addColorStop(1, '#047857');
      ctx.fillStyle = gradB;
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#a7f3d0';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('CLIPE 2', w / 2, h / 2);

      ctx.restore();

      animFrame = requestAnimationFrame(render);
    };

    animFrame = requestAnimationFrame(render);
    return () => cancelAnimationFrame(animFrame);
  }, [type]);

  if (type === 'none') return null;

  return (
    <div className="mt-2.5 p-2 bg-zinc-950/80 rounded-lg border border-zinc-800 flex flex-col items-center gap-1.5">
      <div className="text-[11px] font-mono text-zinc-300 font-bold uppercase tracking-wider flex items-center justify-between w-full">
        <span>{type === 'random' ? 'Prévia Aleatória' : 'Prévia da Transição'}</span>
        <span className="text-blue-400 font-bold text-[10px] bg-blue-950/80 px-1.5 py-0.5 rounded border border-blue-800/60">Ao Vivo</span>
      </div>
      <div className="relative w-full aspect-video rounded overflow-hidden border border-zinc-700/80 bg-black shadow-inner">
        <canvas ref={canvasRef} width={280} height={158} className="w-full h-full block" />
      </div>
    </div>
  );
}

export function PropertiesPanel() {
  const { 
    project, 
    selectedClipId, 
    setSelectedClip,
    updateClip, 
    removeClip,
    setCurrentTime, 
    applyTransitionToAll,
    applyRandomTransitions,
    setIsPlaying,
    performanceMode,
    setPerformanceMode,
    setAspectRatio,
    defaultImageDuration,
    setDefaultImageDuration,
    setClipDurationRipple,
    applyImageDurationToAll,
    customTextStyles,
    customFonts,
    loadCustomTextLibrary,
    addCustomTextStyle,
    removeCustomTextStyle,
    addCustomFont,
    removeCustomFont
  } = useVideoStore();

  const selectedClip = project.clips.find(c => c.id === selectedClipId);
  const [globalTransOut, setGlobalTransOut] = useState<TransitionType | 'random'>('crossfade');
  const [tabState, setTabState] = useState<{
    clipId: string | null;
    tab: 'transform' | 'transitions' | 'media' | 'color' | 'text';
  }>({ clipId: null, tab: 'transform' });
  const textInputRef = useRef<HTMLTextAreaElement>(null);
  const fontFileInputRef = useRef<HTMLInputElement>(null);
  const panelScrollRef = useRef<HTMLDivElement>(null);
  const bulkTransitionsRef = useRef<HTMLDivElement>(null);
  const [isAddingCustomStyle, setIsAddingCustomStyle] = useState(false);
  const [newStyleName, setNewStyleName] = useState('');
  const [isAddingCustomFont, setIsAddingCustomFont] = useState(false);
  const [newFontName, setNewFontName] = useState('');
  const [fontAddError, setFontAddError] = useState<string | null>(null);
  const imageClipsCount = project.clips.filter(c => c.type === 'image').length;

  useEffect(() => {
    loadCustomTextLibrary();
  }, [loadCustomTextLibrary]);

  const setActiveTab = (tab: 'transform' | 'transitions' | 'media' | 'color' | 'text') => {
    setTabState({ clipId: useVideoStore.getState().selectedClipId, tab });
  };

  useEffect(() => {
    const handleOpenAudioTab = () => {
      setTabState({ clipId: useVideoStore.getState().selectedClipId, tab: 'media' });
      panelScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const handleOpenTransitionsTab = () => {
      setTabState({ clipId: useVideoStore.getState().selectedClipId, tab: 'transitions' });
      panelScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
    };
    const handleOpenProjectTransitions = () => {
      bulkTransitionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    const handleOpenTextTab = () => {
      setTabState({ clipId: useVideoStore.getState().selectedClipId, tab: 'text' });
      panelScrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
      setTimeout(() => {
        textInputRef.current?.focus();
        textInputRef.current?.select();
      }, 40);
    };
    window.addEventListener('vtps-open-audio-tab', handleOpenAudioTab);
    window.addEventListener('vtps-open-transitions-tab', handleOpenTransitionsTab);
    window.addEventListener('vtps-open-project-transitions', handleOpenProjectTransitions);
    window.addEventListener('vtps-open-text-tab', handleOpenTextTab);
    return () => {
      window.removeEventListener('vtps-open-audio-tab', handleOpenAudioTab);
      window.removeEventListener('vtps-open-transitions-tab', handleOpenTransitionsTab);
      window.removeEventListener('vtps-open-project-transitions', handleOpenProjectTransitions);
      window.removeEventListener('vtps-open-text-tab', handleOpenTextTab);
    };
  }, []);

  const triggerPreview = (time: number) => {
    setCurrentTime(time);
    setIsPlaying(true);
    setTimeout(() => {
      setIsPlaying(false);
    }, 1500);
  };

  if (!selectedClip) {
    const firstVisualClip = project.clips.find(
      (c) => c.type === 'video' || c.type === 'image' || c.type === 'text'
    );
    const firstAudioClip =
      project.clips.find((c) => c.type === 'audio') ||
      project.clips.find((c) => c.type === 'video');

    return (
      <div ref={panelScrollRef} className="flex flex-col h-full bg-zinc-900 select-none overflow-y-auto timeline-scrollbar">
        <div className="p-3.5 border-b border-zinc-800 flex items-center justify-between bg-zinc-950/90 backdrop-blur-sm sticky top-0 z-20">
          <div className="flex items-center gap-2">
            <Settings size={18} className="text-blue-500" />
            <h2 className="text-sm font-bold text-white tracking-wide uppercase">Configurações do Projeto</h2>
          </div>
        </div>
        
        <div className="p-4 space-y-6">
          {project.clips.length > 0 && (
            <PropertySection title="Acesso Rápido na Linha" icon={<Zap size={14} className="text-amber-400" />}>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (firstVisualClip) {
                      setSelectedClip(firstVisualClip.id);
                      setCurrentTime(firstVisualClip.startTime);
                      window.dispatchEvent(new CustomEvent('vtps-open-transitions-tab'));
                    } else {
                      bulkTransitionsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                    }
                  }}
                  className="p-2.5 rounded-lg bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/40 text-left transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-blue-200">
                    <ArrowLeftRight size={13} className="text-blue-400" />
                    <span>Transições</span>
                  </div>
                  <p className="text-[10px] text-zinc-300 mt-0.5">Entrada e Saída</p>
                </button>

                <button
                  type="button"
                  disabled={!firstAudioClip}
                  onClick={() => {
                    if (firstAudioClip) {
                      setSelectedClip(firstAudioClip.id);
                      setCurrentTime(firstAudioClip.startTime);
                      window.dispatchEvent(new CustomEvent('vtps-open-audio-tab'));
                    }
                  }}
                  className="p-2.5 rounded-lg bg-emerald-600/20 hover:bg-emerald-600/35 disabled:bg-zinc-900 disabled:border-zinc-800 disabled:opacity-45 border border-emerald-500/40 text-left transition-colors cursor-pointer disabled:cursor-not-allowed"
                >
                  <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-200">
                    <Volume2 size={13} className="text-emerald-400" />
                    <span>Áudio e Fade</span>
                  </div>
                  <p className="text-[10px] text-zinc-300 mt-0.5">Volume, Mudo, Fade</p>
                </button>
              </div>
            </PropertySection>
          )}

          {/* Project Details */}
          <PropertySection title="Especificações" icon={<Layers size={15} />}>
            <div className="space-y-3 bg-zinc-950/60 p-3.5 rounded-lg border border-zinc-800/80 text-sm">
              <div className="flex justify-between items-center">
                <span className="text-zinc-400 font-medium">Resolução</span>
                <span className="text-white font-mono font-bold">{project.width}x{project.height}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400 font-medium">Taxa de Quadros</span>
                <span className="text-white font-mono font-bold">{project.fps} FPS</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400 font-medium">Duração Total</span>
                <span className="text-white font-mono font-bold">
                  {project.clips.length > 0
                    ? `${Number(Math.max(...project.clips.map(c => c.startTime + c.duration)).toFixed(1))}s`
                    : '0s'}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-zinc-400 font-medium">Total de Clipes</span>
                <span className="text-white font-mono font-bold">{project.clips.length}</span>
              </div>
            </div>
          </PropertySection>

          {/* Aspect Ratio Presets */}
          <PropertySection title="Formato / Proporção" icon={<Maximize2 size={15} />}>
            <div className="grid grid-cols-2 gap-2.5">
              {[
                { id: '16:9', label: '16:9 YouTube', desc: '1920x1080' },
                { id: '9:16', label: '9:16 Shorts/Reels', desc: '1080x1920' },
                { id: '1:1', label: '1:1 Quadrado', desc: '1080x1080' },
                { id: '21:9', label: '21:9 Cinema', desc: '2560x1080' }
              ].map((res) => (
                <button
                  key={res.id}
                  onClick={() => setAspectRatio(res.id as AspectRatioPreset)}
                  className={`p-2.5 rounded-lg text-left border transition-all ${
                    (project.aspectRatioPreset || '16:9') === res.id
                      ? 'border-blue-500 bg-blue-600/15 text-white'
                      : 'border-zinc-800 bg-zinc-950/40 text-zinc-300 hover:border-zinc-700 hover:text-white'
                  }`}
                >
                  <p className="text-xs font-bold">{res.label}</p>
                  <p className="text-xs text-zinc-400 font-mono mt-0.5">{res.desc}</p>
                </button>
              ))}
            </div>
          </PropertySection>

          {/* Smart System Resource Mode */}
          <PropertySection title="Uso de Recursos do Sistema" icon={<Cpu size={15} />}>
            <div className="space-y-2.5 bg-zinc-950/60 p-3.5 rounded-lg border border-zinc-800/80">
              <div className="flex items-center justify-between text-xs mb-1">
                <span className="text-zinc-300 font-semibold">Modo de Desempenho</span>
                <span className="text-emerald-400 font-mono text-xs font-bold flex items-center gap-1">
                  <Zap size={13} />
                  {performanceMode === 'quality' ? 'Máximo' : performanceMode === 'balanced' ? 'Equilibrado' : 'Economia'}
                </span>
              </div>

              <div className="grid grid-cols-3 gap-1.5 pt-1">
                {(['quality', 'balanced', 'economy'] as PerformanceMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setPerformanceMode(mode)}
                    className={`py-2 px-2.5 rounded-md text-xs font-bold transition-colors capitalize ${
                      performanceMode === mode
                        ? 'bg-blue-600 text-white shadow'
                        : 'bg-zinc-900 hover:bg-zinc-800 text-zinc-300'
                    }`}
                  >
                    {mode === 'quality' ? 'Qualidade' : mode === 'balanced' ? 'Balanceado' : 'Econômico'}
                  </button>
                ))}
              </div>
              <p className="text-xs text-zinc-400 pt-1 leading-relaxed">
                {performanceMode === 'quality' 
                  ? 'Renderização em tempo real sem throttle para edição de alta precisão.' 
                  : performanceMode === 'balanced'
                    ? 'Otimiza o uso de RAM e aceleração por hardware GPU sem perder nitidez.'
                    : 'Economiza bateria e reduz ciclos de CPU durante scrub na timeline.'}
              </p>
            </div>
          </PropertySection>

          {/* Image Duration Controls (Global & Default) */}
          <PropertySection title="Tempo das Imagens (Duração)" icon={<Timer size={15} />}>
            <div className="space-y-3 bg-zinc-950/60 p-3.5 rounded-lg border border-zinc-800/80">
              <SliderField
                label="Duração Padrão (segundos)"
                value={defaultImageDuration}
                min={0.5}
                max={30}
                step={0.5}
                formatValue={(v) => `${Number(v.toFixed(1))}s`}
                onChange={(val) => setDefaultImageDuration(val)}
              />

              <div className="grid grid-cols-5 gap-1">
                {[2, 3, 5, 8, 10].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDefaultImageDuration(sec)}
                    className={`py-1 rounded text-[11px] font-semibold transition-colors border cursor-pointer ${
                      Math.abs(defaultImageDuration - sec) < 0.05
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>

              <InputField
                label="Tempo exato (segundos)"
                value={Number(defaultImageDuration.toFixed(1))}
                step={0.5}
                onChange={(val) => {
                  const parsed = parseFloat(val);
                  if (!Number.isNaN(parsed)) {
                    setDefaultImageDuration(parsed);
                  }
                }}
              />

              <button
                type="button"
                onClick={() => applyImageDurationToAll(defaultImageDuration, true)}
                disabled={imageClipsCount === 0}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-bold py-2 px-3 rounded-md transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer disabled:cursor-not-allowed"
              >
                <Timer size={13} />
                <span>
                  {imageClipsCount > 0
                    ? `Aplicar ${Number(defaultImageDuration.toFixed(1))}s em Todas as Imagens (${imageClipsCount})`
                    : 'Aplicar a Todas as Imagens (0 na linha)'}
                </span>
              </button>
              <p className="text-[11px] text-zinc-400 leading-relaxed">
                Define o tempo de exibição das novas fotos e ajusta todas as imagens já inseridas sem deixar intervalos vazios.
              </p>
            </div>
          </PropertySection>

          {/* Bulk Transitions */}
          <div ref={bulkTransitionsRef}>
          <PropertySection title="Transições em Massa (Todos os Clipes)" icon={<ArrowLeftRight size={13} />}>
            <div className="space-y-3 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
              <div className="space-y-1">
                <label className="text-xs text-zinc-300 font-semibold">Tipo de Transição</label>
                <select 
                  className="w-full bg-zinc-900 border border-zinc-700/80 rounded-md p-2 text-sm text-zinc-200 focus:outline-none focus:border-blue-500 font-medium"
                  value={globalTransOut}
                  onChange={(e) => setGlobalTransOut(e.target.value as TransitionType | 'random')}
                >
                  <option value="none">Nenhuma</option>
                  <option value="random">Aleatória (Variada por Clipe)</option>
                  <option value="crossfade">Crossfade (Dissolução Suave)</option>
                  <option value="fade-to-black">Fade para Preto (Esmaecer)</option>
                  <option value="fade-to-white">Fade para Branco (Clarão)</option>
                  <option value="wipe-left">Wipe Esquerda</option>
                  <option value="wipe-right">Wipe Direita</option>
                  <option value="wipe-up">Wipe Cima</option>
                  <option value="wipe-down">Wipe Baixo</option>
                  <option value="zoom">Zoom Dinâmico</option>
                  <option value="funnel">Funil Circular</option>
                  <option value="puzzle">Quebra-Cabeça (Blocos)</option>
                  <option value="star">Estrela Mágica</option>
                </select>

                <TransitionPreviewMini type={globalTransOut} />
              </div>

              <button 
                onClick={() => {
                  if (globalTransOut === 'random') {
                    applyRandomTransitions({ target: 'both', duration: 0.8 });
                  } else {
                    const outEffect = globalTransOut === 'none' ? undefined : { type: globalTransOut, duration: 0.8 };
                    applyTransitionToAll({ out: outEffect });
                  }
                }}
                disabled={project.clips.length === 0}
                className="w-full bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-600 text-white text-xs font-bold py-2 rounded-md transition-colors flex items-center justify-center gap-2 shadow-sm cursor-pointer"
              >
                <ArrowLeftRight size={13} />
                <span>Aplicar a Todos os Clipes</span>
              </button>

              <button 
                onClick={() => applyRandomTransitions({ target: 'both', duration: 0.8 })}
                disabled={project.clips.length === 0}
                className="w-full bg-indigo-600/25 hover:bg-indigo-600/40 disabled:bg-zinc-800 disabled:text-zinc-600 text-indigo-200 hover:text-white text-xs font-bold py-2 rounded-md transition-colors flex items-center justify-center gap-2 border border-indigo-500/40 cursor-pointer"
              >
                <Shuffle size={13} />
                <span>Inserir Transições Aleatórias</span>
              </button>
            </div>
          </PropertySection>
          </div>
        </div>

        <div className="mt-auto p-6 flex flex-col items-center justify-center text-zinc-600 border-t border-zinc-800/60 text-center">
          <Layers size={36} strokeWidth={1} className="mb-2 text-zinc-600" />
          <p className="text-xs text-zinc-400 font-medium">Nenhum clipe selecionado</p>
          <p className="text-[11px] text-zinc-600 max-w-xs mt-1">
            Clique em qualquer clipe na linha do tempo para ajustar posição, filtros, áudio e transições.
          </p>
        </div>
      </div>
    );
  }

  const handleUpdate = (updates: any) => {
    if (selectedClipId) updateClip(selectedClipId, updates);
  };

  const applyColorPreset = (preset: 'natural' | 'cinematic' | 'vintage' | 'noir' | 'cyberpunk') => {
    switch (preset) {
      case 'natural':
        handleUpdate({ brightness: 1, contrast: 1, saturation: 1 });
        break;
      case 'cinematic':
        handleUpdate({ brightness: 1.05, contrast: 1.25, saturation: 1.35 });
        break;
      case 'vintage':
        handleUpdate({ brightness: 0.95, contrast: 1.15, saturation: 0.75 });
        break;
      case 'noir':
        handleUpdate({ brightness: 1.0, contrast: 1.35, saturation: 0.0 });
        break;
      case 'cyberpunk':
        handleUpdate({ brightness: 1.1, contrast: 1.3, saturation: 1.6 });
        break;
    }
  };

  const activeTab =
    selectedClip.type === 'text' && tabState.clipId !== selectedClip.id
      ? 'text'
      : selectedClip.type === 'audio' && tabState.clipId !== selectedClip.id
        ? 'media'
        : tabState.tab;

  const resolvedTab = (() => {
    if (activeTab === 'media' && selectedClip.type !== 'video' && selectedClip.type !== 'audio') return 'transform';
    if (activeTab === 'color' && selectedClip.type !== 'video' && selectedClip.type !== 'image') return 'transform';
    if (activeTab === 'text' && selectedClip.type !== 'text') return 'transform';
    if (activeTab === 'transitions' && selectedClip.type === 'audio') return 'media';
    return activeTab;
  })();

  const hasAudioTrack = selectedClip.type === 'video' || selectedClip.type === 'audio';
  const isClipMuted = Boolean(selectedClip.muted) || selectedClip.volume === 0;
  const volumePresets = [
    { label: 'Mudo', value: 0, muted: true },
    { label: '50%', value: 0.5, muted: false },
    { label: '100%', value: 1, muted: false },
    { label: '150%', value: 1.5, muted: false },
    { label: '200%', value: 2, muted: false },
  ];

  return (
    <div ref={panelScrollRef} className="flex flex-col h-full bg-zinc-900 select-none overflow-y-auto timeline-scrollbar">
      {/* Header with Clip Info & Quick Actions */}
      <div className="p-3 border-b border-zinc-800 bg-zinc-950/90 backdrop-blur-sm sticky top-0 z-20 flex items-center justify-between">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />
          <div className="min-w-0">
            <h2 className="text-xs font-semibold text-white truncate capitalize">
              {selectedClip.type === 'text' ? 'Texto: ' + (selectedClip.text || 'Sem título') : `Clipe: ${selectedClip.type}`}
            </h2>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button 
            onClick={() => setCurrentTime(selectedClip.startTime)}
            className="flex items-center gap-1 px-2 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white rounded text-[10px] font-semibold transition-colors border border-zinc-700"
            title="Ir para o início do clipe"
          >
            <Timer size={11} />
            <span>Início</span>
          </button>

          <button 
            onClick={() => removeClip(selectedClip.id)}
            className="p-1 hover:bg-rose-500/20 text-zinc-400 hover:text-rose-400 rounded transition-colors"
            title="Excluir clipe (Del)"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {/* Tabs (Always Visible, Wrapped Cleanly Without Horizontal Clipping) */}
      <div className="flex flex-wrap items-center gap-1 border-b border-zinc-800 bg-zinc-950/60 p-1.5 text-[11px] font-semibold text-zinc-400">
        {selectedClip.type !== 'audio' && (
          <button
            type="button"
            onClick={() => setActiveTab('transform')}
            className={`flex items-center gap-1 py-1.5 px-2.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              resolvedTab === 'transform'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <Move size={12} />
            <span>Geral</span>
          </button>
        )}
        {selectedClip.type !== 'audio' && (
          <button
            type="button"
            onClick={() => setActiveTab('transitions')}
            className={`flex items-center gap-1 py-1.5 px-2.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              resolvedTab === 'transitions'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <ArrowLeftRight size={12} />
            <span>Transições</span>
          </button>
        )}
        {hasAudioTrack && (
          <button
            type="button"
            onClick={() => setActiveTab('media')}
            className={`flex items-center gap-1 py-1.5 px-2.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              resolvedTab === 'media'
                ? 'bg-emerald-600 text-white shadow-sm'
                : 'bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <Volume2 size={12} />
            <span>Áudio</span>
          </button>
        )}
        {(selectedClip.type === 'video' || selectedClip.type === 'image') && (
          <button
            type="button"
            onClick={() => setActiveTab('color')}
            className={`flex items-center gap-1 py-1.5 px-2.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              resolvedTab === 'color'
                ? 'bg-blue-600 text-white shadow-sm'
                : 'bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <Palette size={12} />
            <span>Filtros</span>
          </button>
        )}
        {selectedClip.type === 'text' && (
          <button
            type="button"
            onClick={() => setActiveTab('text')}
            className={`flex items-center gap-1 py-1.5 px-2.5 rounded-md transition-colors whitespace-nowrap cursor-pointer ${
              resolvedTab === 'text'
                ? 'bg-amber-500 text-zinc-950 font-bold shadow-sm'
                : 'bg-zinc-900/80 text-zinc-300 hover:bg-zinc-800 hover:text-white'
            }`}
          >
            <Type size={12} />
            <span>Texto</span>
          </button>
        )}
      </div>

      {/* Tab Content */}
      <div className="p-4 space-y-6">
        {/* Transform Tab */}
        {resolvedTab === 'transform' && (
          <div className="space-y-5">
            {selectedClip.type === 'text' && (
              <PropertySection title="Escrever / Editar Texto" icon={<Type size={13} className="text-amber-400" />}>
                <div className="space-y-2.5 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
                  <textarea
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-md p-2.5 text-sm text-white focus:border-amber-400 outline-none min-h-[76px] resize-y"
                    value={selectedClip.text || ''}
                    onChange={(e) => handleUpdate({ text: e.target.value })}
                    placeholder="Digite o texto que aparecerá no vídeo..."
                  />
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() => setActiveTab('text')}
                      className="text-xs text-amber-400 hover:text-amber-300 font-semibold cursor-pointer"
                    >
                      Fonte, cor e alinhamento →
                    </button>
                  </div>
                </div>
              </PropertySection>
            )}

            {selectedClip.type === 'image' && (
              <PropertySection title="Tempo da Imagem na Linha" icon={<Timer size={13} className="text-blue-400" />}>
                <div className="space-y-3 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
                  <SliderField
                    label="Duração desta Imagem"
                    value={selectedClip.duration}
                    min={0.5}
                    max={60}
                    step={0.5}
                    formatValue={(v) => `${Number(v.toFixed(1))}s`}
                    onChange={(val) => setClipDurationRipple(selectedClip.id, val)}
                  />

                  <div className="grid grid-cols-6 gap-1">
                    {[2, 3, 5, 8, 10, 15].map((sec) => (
                      <button
                        key={sec}
                        type="button"
                        onClick={() => setClipDurationRipple(selectedClip.id, sec)}
                        className={`py-1 rounded text-[11px] font-semibold transition-colors border cursor-pointer ${
                          Math.abs(selectedClip.duration - sec) < 0.05
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                        }`}
                      >
                        {sec}s
                      </button>
                    ))}
                  </div>

                  <InputField
                    label="Tempo exato (segundos)"
                    value={Number(selectedClip.duration.toFixed(1))}
                    step={0.5}
                    onChange={(val) => {
                      const parsed = parseFloat(val);
                      if (!Number.isNaN(parsed) && parsed >= 0.2) {
                        setClipDurationRipple(selectedClip.id, parsed);
                      }
                    }}
                  />

                  <button
                    type="button"
                    onClick={() => applyImageDurationToAll(selectedClip.duration, true)}
                    className="w-full py-1.5 px-2.5 bg-zinc-800 hover:bg-zinc-700 rounded text-xs font-semibold text-zinc-200 hover:text-white transition-colors border border-zinc-700 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Timer size={12} className="text-blue-400" />
                    <span>Aplicar {Number(selectedClip.duration.toFixed(1))}s em Todas as Imagens</span>
                  </button>
                </div>
              </PropertySection>
            )}

            {hasAudioTrack && (
              <PropertySection
                title={selectedClip.type === 'video' ? 'Volume do Áudio do Vídeo' : 'Volume do Áudio'}
                icon={isClipMuted ? <VolumeX size={13} className="text-rose-400" /> : <Volume2 size={13} className="text-blue-400" />}
              >
                <div className="space-y-3 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        if (selectedClip.muted && selectedClip.volume === 0) {
                          handleUpdate({ muted: false, volume: 1 });
                        } else {
                          handleUpdate({ muted: !selectedClip.muted });
                        }
                      }}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                        isClipMuted
                          ? 'bg-rose-500/20 border-rose-500/40 text-rose-200 hover:bg-rose-500/30'
                          : 'bg-zinc-800 border-zinc-700 text-zinc-200 hover:bg-zinc-700'
                      }`}
                    >
                      {isClipMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                      <span>{isClipMuted ? 'Áudio Silenciado' : 'Silenciar Vídeo'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setActiveTab('media')}
                      className="text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                    >
                      Mais opções →
                    </button>
                  </div>

                  <SliderField
                    label="Volume"
                    value={selectedClip.muted ? 0 : selectedClip.volume}
                    min={0}
                    max={2}
                    step={0.05}
                    formatValue={(v) => (selectedClip.muted || v === 0 ? 'Mudo (0%)' : `${Math.round(v * 100)}%`)}
                    onChange={(val) => handleUpdate({ volume: val, muted: val === 0 })}
                  />

                  <div className="grid grid-cols-5 gap-1 pt-0.5">
                    {volumePresets.map((preset) => {
                      const active = preset.muted
                        ? isClipMuted
                        : !selectedClip.muted && Math.abs(selectedClip.volume - preset.value) < 0.01;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleUpdate({ volume: preset.value, muted: preset.muted })}
                          className={`py-1 rounded text-[11px] font-semibold transition-colors border cursor-pointer ${
                            active
                              ? 'bg-blue-600 border-blue-500 text-white'
                              : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </PropertySection>
            )}

            {selectedClip.type !== 'audio' && (
              <PropertySection title="Transições (Entrada e Saída)" icon={<ArrowLeftRight size={13} className="text-blue-400" />}>
                <div className="space-y-2.5 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
                  <div className="grid grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <label className="text-[11px] text-zinc-300 font-semibold block">Entrada (Início)</label>
                      <select
                        className="w-full bg-zinc-900 border border-zinc-700/80 rounded-md p-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                        value={selectedClip.transitionIn?.type || 'none'}
                        onChange={(e) => {
                          const val = e.target.value;
                          const duration = selectedClip.transitionIn?.duration || 0.8;
                          if (val === 'random') {
                            const pool = RANDOMIZABLE_TRANSITIONS.filter(t => t !== selectedClip.transitionIn?.type);
                            const chosen = pool[Math.floor(Math.random() * pool.length)];
                            handleUpdate({ transitionIn: { type: chosen, duration } });
                            return;
                          }
                          const type = val as TransitionType;
                          handleUpdate({
                            transitionIn: type === 'none' ? undefined : { type, duration }
                          });
                        }}
                      >
                        <option value="none">Nenhuma</option>
                        <option value="random">Aleatória</option>
                        <option value="crossfade">Crossfade</option>
                        <option value="fade-to-black">Fade Preto</option>
                        <option value="fade-to-white">Fade Branco</option>
                        <option value="wipe-left">Wipe Esquerda</option>
                        <option value="wipe-right">Wipe Direita</option>
                        <option value="wipe-up">Wipe Cima</option>
                        <option value="wipe-down">Wipe Baixo</option>
                        <option value="zoom">Zoom</option>
                        <option value="funnel">Funil</option>
                        <option value="puzzle">Blocos</option>
                        <option value="star">Estrela</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="text-[11px] text-zinc-300 font-semibold block">Saída (Fim)</label>
                      <select
                        className="w-full bg-zinc-900 border border-zinc-700/80 rounded-md p-1.5 text-xs text-zinc-100 outline-none focus:border-blue-500"
                        value={selectedClip.transitionOut?.type || 'none'}
                        onChange={(e) => {
                          const val = e.target.value;
                          const duration = selectedClip.transitionOut?.duration || 0.8;
                          if (val === 'random') {
                            const pool = RANDOMIZABLE_TRANSITIONS.filter(t => t !== selectedClip.transitionOut?.type);
                            const chosen = pool[Math.floor(Math.random() * pool.length)];
                            handleUpdate({ transitionOut: { type: chosen, duration } });
                            return;
                          }
                          const type = val as TransitionType;
                          handleUpdate({
                            transitionOut: type === 'none' ? undefined : { type, duration }
                          });
                        }}
                      >
                        <option value="none">Nenhuma</option>
                        <option value="random">Aleatória</option>
                        <option value="crossfade">Crossfade</option>
                        <option value="fade-to-black">Fade Preto</option>
                        <option value="fade-to-white">Fade Branco</option>
                        <option value="wipe-left">Wipe Esquerda</option>
                        <option value="wipe-right">Wipe Direita</option>
                        <option value="wipe-up">Wipe Cima</option>
                        <option value="wipe-down">Wipe Baixo</option>
                        <option value="zoom">Zoom</option>
                        <option value="funnel">Funil</option>
                        <option value="puzzle">Blocos</option>
                        <option value="star">Estrela</option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() => applyRandomTransitions({ target: 'both', duration: 0.8 })}
                      className="flex items-center gap-1 px-2 py-1 rounded bg-indigo-600/25 hover:bg-indigo-600/40 text-indigo-200 hover:text-white border border-indigo-500/40 text-[11px] font-semibold cursor-pointer"
                    >
                      <Shuffle size={11} />
                      <span>Aleatórias</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('transitions')}
                      className="text-xs text-blue-400 hover:text-blue-300 font-semibold cursor-pointer"
                    >
                      Duração e Prévia →
                    </button>
                  </div>
                </div>
              </PropertySection>
            )}

            <PropertySection title="Posicionamento e Escala" icon={<Move size={13} />}>
              <div className="grid grid-cols-2 gap-2.5">
                <InputField label="Posição X" value={Math.round(selectedClip.x)} onChange={(val) => handleUpdate({ x: parseFloat(val) || 0 })} />
                <InputField label="Posição Y" value={Math.round(selectedClip.y)} onChange={(val) => handleUpdate({ y: parseFloat(val) || 0 })} />
                <InputField label="Largura" value={Math.round(selectedClip.width)} onChange={(val) => handleUpdate({ width: parseFloat(val) || 100 })} />
                <InputField label="Altura" value={Math.round(selectedClip.height)} onChange={(val) => handleUpdate({ height: parseFloat(val) || 100 })} />
                <InputField label="Escala" value={selectedClip.scale} step={0.05} onChange={(val) => handleUpdate({ scale: Math.max(0.05, parseFloat(val) || 1) })} />
                <InputField label="Rotação (°)" value={selectedClip.rotation || 0} step={15} onChange={(val) => handleUpdate({ rotation: parseFloat(val) || 0 })} />
              </div>

              {/* Quick Transform Alignment Presets */}
              <div className="grid grid-cols-3 gap-1.5 pt-2">
                <button 
                  onClick={() => handleUpdate({ x: 0, y: 0, width: project.width, height: project.height, scale: 1, rotation: 0 })}
                  className="px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-[10px] font-semibold text-zinc-200 transition-colors"
                >
                  Preencher
                </button>
                <button 
                  onClick={() => {
                    const asset = useVideoStore.getState().assets.find(a => a.id === selectedClip.assetId);
                    const aw = asset?.width || selectedClip.width || 1920;
                    const ah = asset?.height || selectedClip.height || 1080;
                    const ratio = aw / ah;
                    const projectRatio = project.width / project.height;
                    let w: number, h: number;
                    if (ratio > projectRatio) {
                      w = project.width;
                      h = w / ratio;
                    } else {
                      h = project.height;
                      w = h * ratio;
                    }
                    handleUpdate({ x: (project.width - w) / 2, y: (project.height - h) / 2, width: w, height: h, scale: 1 });
                  }}
                  className="px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-[10px] font-semibold text-zinc-200 transition-colors"
                >
                  Ajustar
                </button>
                <button 
                  onClick={() => handleUpdate({ x: (project.width - selectedClip.width) / 2, y: (project.height - selectedClip.height) / 2 })}
                  className="px-2 py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-[10px] font-semibold text-zinc-200 transition-colors"
                >
                  Centralizar
                </button>
              </div>

              <div className="pt-2 space-y-3">
                <SliderField label="Opacidade" value={selectedClip.opacity} min={0} max={1} step={0.01} onChange={(val) => handleUpdate({ opacity: val })} />

                {selectedClip.type !== 'image' && (
                  <InputField
                    label="Duração na Linha (s)"
                    value={Number(selectedClip.duration.toFixed(1))}
                    step={0.5}
                    onChange={(val) => {
                      const parsed = parseFloat(val);
                      if (!Number.isNaN(parsed) && parsed >= 0.2) {
                        setClipDurationRipple(selectedClip.id, parsed);
                      }
                    }}
                  />
                )}
              </div>
            </PropertySection>
          </div>
        )}

        {/* Transitions Tab */}
        {resolvedTab === 'transitions' && (
          <div className="space-y-5">
            {/* Transition Out */}
            <PropertySection title="Transição de Saída (Fim)" icon={<ArrowLeftRight size={13} />}>
              <div className="space-y-3 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-300 font-semibold">Efeito</span>
                  {selectedClip.transitionOut && selectedClip.transitionOut.type !== 'none' && (
                    <button 
                      onClick={() => triggerPreview(selectedClip.startTime + selectedClip.duration - (selectedClip.transitionOut?.duration || 1) - 0.4)}
                      className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 font-semibold"
                    >
                      <Play size={11} fill="currentColor" />
                      <span>Prévia</span>
                    </button>
                  )}
                </div>

                <select 
                  className="w-full bg-zinc-900 border border-zinc-700/80 rounded-md p-2 text-sm text-zinc-200 outline-none focus:border-blue-500 font-medium"
                  value={selectedClip.transitionOut?.type || 'none'}
                  onChange={(e) => {
                    const val = e.target.value;
                    const duration = selectedClip.transitionOut?.duration || 0.8;
                    if (val === 'random') {
                      const pool = RANDOMIZABLE_TRANSITIONS.filter(t => t !== selectedClip.transitionOut?.type);
                      const chosen = pool[Math.floor(Math.random() * pool.length)];
                      handleUpdate({ transitionOut: { type: chosen, duration } });
                      triggerPreview(selectedClip.startTime + selectedClip.duration - duration - 0.4);
                      return;
                    }
                    const type = val as TransitionType;
                    handleUpdate({ 
                      transitionOut: type === 'none' ? undefined : { type, duration } 
                    });
                    if (type !== 'none') {
                      triggerPreview(selectedClip.startTime + selectedClip.duration - duration - 0.4);
                    }
                  }}
                >
                  <option value="none">Nenhuma</option>
                  <option value="random">Aleatória (Sortear Efeito)</option>
                  <option value="crossfade">Crossfade (Dissolução Suave)</option>
                  <option value="fade-to-black">Fade para Preto (Esmaecer)</option>
                  <option value="fade-to-white">Fade para Branco (Clarão)</option>
                  <option value="wipe-left">Wipe Esquerda</option>
                  <option value="wipe-right">Wipe Direita</option>
                  <option value="wipe-up">Wipe Cima</option>
                  <option value="wipe-down">Wipe Baixo</option>
                  <option value="zoom">Zoom Dinâmico</option>
                  <option value="funnel">Funil Circular</option>
                  <option value="puzzle">Quebra-Cabeça (Blocos)</option>
                  <option value="star">Estrela Mágica</option>
                </select>

                <TransitionPreviewMini type={selectedClip.transitionOut?.type || 'none'} />
                
                {selectedClip.transitionOut && selectedClip.transitionOut.type !== 'none' && (
                  <SliderField 
                    label="Duração (segundos)" 
                    value={selectedClip.transitionOut.duration} 
                    min={0.2} 
                    max={4} 
                    step={0.1} 
                    onChange={(val) => {
                      handleUpdate({ transitionOut: { ...selectedClip.transitionOut!, duration: val } });
                    }} 
                  />
                )}

                <button 
                  onClick={() => {
                    applyTransitionToAll({ out: selectedClip.transitionOut });
                  }}
                  className="w-full py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-xs font-semibold text-zinc-300 hover:text-white transition-colors border border-zinc-700 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeftRight size={12} />
                  <span>Aplicar esta saída a todos</span>
                </button>

                <button 
                  onClick={() => applyRandomTransitions({ target: 'both', duration: 0.8 })}
                  className="w-full py-2 bg-indigo-600/25 hover:bg-indigo-600/40 rounded text-xs font-bold text-indigo-200 hover:text-white transition-colors border border-indigo-500/40 flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Shuffle size={12} />
                  <span>Inserir Transições Aleatórias em Todos</span>
                </button>
              </div>
            </PropertySection>

            {/* Transition In */}
            <PropertySection title="Transição de Entrada (Início)" icon={<ArrowLeftRight size={13} />}>
              <div className="space-y-3 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-xs text-zinc-300 font-semibold">Efeito</span>
                  {selectedClip.transitionIn && selectedClip.transitionIn.type !== 'none' && (
                    <button 
                      onClick={() => triggerPreview(selectedClip.startTime)}
                      className="flex items-center gap-1 text-xs text-blue-400 hover:text-blue-300 font-semibold"
                    >
                      <Play size={11} fill="currentColor" />
                      <span>Prévia</span>
                    </button>
                  )}
                </div>

                <select 
                  className="w-full bg-zinc-900 border border-zinc-700/80 rounded-md p-2 text-sm text-zinc-200 outline-none focus:border-blue-500 font-medium"
                  value={selectedClip.transitionIn?.type || 'none'}
                  onChange={(e) => {
                    const val = e.target.value;
                    const duration = selectedClip.transitionIn?.duration || 0.8;
                    if (val === 'random') {
                      const pool = RANDOMIZABLE_TRANSITIONS.filter(t => t !== selectedClip.transitionIn?.type);
                      const chosen = pool[Math.floor(Math.random() * pool.length)];
                      handleUpdate({ transitionIn: { type: chosen, duration } });
                      triggerPreview(selectedClip.startTime);
                      return;
                    }
                    const type = val as TransitionType;
                    handleUpdate({ 
                      transitionIn: type === 'none' ? undefined : { type, duration } 
                    });
                    if (type !== 'none') {
                      triggerPreview(selectedClip.startTime);
                    }
                  }}
                >
                  <option value="none">Nenhuma</option>
                  <option value="random">Aleatória (Sortear Efeito)</option>
                  <option value="crossfade">Crossfade (Dissolução Suave)</option>
                  <option value="fade-to-black">Fade a partir de Preto</option>
                  <option value="fade-to-white">Fade a partir de Branco</option>
                  <option value="wipe-left">Wipe Esquerda</option>
                  <option value="wipe-right">Wipe Direita</option>
                  <option value="wipe-up">Wipe Cima</option>
                  <option value="wipe-down">Wipe Baixo</option>
                  <option value="zoom">Zoom Dinâmico</option>
                  <option value="funnel">Funil Circular</option>
                  <option value="puzzle">Quebra-Cabeça (Blocos)</option>
                  <option value="star">Estrela Mágica</option>
                </select>

                <TransitionPreviewMini type={selectedClip.transitionIn?.type || 'none'} />

                {selectedClip.transitionIn && selectedClip.transitionIn.type !== 'none' && (
                  <SliderField 
                    label="Duração (segundos)" 
                    value={selectedClip.transitionIn.duration} 
                    min={0.2} 
                    max={4} 
                    step={0.1} 
                    onChange={(val) => {
                      handleUpdate({ transitionIn: { ...selectedClip.transitionIn!, duration: val } });
                    }} 
                  />
                )}
              </div>
            </PropertySection>
          </div>
        )}

        {/* Media & Audio Tab */}
        {resolvedTab === 'media' && hasAudioTrack && (
          <div className="space-y-5">
            <PropertySection title="Volume e Fade do Áudio" icon={isClipMuted ? <VolumeX size={13} className="text-rose-400" /> : <Volume2 size={13} className="text-blue-400" />}>
              <div className="space-y-3 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (selectedClip.muted && selectedClip.volume === 0) {
                        handleUpdate({ muted: false, volume: 1 });
                      } else {
                        handleUpdate({ muted: !selectedClip.muted });
                      }
                    }}
                    className={`w-full flex items-center justify-center gap-2 py-1.5 px-3 rounded text-xs font-semibold border transition-colors cursor-pointer ${
                      isClipMuted
                        ? 'bg-rose-500/20 border-rose-500/40 text-rose-200 hover:bg-rose-500/30'
                        : 'bg-zinc-800 border-zinc-700 text-zinc-200 hover:bg-zinc-700'
                    }`}
                  >
                    {isClipMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                    <span>{isClipMuted ? 'Áudio Silenciado (Clique para Ativar)' : 'Silenciar Áudio deste Clipe'}</span>
                  </button>
                </div>

                <SliderField 
                  label="Volume" 
                  value={selectedClip.muted ? 0 : selectedClip.volume} 
                  min={0} 
                  max={2} 
                  step={0.05} 
                  formatValue={(v) => (selectedClip.muted || v === 0 ? 'Mudo (0%)' : `${Math.round(v * 100)}%`)}
                  onChange={(val) => handleUpdate({ volume: val, muted: val === 0 })} 
                />

                <div className="grid grid-cols-5 gap-1">
                  {volumePresets.map((preset) => {
                    const active = preset.muted
                      ? isClipMuted
                      : !selectedClip.muted && Math.abs(selectedClip.volume - preset.value) < 0.01;
                    return (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => handleUpdate({ volume: preset.value, muted: preset.muted })}
                        className={`py-1 rounded text-[11px] font-semibold transition-colors border cursor-pointer ${
                          active
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:bg-zinc-800 hover:text-white'
                        }`}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 gap-2 pt-1">
                  <SliderField 
                    label="Fade In (s)" 
                    value={selectedClip.fadeInDuration || 0} 
                    min={0} 
                    max={8} 
                    step={0.1} 
                    onChange={(val) => handleUpdate({ fadeInDuration: val })} 
                  />
                  <SliderField 
                    label="Fade Out (s)" 
                    value={selectedClip.fadeOutDuration || 0} 
                    min={0} 
                    max={8} 
                    step={0.1} 
                    onChange={(val) => handleUpdate({ fadeOutDuration: val })} 
                  />
                </div>

                <div className="pt-2 grid grid-cols-2 gap-2">
                  <InputField 
                    label="Velocidade" 
                    value={selectedClip.speed} 
                    step={0.25} 
                    onChange={(val) => handleUpdate({ speed: Math.max(0.25, Math.min(4, parseFloat(val) || 1)) })} 
                  />
                  <InputField
                    label="Duração (s)"
                    value={Number(selectedClip.duration.toFixed(1))}
                    step={0.5}
                    onChange={(val) => {
                      const parsed = parseFloat(val);
                      if (!Number.isNaN(parsed) && parsed >= 0.2) {
                        setClipDurationRipple(selectedClip.id, parsed);
                      }
                    }}
                  />
                </div>

                <div className="pt-2 space-y-1.5">
                  <button 
                    onClick={() => {
                      project.clips.forEach(c => {
                        if (c.type === 'video' || c.type === 'audio') {
                          updateClip(c.id, { volume: selectedClip.volume, muted: Boolean(selectedClip.muted) });
                        }
                      });
                    }}
                    className="w-full py-1.5 bg-zinc-800 hover:bg-zinc-700 rounded text-xs font-semibold text-zinc-200 hover:text-white transition-colors border border-zinc-700 cursor-pointer"
                  >
                    Aplicar este volume a todos os clipes
                  </button>

                  {selectedClip.type === 'audio' && (
                    <button 
                      onClick={() => {
                        const visualClips = project.clips.filter(c => c.type === 'video' || c.type === 'image');
                        if (visualClips.length > 0) {
                          const projectEnd = Math.max(...visualClips.map(c => c.startTime + c.duration));
                          const newDuration = Math.max(0.5, projectEnd - selectedClip.startTime);
                          handleUpdate({ 
                            duration: newDuration,
                            fadeOutDuration: 1.5
                          });
                        }
                      }}
                      className="w-full py-1.5 bg-blue-600/20 hover:bg-blue-600/30 text-blue-300 rounded text-xs font-semibold transition-colors border border-blue-500/30 cursor-pointer"
                    >
                      Ajustar Duração ao Projeto (+ Fade Out)
                    </button>
                  )}
                </div>
              </div>
            </PropertySection>
          </div>
        )}

        {/* Color & Filters Tab */}
        {resolvedTab === 'color' && (
          <div className="space-y-5">
            <PropertySection title="Presets de Cor (Color Grading)" icon={<Sparkles size={13} />}>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'natural', label: 'Natural', desc: 'Cores Padrão' },
                  { id: 'cinematic', label: 'Cinemático', desc: 'Teal & Orange' },
                  { id: 'vintage', label: 'Filme Retrô', desc: 'Calor & Grão' },
                  { id: 'noir', label: 'Noir P&B', desc: 'Alto Contraste' },
                  { id: 'cyberpunk', label: 'Cyberpunk', desc: 'Vibrante Neon' },
                ].map((preset) => (
                  <button
                    key={preset.id}
                    onClick={() => applyColorPreset(preset.id as any)}
                    className="p-2 rounded-lg bg-zinc-950/60 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-left transition-colors"
                  >
                    <p className="text-xs font-semibold text-zinc-200">{preset.label}</p>
                    <p className="text-[10px] text-zinc-500">{preset.desc}</p>
                  </button>
                ))}
              </div>
            </PropertySection>

            <PropertySection title="Ajustes Manuais" icon={<Palette size={13} />}>
              <div className="space-y-3 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
                <SliderField label="Brilho" value={selectedClip.brightness} min={0} max={2} step={0.02} onChange={(val) => handleUpdate({ brightness: val })} />
                <SliderField label="Contraste" value={selectedClip.contrast} min={0} max={2} step={0.02} onChange={(val) => handleUpdate({ contrast: val })} />
                <SliderField label="Saturação" value={selectedClip.saturation} min={0} max={2} step={0.02} onChange={(val) => handleUpdate({ saturation: val })} />
              </div>
            </PropertySection>
          </div>
        )}

        {/* Text Tab */}
        {resolvedTab === 'text' && selectedClip.type === 'text' && (
          <div className="space-y-5">
            <PropertySection title="Escrever / Editar Texto" icon={<Type size={13} className="text-amber-400" />}>
              <div className="space-y-3 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
                <div className="space-y-1.5">
                  <label className="text-xs text-zinc-300 uppercase font-semibold tracking-wide block">
                    Texto na Tela
                  </label>
                  <textarea 
                    ref={textInputRef}
                    className="w-full bg-zinc-900 border border-zinc-700 rounded-md p-2.5 text-sm text-white focus:border-amber-400 outline-none min-h-[80px] resize-y"
                    value={selectedClip.text || ''}
                    onChange={(e) => handleUpdate({ text: e.target.value })}
                    placeholder="Digite o texto que aparecerá no vídeo..."
                  />
                </div>
              </div>
            </PropertySection>

            <PropertySection
              title="Estilos Prontos (1 Clique)"
              icon={<Sparkles size={13} className="text-amber-400" />}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCustomStyle((prev) => !prev);
                    setNewStyleName('');
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/20 hover:bg-amber-500/35 text-amber-300 hover:text-white border border-amber-500/40 text-[10px] font-bold transition-colors cursor-pointer"
                  title="Salvar a formatação atual como um novo estilo na lista"
                >
                  <Plus size={11} />
                  <span>Novo Estilo</span>
                </button>
              }
            >
              {isAddingCustomStyle && (
                <div className="mb-2.5 p-2.5 rounded-lg bg-zinc-950/90 border border-amber-500/40 space-y-2">
                  <div className="flex items-center justify-between text-[11px] text-amber-200 font-semibold">
                    <span>Salvar estilo atual na lista</span>
                    <button
                      type="button"
                      onClick={() => setIsAddingCustomStyle(false)}
                      className="text-zinc-400 hover:text-white cursor-pointer"
                    >
                      <X size={13} />
                    </button>
                  </div>
                  <div
                    className="p-2 rounded bg-zinc-900/90 border border-zinc-800 text-center truncate"
                    style={{
                      fontFamily: selectedClip.fontFamily || 'Plus Jakarta Sans',
                      fontWeight: selectedClip.fontWeight || 'normal',
                      fontStyle: selectedClip.fontStyle || 'normal',
                      textDecoration: selectedClip.textDecoration === 'underline' ? 'underline' : undefined,
                      textTransform: selectedClip.textTransform === 'uppercase' ? 'uppercase' : undefined,
                      color: selectedClip.color || '#ffffff',
                      backgroundColor: selectedClip.backgroundColor || undefined,
                      textShadow: selectedClip.textShadow ? '0 1px 4px rgba(0,0,0,0.9)' : undefined,
                    }}
                  >
                    {selectedClip.text?.trim() || 'Prévia do Estilo'}
                  </div>
                  <div className="flex gap-1.5">
                    <input
                      type="text"
                      value={newStyleName}
                      onChange={(e) => setNewStyleName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && newStyleName.trim()) {
                          addCustomTextStyle({
                            id: `custom-style-${Date.now()}`,
                            label: newStyleName.trim(),
                            sample: (selectedClip.text || newStyleName.trim()).slice(0, 14) || 'Estilo',
                            style: {
                              fontFamily: selectedClip.fontFamily || 'Plus Jakarta Sans',
                              fontWeight: selectedClip.fontWeight || 'normal',
                              fontStyle: selectedClip.fontStyle || 'normal',
                              textDecoration: selectedClip.textDecoration || 'none',
                              textTransform: selectedClip.textTransform || 'none',
                              color: selectedClip.color || '#ffffff',
                              strokeColor: selectedClip.strokeColor,
                              strokeWidth: selectedClip.strokeWidth ?? 0,
                              textShadow: Boolean(selectedClip.textShadow),
                              textShadowColor: selectedClip.textShadowColor,
                              backgroundColor: selectedClip.backgroundColor,
                              letterSpacing: selectedClip.letterSpacing ?? 0,
                            },
                          });
                          setNewStyleName('');
                          setIsAddingCustomStyle(false);
                        }
                      }}
                      placeholder="Nome do estilo (ex: Meu Título)"
                      className="flex-1 min-w-0 bg-zinc-900 border border-zinc-700 rounded px-2 py-1 text-xs text-white focus:border-amber-400 outline-none"
                    />
                    <button
                      type="button"
                      disabled={!newStyleName.trim()}
                      onClick={() => {
                        if (!newStyleName.trim()) return;
                        addCustomTextStyle({
                          id: `custom-style-${Date.now()}`,
                          label: newStyleName.trim(),
                          sample: (selectedClip.text || newStyleName.trim()).slice(0, 14) || 'Estilo',
                          style: {
                            fontFamily: selectedClip.fontFamily || 'Plus Jakarta Sans',
                            fontWeight: selectedClip.fontWeight || 'normal',
                            fontStyle: selectedClip.fontStyle || 'normal',
                            textDecoration: selectedClip.textDecoration || 'none',
                            textTransform: selectedClip.textTransform || 'none',
                            color: selectedClip.color || '#ffffff',
                            strokeColor: selectedClip.strokeColor,
                            strokeWidth: selectedClip.strokeWidth ?? 0,
                            textShadow: Boolean(selectedClip.textShadow),
                            textShadowColor: selectedClip.textShadowColor,
                            backgroundColor: selectedClip.backgroundColor,
                            letterSpacing: selectedClip.letterSpacing ?? 0,
                          },
                        });
                        setNewStyleName('');
                        setIsAddingCustomStyle(false);
                      }}
                      className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 disabled:bg-zinc-800 disabled:text-zinc-500 text-zinc-950 text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                    >
                      Salvar
                    </button>
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                {[...DEFAULT_TEXT_STYLE_PRESETS, ...customTextStyles].map((preset) => (
                  <div
                    key={preset.id}
                    className="relative group"
                  >
                    <button
                      type="button"
                      onClick={() => handleUpdate(preset.style)}
                      className="w-full p-2.5 rounded-lg bg-zinc-950/70 hover:bg-zinc-800 border border-zinc-800 hover:border-amber-500/60 text-left transition-all cursor-pointer flex flex-col gap-0.5"
                    >
                      <span
                        className="text-sm truncate block pr-4"
                        style={{
                          fontFamily: preset.style.fontFamily,
                          fontWeight: preset.style.fontWeight,
                          fontStyle: preset.style.fontStyle,
                          textDecoration: preset.style.textDecoration === 'underline' ? 'underline' : undefined,
                          textTransform: preset.style.textTransform === 'uppercase' ? 'uppercase' : undefined,
                          color: preset.style.color,
                          textShadow: preset.style.textShadow ? '0 1px 4px rgba(0,0,0,0.9)' : undefined,
                        }}
                      >
                        {preset.sample}
                      </span>
                      <span className="text-[10px] text-zinc-400 font-semibold uppercase tracking-wide truncate">
                        {preset.label}
                      </span>
                    </button>

                    {preset.isCustom && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeCustomTextStyle(preset.id);
                        }}
                        className="absolute top-1.5 right-1.5 p-1 rounded bg-zinc-900/90 text-zinc-400 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                        title="Remover estilo salvo"
                      >
                        <Trash2 size={11} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </PropertySection>

            <PropertySection
              title="Estilos de Letras (Fontes)"
              icon={<Type size={13} className="text-blue-400" />}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setIsAddingCustomFont((prev) => !prev);
                    setFontAddError(null);
                  }}
                  className="flex items-center gap-1 px-2 py-0.5 rounded bg-blue-600/25 hover:bg-blue-600/40 text-blue-300 hover:text-white border border-blue-500/40 text-[10px] font-bold transition-colors cursor-pointer"
                  title="Adicionar nova fonte à lista"
                >
                  <Plus size={11} />
                  <span>Nova Fonte</span>
                </button>
              }
            >
              <div className="space-y-3 bg-zinc-950/60 p-3 rounded-lg border border-zinc-800/80">
                {isAddingCustomFont && (
                  <div className="p-2.5 rounded-lg bg-zinc-900/95 border border-blue-500/40 space-y-2.5">
                    <div className="flex items-center justify-between text-[11px] text-blue-200 font-semibold">
                      <span>Incluir nova fonte na lista</span>
                      <button
                        type="button"
                        onClick={() => {
                          setIsAddingCustomFont(false);
                          setFontAddError(null);
                        }}
                        className="text-zinc-400 hover:text-white cursor-pointer"
                      >
                        <X size={13} />
                      </button>
                    </div>

                    <div className="flex gap-1.5">
                      <input
                        type="text"
                        value={newFontName}
                        onChange={(e) => {
                          setNewFontName(e.target.value);
                          setFontAddError(null);
                        }}
                        onKeyDown={async (e) => {
                          if (e.key === 'Enter' && newFontName.trim()) {
                            const family = newFontName.trim();
                            await addCustomFont({
                              id: `font-${Date.now()}`,
                              family,
                              tag: 'Google',
                              source: 'google',
                            });
                            handleUpdate({ fontFamily: family });
                            setNewFontName('');
                            setIsAddingCustomFont(false);
                          }
                        }}
                        placeholder="Nome Google Font (ex: Lobster, Cinzel)"
                        className="flex-1 min-w-0 bg-zinc-950 border border-zinc-700 rounded px-2 py-1 text-xs text-white focus:border-blue-400 outline-none"
                      />
                      <button
                        type="button"
                        disabled={!newFontName.trim()}
                        onClick={async () => {
                          const family = newFontName.trim();
                          if (!family) return;
                          await addCustomFont({
                            id: `font-${Date.now()}`,
                            family,
                            tag: 'Google',
                            source: 'google',
                          });
                          handleUpdate({ fontFamily: family });
                          setNewFontName('');
                          setIsAddingCustomFont(false);
                        }}
                        className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 disabled:bg-zinc-800 disabled:text-zinc-500 text-white text-xs font-bold transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0"
                      >
                        Incluir
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1">
                      {['Lobster', 'Cinzel', 'Caveat', 'Poppins', 'Righteous', 'Permanent Marker'].map((sug) => (
                        <button
                          key={sug}
                          type="button"
                          onClick={async () => {
                            await addCustomFont({
                              id: `font-${Date.now()}-${sug}`,
                              family: sug,
                              tag: 'Google',
                              source: 'google',
                            });
                            handleUpdate({ fontFamily: sug });
                            setIsAddingCustomFont(false);
                          }}
                          className="px-1.5 py-0.5 rounded bg-zinc-800 hover:bg-zinc-700 text-[10px] text-zinc-200 border border-zinc-700 cursor-pointer"
                        >
                          + {sug}
                        </button>
                      ))}
                    </div>

                    <div className="pt-1 border-t border-zinc-800 flex items-center justify-between gap-2">
                      <span className="text-[10px] text-zinc-400">Ou envie arquivo do computador:</span>
                      <button
                        type="button"
                        onClick={() => fontFileInputRef.current?.click()}
                        className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-800 hover:bg-zinc-700 text-zinc-200 hover:text-white text-[10px] font-semibold border border-zinc-700 cursor-pointer"
                      >
                        <Upload size={11} />
                        <span>.TTF / .OTF / .WOFF</span>
                      </button>
                      <input
                        ref={fontFileInputRef}
                        type="file"
                        accept=".ttf,.otf,.woff,.woff2"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (!file) return;
                          const cleanName = file.name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim();
                          if (!cleanName) {
                            setFontAddError('Nome de arquivo inválido.');
                            return;
                          }
                          const reader = new FileReader();
                          reader.onload = async () => {
                            const dataUrl = typeof reader.result === 'string' ? reader.result : '';
                            if (!dataUrl) {
                              setFontAddError('Não foi possível ler o arquivo da fonte.');
                              return;
                            }
                            await addCustomFont({
                              id: `font-file-${Date.now()}`,
                              family: cleanName,
                              tag: 'Arquivo',
                              source: 'file',
                              dataUrl,
                            });
                            handleUpdate({ fontFamily: cleanName });
                            setIsAddingCustomFont(false);
                            setFontAddError(null);
                          };
                          reader.onerror = () => setFontAddError('Erro ao carregar arquivo da fonte.');
                          reader.readAsDataURL(file);
                          e.target.value = '';
                        }}
                      />
                    </div>

                    {fontAddError && (
                      <p className="text-[11px] text-rose-400 font-medium">{fontAddError}</p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-2 gap-1.5 max-h-52 overflow-y-auto pr-1 timeline-scrollbar">
                  {[
                    ...DEFAULT_FONT_OPTIONS,
                    ...customFonts.map((f) => ({ id: f.id, family: f.family, tag: f.tag, isCustom: true })),
                  ].map((font) => {
                    const isActive = (selectedClip.fontFamily || 'Plus Jakarta Sans') === font.family;
                    return (
                      <div key={font.id} className="relative group">
                        <button
                          type="button"
                          onClick={() => handleUpdate({ fontFamily: font.family })}
                          className={`w-full p-2 rounded-md border text-left transition-all cursor-pointer ${
                            isActive
                              ? 'bg-blue-600/20 border-blue-500 text-white shadow-sm'
                              : 'bg-zinc-900/90 border-zinc-800 text-zinc-200 hover:border-zinc-700 hover:bg-zinc-800'
                          }`}
                        >
                          <div className="text-sm truncate leading-tight pr-4" style={{ fontFamily: font.family }}>
                            Abc 123
                          </div>
                          <div className="text-[10px] text-zinc-400 truncate mt-0.5">
                            {font.family} · {font.tag}
                          </div>
                        </button>

                        {font.isCustom && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeCustomFont(font.id);
                            }}
                            className="absolute top-1.5 right-1.5 p-1 rounded bg-zinc-900/90 text-zinc-400 hover:text-rose-400 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                            title="Remover fonte da lista"
                          >
                            <Trash2 size={10} />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                {/* Formatação: Negrito / Itálico / Sublinhado / Maiúsculas */}
                <div className="space-y-1.5 pt-1">
                  <span className="text-xs text-zinc-300 uppercase font-semibold tracking-wide block">
                    Formatação da Letra
                  </span>
                  <div className="grid grid-cols-4 gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdate({ fontWeight: selectedClip.fontWeight === 'bold' ? 'normal' : 'bold' })
                      }
                      className={`py-1.5 rounded border text-xs font-extrabold transition-colors cursor-pointer ${
                        selectedClip.fontWeight === 'bold'
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
                      }`}
                      title="Negrito"
                    >
                      N
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdate({ fontStyle: selectedClip.fontStyle === 'italic' ? 'normal' : 'italic' })
                      }
                      className={`py-1.5 rounded border text-xs italic font-serif transition-colors cursor-pointer ${
                        selectedClip.fontStyle === 'italic'
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
                      }`}
                      title="Itálico"
                    >
                      I
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdate({
                          textDecoration: selectedClip.textDecoration === 'underline' ? 'none' : 'underline',
                        })
                      }
                      className={`py-1.5 rounded border text-xs underline font-semibold transition-colors cursor-pointer ${
                        selectedClip.textDecoration === 'underline'
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
                      }`}
                      title="Sublinhado"
                    >
                      S
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdate({
                          textTransform: selectedClip.textTransform === 'uppercase' ? 'none' : 'uppercase',
                        })
                      }
                      className={`py-1.5 rounded border text-xs font-bold transition-colors cursor-pointer ${
                        selectedClip.textTransform === 'uppercase'
                          ? 'bg-blue-600 border-blue-500 text-white'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
                      }`}
                      title="Tudo em Maiúsculas"
                    >
                      AA
                    </button>
                  </div>
                </div>

                <SliderField
                  label="Tamanho da Fonte"
                  value={selectedClip.fontSize || 48}
                  min={14}
                  max={160}
                  step={2}
                  formatValue={(v) => `${Math.round(v)}px`}
                  onChange={(val) => handleUpdate({ fontSize: val })}
                />

                <SliderField
                  label="Espaçamento das Letras"
                  value={selectedClip.letterSpacing ?? 0}
                  min={-2}
                  max={20}
                  step={0.5}
                  formatValue={(v) => `${Number(v.toFixed(1))}px`}
                  onChange={(val) => handleUpdate({ letterSpacing: val })}
                />

                <div className="grid grid-cols-2 gap-2">
                  <InputField
                    label="Tamanho exato (px)"
                    value={selectedClip.fontSize || 48}
                    onChange={(val) => handleUpdate({ fontSize: Math.max(8, parseInt(val) || 24) })}
                  />

                  <div className="flex flex-col gap-1.5">
                    <span className="text-xs text-zinc-300 uppercase font-semibold tracking-wide">Cor do Texto</span>
                    <div className="flex items-center gap-2 h-[34px]">
                      <input 
                        type="color" 
                        className="w-9 h-8 bg-zinc-800 border border-zinc-700 rounded cursor-pointer"
                        value={selectedClip.color || '#ffffff'}
                        onChange={(e) => handleUpdate({ color: e.target.value })}
                      />
                      <span className="text-xs font-mono text-zinc-300">{selectedClip.color || '#ffffff'}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 pt-0.5">
                  {['#ffffff', '#facc15', '#ef4444', '#3b82f6', '#22d3ee', '#10b981', '#000000'].map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => handleUpdate({ color: swatch })}
                      className={`w-6 h-6 rounded border transition-transform cursor-pointer ${
                        (selectedClip.color || '#ffffff').toLowerCase() === swatch ? 'border-blue-400 scale-110 ring-1 ring-blue-400' : 'border-zinc-700'
                      }`}
                      style={{ backgroundColor: swatch }}
                      title={`Cor ${swatch}`}
                    />
                  ))}
                </div>

                {/* Contorno, Sombra e Fundo */}
                <div className="space-y-2.5 pt-2 border-t border-zinc-800/80">
                  <SliderField
                    label="Contorno (Borda)"
                    value={selectedClip.strokeWidth ?? 0}
                    min={0}
                    max={14}
                    step={0.5}
                    formatValue={(v) => (v === 0 ? 'Sem borda' : `${Number(v.toFixed(1))}px`)}
                    onChange={(val) =>
                      handleUpdate({
                        strokeWidth: val,
                        strokeColor: selectedClip.strokeColor || '#000000',
                      })
                    }
                  />

                  {(selectedClip.strokeWidth ?? 0) > 0 && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-zinc-300 font-semibold">Cor do Contorno</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="w-8 h-7 bg-zinc-800 border border-zinc-700 rounded cursor-pointer"
                          value={selectedClip.strokeColor || '#000000'}
                          onChange={(e) => handleUpdate({ strokeColor: e.target.value })}
                        />
                        <span className="text-xs font-mono text-zinc-300">{selectedClip.strokeColor || '#000000'}</span>
                      </div>
                    </div>
                  )}

                  <div className="flex items-center justify-between gap-2 pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        handleUpdate({
                          textShadow: !selectedClip.textShadow,
                          textShadowColor: selectedClip.textShadowColor || 'rgba(0,0,0,0.85)',
                        })
                      }
                      className={`flex-1 py-1.5 px-2.5 rounded border text-xs font-semibold transition-colors cursor-pointer ${
                        selectedClip.textShadow
                          ? 'bg-blue-600/25 border-blue-500 text-white'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {selectedClip.textShadow ? 'Sombra: Ativa' : 'Ativar Sombra'}
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        handleUpdate({
                          backgroundColor: selectedClip.backgroundColor ? undefined : '#09090b',
                        })
                      }
                      className={`flex-1 py-1.5 px-2.5 rounded border text-xs font-semibold transition-colors cursor-pointer ${
                        selectedClip.backgroundColor
                          ? 'bg-blue-600/25 border-blue-500 text-white'
                          : 'bg-zinc-900 border-zinc-800 text-zinc-300 hover:text-white'
                      }`}
                    >
                      {selectedClip.backgroundColor ? 'Tarja: Ativa' : 'Ativar Tarja'}
                    </button>
                  </div>

                  {selectedClip.backgroundColor && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-zinc-300 font-semibold">Cor da Tarja (Fundo)</span>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          className="w-8 h-7 bg-zinc-800 border border-zinc-700 rounded cursor-pointer"
                          value={selectedClip.backgroundColor}
                          onChange={(e) => handleUpdate({ backgroundColor: e.target.value })}
                        />
                        <span className="text-xs font-mono text-zinc-300">{selectedClip.backgroundColor}</span>
                      </div>
                    </div>
                  )}
                </div>

                <div className="flex flex-col gap-1 pt-1">
                  <span className="text-xs text-zinc-300 uppercase font-semibold tracking-wide">Alinhamento</span>
                  <div className="flex items-center gap-1 bg-zinc-900 p-1 rounded border border-zinc-800">
                    <button 
                      type="button"
                      onClick={() => handleUpdate({ textAlign: 'left' })}
                      className={`flex-1 py-1.5 rounded flex items-center justify-center transition-colors cursor-pointer ${
                        (selectedClip.textAlign || 'center') === 'left' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <AlignLeft size={14} />
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleUpdate({ textAlign: 'center' })}
                      className={`flex-1 py-1.5 rounded flex items-center justify-center transition-colors cursor-pointer ${
                        (selectedClip.textAlign || 'center') === 'center' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <AlignCenter size={14} />
                    </button>
                    <button 
                      type="button"
                      onClick={() => handleUpdate({ textAlign: 'right' })}
                      className={`flex-1 py-1.5 rounded flex items-center justify-center transition-colors cursor-pointer ${
                        (selectedClip.textAlign || 'center') === 'right' ? 'bg-blue-600 text-white' : 'text-zinc-400 hover:text-white'
                      }`}
                    >
                      <AlignRight size={14} />
                    </button>
                  </div>
                </div>

                <div className="pt-1">
                  <InputField
                    label="Duração na Linha (s)"
                    value={Number(selectedClip.duration.toFixed(1))}
                    step={0.5}
                    onChange={(val) => {
                      const parsed = parseFloat(val);
                      if (!Number.isNaN(parsed) && parsed >= 0.2) {
                        setClipDurationRipple(selectedClip.id, parsed);
                      }
                    }}
                  />
                </div>
              </div>
            </PropertySection>
          </div>
        )}
      </div>
    </div>
  );
}

function PropertySection({ title, icon, action, children }: { title: string; icon: React.ReactNode; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-zinc-300 text-xs font-bold uppercase tracking-wider">
          {icon}
          <span>{title}</span>
        </div>
        {action}
      </div>
      <div>
        {children}
      </div>
    </div>
  );
}

function InputField({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (val: string) => void; step?: number }) {
  return (
    <div className="flex flex-col gap-1.5">
      <span className="text-xs text-zinc-300 uppercase font-semibold tracking-wide">{label}</span>
      <input 
        type="number" 
        step={step}
        className="bg-zinc-900 border border-zinc-700/80 rounded-md px-2.5 py-1.5 text-sm font-medium text-zinc-100 focus:border-blue-500 outline-none w-full tabular-nums"
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}

function SliderField({
  label,
  value,
  min,
  max,
  step,
  onChange,
  formatValue,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
  formatValue?: (val: number) => string;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs">
        <span className="text-zinc-300 uppercase font-semibold tracking-wide">{label}</span>
        <span className="text-zinc-100 font-mono font-bold tabular-nums">
          {formatValue ? formatValue(value) : value.toFixed(2)}
        </span>
      </div>
      <input 
        type="range" 
        min={min} 
        max={max} 
        step={step}
        className="w-full accent-blue-500 cursor-pointer h-1.5"
        value={value}
        onChange={(e) => onChange(parseFloat(e.target.value))}
      />
    </div>
  );
}

