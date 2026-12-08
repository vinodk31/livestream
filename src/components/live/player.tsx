"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { DisconnectReason, Room, RoomEvent, Track, type RemoteTrack } from "livekit-client";
import { CalendarPlus, Eye, Heart, Loader2, Maximize, Radio, Volume2, VolumeX, WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ChatPanel } from "./chat-panel";
import { Countdown } from "./countdown";

type Status = "idle" | "live" | "ended" | "locked";
type Phase = "waiting" | "joining" | "watching" | "reconnecting" | "ended" | "full" | "error";

export type PlayerProps = {
  slug: string;
  initialStatus: Status;
  title: string;
  hostName: string;
  thumbnailUrl: string | null;
  chatEnabled: boolean;
  /** Latest recording, shown when the stream has ended. */
  replay?: { url: string; recordedAt: string } | null;
  /** Name from the guest's personal invite, used as their chat name. */
  guestName?: string | null;
  schedule?: { startsAt: string; icsUrl: string; googleUrl: string } | null;
  /** Shown instead of the waiting screen until the host goes live (the invitation and RSVP). */
  invitation?: React.ReactNode;
};

const NAME_KEY = "il_viewer_name";

function viewerName(): string {
  try {
    const saved = localStorage.getItem(NAME_KEY);
    if (saved) return saved;
    const generated = `Guest ${Math.floor(1000 + Math.random() * 9000)}`;
    localStorage.setItem(NAME_KEY, generated);
    return generated;
  } catch {
    return "Guest";
  }
}

export function Player({
  slug,
  initialStatus,
  title,
  hostName,
  thumbnailUrl,
  chatEnabled,
  replay,
  guestName,
  schedule,
  invitation,
}: PlayerProps) {
  const [status, setStatus] = useState<Status>(initialStatus);
  const [phase, setPhase] = useState<Phase>(initialStatus === "ended" ? "ended" : "waiting");
  const [room, setRoom] = useState<Room | null>(null);
  const [videoTrack, setVideoTrack] = useState<RemoteTrack | null>(null);
  const [muted, setMuted] = useState(true);
  const [viewers, setViewers] = useState(0);
  const [canChat, setCanChat] = useState(false);
  // Rendered client-only (see loaders.tsx), so reading localStorage here is safe.
  const [name] = useState(() => guestName?.trim() || viewerName());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const videoEl = useRef<HTMLVideoElement>(null);
  const audioEls = useRef(new Map<string, HTMLMediaElement>());
  const stageRef = useRef<HTMLDivElement>(null);
  const roomRef = useRef<Room | null>(null);
  const pingRef = useRef<{ viewerId: string; pingKey: string } | null>(null);
  const mutedRef = useRef(true);
  const joiningRef = useRef(false);
  const unmountedRef = useRef(false);

  // ----- Poll status while not watching -----
  useEffect(() => {
    if (phase === "watching" || phase === "joining" || phase === "reconnecting") return;
    if (status === "live" && phase === "waiting") return; // join effect handles it
    let stopped = false;
    const poll = async () => {
      try {
        const res = await fetch(`/api/public/watch/${slug}/state`, {
          cache: "no-store",
        });
        if (!res.ok) return;
        const body = (await res.json()) as { status: Status };
        if (stopped) return;
        setStatus(body.status);
        if (body.status === "live" && (phase === "ended" || phase === "waiting" || phase === "full" || phase === "error")) {
          setPhase("waiting");
        }
      } catch {
        // Offline: try again next tick.
      }
    };
    const id = setInterval(poll, phase === "full" ? 10_000 : 5_000);
    return () => {
      stopped = true;
      clearInterval(id);
    };
  }, [phase, status, slug]);

  const countViewers = useCallback((r: Room) => {
    let n = 1; // me
    r.remoteParticipants.forEach((p) => {
      if (p.identity.startsWith("v_")) n++;
    });
    setViewers(n);
  }, []);

  const pickVideo = useCallback((r: Room) => {
    // Prefer a screen share, then the host camera, then OBS.
    let best: RemoteTrack | null = null;
    let bestRank = 99;
    r.remoteParticipants.forEach((p) => {
      p.trackPublications.forEach((pub) => {
        if (pub.kind !== Track.Kind.Video || !pub.track) return;
        const rank = pub.source === Track.Source.ScreenShare ? 0 : pub.source === Track.Source.Camera ? 1 : 2;
        if (rank < bestRank) {
          best = pub.track as RemoteTrack;
          bestRank = rank;
        }
      });
    });
    setVideoTrack(best);
  }, []);

  // ----- Join when live -----
  useEffect(() => {
    if (status !== "live" || phase !== "waiting" || joiningRef.current) return;
    // A ref, not effect cleanup, guards the in-flight join: setting "joining" re-runs this effect.
    joiningRef.current = true;
    const cancelled = () => unmountedRef.current;
    setPhase("joining");
    (async () => {
      try {
        const res = await fetch(`/api/public/watch/${slug}/join`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name }),
        });
        const body = (await res.json().catch(() => ({}))) as {
          wsUrl?: string;
          token?: string;
          viewerId?: string;
          pingKey?: string;
          chatEnabled?: boolean;
          error?: string;
          message?: string;
        };
        if (cancelled()) return;
        if (!res.ok || !body.wsUrl || !body.token) {
          if (body.error === "full") return setPhase("full");
          if (body.error === "not_live") {
            setStatus("idle");
            return setPhase("waiting");
          }
          if (body.error === "locked") return window.location.reload();
          setErrorMsg(body.message ?? "Couldn't load the stream.");
          return setPhase("error");
        }
        pingRef.current = { viewerId: body.viewerId!, pingKey: body.pingKey! };
        setCanChat(!!body.chatEnabled);

        const r = new Room({ adaptiveStream: true, dynacast: true });
        r.on(RoomEvent.TrackSubscribed, (track) => {
          if (track.kind === Track.Kind.Audio) {
            const el = track.attach();
            el.muted = mutedRef.current;
            audioEls.current.set(track.sid ?? String(audioEls.current.size), el);
            document.body.appendChild(el);
          }
          pickVideo(r);
        });
        r.on(RoomEvent.TrackUnsubscribed, (track) => {
          if (track.kind === Track.Kind.Audio) {
            track.detach().forEach((el) => el.remove());
            audioEls.current.delete(track.sid ?? "");
          }
          pickVideo(r);
        });
        r.on(RoomEvent.ParticipantConnected, () => countViewers(r));
        r.on(RoomEvent.ParticipantDisconnected, () => {
          countViewers(r);
          pickVideo(r);
        });
        r.on(RoomEvent.Reconnecting, () => setPhase("reconnecting"));
        r.on(RoomEvent.Reconnected, () => setPhase("watching"));
        r.on(RoomEvent.Disconnected, (reason) => {
          audioEls.current.forEach((el) => el.remove());
          audioEls.current.clear();
          roomRef.current = null;
          setRoom(null);
          setVideoTrack(null);
          if (reason === DisconnectReason.ROOM_DELETED || reason === DisconnectReason.ROOM_CLOSED) {
            setStatus("ended");
            setPhase("ended");
          } else {
            // Network trouble: go back to polling and rejoin if still live.
            setPhase("waiting");
            setStatus("idle");
          }
        });
        await r.connect(body.wsUrl, body.token);
        if (cancelled()) {
          r.disconnect();
          return;
        }
        roomRef.current = r;
        setRoom(r);
        countViewers(r);
        pickVideo(r);
        setPhase("watching");
      } catch (err) {
        if (cancelled()) return;
        console.error("[player] join failed", err);
        setErrorMsg("Couldn't connect to the stream. Check your connection and try again.");
        setPhase("error");
      } finally {
        joiningRef.current = false;
      }
    })();
  }, [status, phase, slug, name, pickVideo, countViewers]);

  // ----- Attach video -----
  useEffect(() => {
    const el = videoEl.current;
    if (!el || !videoTrack) return;
    videoTrack.attach(el);
    return () => {
      videoTrack.detach(el);
    };
  }, [videoTrack]);

  // ----- Watch-time pings -----
  useEffect(() => {
    if (phase !== "watching") return;
    const ping = () => {
      const p = pingRef.current;
      if (!p) return;
      void fetch("/api/public/viewer/ping", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(p),
        keepalive: true,
      }).catch(() => {});
    };
    const id = setInterval(ping, 30_000);
    return () => {
      clearInterval(id);
      ping();
    };
  }, [phase]);

  useEffect(() => {
    unmountedRef.current = false; // React dev mode mounts twice
    return () => {
      unmountedRef.current = true;
      roomRef.current?.disconnect();
    };
  }, []);

  async function toggleSound() {
    const next = !muted;
    mutedRef.current = next;
    setMuted(next);
    audioEls.current.forEach((el) => {
      el.muted = next;
    });
    if (!next) await roomRef.current?.startAudio().catch(() => {});
  }

  function fullscreen() {
    const el = stageRef.current;
    if (!el) return;
    if (document.fullscreenElement) void document.exitFullscreen();
    else if (el.requestFullscreen) void el.requestFullscreen();
    else
      (
        videoEl.current as HTMLVideoElement & {
          webkitEnterFullscreen?: () => void;
        }
      )?.webkitEnterFullscreen?.();
  }

  const watching = phase === "watching" || phase === "reconnecting";
  const showReplay = !!replay && !watching && phase !== "joining" && (phase === "ended" || status === "ended");

  const heading = (
    <div className="flex items-start gap-3">
      <span
        aria-hidden
        className="grid size-11 shrink-0 place-items-center rounded-full bg-gradient-to-br from-live to-amber-500 text-base font-bold text-white uppercase shadow-lg shadow-live/20"
      >
        {hostName.trim().charAt(0) || "?"}
      </span>
      <div className="grid min-w-0 gap-0.5">
        <h1 className="text-xl font-semibold tracking-tight break-words sm:text-2xl">{title}</h1>
        <p className="text-sm text-white/60">
          Hosted by <span className="text-white/85">{hostName}</span>
          {showReplay && replay && (
            <>
              {" "}
              · Streamed{" "}
              {new Date(replay.recordedAt).toLocaleDateString(undefined, {
                dateStyle: "medium",
              })}
            </>
          )}
        </p>
      </div>
    </div>
  );

  if (showReplay) {
    return (
      <div className="grid gap-5">
        <div className="relative isolate">
          <div className="il-stage-glow opacity-60" aria-hidden />
          <div className="relative overflow-hidden rounded-2xl bg-black shadow-2xl ring-1 shadow-black/50 ring-white/10">
            <video
              src={replay.url}
              controls
              playsInline
              preload="metadata"
              poster={thumbnailUrl ?? undefined}
              className="aspect-video w-full bg-black"
            />
            <span className="pointer-events-none absolute top-3 left-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold tracking-wider text-white backdrop-blur">
              REPLAY
            </span>
          </div>
        </div>
        {heading}
        <p className="text-xs text-white/50">This page switches to the live stream automatically if the host goes live again.</p>
      </div>
    );
  }

  // Before the host goes live, the page is the invitation. Polling above still runs, so it
  // switches to the stream on its own.
  if (invitation && phase === "waiting" && status === "idle") return <>{invitation}</>;

  const waitIcon = (icon: React.ReactNode, ping = false) => (
    <div className="relative mb-1 grid size-16 place-items-center rounded-full border border-white/15 bg-white/[0.06] backdrop-blur">
      {ping && <span className="il-ping" aria-hidden />}
      {icon}
    </div>
  );

  return (
    <div className={cn("grid gap-6", chatEnabled && "lg:grid-cols-[1fr_340px]")}>
      <div className="grid content-start gap-5">
        <div className="relative isolate">
          <div className={cn("il-stage-glow", !watching && "opacity-70")} aria-hidden />
          <div
            ref={stageRef}
            className={cn(
              "group relative flex items-center justify-center overflow-hidden rounded-2xl bg-neutral-900 shadow-2xl ring-1 shadow-black/50 ring-white/10",
              // Waiting screens (countdown, messages) may need more height than 16:9 on phones.
              watching && videoTrack ? "aspect-video" : "min-h-72 py-12 sm:aspect-video sm:py-0",
            )}
          >
            {thumbnailUrl && !watching && (
              // eslint-disable-next-line @next/next/no-img-element -- user-uploaded thumbnail
              <img src={thumbnailUrl} alt="" className="absolute inset-0 size-full scale-105 object-cover opacity-25 blur-sm" />
            )}
            {!watching && (
              <div
                aria-hidden
                className="absolute inset-0 bg-[radial-gradient(80%_70%_at_50%_100%,oklch(0.63_0.24_29/0.25),transparent_70%)]"
              />
            )}
            <video
              ref={videoEl}
              autoPlay
              playsInline
              muted
              className={cn("absolute inset-0 size-full bg-black object-contain", !(watching && videoTrack) && "invisible")}
            />

            {!watching || !videoTrack ? (
              <div className="relative grid justify-items-center gap-3 px-6 text-center text-white" aria-live="polite">
                {phase === "joining" ? (
                  <>
                    {waitIcon(<Loader2 className="size-7 animate-spin" aria-hidden />)}
                    <p className="text-lg font-medium">Joining the stream…</p>
                  </>
                ) : watching ? (
                  <>
                    {waitIcon(<Loader2 className="size-7 animate-spin" aria-hidden />)}
                    <p className="text-lg font-medium">Waiting for the host&apos;s video…</p>
                  </>
                ) : phase === "ended" || status === "ended" ? (
                  <>
                    {waitIcon(<Heart className="size-7 text-amber-300" aria-hidden />)}
                    <p className="font-serif text-3xl italic sm:text-4xl">Thanks for being there</p>
                    <p className="max-w-sm text-sm text-white/70">
                      This stream has ended. This page will update if the host goes live again.
                    </p>
                  </>
                ) : phase === "full" ? (
                  <>
                    {waitIcon(<Eye className="size-7" aria-hidden />, true)}
                    <p className="text-lg font-medium">This stream is full right now</p>
                    <p className="max-w-sm text-sm text-white/70">We&apos;ll keep trying. A spot usually opens up soon.</p>
                  </>
                ) : phase === "error" ? (
                  <>
                    {waitIcon(<WifiOff className="size-7" aria-hidden />)}
                    <p className="text-lg font-medium">Something went wrong</p>
                    <p className="max-w-sm text-sm text-white/70">{errorMsg}</p>
                    <Button
                      size="sm"
                      onClick={() => setPhase("waiting")}
                      className="mt-1 rounded-full bg-white text-neutral-950 hover:bg-white/90"
                    >
                      Try again
                    </Button>
                  </>
                ) : (
                  <>
                    {guestName ? (
                      <p className="text-xs font-semibold tracking-[0.2em] text-amber-300/90 uppercase">Welcome, {guestName}</p>
                    ) : (
                      <p className="text-xs font-semibold tracking-[0.2em] text-amber-300/90 uppercase">
                        You&apos;re in the right place
                      </p>
                    )}
                    {schedule ? (
                      <>
                        <p className="font-serif text-3xl italic sm:text-4xl">Starting soon</p>
                        <Countdown startsAt={schedule.startsAt} />
                        <div className="flex flex-wrap justify-center gap-2 pt-1">
                          <a
                            href={schedule.googleUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium transition-colors hover:bg-white/20"
                          >
                            <CalendarPlus className="size-3.5" aria-hidden /> Google Calendar
                          </a>
                          <a
                            href={schedule.icsUrl}
                            className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/10 px-3.5 py-1.5 text-xs font-medium transition-colors hover:bg-white/20"
                          >
                            <CalendarPlus className="size-3.5" aria-hidden /> Apple / Outlook
                          </a>
                        </div>
                      </>
                    ) : (
                      <>
                        {waitIcon(<Radio className="size-7 text-amber-300" aria-hidden />, true)}
                        <p className="font-serif text-3xl italic sm:text-4xl">Waiting for the host</p>
                      </>
                    )}
                    <p className="max-w-sm text-sm text-white/60">
                      Keep this page open. The stream starts here on its own when the host goes live.
                    </p>
                  </>
                )}
              </div>
            ) : null}

            {watching && (
              <>
                <div className="absolute top-3 left-3 flex items-center gap-2 text-xs font-semibold text-white">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-live px-2.5 py-1 shadow-lg shadow-live/30">
                    <span className="size-1.5 rounded-full bg-white motion-safe:animate-pulse" aria-hidden /> LIVE
                  </span>
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-black/60 px-2.5 py-1 backdrop-blur"
                    aria-label={`${viewers} watching`}
                  >
                    <Eye className="size-3.5" aria-hidden /> {viewers}
                  </span>
                  {phase === "reconnecting" && (
                    <span className="rounded-full bg-black/60 px-2.5 py-1 backdrop-blur">Reconnecting…</span>
                  )}
                </div>
                {videoTrack && muted && (
                  <button
                    onClick={toggleSound}
                    className="absolute inset-0 flex items-end justify-center pb-6 text-white sm:items-center sm:pb-0"
                  >
                    <span className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-neutral-950 shadow-xl transition-transform hover:scale-105 motion-reduce:hover:scale-100">
                      <VolumeX className="size-4" aria-hidden /> Tap for sound
                    </span>
                  </button>
                )}
                <div className="absolute right-3 bottom-3 flex gap-2">
                  <Button
                    size="icon"
                    variant="secondary"
                    onClick={toggleSound}
                    aria-label={muted ? "Unmute" : "Mute"}
                    className="rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80"
                  >
                    {muted ? <VolumeX aria-hidden /> : <Volume2 aria-hidden />}
                  </Button>
                  <Button
                    size="icon"
                    variant="secondary"
                    onClick={fullscreen}
                    aria-label="Full screen"
                    className="rounded-full bg-black/60 text-white backdrop-blur hover:bg-black/80"
                  >
                    <Maximize aria-hidden />
                  </Button>
                </div>
              </>
            )}
          </div>
        </div>

        {heading}
      </div>

      {chatEnabled && (
        <ChatPanel room={room} canSend={canChat} selfName={name} dark className="h-[380px] lg:h-auto lg:max-h-[600px]" />
      )}
    </div>
  );
}
