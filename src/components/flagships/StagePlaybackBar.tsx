import * as React from 'react';
import {
  RotateCcw,
  ChevronLeft,
  Play,
  Pause,
  StepForward,
  SkipForward,
} from 'lucide-react';
import { Slider } from '../ui/slider';

export const PLAYBACK_SPEEDS = [0.5, 1, 2] as const;

export function useSyncedPlayback(
  stepCount: number,
  stepIndex: number,
  onStepChange: (nextIndex: number) => void
) {
  const [isPlaying, setIsPlaying] = React.useState(false);
  const [speedIdx, setSpeedIdx] = React.useState(1);

  const safeIndex = Math.max(0, Math.min(stepIndex, Math.max(0, stepCount - 1)));
  const speed = PLAYBACK_SPEEDS[speedIdx];

  React.useEffect(() => {
    if (!isPlaying) return;
    if (safeIndex >= stepCount - 1) {
      setIsPlaying(false);
      return;
    }
    const intervalMs = Math.round(900 / speed);
    const timer = window.setTimeout(() => {
      onStepChange(Math.min(stepCount - 1, safeIndex + 1));
    }, intervalMs);
    return () => window.clearTimeout(timer);
  }, [isPlaying, safeIndex, stepCount, speed, onStepChange]);

  const togglePlay = React.useCallback(() => {
    if (safeIndex >= stepCount - 1) {
      onStepChange(0);
      setIsPlaying(true);
    } else {
      setIsPlaying((prev) => !prev);
    }
  }, [safeIndex, stepCount, onStepChange]);

  const cycleSpeed = React.useCallback(() => {
    setSpeedIdx((i) => (i + 1) % PLAYBACK_SPEEDS.length);
  }, []);

  return {
    isPlaying,
    setIsPlaying,
    speedIdx,
    setSpeedIdx,
    speed,
    togglePlay,
    cycleSpeed,
  };
}

interface StagePlaybackBarProps {
  stepIndex: number;
  stepCount: number;
  onStepChange: (next: number) => void;
  isPlaying: boolean;
  onPlayingChange: (next: boolean) => void;
  speed: number;
  onCycleSpeed: () => void;
}

export default function StagePlaybackBar({
  stepIndex,
  stepCount,
  onStepChange,
  isPlaying,
  onPlayingChange,
  speed,
  onCycleSpeed,
}: StagePlaybackBarProps) {
  const safeIndex = Math.max(0, Math.min(stepIndex, Math.max(0, stepCount - 1)));

  const handleTogglePlay = () => {
    if (safeIndex >= stepCount - 1) {
      onStepChange(0);
      onPlayingChange(true);
    } else {
      onPlayingChange(!isPlaying);
    }
  };

  return (
    <div
      className="flex items-center gap-2 border-t px-4 sm:px-5 py-2.5 font-mono select-none"
      style={{ borderColor: 'var(--hairline)', background: 'var(--canvas-soft)' }}
      data-stage-playback="true"
    >
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => {
            onPlayingChange(false);
            onStepChange(0);
          }}
          disabled={safeIndex === 0}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
          style={{ color: 'var(--muted)' }}
          title="回到第一步"
          aria-label="回到第一步"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            onPlayingChange(false);
            onStepChange(Math.max(0, safeIndex - 1));
          }}
          disabled={safeIndex === 0}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
          style={{ color: 'var(--muted)' }}
          title="上一步 (←)"
          aria-label="动画上一步"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={handleTogglePlay}
          className="inline-flex h-8 w-8 items-center justify-center rounded-full transition-transform active:scale-95 cursor-pointer shadow-sm"
          style={{ background: 'var(--sky-border)', color: '#ffffff' }}
          title={isPlaying ? '暂停 (Space)' : '自动播放 (Space)'}
          aria-label={isPlaying ? '暂停动画' : '播放动画'}
        >
          {isPlaying ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />}
        </button>

        <button
          type="button"
          onClick={() => {
            onPlayingChange(false);
            onStepChange(Math.min(stepCount - 1, safeIndex + 1));
          }}
          disabled={safeIndex >= stepCount - 1}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
          style={{ color: 'var(--muted)' }}
          title="下一步 (→)"
          aria-label="动画下一步"
        >
          <StepForward className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            onPlayingChange(false);
            onStepChange(stepCount - 1);
          }}
          disabled={safeIndex >= stepCount - 1}
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 hover:bg-[var(--code-hover)]"
          style={{ color: 'var(--muted)' }}
          title="跳至最终结果"
          aria-label="跳至最终结果"
        >
          <SkipForward className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="flex-1 min-w-[80px] px-1">
        <Slider
          value={[safeIndex]}
          min={0}
          max={Math.max(0, stepCount - 1)}
          step={1}
          onValueChange={(vals) => {
            onPlayingChange(false);
            onStepChange(vals[0] ?? 0);
          }}
          aria-label="动画步骤进度"
        />
      </div>

      <span className="shrink-0 text-[12px] tabular-nums" style={{ color: 'var(--muted)' }}>
        {safeIndex + 1}/{stepCount}
      </span>

      <button
        type="button"
        onClick={onCycleSpeed}
        className="shrink-0 rounded-md border px-1.5 py-0.5 text-[11.5px] tabular-nums cursor-pointer transition-colors"
        style={{
          borderColor: 'var(--hairline)',
          background: 'var(--surface)',
          color: 'var(--muted)',
        }}
        title="切换播放速度"
      >
        {speed}×
      </button>
    </div>
  );
}
