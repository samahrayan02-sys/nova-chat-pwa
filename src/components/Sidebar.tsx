import { useState } from 'react';
import {
  MessageSquare,
  PanelLeftClose,
  Plus,
  Search,
  Settings,
  Trash2,
  User,
} from 'lucide-react';
import type { ActiveView, ChatSession, UserSession } from '../types';
import type { TranslationStrings } from '../i18n/languages';
import { NovaEmblem } from './NovaEmblem';
import { PWAInstallButton } from './PWAInstallButton';

interface SidebarProps {
  t: TranslationStrings;
  isOpen: boolean;
  onCloseMobile: () => void;
  activeView: ActiveView;
  onSelectView: (view: ActiveView) => void;
  sessions: ChatSession[];
  activeChatId: string | null;
  onNewChat: () => void;
  onSelectChat: (id: string) => void;
  onDeleteChat: (id: string) => void;
  onOpenSettings: () => void;
  onOpenAccount: () => void;
  userSession: UserSession | null;
  hasApiKey: boolean;
  draftChatIds?: Set<string>;
  queuedCountByChat?: Record<string, number>;
}

export function Sidebar({
  t,
  isOpen,
  onCloseMobile,
  activeView,
  onSelectView,
  sessions,
  activeChatId,
  onNewChat,
  onSelectChat,
  onDeleteChat,
  onOpenSettings,
  onOpenAccount,
  userSession,
  hasApiKey,
  draftChatIds,
  queuedCountByChat,
}: SidebarProps) {
  const [searchQuery, setSearchQuery] = useState('');

  const filtered = sessions.filter((s) =>
    s.title.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  const sidebarContent = (
    <aside className="safe-pt safe-pb flex h-full w-[272px] shrink-0 flex-col border-e border-white/[0.08] bg-[#101318]">
      {/* Brand header */}
      <div className="flex items-center justify-between px-4 pt-4 pb-3">
        <button
          type="button"
          onClick={() => {
            onSelectView('chat');
            onNewChat();
            onCloseMobile();
          }}
          className="flex items-center gap-2.5 text-start cursor-pointer group"
        >
          <NovaEmblem size={28} />
          <span className="font-display text-[15px] font-semibold tracking-tight text-white whitespace-nowrap">
            {t.appName}
          </span>
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close sidebar"
          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9AA0A6] transition-colors hover:bg-white/[0.06] hover:text-white lg:hidden cursor-pointer"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
      </div>

      {/* Primary actions */}
      <div className="space-y-1 px-3 pb-3">
        <button
          type="button"
          onClick={() => {
            onSelectView('chat');
            onNewChat();
            onCloseMobile();
          }}
          className="flex w-full items-center gap-2.5 rounded-xl bg-white/[0.06] px-3 py-2.5 text-[13.5px] font-medium text-white transition-colors hover:bg-white/[0.11] cursor-pointer whitespace-nowrap"
        >
          <Plus className="h-4 w-4 text-[#8AB4F8] shrink-0" />
          <span className="truncate">{t.newChat}</span>
        </button>
      </div>

      {/* History search */}
      {sessions.length > 3 && (
        <div className="px-3 pb-2">
          <div className="flex items-center gap-2 rounded-lg border border-white/[0.07] bg-white/[0.025] px-2.5 py-1.5">
            <Search className="h-3.5 w-3.5 text-[#6E7681] shrink-0" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.chatHistory}
              className="w-full bg-transparent text-xs text-[#E8EAED] placeholder:text-[#6E7681] focus:outline-none"
            />
          </div>
        </div>
      )}

      {/* History list */}
      <div className="flex-1 overflow-y-auto px-3 py-1">
        <div className="px-2 pb-1.5 pt-2 text-[11.5px] font-medium text-[#6E7681]">
          {t.chatHistory}
        </div>
        {filtered.length === 0 ? (
          <p className="px-2 py-3 text-xs leading-relaxed text-[#6E7681]">
            {t.noHistory}
          </p>
        ) : (
          <div className="space-y-0.5">
            {filtered.map((session) => {
              const isActive = activeView === 'chat' && session.id === activeChatId;
              const hasDraft = draftChatIds?.has(session.id) ?? false;
              const queuedCount = queuedCountByChat?.[session.id] ?? 0;
              return (
                <div
                  key={session.id}
                  className={`group flex items-center justify-between gap-1 rounded-lg px-2.5 py-2 text-[13px] transition-colors ${
                    isActive
                      ? 'bg-white/[0.08] text-white'
                      : 'text-[#B4BAC2] hover:bg-white/[0.045] hover:text-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectView('chat');
                      onSelectChat(session.id);
                      onCloseMobile();
                    }}
                    className="flex min-w-0 flex-1 items-center gap-2 text-start cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0 text-[#6E7681]" />
                    <span className="truncate">{session.title}</span>
                    {queuedCount > 0 && (
                      <span className="shrink-0 rounded bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-medium text-amber-300 tabular-nums">
                        {queuedCount}
                      </span>
                    )}
                    {hasDraft && queuedCount === 0 && (
                      <span className="shrink-0 text-[10px] font-medium text-[#8AB4F8]">
                        {t.draftSaved}
                      </span>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onDeleteChat(session.id);
                    }}
                    aria-label={t.deleteChat}
                    className="hidden h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#6E7681] transition-colors hover:bg-white/10 hover:text-red-400 group-hover:flex cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Footer controls */}
      <div className="border-t border-white/[0.08] p-3 space-y-1">
        <PWAInstallButton
          label={t.installApp}
          iosGuideTitle={t.installApp}
          iosStep1={t.iosInstallStep1}
          iosStep2={t.iosInstallStep2}
        />
        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13.5px] font-medium text-[#C4C9D0] transition-colors hover:bg-white/[0.06] hover:text-white cursor-pointer"
        >
          <span className="flex items-center gap-2.5 truncate">
            <Settings className="h-4 w-4 shrink-0" />
            <span className="truncate">{t.settings}</span>
          </span>
          {!hasApiKey && (
            <span className="text-[11px] font-normal text-amber-400 whitespace-nowrap shrink-0">
              API Key
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenAccount();
            onCloseMobile();
          }}
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-start transition-colors hover:bg-white/[0.06] cursor-pointer"
        >
          {userSession?.avatarUrl ? (
            <img
              src={userSession.avatarUrl}
              alt={userSession.name}
              referrerPolicy="no-referrer"
              className="h-6 w-6 rounded-full object-cover shrink-0"
            />
          ) : (
            <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/[0.08] text-[#9AA0A6]">
              <User className="h-3.5 w-3.5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <div className="truncate text-[13px] font-medium text-[#E8EAED]">
              {!userSession || userSession.mode === 'guest' ? t.guestLabel : userSession.name}
            </div>
            <div className="truncate text-[11px] text-[#6E7681]">
              {userSession?.provider === 'google'
                ? 'Google'
                : userSession?.mode === 'oauth'
                ? 'GitHub OAuth'
                : t.localSession}
            </div>
          </div>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop sidebar */}
      <div className="hidden h-full lg:block">{sidebarContent}</div>

      {/* Mobile overlay drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-[2px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
