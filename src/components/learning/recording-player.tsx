'use client';

import { useRef, useState } from 'react';
import { AlertCircle, Loader2, PlayCircle, RefreshCw } from 'lucide-react';
import { SecureVideoPlayer } from '@/components/learning/secure-video-player';
import { useRecordingPlayback } from '@/hooks/learning/use-learning';
import { env } from '@/lib/env';
import { normalizeApiError } from '@/lib/api-error';

function streamUrlFromPlayback(recordingId: string, playbackUrl: string): string | null {
  try {
    const token = new URL(playbackUrl).searchParams.get('token');
    if (!token) return null;
    return `${env.apiBaseUrl}/learning/live-recordings/${encodeURIComponent(recordingId)}/stream?token=${encodeURIComponent(token)}`;
  } catch {
    return null;
  }
}

export function RecordingPlayer({ recordingId }: { recordingId: string }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const playback = useRecordingPlayback();
  const [started, setStarted] = useState(false);
  const [videoError, setVideoError] = useState(false);
  const [resumeAt, setResumeAt] = useState<number | null>(null);
  const recovering = useRef(false);

  const streamUrl = playback.data ? streamUrlFromPlayback(recordingId, playback.data.playbackUrl) : null;

  function start() {
    setStarted(true);
    setVideoError(false);
    playback.mutate(recordingId);
  }

  async function recover() {
    if (recovering.current) return;
    recovering.current = true;
    setResumeAt(videoRef.current?.currentTime ?? null);
    try {
      await playback.mutateAsync(recordingId);
      setVideoError(false);
    } catch {
      setVideoError(true);
    } finally {
      recovering.current = false;
    }
  }

  if (!started) {
    return (
      <button
        type="button"
        onClick={start}
        className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3.5 py-2 text-sm font-semibold text-ink hover:bg-surface-2"
      >
        <PlayCircle className="size-4" aria-hidden />
        Watch recording
      </button>
    );
  }

  return (
    <div className="mt-4 w-full basis-full">
      {playback.isPending && !streamUrl ? (
        <div className="flex aspect-video w-full items-center justify-center rounded-2xl border border-line bg-black/90">
          <div className="flex items-center gap-2 text-sm text-white/80">
            <Loader2 className="size-5 animate-spin" aria-hidden />
            Authorizing playback…
          </div>
        </div>
      ) : null}

      {playback.isError || (started && !playback.isPending && !streamUrl) ? (
        <div className="flex aspect-video w-full flex-col items-center justify-center gap-3 rounded-2xl border border-line bg-surface-2 p-6 text-center">
          <AlertCircle className="size-8 text-danger" aria-hidden />
          <div>
            <p className="text-sm font-semibold text-ink">Playback unavailable</p>
            <p className="mt-1 text-xs text-ink-muted">
              {playback.error ? normalizeApiError(playback.error).message : 'Could not authorize playback.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setVideoError(false);
              playback.mutate(recordingId);
            }}
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-primary-fg hover:bg-primary-hover"
          >
            <RefreshCw className="size-4" aria-hidden />
            Retry
          </button>
        </div>
      ) : null}

      {streamUrl ? (
        <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-black shadow-card">
          {videoError ? (
            <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 bg-black/80 p-6 text-center">
              <AlertCircle className="size-8 text-danger" aria-hidden />
              <p className="text-sm font-medium text-white">Video failed to load</p>
              <button
                type="button"
                onClick={() => {
                  setVideoError(false);
                  void recover();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-2 text-sm font-semibold text-white hover:bg-white/20"
              >
                <RefreshCw className="size-4" aria-hidden />
                Retry playback
              </button>
            </div>
          ) : null}
          <SecureVideoPlayer
            src={streamUrl}
            videoRef={videoRef}
            startAt={resumeAt}
            onResumed={() => setResumeAt(null)}
            onIntent={() => undefined}
            onPlaying={() => undefined}
            onMediaError={() => {
              if (recovering.current) {
                setVideoError(true);
                return;
              }
              void recover();
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
