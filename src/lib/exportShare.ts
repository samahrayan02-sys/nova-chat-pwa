import type { ChatMessage, ChatSession } from '../types';

function sanitizeFilename(title: string): string {
  const cleaned = title
    .replace(/[<>:"/\\|?*\x00-\x1f]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .slice(0, 48);
  return cleaned || 'nova-chat-export';
}

function getEffectiveMessageText(msg: ChatMessage): string {
  if (msg.viewMode === 'positive' && msg.positiveContent) {
    return msg.positiveContent;
  }
  return msg.content || (msg.error ? `[Notice] ${msg.error.message}` : '');
}

export function formatConversationAsTxt(session: ChatSession): string {
  const exportedDate = new Date().toLocaleString();
  const lines: string[] = [
    '========================================',
    `Nova Chat — ${session.title}`,
    `Exported: ${exportedDate}`,
    `Messages: ${session.messages.length}`,
    'Developed by Rayan Samah | Zynex AI (Independent AI Project)',
    '========================================',
    '',
  ];

  for (const msg of session.messages) {
    const roleLabel = msg.role === 'user' ? 'You' : 'Nova Chat';
    const time = new Date(msg.createdAt).toLocaleString();
    lines.push(`[${roleLabel}] (${time})`);
    if (msg.attachment) {
      lines.push(`Attachment: ${msg.attachment.name}`);
    }
    const text = getEffectiveMessageText(msg);
    if (text) lines.push(text);
    lines.push('');
    lines.push('----------------------------------------');
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

export function formatConversationAsMarkdown(session: ChatSession): string {
  const exportedDate = new Date().toISOString();
  const lines: string[] = [
    `# ${session.title}`,
    '',
    `> Exported from **Nova Chat** (Developed by Rayan Samah | Zynex AI · Independent AI Project) on \`${exportedDate}\``,
    '',
    '---',
    '',
  ];

  for (const msg of session.messages) {
    const roleLabel = msg.role === 'user' ? '### You' : '### Nova Chat';
    const modelTag = msg.role === 'assistant' && msg.model ? ` · \`${msg.model}\`` : '';
    const time = new Date(msg.createdAt).toLocaleString();
    lines.push(`${roleLabel}${modelTag}`);
    lines.push(`*${time}*`);
    lines.push('');
    if (msg.attachment) {
      lines.push(`> 📎 Attachment: **${msg.attachment.name}**`);
      lines.push('');
    }
    const text = getEffectiveMessageText(msg);
    if (text) {
      lines.push(text);
      lines.push('');
    }
    lines.push('---');
    lines.push('');
  }

  return lines.join('\n').trim() + '\n';
}

export function formatConversationAsJson(session: ChatSession): string {
  return JSON.stringify(
    {
      app: 'Nova Chat',
      developer: 'Rayan Samah | Zynex AI',
      projectType: 'Independent AI Project',
      exportedAt: new Date().toISOString(),
      conversation: {
        id: session.id,
        title: session.title,
        createdAt: session.createdAt,
        updatedAt: session.updatedAt,
        messages: session.messages.map((m) => ({
          id: m.id,
          role: m.role,
          content: getEffectiveMessageText(m),
          createdAt: m.createdAt,
          model: m.model,
          provider: m.provider,
          attachment: m.attachment
            ? { name: m.attachment.name, kind: m.attachment.kind, mimeType: m.attachment.mimeType }
            : undefined,
        })),
      },
    },
    null,
    2,
  );
}

export function downloadExportFile(
  sessionTitle: string,
  ext: 'txt' | 'md' | 'json',
  content: string,
  mimeType: string,
): void {
  const filename = `${sanitizeFilename(sessionTitle)}-${new Date().toISOString().slice(0, 10)}.${ext}`;
  const blob = new Blob([content], { type: `${mimeType};charset=utf-8` });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export async function shareOrCopyText(params: {
  title: string;
  text: string;
  fileName?: string;
  mimeType?: string;
}): Promise<'shared' | 'copied' | 'cancelled' | 'failed'> {
  const { title, text, fileName, mimeType = 'text/plain' } = params;

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      // Try file share first if requested and supported (great for Android TWA/Chrome)
      if (fileName && typeof File !== 'undefined' && typeof navigator.canShare === 'function') {
        const file = new File([text], fileName, { type: mimeType });
        if (navigator.canShare({ files: [file] })) {
          await navigator.share({ title, files: [file] });
          return 'shared';
        }
      }
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return 'cancelled';
      }
      // Fall through to clipboard fallback if Web Share fails
    }
  }

  const copied = await copyTextSafely(text);
  return copied ? 'copied' : 'failed';
}
