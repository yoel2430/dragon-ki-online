import { useEffect, useMemo, useRef, useState } from 'react';
import { MessageSquare, Send, ChevronDown, ChevronUp, Globe, MapPin, Shield } from 'lucide-react';
import type { ChatChannel, ChatMessage, RaceId } from '../shared/types.ts';

interface PlayerChatPanelProps {
  messages: ChatMessage[];
  currentPlayerId: string;
  currentZoneId: string;
  hasClan: boolean;
  mobileMode: boolean;
  chatScale?: number;
  panelOpacity?: number;
  chatKey?: string;
  onSend: (channel: ChatChannel, text: string) => boolean;
}

const RACE_DOT: Record<RaceId, string> = {
  saiyan: 'bg-amber-400',
  namekiano: 'bg-emerald-400',
  terricola: 'bg-sky-400',
};

const CHANNEL_META: Record<
  ChatChannel,
  { label: string; badgeClass: string; activeTabClass: string; placeholder: string }
> = {
  global: {
    label: 'Global',
    badgeClass: 'text-amber-300',
    activeTabClass: 'bg-amber-500/25 text-amber-200 border-amber-400/50',
    placeholder: 'Habla con todo el servidor...',
  },
  zone: {
    label: 'Zona',
    badgeClass: 'text-sky-300',
    activeTabClass: 'bg-sky-500/25 text-sky-200 border-sky-400/50',
    placeholder: 'Habla en esta zona...',
  },
  clan: {
    label: 'Clan',
    badgeClass: 'text-emerald-300',
    activeTabClass: 'bg-emerald-500/25 text-emerald-200 border-emerald-400/50',
    placeholder: 'Mensaje para tu clan...',
  },
};

function formatClockTime(ts: number): string {
  const d = new Date(ts);
  return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}

export function PlayerChatPanel({
  messages,
  currentPlayerId,
  currentZoneId,
  hasClan,
  mobileMode,
  chatScale = 1,
  panelOpacity = 1,
  chatKey = 'Enter',
  onSend,
}: PlayerChatPanelProps) {
  const [channel, setChannel] = useState<ChatChannel>('global');
  const [collapsed, setCollapsed] = useState(true);
  const [draft, setDraft] = useState('');
  const [unread, setUnread] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const listRef = useRef<HTMLDivElement | null>(null);
  const lastSeenCountRef = useRef(messages.length);

  // If player leaves clan while on clan tab, fall back to global
  useEffect(() => {
    if (channel === 'clan' && !hasClan) setChannel('global');
  }, [channel, hasClan]);

  const filtered = useMemo(() => {
    return messages.filter((m) => {
      if (channel === 'global') return m.channel === 'global';
      if (channel === 'zone') return m.channel === 'zone' && m.zoneId === currentZoneId;
      return m.channel === 'clan';
    });
  }, [messages, channel, currentZoneId]);

  useEffect(() => {
    if (collapsed && messages.length > lastSeenCountRef.current) {
      setUnread((u) => Math.min(99, u + (messages.length - lastSeenCountRef.current)));
    }
    lastSeenCountRef.current = messages.length;
  }, [messages.length, collapsed]);

  useEffect(() => {
    if (collapsed) return;
    setUnread(0);
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [filtered.length, collapsed, channel]);

  // Quick chat-focus shortcut on desktop when no input is focused
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code !== chatKey) return;
      const el = e.target as HTMLElement | null;
      const tag = el?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || el?.isContentEditable) return;
      if (document.querySelector('[role="dialog"]')) return;
      e.preventDefault();
      setCollapsed(false);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [chatKey]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const clean = draft.trim();
    if (!clean) {
      inputRef.current?.blur();
      return;
    }
    if (channel === 'clan' && !hasClan) return;
    const sent = onSend(channel, clean);
    if (sent) {
      setDraft('');
    }
  };

  const latest = messages[messages.length - 1];
  // Desktop: bottom-right strictly ABOVE the centered combat bar (bottom-4) and opposite Quest Tracker (bottom-24 left-4).
  // Mobile: compact pill between thumb controls above bottom skill strip when collapsed; centered near top when expanded.
  const collapsedPosClass = mobileMode
    ? 'bottom-[4.5rem] left-1/2 max-w-[min(58vw,240px)]'
    : 'bottom-24 right-4 w-[280px]';
  const expandedPosClass = mobileMode
    ? 'top-16 left-1/2 w-[min(86vw,300px)]'
    : 'bottom-24 right-4 w-[290px]';

  const scaleStyle = {
    transform: mobileMode ? `translateX(-50%) scale(${chatScale})` : `scale(${chatScale})`,
    opacity: panelOpacity,
  };
  const originClass = mobileMode
    ? collapsed
      ? 'origin-bottom'
      : 'origin-top'
    : 'origin-bottom-right';

  if (collapsed) {
    return (
      <div className={`pointer-events-auto fixed z-30 ${originClass} ${collapsedPosClass}`} style={scaleStyle}>
        <button
          type="button"
          onClick={() => {
            setCollapsed(false);
            setUnread(0);
          }}
          className="flex w-full items-center gap-2 rounded-xl border border-white/15 bg-slate-950/72 px-3 py-1.5 text-left text-xs text-slate-200 shadow-lg backdrop-blur-md transition hover:border-amber-400/50 hover:bg-slate-900/85"
        >
          <MessageSquare className="h-3.5 w-3.5 shrink-0 text-amber-300" />
          <span className="truncate font-medium text-slate-300">
            {latest ? (
              <>
                <span className={CHANNEL_META[latest.channel].badgeClass}>
                  {latest.senderName}:
                </span>{' '}
                {latest.text}
              </>
            ) : (
              'Chat de jugadores'
            )}
          </span>
          {unread > 0 && (
            <span className="ml-auto shrink-0 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-slate-950">
              {unread}
            </span>
          )}
          <ChevronUp className="ml-auto h-3.5 w-3.5 shrink-0 text-slate-400" />
        </button>
      </div>
    );
  }

  return (
    <div
      className={`pointer-events-auto fixed z-40 flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/78 shadow-2xl backdrop-blur-md ${originClass} ${expandedPosClass}`}
      style={scaleStyle}
    >
      {/* Header tabs */}
      <div className="flex items-center gap-1 border-b border-white/10 bg-slate-950/60 px-2 py-1.5">
        {(['global', 'zone', 'clan'] as ChatChannel[]).map((ch) => {
          const disabled = ch === 'clan' && !hasClan;
          const active = channel === ch;
          return (
            <button
              key={ch}
              type="button"
              disabled={disabled}
              onClick={() => setChannel(ch)}
              title={disabled ? 'Únete a un clan para chatear aquí' : CHANNEL_META[ch].label}
              className={`flex items-center gap-1 rounded-lg border px-2 py-0.5 text-[10px] font-bold tracking-wide transition ${
                active
                  ? CHANNEL_META[ch].activeTabClass
                  : disabled
                    ? 'cursor-not-allowed border-transparent text-slate-600'
                    : 'border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              {ch === 'global' && <Globe className="h-3 w-3" />}
              {ch === 'zone' && <MapPin className="h-3 w-3" />}
              {ch === 'clan' && <Shield className="h-3 w-3" />}
              {CHANNEL_META[ch].label}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => setCollapsed(true)}
          title="Minimizar chat"
          className="ml-auto rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-white"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Message list */}
      <div
        ref={listRef}
        className={`flex flex-col gap-1 overflow-y-auto px-2.5 py-2 text-[11px] leading-snug ${
          mobileMode ? 'max-h-[120px] min-h-[82px]' : 'max-h-[155px] min-h-[104px]'
        }`}
      >
        {filtered.length === 0 ? (
          <div className="my-auto text-center text-[10px] text-slate-500">
            No hay mensajes en {CHANNEL_META[channel].label}. ¡Saluda!
          </div>
        ) : (
          filtered.map((m) => {
            const isSelf = m.senderId === currentPlayerId;
            return (
              <div key={m.id} className="break-words text-slate-100">
                <span className="mr-1 text-[9px] text-slate-500">
                  {formatClockTime(m.timestamp)}
                </span>
                <span
                  className={`mr-1 inline-block h-1.5 w-1.5 rounded-full align-middle ${RACE_DOT[m.senderRace]}`}
                />
                {m.clanTag && (
                  <span className="mr-1 text-[10px] font-semibold text-emerald-300">
                    [{m.clanTag}]
                  </span>
                )}
                <span
                  className={`mr-1 font-bold ${
                    m.supremeTitle
                      ? 'text-yellow-300'
                      : isSelf
                        ? 'text-amber-200'
                        : CHANNEL_META[m.channel].badgeClass
                  }`}
                >
                  {m.senderName}:
                </span>
                <span className="text-slate-100/95">{m.text}</span>
              </div>
            );
          })
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-1.5 border-t border-white/10 bg-slate-950/70 px-2 py-1.5"
      >
        <input
          ref={inputRef}
          type="text"
          value={draft}
          maxLength={160}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            e.stopPropagation();
            if (e.key === 'Escape') {
              setDraft('');
              e.currentTarget.blur();
            }
          }}
          placeholder={CHANNEL_META[channel].placeholder}
          className="min-w-0 flex-1 rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1 text-[11px] text-white placeholder-slate-500 outline-none transition focus:border-amber-400/60"
        />
        <button
          type="submit"
          disabled={!draft.trim()}
          title="Enviar mensaje"
          className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-amber-500 text-slate-950 transition hover:bg-amber-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          <Send className="h-3 w-3" />
        </button>
      </form>
    </div>
  );
}
