import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUpRight,
  BookOpen,
  Check,
  Copy,
  FileText,
  Scale,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { AI_CONVERSATIONS, MATTERS, MATTERS_BY_ID } from '@/data';
import type { MatterId } from '@/types/legal';
import { useAppState } from '@/context/AppStateContext';
import { Badge, Button, Select } from '@/components/ui';
import { FormattedLegalText } from '@/components/ui/FormattedLegalText';
import { EASE_OUT_EXPO } from '@/lib/motion';
import { cn, copyToClipboard } from '@/lib/utils';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: Array<{ label: string; reference?: string }>;
  timestamp: string;
}

const GENERAL_FALLBACK_ANSWER =
  'Based on Indian litigation practice and your active chamber docket, structure the submission around three pillars:\n\n' +
  '1. **Maintainability & Jurisdiction** — confirm statutory forum, limitation, and exhaustion of alternative remedies before arguing merits.\n' +
  '2. **Record Anchoring** — tie each factual assertion to a dated annexure, certified order, or affidavit page number so the Coram can follow effortlessly.\n' +
  '3. **Relief Precision** — narrow the interim prayer to what preserves status quo without inviting objections of granting final relief at the admission stage.\n\n' +
  'Switch the linked matter dropdown above if you want citations scoped to a specific case file.';

function nowTimeLabel() {
  return new Date().toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function AskAIPage() {
  const shouldReduceMotion = useReducedMotion();
  const { askAIContext, openMatterDrawer, navigate, toast } = useAppState();

  const [selectedMatterId, setSelectedMatterId] = useState<string>(
    askAIContext.matterId ?? ''
  );
  const [input, setInput] = useState<string>(askAIContext.initialPrompt ?? '');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (askAIContext.matterId !== undefined) {
      setSelectedMatterId(askAIContext.matterId ?? '');
    }
    if (askAIContext.initialPrompt) {
      setInput(askAIContext.initialPrompt);
    }
  }, [askAIContext.matterId, askAIContext.initialPrompt]);

  useEffect(() => {
    endRef.current?.scrollIntoView({
      behavior: shouldReduceMotion ? 'auto' : 'smooth',
      block: 'end',
    });
  }, [messages.length, isGenerating, shouldReduceMotion]);

  const linkedMatter = useMemo(
    () =>
      selectedMatterId && Object.prototype.hasOwnProperty.call(MATTERS_BY_ID, selectedMatterId)
        ? MATTERS_BY_ID[selectedMatterId as MatterId]
        : null,
    [selectedMatterId]
  );

  const sendPrompt = (rawPrompt: string) => {
    const prompt = rawPrompt.trim();
    if (!prompt || isGenerating) return;

    const userMsg: ChatMessage = {
      id: `usr-${Date.now()}`,
      role: 'user',
      content: prompt,
      timestamp: nowTimeLabel(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsGenerating(true);

    const matched =
      AI_CONVERSATIONS.find(
        (c) =>
          c.prompt.toLowerCase() === prompt.toLowerCase() ||
          (linkedMatter && c.matterId === linkedMatter.id)
      ) ??
      AI_CONVERSATIONS.find((c) =>
        prompt.toLowerCase().includes(c.title.split(' ')[0].toLowerCase())
      );

    window.setTimeout(
      () => {
        const assistantMsg: ChatMessage = {
          id: `ast-${Date.now() + 1}`,
          role: 'assistant',
          content: matched ? matched.response : GENERAL_FALLBACK_ANSWER,
          citations: matched
            ? matched.citations.map((cit) => ({ label: cit.label, reference: cit.reference }))
            : [
                {
                  label: linkedMatter
                    ? `${linkedMatter.filingNumber} (${linkedMatter.court})`
                    : 'Indian Statutory & eCourts Practice Index (Demo)',
                },
              ],
          timestamp: nowTimeLabel(),
        };
        setMessages((prev) => [...prev, assistantMsg]);
        setIsGenerating(false);
      },
      shouldReduceMotion ? 60 : 520
    );
  };

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      toast({ title: 'Response copied', variant: 'success', duration: 2000 });
      window.setTimeout(() => setCopiedId(null), 1800);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1040px] flex-col gap-6 min-h-[calc(100vh-140px)]">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-[28px] sm:text-[32px] font-medium tracking-[-0.02em] text-ink-primary leading-tight">
            Ask AI
          </h1>
          <p className="mt-1.5 text-sm text-ink-secondary">
            Matter-grounded legal research, precedent synthesis, and oral submission preparation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Select
            aria-label="Link a matter for context"
            value={selectedMatterId}
            onChange={(e) => setSelectedMatterId(e.target.value)}
            containerClassName="min-w-[240px] sm:w-72"
            options={[
              { value: '', label: 'General Indian Law Context' },
              ...MATTERS.map((m) => ({
                value: m.id,
                label: `${m.filingNumber} — ${m.shortTitle}`,
              })),
            ]}
          />
          <Button
            variant="outline"
            size="sm"
            leftIcon={<FileText className="h-3.5 w-3.5 text-ink-secondary" />}
            onClick={() => navigate('ai-drafting')}
          >
            AI Drafting
          </Button>
        </div>
      </div>

      {/* Linked matter pill */}
      {linkedMatter && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-subtle bg-surface px-4 py-3 text-xs">
          <div className="flex items-center gap-2.5 min-w-0">
            <Scale className="h-4 w-4 text-ink-muted shrink-0" />
            <span className="font-medium text-ink-primary truncate">{linkedMatter.title}</span>
            <Badge tone="neutral" size="xs" mono>
              {linkedMatter.filingNumber}
            </Badge>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => openMatterDrawer(linkedMatter.id)}
              className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
            >
              Open Matter
              <ArrowUpRight className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={() => setSelectedMatterId('')}
              aria-label="Clear linked matter"
              className="rounded p-1 text-ink-muted hover:bg-surface-hover hover:text-ink-primary"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Conversation Area */}
      <div className="flex flex-1 flex-col gap-5 rounded-xl border border-subtle bg-surface p-5 sm:p-7 shadow-subtle">
        {messages.length === 0 ? (
          <div className="my-auto flex flex-col items-center justify-center py-8 text-center">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-subtle bg-surface-subtle text-ink-secondary">
              <Sparkles className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-semibold text-ink-primary">
              Research law or interrogate an active matter
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-ink-secondary">
              Ask about oral argument hooks, statutory limitation, precedents, or pre-hearing checklists. Synthetic demo context is used.
            </p>

            <div className="mt-7 grid w-full max-w-3xl grid-cols-1 gap-3 text-left sm:grid-cols-2">
              {AI_CONVERSATIONS.slice(0, 4).map((sample) => (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => {
                    if (sample.matterId) setSelectedMatterId(sample.matterId);
                    sendPrompt(sample.prompt);
                  }}
                  className="group rounded-xl border border-subtle bg-canvas/50 p-4 text-left transition-colors hover:border-strong hover:bg-surface-hover/50"
                >
                  <div className="text-xs font-medium text-ink-muted">{sample.title}</div>
                  <div className="mt-1.5 text-sm font-medium leading-snug text-ink-primary">
                    {sample.prompt}
                  </div>
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-1 flex-col gap-6">
            {messages.map((msg) => (
              <motion.div
                key={msg.id}
                initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2, ease: EASE_OUT_EXPO }}
                className={cn(
                  'flex flex-col gap-2',
                  msg.role === 'user' ? 'items-end' : 'items-start'
                )}
              >
                <div
                  className={cn(
                    'max-w-[76ch] rounded-xl px-4 py-3.5 text-sm leading-relaxed',
                    msg.role === 'user'
                      ? 'bg-surface-subtle text-ink-primary border border-subtle whitespace-pre-wrap'
                      : 'text-ink-primary'
                  )}
                >
                  {msg.role === 'assistant' ? (
                    <FormattedLegalText text={msg.content} className="space-y-3" />
                  ) : (
                    msg.content
                  )}
                </div>

                {msg.citations && msg.citations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2 px-1">
                    {msg.citations.map((cit) => (
                      <span
                        key={cit.label}
                        className="inline-flex items-center gap-1.5 rounded-md border border-subtle bg-surface-subtle/60 px-2.5 py-1 text-[11px] text-ink-secondary"
                      >
                        <BookOpen className="h-3 w-3 text-ink-muted shrink-0" />
                        <span>{cit.label}</span>
                        {cit.reference && (
                          <span className="text-ink-muted">· {cit.reference}</span>
                        )}
                      </span>
                    ))}
                  </div>
                )}

                <div className="flex items-center gap-3 px-1 text-[11px] text-ink-muted">
                  <span>{msg.timestamp}</span>
                  {msg.role === 'assistant' && (
                    <button
                      type="button"
                      onClick={() => handleCopy(msg.id, msg.content)}
                      className="inline-flex items-center gap-1 hover:text-ink-primary transition-colors"
                    >
                      {copiedId === msg.id ? (
                        <>
                          <Check className="h-3 w-3 text-emerald-status" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-3 w-3" />
                          Copy
                        </>
                      )}
                    </button>
                  )}
                </div>
              </motion.div>
            ))}

            {isGenerating && (
              <div className="flex items-center gap-2 px-1 text-sm text-ink-muted">
                <Sparkles className="h-4 w-4 animate-live-pulse" />
                <span>Synthesizing legal authorities…</span>
              </div>
            )}
            <div ref={endRef} />
          </div>
        )}

        {/* Composer */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="mt-4 flex items-end gap-2.5 rounded-xl border border-strong bg-canvas p-2.5"
        >
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                sendPrompt(input);
              }
            }}
            placeholder="Ask about a statute, judgment, or draft oral submissions…"
            rows={2}
            className="flex-1 resize-none bg-transparent px-2 py-1 text-sm text-ink-primary placeholder:text-ink-muted focus:outline-none"
          />
          <Button
            type="submit"
            variant="primary"
            size="sm"
            disabled={!input.trim() || isGenerating}
            leftIcon={<Send className="h-3.5 w-3.5" />}
            className="shrink-0"
          >
            Send
          </Button>
        </form>
      </div>
    </div>
  );
}
