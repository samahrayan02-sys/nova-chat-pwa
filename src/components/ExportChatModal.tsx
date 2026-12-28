import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  FileCode2,
  FileJson,
  FileText,
  Share2,
  X,
} from 'lucide-react';
import type { ChatSession } from '../types';
import type { TranslationStrings } from '../i18n/languages';
import {
  copyTextSafely,
  downloadExportFile,
  formatConversationAsJson,
  formatConversationAsMarkdown,
  formatConversationAsTxt,
  shareOrCopyText,
} from '../lib/exportShare';

interface ExportChatModalProps {
  isOpen: boolean;
  onClose: () => void;
  session: ChatSession | null;
  t: TranslationStrings;
  isRtl?: boolean;
  onFeedback: (message: string) => void;
}

export const ExportChatModal: React.FC<ExportChatModalProps> = ({
  isOpen,
  onClose,
  session,
  t,
  isRtl = false,
  onFeedback,
}) => {
  const [copiedFull, setCopiedFull] = useState(false);

  if (!isOpen || !session) return null;

  const handleExport = (ext: 'txt' | 'md' | 'json') => {
    if (ext === 'txt') {
      downloadExportFile(session.title, 'txt', formatConversationAsTxt(session), 'text/plain');
    } else if (ext === 'md') {
      downloadExportFile(
        session.title,
        'md',
        formatConversationAsMarkdown(session),
        'text/markdown',
      );
    } else {
      downloadExportFile(
        session.title,
        'json',
        formatConversationAsJson(session),
        'application/json',
      );
    }
    onFeedback(t.exportSuccessNotice.replace('{fmt}', ext.toUpperCase()));
    onClose();
  };

  const handleShareConversation = async () => {
    const md = formatConversationAsMarkdown(session);
    const result = await shareOrCopyText({
      title: `${session.title} — Nova Chat`,
      text: md,
    });
    if (result === 'shared') {
      onFeedback(t.sharedNotice);
      onClose();
    } else if (result === 'copied') {
      onFeedback(t.copiedFullNotice);
      onClose();
    } else if (result === 'failed') {
      onFeedback(t.shareFailedNotice);
    }
  };

  const handleCopyFull = async () => {
    const txt = formatConversationAsMarkdown(session);
    const ok = await copyTextSafely(txt);
    if (ok) {
      setCopiedFull(true);
      onFeedback(t.copiedFullNotice);
      window.setTimeout(() => setCopiedFull(false), 1800);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 p-0 sm:p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full sm:max-w-md rounded-t-2xl sm:rounded-2xl border border-white/[0.12] bg-[#12151B] shadow-2xl safe-pb"
        role="dialog"
        aria-modal="true"
        aria-label={t.exportShareTitle}
        onClick={(e) => e.stopPropagation()}
        dir={isRtl ? 'rtl' : 'ltr'}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/[0.08] px-5 py-4">
          <div className="min-w-0">
            <h2 className="font-display text-base font-semibold text-white truncate">
              {t.exportShareTitle}
            </h2>
            <p className="mt-0.5 text-xs text-[#9AA0A6] truncate">
              {session.title} · {session.messages.length}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.close}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#9AA0A6] hover:bg-white/[0.08] hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Actions */}
        <div className="p-5 space-y-2.5">
          <button
            type="button"
            onClick={() => void handleShareConversation()}
            className="flex w-full items-center justify-between rounded-xl bg-[#8AB4F8] px-4 py-3 text-sm font-semibold text-[#0B0D10] transition-colors hover:bg-[#A6C7FA] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              <Share2 className="h-4 w-4" />
              <span>{t.shareConversation}</span>
            </span>
            <span className="text-[11px] font-medium opacity-80">Web Share</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyFull()}
            className="flex w-full items-center justify-between rounded-xl border border-white/[0.1] bg-white/[0.04] px-4 py-3 text-sm font-medium text-white transition-colors hover:bg-white/[0.08] cursor-pointer"
          >
            <span className="flex items-center gap-2.5">
              {copiedFull ? (
                <Check className="h-4 w-4 text-emerald-400" />
              ) : (
                <Copy className="h-4 w-4 text-[#8AB4F8]" />
              )}
              <span>{copiedFull ? t.copied : t.copyConversation}</span>
            </span>
            <span className="text-[11px] text-[#9AA0A6]">Markdown</span>
          </button>

          <div className="pt-2">
            <div className="mb-2 text-[11px] font-medium uppercase tracking-wider text-[#6E7681]">
              {t.downloadFileLabel}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => handleExport('md')}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-3 text-xs font-medium text-[#E8EAED] transition-colors hover:border-[#8AB4F8]/50 hover:bg-white/[0.05] cursor-pointer"
              >
                <FileCode2 className="h-4 w-4 text-[#8AB4F8]" />
                <span>.MD</span>
              </button>

              <button
                type="button"
                onClick={() => handleExport('txt')}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-3 text-xs font-medium text-[#E8EAED] transition-colors hover:border-[#8AB4F8]/50 hover:bg-white/[0.05] cursor-pointer"
              >
                <FileText className="h-4 w-4 text-emerald-400" />
                <span>.TXT</span>
              </button>

              <button
                type="button"
                onClick={() => handleExport('json')}
                className="flex flex-col items-center gap-1.5 rounded-xl border border-white/[0.1] bg-[#0B0D10] px-3 py-3 text-xs font-medium text-[#E8EAED] transition-colors hover:border-[#8AB4F8]/50 hover:bg-white/[0.05] cursor-pointer"
              >
                <FileJson className="h-4 w-4 text-amber-300" />
                <span>.JSON</span>
              </button>
            </div>
          </div>

          <p className="pt-1 flex items-center gap-1.5 text-[11px] text-[#6E7681]">
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>{t.offlineExportHint}</span>
          </p>
        </div>
      </div>
    </div>
  );
};
