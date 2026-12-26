import { useEffect, useRef, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowUpRight, BookOpen, Copy, Check, Send, Sparkles } from 'lucide-react';
import { Drawer } from '@/components/ui/Drawer';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { useAppState } from '@/context/AppStateContext';
import { copyToClipboard, cn } from '@/lib/utils';

export interface AskAIMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: string[];
  timestamp: string;
}

export interface AskAIPromptSeed {
  id: string;
  prompt: string;
  answer: string;
  citations: string[];
}

const FALLBACK_PROMPTS: AskAIPromptSeed[] = [
  {
    id: 'p1',
    prompt: 'Summarize interim relief arguments for W.P.(C) 4821/2025',
    answer:
      'For Meridian Infra Developers Pvt. Ltd. (Delhi HC, Court Hall 4), anchor the stay application on three pillars:\n\n1. Prima facie arbitrariness — the impugned blacklisting order was issued without supplying the inquiry report or granting a personal hearing.\n2. Balance of convenience — ongoing NHAI tender bids worth ₹184 Cr face automatic disqualification before final disposal.\n3. Irreparable injury — reputational debarment cannot be compensated monetarily under Art. 226 jurisprudence.',
    citations: ['Constitution of India, Art. 226', 'Gorkha Security Services v. Govt. of NCT (2014) 9 SCC 105'],
  },
  {
    id: 'p2',
    prompt: 'What is the limitation deadline for a Section 34 challenge?',
    answer:
      'Under Section 34(3) of the Arbitration & Conciliation Act, 1996, the petition must be filed within 3 months from receipt of the signed arbitral award. A court may condone an additional period of up to 30 days on sufficient cause — strictly no further extension is permissible.',
    citations: ['Arbitration & Conciliation Act, 1996, s. 34(3)', 'Simplex Infrastructure Ltd. v. Union of India (2019) 2 SCC 455'],
  },
  {
    id: 'p3',
    prompt: 'List pending pre-hearing tasks before 28 Dec 2026',
    answer:
      'Across your urgent matters, three deliverables are critical in the next 48 hours:\n• File affidavit of admission/denial in ARB.P. 189/2025.\n• Verify certified copy of NCLT Mumbai order in CP(IB) 642/2025.\n• Circulate updated Synopsis & List of Dates for Delhi HC Court Hall 4.',
    citations: ['Legixo Chamber Task Ledger (Demo)'],
  },
];

export interface AskAIDrawerProps {
  promptSeeds?: AskAIPromptSeed[];
}

export function AskAIDrawer({ promptSeeds }: AskAIDrawerProps) {
  const { askAIOpen, closeAskAI, askAIContext, navigate, toast } = useAppState();
  const seeds = promptSeeds && promptSeeds.length > 0 ? promptSeeds : FALLBACK_PROMPTS;
  const [input, setInput] = useState('');
  const [messages, setMessages] = useState<AskAIMessage[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    if (askAIOpen && askAIContext.initialPrompt) {
      setInput(askAIContext.initialPrompt);
    }
  }, [askAIOpen, askAIContext.initialPrompt]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: reducedMotion ? 'auto' : 'smooth' });
  }, [messages, isGenerating, reducedMotion]);

  const sendPrompt = (promptText: string, preset?: AskAIPromptSeed) => {
    const trimmed = promptText.trim();
    if (!trimmed || isGenerating) return;

    const now = new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });
    const userMsg: AskAIMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      content: trimmed,
      timestamp: now,
    };

    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setIsGenerating(true);

    const matched =
      preset ??
      seeds.find((s) => s.prompt.toLowerCase().includes(trimmed.toLowerCase().slice(0, 14)));

    window.setTimeout(() => {
      const answerContent = matched
        ? matched.answer
        : `Based on the active demo docket${askAIContext.matterTitle ? ` (${askAIContext.matterTitle})` : ''}, I reviewed linked pleadings, orders, and statutory references for:\n\n“${trimmed}”\n\nRecommended next step: verify the latest order sheet in Documents, align factual chronology with your Case Points bank, and open AI Drafting to generate a court-ready filing draft. Note: Legixo is currently running on synthetic demo data with no live LLM/eCourts backend attached.`;

      const citations = matched?.citations ?? [
        'Indian Litigation Demo Docket',
        'Verify against official SCC/eCourts copy',
      ];

      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          content: answerContent,
          citations,
          timestamp: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        },
      ]);
      setIsGenerating(false);
    }, 520);
  };

  const handleCopy = async (id: string, text: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedId(id);
      toast({ title: 'Copied response', variant: 'success', duration: 2200 });
      window.setTimeout(() => setCopiedId(null), 1600);
    }
  };

  return (
    <Drawer
      open={askAIOpen}
      onClose={closeAskAI}
      size="lg"
      title={
        <span className="inline-flex items-center gap-2">
          <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-indigo-soft text-indigo-status">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          </span>
          Ask Legixo AI
        </span>
      }
      description="Matter-aware legal research & briefing assistant (Demo preview)"
      headerActions={
        <Button
          variant="ghost"
          size="xs"
          rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
          onClick={() => {
            closeAskAI();
            navigate('ai-drafting');
          }}
        >
          Drafting Studio
        </Button>
      }
      bodyClassName="flex flex-col gap-4 p-5"
      footer={
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendPrompt(input);
          }}
          className="flex w-full items-center gap-2"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask about a statute, order, deadline, or strategy…"
            className="h-9 flex-1 rounded-md border border-subtle bg-surface px-3 text-sm text-ink-primary placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-[var(--focus-ring)]"
          />
          <Button
            type="submit"
            variant="primary"
            size="md"
            disabled={!input.trim() || isGenerating}
            leftIcon={<Send className="h-3.5 w-3.5" />}
          >
            Send
          </Button>
        </form>
      }
    >
      {askAIContext.matterTitle && (
        <div className="flex items-center justify-between gap-2 rounded-md border border-subtle bg-surface-subtle px-3 py-2">
          <span className="text-xs text-ink-secondary truncate">
            Context: <strong className="font-medium text-ink-primary">{askAIContext.matterTitle}</strong>
          </span>
          <Badge tone="indigo" size="xs">
            Pinned Matter
          </Badge>
        </div>
      )}

      {messages.length === 0 ? (
        <div className="flex flex-col gap-4 py-4">
          <div className="space-y-1">
            <p className="text-sm font-medium text-ink-primary">Quick legal briefing prompts</p>
            <p className="text-xs text-ink-secondary">
              Select a prompt below or type a question grounded in your chambers docket.
            </p>
          </div>
          <div className="grid gap-2">
            {seeds.map((seed) => (
              <button
                key={seed.id}
                type="button"
                onClick={() => sendPrompt(seed.prompt, seed)}
                className="flex items-start justify-between gap-3 rounded-lg border border-subtle bg-surface-subtle/50 p-3 text-left text-xs text-ink-primary hover:border-strong hover:bg-surface-subtle transition-colors"
              >
                <span className="leading-relaxed">{seed.prompt}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-ink-muted shrink-0 mt-0.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {messages.map((msg) => (
            <motion.div
              key={msg.id}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.18 }}
              className={cn('flex flex-col gap-1.5', msg.role === 'user' ? 'items-end' : 'items-start')}
            >
              <div
                className={cn(
                  'max-w-[92%] rounded-lg px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-line',
                  msg.role === 'user'
                    ? 'bg-accent text-accent-foreground'
                    : 'border border-subtle bg-surface-subtle/70 text-ink-primary'
                )}
              >
                {msg.content}
              </div>

              {msg.citations && msg.citations.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5 max-w-[92%]">
                  <BookOpen className="h-3 w-3 text-ink-muted" aria-hidden="true" />
                  {msg.citations.map((c) => (
                    <Badge key={c} tone="outline" size="xs">
                      {c}
                    </Badge>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-2 px-1 text-[10px] text-ink-muted tabular-nums">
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
            <div className="flex items-center gap-2 text-xs text-ink-muted px-1">
              <span className="h-2 w-2 rounded-full bg-indigo-status animate-live-pulse" />
              Reviewing docket & statutory authorities…
            </div>
          )}
        </div>
      )}
      <div ref={bottomRef} />
    </Drawer>
  );
}
