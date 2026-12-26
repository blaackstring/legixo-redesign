import React, { useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import {
  Bell,
  Building2,
  Check,
  Database,
  Info,
  Mail,
  MessageSquare,
  Monitor,
  Moon,
  Palette,
  Save,
  ShieldCheck,
  Smartphone,
  Sun,
} from 'lucide-react';
import { useAppState, useTheme, type ThemePreference } from '@/context';
import { EASE_OUT_EXPO, SPRING_SNAPPY } from '@/lib';
import { Badge, Button, Card, Input, Select } from '@/components/ui';

type SectionId = 'appearance' | 'alerts' | 'profile' | 'sync';
type ProximityThreshold = 2 | 3 | 5;

const SECTION_NAV: Array<{
  id: SectionId;
  label: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
}> = [
  {
    id: 'appearance',
    label: 'Appearance',
    description: 'Light, Dark & System sync',
    Icon: Palette,
  },
  {
    id: 'alerts',
    label: 'Cause List & Alerts',
    description: 'Channels & Yellow Alert distance',
    Icon: Bell,
  },
  {
    id: 'profile',
    label: 'Chamber Profile',
    description: 'Firm, counsel & default bench',
    Icon: Building2,
  },
  {
    id: 'sync',
    label: 'eCourts Sync & Data',
    description: 'Sample workspace status',
    Icon: Database,
  },
];

const HIGH_COURTS = [
  'High Court of Delhi',
  'Supreme Court of India',
  'High Court of Judicature at Bombay',
  'Rajasthan High Court (Jaipur Bench)',
  'Allahabad High Court (Lucknow Bench)',
  'Jharkhand High Court (Ranchi)',
  'High Court of Orissa',
  'NCLT Mumbai',
  'DRT-I Delhi',
  'NCDRC New Delhi',
];

const QUIET_HOUR_OPTIONS = [
  '20:00',
  '21:00',
  '22:00',
  '23:00',
  '06:00',
  '06:30',
  '07:00',
  '07:30',
  '08:00',
];

interface ChamberProfileState {
  firmName: string;
  seniorPartner: string;
  barEnrollment: string;
  defaultCourt: string;
  chamberAddress: string;
  email: string;
  phone: string;
}

const DEFAULT_PROFILE: ChamberProfileState = {
  firmName: 'Legixo Chambers',
  seniorPartner: 'Adv. Vikramaditya Deshmukh',
  barEnrollment: 'D/482/2006',
  defaultCourt: 'High Court of Delhi',
  chamberAddress: 'Chamber 214, Block III, Delhi High Court, Sher Shah Road, New Delhi – 110003',
  email: 'chambers@legixo.demo',
  phone: '+91 98110 42318',
};

const PROFILE_STORAGE_KEY = 'legixo-chamber-profile';
const ALERTS_STORAGE_KEY = 'legixo-alert-settings';

interface AlertSettingsState {
  whatsappDigest: boolean;
  emailSummary: boolean;
  pushNotifications: boolean;
  yellowAlertThreshold: ProximityThreshold;
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
  weekendMute: boolean;
}

const DEFAULT_ALERTS: AlertSettingsState = {
  whatsappDigest: true,
  emailSummary: true,
  pushNotifications: true,
  yellowAlertThreshold: 3,
  quietHoursEnabled: true,
  quietStart: '22:00',
  quietEnd: '06:30',
  weekendMute: false,
};

function readStoredJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return { ...fallback, ...(JSON.parse(raw) as Partial<T>) };
  } catch {
    return fallback;
  }
}

function ToggleSwitch({
  checked,
  onChange,
  label,
  description,
  icon,
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  label: string;
  description: string;
  icon: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 first:pt-0 last:pb-0">
      <div className="flex items-start gap-3 min-w-0">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-subtle bg-surface-subtle text-ink-secondary">
          {icon}
        </span>
        <div className="min-w-0">
          <div className="text-sm font-medium text-ink-primary">{label}</div>
          <p className="mt-0.5 text-xs leading-relaxed text-ink-secondary">{description}</p>
        </div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={`relative mt-1 inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
          checked
            ? 'border-accent bg-accent'
            : 'border-strong bg-border-strong'
        }`}
      >
        <motion.span
          layout
          transition={SPRING_SNAPPY}
          className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm ${
            checked ? 'translate-x-[18px]' : 'translate-x-[2px]'
          }`}
        />
      </button>
    </div>
  );
}

function ThemePreviewArt({ variant }: { variant: ThemePreference }) {
  if (variant === 'light') {
    return (
      <div className="flex h-24 w-full overflow-hidden rounded-md border border-[#E2E8F0] bg-[#F8FAFC]">
        {/* Mini Sidebar */}
        <div className="flex w-10 flex-col gap-1.5 border-r border-[#E2E8F0] bg-[#FFFFFF] p-2">
          <div className="h-2 w-2 rounded-sm bg-[#2563EB]" />
          <div className="mt-1 h-1.5 w-full rounded bg-[#DBEAFE]" />
          <div className="h-1.5 w-4/5 rounded bg-[#E2E8F0]" />
          <div className="h-1.5 w-full rounded bg-[#E2E8F0]" />
          <div className="h-1.5 w-3/4 rounded bg-[#E2E8F0]" />
        </div>
        {/* Mini Content */}
        <div className="flex flex-1 flex-col gap-2 p-2.5">
          <div className="flex items-center justify-between">
            <div className="h-2 w-16 rounded bg-[#0F172A]/80" />
            <div className="h-2 w-6 rounded-full bg-[#10B981]/30" />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="h-5 rounded border border-[#E2E8F0] bg-[#FFFFFF]" />
            <div className="h-5 rounded border border-[#E2E8F0] bg-[#FFFFFF]" />
            <div className="h-5 rounded border border-[#E2E8F0] bg-[#FFFFFF]" />
          </div>
          <div className="flex-1 space-y-1 rounded border border-[#E2E8F0] bg-[#FFFFFF] p-1.5">
            <div className="h-1.5 w-4/5 rounded bg-[#CBD5E1]" />
            <div className="h-1.5 w-3/5 rounded bg-[#E2E8F0]" />
          </div>
        </div>
      </div>
    );
  }

  if (variant === 'dark') {
    return (
      <div className="flex h-24 w-full overflow-hidden rounded-md border border-[#1E293B] bg-[#0B1120]">
        {/* Mini Sidebar */}
        <div className="flex w-10 flex-col gap-1.5 border-r border-[#1E293B] bg-[#0F172A] p-2">
          <div className="h-2 w-2 rounded-sm bg-[#3B82F6]" />
          <div className="mt-1 h-1.5 w-full rounded bg-[#1D4ED8]/45" />
          <div className="h-1.5 w-4/5 rounded bg-[#1E293B]" />
          <div className="h-1.5 w-full rounded bg-[#1E293B]" />
          <div className="h-1.5 w-3/4 rounded bg-[#1E293B]" />
        </div>
        {/* Mini Content */}
        <div className="flex flex-1 flex-col gap-2 p-2.5">
          <div className="flex items-center justify-between">
            <div className="h-2 w-16 rounded bg-[#F1F5F9]/85" />
            <div className="h-2 w-6 rounded-full bg-[#34D399]/35" />
          </div>
          <div className="grid grid-cols-3 gap-1.5">
            <div className="h-5 rounded border border-[#1E293B] bg-[#111827]" />
            <div className="h-5 rounded border border-[#1E293B] bg-[#111827]" />
            <div className="h-5 rounded border border-[#1E293B] bg-[#111827]" />
          </div>
          <div className="flex-1 space-y-1 rounded border border-[#1E293B] bg-[#111827] p-1.5">
            <div className="h-1.5 w-4/5 rounded bg-[#334155]" />
            <div className="h-1.5 w-3/5 rounded bg-[#1E293B]" />
          </div>
        </div>
      </div>
    );
  }

  // System split preview (half Light / half Dark)
  return (
    <div className="relative flex h-24 w-full overflow-hidden rounded-md border border-strong">
      {/* Light left half */}
      <div className="flex w-1/2 flex-col gap-2 border-r border-strong/40 bg-[#F8FAFC] p-2.5">
        <div className="flex items-center gap-1.5">
          <div className="h-2 w-2 rounded-sm bg-[#2563EB]" />
          <div className="h-1.5 w-10 rounded bg-[#0F172A]/75" />
        </div>
        <div className="h-5 rounded border border-[#E2E8F0] bg-[#FFFFFF]" />
        <div className="flex-1 space-y-1 rounded border border-[#E2E8F0] bg-[#FFFFFF] p-1.5">
          <div className="h-1.5 w-full rounded bg-[#CBD5E1]" />
          <div className="h-1.5 w-2/3 rounded bg-[#E2E8F0]" />
        </div>
      </div>
      {/* Dark right half */}
      <div className="flex w-1/2 flex-col gap-2 bg-[#0B1120] p-2.5">
        <div className="flex items-center justify-end gap-1.5">
          <div className="h-1.5 w-8 rounded bg-[#F1F5F9]/80" />
          <div className="h-2 w-2 rounded-full bg-[#34D399]/60" />
        </div>
        <div className="h-5 rounded border border-[#1E293B] bg-[#111827]" />
        <div className="flex-1 space-y-1 rounded border border-[#1E293B] bg-[#111827] p-1.5">
          <div className="h-1.5 w-full rounded bg-[#334155]" />
          <div className="h-1.5 w-2/3 rounded bg-[#1E293B]" />
        </div>
      </div>
    </div>
  );
}

export function SettingsView() {
  const shouldReduceMotion = useReducedMotion();
  const { theme, resolvedTheme, setTheme } = useTheme();
  const { toast } = useAppState();

  const [activeSection, setActiveSection] = useState<SectionId>('appearance');
  const [alerts, setAlerts] = useState<AlertSettingsState>(() =>
    readStoredJson(ALERTS_STORAGE_KEY, DEFAULT_ALERTS)
  );
  const [profile, setProfile] = useState<ChamberProfileState>(() =>
    readStoredJson(PROFILE_STORAGE_KEY, DEFAULT_PROFILE)
  );

  useEffect(() => {
    const onHashOrSection = () => {
      const hash = window.location.hash.replace('#', '') as SectionId;
      if (['appearance', 'alerts', 'profile', 'sync'].includes(hash)) {
        setActiveSection(hash);
      }
    };
    onHashOrSection();
  }, []);

  const handleSelectTheme = (next: ThemePreference) => {
    setTheme(next);
    const label =
      next === 'light'
        ? 'Light (Daylight Chambers)'
        : next === 'dark'
          ? 'Dark (Night Briefing)'
          : 'System (Auto OS Sync)';
    toast({
      title: 'Appearance updated',
      description: `Switched theme preference to ${label}.`,
      variant: 'success',
      duration: 2400,
    });
  };

  const handleSaveAlerts = () => {
    try {
      window.localStorage.setItem(ALERTS_STORAGE_KEY, JSON.stringify(alerts));
    } catch {
      // Ignore storage access errors
    }
    toast({
      title: 'Alert preferences saved',
      description: `Yellow Alert set to ${alerts.yellowAlertThreshold} items away.`,
      variant: 'success',
    });
  };

  const handleSaveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile.firmName.trim() || !profile.seniorPartner.trim()) {
      toast({
        title: 'Required fields missing',
        description: 'Enter both firm name and senior partner name.',
        variant: 'warning',
      });
      return;
    }
    try {
      window.localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore storage access errors
    }
    toast({
      title: 'Chamber profile saved',
      description: `${profile.firmName} updated for ${profile.defaultCourt}.`,
      variant: 'success',
    });
  };

  const scrollToSection = (id: SectionId) => {
    setActiveSection(id);
    const el = document.getElementById(`settings-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: shouldReduceMotion ? 'auto' : 'smooth', block: 'start' });
    }
  };

  const themeCards: Array<{
    value: ThemePreference;
    title: string;
    subtitle: string;
    description: string;
    Icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      value: 'light',
      title: 'Light',
      subtitle: 'Daylight Chambers',
      description: 'Crisp high-contrast surface palette tuned for morning cause lists and daytime reading.',
      Icon: Sun,
    },
    {
      value: 'dark',
      title: 'Dark',
      subtitle: 'Night Briefing',
      description: 'Deep slate surfaces engineered for low-glare late-evening drafting and order review.',
      Icon: Moon,
    },
    {
      value: 'system',
      title: 'System',
      subtitle: 'Auto OS Sync',
      description: 'Automatically follows your device light or dark preference in real time.',
      Icon: Monitor,
    },
  ];

  const resolvedLabel =
    resolvedTheme === 'dark' ? 'Dark (Night Briefing)' : 'Light (Daylight Chambers)';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-xl font-semibold tracking-tight text-ink-primary sm:text-2xl">
          Settings
        </h1>
        <p className="mt-1 text-sm text-ink-secondary">
          Configure workspace theme, daily cause list alerts, chamber profile, and sync transparency.
        </p>
      </div>

      {/* Sectioned Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
        {/* Sidebar Anchor Nav */}
        <nav
          aria-label="Settings sections"
          className="flex gap-1.5 overflow-x-auto pb-1 lg:sticky lg:top-20 lg:col-span-3 lg:flex-col lg:overflow-visible lg:pb-0"
        >
          {SECTION_NAV.map(({ id, label, description, Icon }) => {
            const active = activeSection === id;
            return (
              <button
                key={id}
                type="button"
                onClick={() => scrollToSection(id)}
                className={`relative flex shrink-0 items-start gap-2.5 rounded-lg px-3 py-2.5 text-left transition-colors ${
                  active ? 'text-ink-primary' : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink-primary'
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="settings-sidebar-pill"
                    transition={SPRING_SNAPPY}
                    className="absolute inset-0 rounded-lg border border-subtle bg-surface shadow-subtle"
                    aria-hidden="true"
                  />
                )}
                <Icon
                  className={`relative z-10 mt-0.5 h-4 w-4 shrink-0 ${
                    active ? 'text-accent' : 'text-ink-muted'
                  }`}
                />
                <div className="relative z-10 min-w-0">
                  <div className="whitespace-nowrap text-xs font-semibold sm:text-sm">{label}</div>
                  <div className="hidden text-[11px] text-ink-muted lg:block">{description}</div>
                </div>
              </button>
            );
          })}
        </nav>

        {/* Main Content Stack */}
        <div className="space-y-6 lg:col-span-9">
          {/* 1. Appearance (Light / Dark / System) */}
          <motion.section
            id="settings-appearance"
            initial={shouldReduceMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: EASE_OUT_EXPO }}
          >
            <Card className="space-y-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-ink-primary tracking-tight">
                    Appearance
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Choose how Legixo Chambers renders across all courts, tables, and drafting sheets.
                  </p>
                </div>
                <Badge tone="accent" size="sm" dot>
                  Resolved: {resolvedTheme === 'dark' ? 'Dark' : 'Light'}
                </Badge>
              </div>

              {/* 3-Card Interactive Theme Gallery */}
              <div
                role="radiogroup"
                aria-label="Theme preference"
                className="grid grid-cols-1 gap-3 md:grid-cols-3"
              >
                {themeCards.map(({ value, title, subtitle, description, Icon }) => {
                  const selected = theme === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => handleSelectTheme(value)}
                      className={`group relative flex flex-col gap-3 rounded-lg border p-3.5 text-left transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--focus-ring)] ${
                        selected
                          ? 'border-accent bg-accent-soft/35'
                          : 'border-subtle bg-surface hover:border-strong hover:bg-surface-hover/40'
                      }`}
                    >
                      {selected && (
                        <motion.span
                          layoutId="settings-theme-ring"
                          transition={SPRING_SNAPPY}
                          className="pointer-events-none absolute -inset-px rounded-lg border-2 border-accent"
                          aria-hidden="true"
                        />
                      )}

                      <ThemePreviewArt variant={value} />

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <Icon
                              className={`h-3.5 w-3.5 ${
                                selected ? 'text-accent' : 'text-ink-muted'
                              }`}
                            />
                            <span className="text-sm font-semibold text-ink-primary">{title}</span>
                          </div>
                          {selected ? (
                            <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-accent text-accent-foreground">
                              <Check className="h-3 w-3" />
                            </span>
                          ) : (
                            <span className="h-5 w-5 rounded-full border border-strong" />
                          )}
                        </div>
                        <div className="text-xs font-medium text-ink-secondary">{subtitle}</div>
                        <p className="text-[11px] leading-relaxed text-ink-muted">{description}</p>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Live Confirmation Strip */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-subtle bg-surface-subtle/60 px-3.5 py-2.5 text-xs">
                <div className="flex items-center gap-2 text-ink-secondary">
                  <ShieldCheck className="h-4 w-4 text-emerald-status shrink-0" />
                  <span>
                    Active preference:{' '}
                    <strong className="font-semibold text-ink-primary capitalize">{theme}</strong>
                    {' · '}Currently rendering{' '}
                    <strong className="font-semibold text-ink-primary">{resolvedLabel}</strong>
                  </span>
                </div>
                <span className="font-mono text-[10px] text-ink-muted">
                  Saved automatically
                </span>
              </div>
            </Card>
          </motion.section>

          {/* 2. Cause List & Display Board Alerts */}
          <section id="settings-alerts">
            <Card className="space-y-5">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h2 className="text-base font-semibold text-ink-primary tracking-tight">
                    Cause List &amp; Display Board Alerts
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Manage morning cause list delivery and live courtroom proximity warnings.
                  </p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Save className="h-3.5 w-3.5" />}
                  onClick={handleSaveAlerts}
                >
                  Save Alerts
                </Button>
              </div>

              <div className="divide-y divide-subtle">
                <ToggleSwitch
                  checked={alerts.whatsappDigest}
                  onChange={(v) => setAlerts((s) => ({ ...s, whatsappDigest: v }))}
                  icon={<MessageSquare className="h-4 w-4" />}
                  label="WhatsApp daily cause list digest"
                  description={`Send consolidated listings & item numbers each evening to ${profile.phone}.`}
                />
                <ToggleSwitch
                  checked={alerts.emailSummary}
                  onChange={(v) => setAlerts((s) => ({ ...s, emailSummary: v }))}
                  icon={<Mail className="h-4 w-4" />}
                  label="Email morning summary"
                  description="Deliver court hall assignments, readiness scores, and order PDFs at 07:30 AM IST."
                />
                <ToggleSwitch
                  checked={alerts.pushNotifications}
                  onChange={(v) => setAlerts((s) => ({ ...s, pushNotifications: v }))}
                  icon={<Smartphone className="h-4 w-4" />}
                  label="Push notifications"
                  description="Real-time alerts for bench pass-overs, supplementary lists, and Yellow Alert proximity."
                />
              </div>

              {/* Yellow Alert Proximity Threshold */}
              <div className="rounded-lg border border-subtle bg-surface-subtle/50 p-4 space-y-3">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-sm font-medium text-ink-primary">
                      Yellow Alert Proximity Threshold
                    </div>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      Trigger an amber Display Board warning when the live board serial is within this many items.
                    </p>
                  </div>
                  <div
                    role="radiogroup"
                    aria-label="Yellow Alert proximity threshold"
                    className="inline-flex shrink-0 items-center rounded-md border border-subtle bg-surface p-0.5"
                  >
                    {([2, 3, 5] as ProximityThreshold[]).map((n) => {
                      const active = alerts.yellowAlertThreshold === n;
                      return (
                        <button
                          key={n}
                          type="button"
                          role="radio"
                          aria-checked={active}
                          onClick={() =>
                            setAlerts((s) => ({ ...s, yellowAlertThreshold: n }))
                          }
                          className={`relative rounded px-3 py-1.5 text-xs font-medium tabular-nums transition-colors ${
                            active ? 'text-amber-status' : 'text-ink-secondary hover:text-ink-primary'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="yellow-threshold-pill"
                              transition={SPRING_SNAPPY}
                              className="absolute inset-0 rounded bg-amber-soft border border-amber-status/30"
                              aria-hidden="true"
                            />
                          )}
                          <span className="relative z-10">{n} items</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Quiet Hours */}
              <div className="rounded-lg border border-subtle bg-surface p-4 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <div className="text-sm font-medium text-ink-primary">Quiet Hours</div>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      Silence non-urgent push notifications overnight (urgent mentioning alerts always bypass).
                    </p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={alerts.quietHoursEnabled}
                    aria-label="Enable quiet hours"
                    onClick={() =>
                      setAlerts((s) => ({ ...s, quietHoursEnabled: !s.quietHoursEnabled }))
                    }
                    className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                      alerts.quietHoursEnabled
                        ? 'border-accent bg-accent'
                        : 'border-strong bg-border-strong'
                    }`}
                  >
                    <motion.span
                      layout
                      transition={SPRING_SNAPPY}
                      className={`inline-block h-3.5 w-3.5 rounded-full bg-white shadow-sm ${
                        alerts.quietHoursEnabled ? 'translate-x-[18px]' : 'translate-x-[2px]'
                      }`}
                    />
                  </button>
                </div>

                {alerts.quietHoursEnabled && (
                  <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
                    <Select
                      label="Start Time (IST)"
                      value={alerts.quietStart}
                      onChange={(e) => setAlerts((s) => ({ ...s, quietStart: e.target.value }))}
                      options={QUIET_HOUR_OPTIONS.map((t) => ({ value: t, label: `${t} IST` }))}
                    />
                    <Select
                      label="End Time (IST)"
                      value={alerts.quietEnd}
                      onChange={(e) => setAlerts((s) => ({ ...s, quietEnd: e.target.value }))}
                      options={QUIET_HOUR_OPTIONS.map((t) => ({ value: t, label: `${t} IST` }))}
                    />
                  </div>
                )}
              </div>
            </Card>
          </section>

          {/* 3. Chamber Profile */}
          <section id="settings-profile">
            <Card>
              <form onSubmit={handleSaveProfile} className="space-y-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-ink-primary tracking-tight">
                      Chamber Profile
                    </h2>
                    <p className="mt-0.5 text-xs text-ink-secondary">
                      Default letterhead details used across Vakalatnamas, notices, and filing headers.
                    </p>
                  </div>
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    leftIcon={<Save className="h-3.5 w-3.5" />}
                  >
                    Save Profile
                  </Button>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <Input
                    label="Firm / Chambers Name"
                    value={profile.firmName}
                    onChange={(e) => setProfile((p) => ({ ...p, firmName: e.target.value }))}
                    required
                  />
                  <Input
                    label="Senior Partner Name"
                    value={profile.seniorPartner}
                    onChange={(e) => setProfile((p) => ({ ...p, seniorPartner: e.target.value }))}
                    required
                  />
                  <Input
                    label="Bar Council Enrollment No."
                    value={profile.barEnrollment}
                    onChange={(e) => setProfile((p) => ({ ...p, barEnrollment: e.target.value }))}
                    className="font-mono"
                  />
                  <Select
                    label="Default High Court / Bench"
                    value={profile.defaultCourt}
                    onChange={(e) => setProfile((p) => ({ ...p, defaultCourt: e.target.value }))}
                    options={HIGH_COURTS.map((c) => ({ value: c, label: c }))}
                  />
                  <Input
                    label="Chamber Email"
                    type="email"
                    value={profile.email}
                    onChange={(e) => setProfile((p) => ({ ...p, email: e.target.value }))}
                  />
                  <Input
                    label="WhatsApp / Contact Number"
                    value={profile.phone}
                    onChange={(e) => setProfile((p) => ({ ...p, phone: e.target.value }))}
                  />
                  <Input
                    label="Chamber Address"
                    containerClassName="sm:col-span-2"
                    value={profile.chamberAddress}
                    onChange={(e) => setProfile((p) => ({ ...p, chamberAddress: e.target.value }))}
                  />
                </div>
              </form>
            </Card>
          </section>

          {/* 4. eCourts Sync & Demo Notice */}
          <section id="settings-sync">
            <Card className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-semibold text-ink-primary tracking-tight">
                    eCourts Sync &amp; Demo Notice
                  </h2>
                  <p className="mt-0.5 text-xs text-ink-secondary">
                    Transparency report for data sources powering this workspace.
                  </p>
                </div>
                <Badge tone="amber" size="md" dot>
                  Sample Demo Data
                </Badge>
              </div>

              <div className="flex items-start gap-3 rounded-lg border border-amber-status/30 bg-amber-soft/45 p-4 text-xs leading-relaxed text-ink-primary">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-status" />
                <div className="space-y-1">
                  <p className="font-semibold">
                    Illustrative Synthetic Indian Legal Workspace
                  </p>
                  <p className="text-ink-secondary">
                    This application runs entirely on synthetic sample data created for demonstration
                    purposes. There is no live eCourts / SCI / NCLT backend connection, no real client
                    records, and no external WhatsApp, email, or push messages are dispatched. Always
                    verify cause lists, CNRs, and certified orders directly against official court
                    registries.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="rounded-md border border-subtle bg-surface-subtle/50 p-3">
                  <div className="text-[11px] text-ink-muted">Sync Mode</div>
                  <div className="mt-1 text-sm font-semibold text-ink-primary">
                    Local Demo Snapshot
                  </div>
                </div>
                <div className="rounded-md border border-subtle bg-surface-subtle/50 p-3">
                  <div className="text-[11px] text-ink-muted">Snapshot Date</div>
                  <div className="mt-1 font-mono text-sm font-semibold text-ink-primary tabular-nums">
                    26 Dec 2026
                  </div>
                </div>
                <div className="rounded-md border border-subtle bg-surface-subtle/50 p-3">
                  <div className="text-[11px] text-ink-muted">Loaded Dataset</div>
                  <div className="mt-1 text-sm font-semibold text-ink-primary tabular-nums">
                    18 matters · 12 clients · 32 docs
                  </div>
                </div>
              </div>
            </Card>
          </section>
        </div>
      </div>
    </div>
  );
}
