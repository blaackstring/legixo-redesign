import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Building2,
  Check,
  Copy,
  ExternalLink,
  LayoutGrid,
  List,
  Mail,
  MapPin,
  MessageCircle,
  Phone,
  Plus,
  ShieldCheck,
  User,
  UserCheck,
  Users,
} from 'lucide-react';
import {
  CLIENTS,
  CLIENTS_BY_ID,
  MATTERS_BY_ID,
  TEAM,
  TEAM_BY_ID,
  getMattersForClient,
} from '@/data';
import type {
  AdvocateId,
  Client,
  ClientId,
  ClientSegment,
  Matter,
  PortalAccessStatus,
  RetainerType,
} from '@/types/legal';
import { useAppState } from '@/context';
import {
  Avatar,
  Badge,
  Button,
  Drawer,
  EmptyState,
  Input,
  KpiCard,
  MatterTypeBadge,
  Modal,
  SearchInput,
  Select,
  StatusBadge,
  Tabs,
  Textarea,
} from '@/components/ui';
import {
  cn,
  copyToClipboard,
  formatCNR,
  formatShortDate,
  listItemVariants,
} from '@/lib';

type ClientRecord = Omit<Client, 'id'> & { id: string };
type ClientTypeFilter = 'all' | 'corporate' | 'individual';
type PortalFilter = 'all' | PortalAccessStatus;
type ViewMode = 'list' | 'grid';

const CORPORATE_SEGMENTS: ClientSegment[] = ['Corporate', 'Enterprise', 'NBFC'];

const SEGMENT_TONE: Record<ClientSegment, 'indigo' | 'accent' | 'emerald' | 'neutral'> = {
  Corporate: 'indigo',
  Enterprise: 'accent',
  NBFC: 'emerald',
  Individual: 'neutral',
};

const RETAINER_OPTIONS: RetainerType[] = [
  'Annual Litigation Retainer',
  'Panel Counsel',
  'Matter-Based Fee',
  'Fixed-Fee Advisory',
  'Pro Bono / Senior Reference',
];

const SEGMENT_OPTIONS: ClientSegment[] = ['Corporate', 'Enterprise', 'NBFC', 'Individual'];

const PORTAL_OPTIONS: PortalAccessStatus[] = ['Active', 'Invited', 'Disabled'];

function isCorporateSegment(segment: ClientSegment): boolean {
  return CORPORATE_SEGMENTS.includes(segment);
}

function getLinkedMatters(clientId: string): Matter[] {
  if (Object.prototype.hasOwnProperty.call(CLIENTS_BY_ID, clientId)) {
    return getMattersForClient(clientId as ClientId);
  }
  return [];
}

function sanitizeWhatsAppNumber(phone: string): string {
  return phone.replace(/\D/g, '');
}

interface AddClientFormState {
  name: string;
  segment: ClientSegment;
  primaryContact: string;
  designation: string;
  gstin: string;
  cin: string;
  email: string;
  phone: string;
  whatsappPhone: string;
  city: string;
  state: string;
  retainerType: RetainerType;
  leadAdvocateId: AdvocateId;
  portalAccess: PortalAccessStatus;
  notes: string;
}

const INITIAL_FORM_STATE: AddClientFormState = {
  name: '',
  segment: 'Corporate',
  primaryContact: '',
  designation: '',
  gstin: '',
  cin: '',
  email: '',
  phone: '',
  whatsappPhone: '',
  city: 'New Delhi',
  state: 'Delhi',
  retainerType: 'Annual Litigation Retainer',
  leadAdvocateId: 'ADV-001',
  portalAccess: 'Invited',
  notes: '',
};

export function ClientsView() {
  const { openMatterDrawer, toast } = useAppState();

  const [clients, setClients] = useState<ClientRecord[]>(() => [...CLIENTS]);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<ClientTypeFilter>('all');
  const [portalFilter, setPortalFilter] = useState<PortalFilter>('all');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [form, setForm] = useState<AddClientFormState>(INITIAL_FORM_STATE);
  const [formError, setFormError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const kpis = useMemo(() => {
    const total = clients.length;
    const corporate = clients.filter((c) => isCorporateSegment(c.segment)).length;
    const individual = clients.filter((c) => c.segment === 'Individual').length;
    const activePortal = clients.filter((c) => c.portalAccess === 'Active').length;
    return { total, corporate, individual, activePortal };
  }, [clients]);

  const filteredClients = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients.filter((client) => {
      if (typeFilter === 'corporate' && !isCorporateSegment(client.segment)) return false;
      if (typeFilter === 'individual' && client.segment !== 'Individual') return false;
      if (portalFilter !== 'all' && client.portalAccess !== portalFilter) return false;
      if (!q) return true;
      return (
        client.name.toLowerCase().includes(q) ||
        client.primaryContact.toLowerCase().includes(q) ||
        client.email.toLowerCase().includes(q) ||
        client.city.toLowerCase().includes(q) ||
        client.state.toLowerCase().includes(q) ||
        client.segment.toLowerCase().includes(q) ||
        (client.gstin?.toLowerCase().includes(q) ?? false) ||
        (client.cin?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [clients, search, typeFilter, portalFilter]);

  const selectedClient = useMemo(
    () => clients.find((c) => c.id === selectedClientId) ?? null,
    [clients, selectedClientId]
  );

  const selectedClientMatters = useMemo(
    () => (selectedClient ? getLinkedMatters(selectedClient.id) : []),
    [selectedClient]
  );

  const handleCopy = async (label: string, value: string, key: string) => {
    const ok = await copyToClipboard(value);
    if (ok) {
      setCopiedField(key);
      window.setTimeout(() => {
        setCopiedField((prev) => (prev === key ? null : prev));
      }, 1600);
      toast({ title: `${label} copied`, description: value, variant: 'success' });
    }
  };

  const handleWhatsAppClick = (
    e: React.MouseEvent,
    client: ClientRecord
  ) => {
    e.stopPropagation();
    const digits = sanitizeWhatsAppNumber(client.whatsappPhone || client.phone);
    toast({
      title: 'WhatsApp thread ready',
      description: `Opening chat with ${client.primaryContact} (${client.whatsappPhone || client.phone})`,
      variant: 'info',
    });
    if (digits.length >= 10) {
      window.open(`https://wa.me/${digits}`, '_blank', 'noopener,noreferrer');
    }
  };

  const handlePortalAccessChange = (clientId: string, nextStatus: PortalAccessStatus) => {
    setClients((prev) =>
      prev.map((c) => (c.id === clientId ? { ...c, portalAccess: nextStatus } : c))
    );
    const client = clients.find((c) => c.id === clientId);
    const messages: Record<PortalAccessStatus, string> = {
      Active: `Client portal access activated for ${client?.name ?? 'client'}.`,
      Invited: `Portal invitation queued for ${client?.email ?? 'client email'}.`,
      Disabled: `Client portal access paused for ${client?.name ?? 'client'}.`,
    };
    toast({
      title: `Portal status: ${nextStatus}`,
      description: messages[nextStatus],
      variant: nextStatus === 'Disabled' ? 'warning' : 'success',
    });
  };

  const handleOpenAddModal = () => {
    setForm(INITIAL_FORM_STATE);
    setFormError(null);
    setAddModalOpen(true);
  };

  const handleSubmitClient = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) {
      setFormError('Client or entity name is required.');
      return;
    }
    if (!form.primaryContact.trim()) {
      setFormError('Primary contact person is required.');
      return;
    }
    if (!form.email.trim() || !form.email.includes('@')) {
      setFormError('Enter a valid email address.');
      return;
    }
    if (!form.phone.trim()) {
      setFormError('Phone number is required.');
      return;
    }

    const nextNum = clients.length + 1;
    const newId = `CLI-${String(nextNum).padStart(3, '0')}`;
    const newClient: ClientRecord = {
      id: newId,
      name: form.name.trim(),
      segment: form.segment,
      primaryContact: form.primaryContact.trim(),
      designation: form.designation.trim() || undefined,
      gstin: isCorporateSegment(form.segment) ? form.gstin.trim().toUpperCase() || undefined : undefined,
      cin: isCorporateSegment(form.segment) ? form.cin.trim().toUpperCase() || undefined : undefined,
      email: form.email.trim(),
      phone: form.phone.trim(),
      whatsappPhone: form.whatsappPhone.trim() || form.phone.trim(),
      city: form.city.trim() || 'New Delhi',
      state: form.state.trim() || 'Delhi',
      activeMatterCount: 0,
      totalMatterCount: 0,
      portalAccess: form.portalAccess,
      retainerType: form.retainerType,
      leadAdvocateId: form.leadAdvocateId,
      onboardedDate: '2026-12-26',
      notes: form.notes.trim() || 'Newly onboarded client record awaiting first matter allocation.',
    };

    setClients((prev) => [newClient, ...prev]);
    setAddModalOpen(false);
    setSelectedClientId(newClient.id);
    toast({
      title: 'Client added',
      description: `${newClient.name} (${newClient.id}) added to directory.`,
      variant: 'success',
    });
  };

  const resetFilters = () => {
    setSearch('');
    setTypeFilter('all');
    setPortalFilter('all');
  };

  const hasActiveFilters = search.trim().length > 0 || typeFilter !== 'all' || portalFilter !== 'all';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-ink-primary">
            Clients &amp; Entities
          </h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Corporate retainers, individual clients, regulatory identifiers, and portal access.
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          leftIcon={<Plus className="h-4 w-4" />}
          onClick={handleOpenAddModal}
        >
          Add Client
        </Button>
      </div>

      {/* 4 Clickable KPI Cards */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          label="Total Clients"
          value={kpis.total}
          subtitle="Active directory records"
          icon={<Users className="h-4 w-4" />}
          tone="accent"
          active={typeFilter === 'all' && portalFilter === 'all'}
          onClick={() => {
            setTypeFilter('all');
            setPortalFilter('all');
          }}
        />
        <KpiCard
          label="Corporate / Enterprise"
          value={kpis.corporate}
          subtitle="Corporate, Enterprise & NBFC"
          icon={<Building2 className="h-4 w-4" />}
          tone="indigo"
          active={typeFilter === 'corporate' && portalFilter === 'all'}
          onClick={() => {
            setTypeFilter((prev) => (prev === 'corporate' ? 'all' : 'corporate'));
            setPortalFilter('all');
          }}
        />
        <KpiCard
          label="Individual Retainers"
          value={kpis.individual}
          subtitle="Personal & senior references"
          icon={<User className="h-4 w-4" />}
          tone="default"
          active={typeFilter === 'individual' && portalFilter === 'all'}
          onClick={() => {
            setTypeFilter((prev) => (prev === 'individual' ? 'all' : 'individual'));
            setPortalFilter('all');
          }}
        />
        <KpiCard
          label="Active Portal Users"
          value={kpis.activePortal}
          subtitle={`${clients.filter((c) => c.portalAccess === 'Invited').length} pending invites`}
          icon={<UserCheck className="h-4 w-4" />}
          tone="emerald"
          active={portalFilter === 'Active'}
          onClick={() => {
            setPortalFilter((prev) => (prev === 'Active' ? 'all' : 'Active'));
            setTypeFilter('all');
          }}
        />
      </div>

      {/* Filter & Toolbar Row */}
      <div className="flex flex-col gap-3 rounded-lg border border-subtle bg-surface p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-col gap-2.5 sm:flex-row sm:items-center">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search client, contact, GSTIN, CIN, or city..."
            containerClassName="w-full sm:max-w-xs"
          />
          <Tabs<ClientTypeFilter>
            layoutId="clients-type-filter"
            variant="pill"
            size="sm"
            value={typeFilter}
            onChange={setTypeFilter}
            items={[
              { id: 'all', label: 'All' },
              { id: 'corporate', label: 'Corporate' },
              { id: 'individual', label: 'Individual' },
            ]}
          />
          <Select
            aria-label="Filter by portal access"
            value={portalFilter}
            onChange={(e) => setPortalFilter(e.target.value as PortalFilter)}
            containerClassName="w-full sm:w-44"
            options={[
              { value: 'all', label: 'Portal: All' },
              { value: 'Active', label: 'Portal: Active' },
              { value: 'Invited', label: 'Portal: Invited' },
              { value: 'Disabled', label: 'Portal: Disabled' },
            ]}
          />
        </div>

        <div className="flex items-center justify-between gap-2 sm:justify-end">
          <span className="text-xs text-ink-muted tabular-nums">
            {filteredClients.length} of {clients.length}
          </span>
          <Tabs<ViewMode>
            layoutId="clients-view-toggle"
            variant="pill"
            size="sm"
            value={viewMode}
            onChange={setViewMode}
            items={[
              { id: 'list', label: 'List', icon: <List className="h-3.5 w-3.5" /> },
              { id: 'grid', label: 'Grid', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
            ]}
          />
        </div>
      </div>

      {/* Results */}
      {filteredClients.length === 0 ? (
        <EmptyState
          icon={<Users className="h-5 w-5" />}
          title="No matching clients found"
          description="Try broadening your search term or resetting the segment and portal access filters."
          action={
            hasActiveFilters ? (
              <Button variant="secondary" size="sm" onClick={resetFilters}>
                Reset filters
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'list' ? (
        <div className="overflow-hidden rounded-lg border border-subtle bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[820px] border-collapse text-left">
              <thead>
                <tr className="border-b border-subtle bg-surface-subtle/60">
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                    Client / Entity
                  </th>
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                    Segment
                  </th>
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                    Email
                  </th>
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                    Phone / WhatsApp
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-medium text-ink-secondary">
                    Active Matters
                  </th>
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                    Portal Access
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {filteredClients.map((client) => {
                  const selected = client.id === selectedClientId;
                  return (
                    <tr
                      key={client.id}
                      onClick={() => setSelectedClientId(client.id)}
                      className={cn(
                        'cursor-pointer transition-colors duration-150',
                        selected
                          ? 'bg-accent-soft/50'
                          : 'hover:bg-surface-hover/50'
                      )}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <Avatar name={client.name} size="md" />
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-ink-primary">
                              {client.name}
                            </p>
                            <p className="truncate text-xs text-ink-muted">
                              {client.primaryContact}
                              {client.city ? ` · ${client.city}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={SEGMENT_TONE[client.segment]} size="sm">
                          {client.segment}
                        </Badge>
                      </td>
                      <td className="px-4 py-3">
                        <a
                          href={`mailto:${client.email}`}
                          onClick={(e) => e.stopPropagation()}
                          className="text-xs text-ink-secondary hover:text-accent transition-colors"
                        >
                          {client.email}
                        </a>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                            {client.whatsappPhone || client.phone}
                          </span>
                          <button
                            type="button"
                            onClick={(e) => handleWhatsAppClick(e, client)}
                            aria-label={`Open WhatsApp chat with ${client.primaryContact}`}
                            title="WhatsApp message"
                            className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-emerald-soft text-emerald-status hover:opacity-85 transition-opacity shrink-0"
                          >
                            <MessageCircle className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <span className="font-mono text-xs font-medium text-ink-primary tabular-nums">
                          {client.activeMatterCount}
                        </span>
                        <span className="ml-1 text-[11px] text-ink-muted tabular-nums">
                          / {client.totalMatterCount}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={client.portalAccess} size="sm" />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        <motion.div
          layout
          className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {filteredClients.map((client) => {
              const selected = client.id === selectedClientId;
              return (
                <motion.article
                  key={client.id}
                  layout="position"
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
                  whileHover={{ y: -1 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => setSelectedClientId(client.id)}
                  className={cn(
                    'flex cursor-pointer flex-col justify-between gap-4 rounded-lg border bg-surface p-4 transition-colors duration-150',
                    selected
                      ? 'border-accent bg-accent-soft/30'
                      : 'border-subtle hover:border-strong hover:bg-surface-hover/30'
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={client.name} size="md" />
                        <div className="min-w-0">
                          <h2 className="truncate text-sm font-semibold text-ink-primary">
                            {client.name}
                          </h2>
                          <p className="truncate text-xs text-ink-muted">
                            {client.primaryContact}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={client.portalAccess} size="xs" />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge tone={SEGMENT_TONE[client.segment]} size="xs">
                        {client.segment}
                      </Badge>
                      <span className="inline-flex items-center gap-1 rounded-full bg-surface-subtle px-2 py-0.5 text-[11px] text-ink-secondary">
                        <MapPin className="h-3 w-3 text-ink-muted" />
                        {client.city}
                      </span>
                    </div>

                    <div className="space-y-1.5 text-xs text-ink-secondary">
                      <div className="flex items-center gap-2 min-w-0">
                        <Mail className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                        <a
                          href={`mailto:${client.email}`}
                          onClick={(e) => e.stopPropagation()}
                          className="truncate hover:text-accent transition-colors"
                        >
                          {client.email}
                        </a>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 tabular-nums">
                          <Phone className="h-3.5 w-3.5 text-ink-muted shrink-0" />
                          {client.whatsappPhone || client.phone}
                        </span>
                        <button
                          type="button"
                          onClick={(e) => handleWhatsAppClick(e, client)}
                          aria-label={`Open WhatsApp chat with ${client.primaryContact}`}
                          className="inline-flex items-center gap-1 rounded-md bg-emerald-soft px-2 py-0.5 text-[11px] font-medium text-emerald-status hover:opacity-85 transition-opacity"
                        >
                          <MessageCircle className="h-3 w-3" />
                          WhatsApp
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-subtle pt-3 text-xs">
                    <span className="truncate text-ink-muted">{client.retainerType}</span>
                    <span className="shrink-0 font-medium text-ink-primary tabular-nums">
                      {client.activeMatterCount}{' '}
                      <span className="font-normal text-ink-muted">
                        active {client.activeMatterCount === 1 ? 'matter' : 'matters'}
                      </span>
                    </span>
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Client Profile Drawer */}
      <Drawer
        open={Boolean(selectedClient)}
        onClose={() => setSelectedClientId(null)}
        size="lg"
        title={
          selectedClient ? (
            <div className="flex items-center gap-2.5 min-w-0">
              <Avatar name={selectedClient.name} size="md" />
              <div className="min-w-0">
                <p className="truncate text-base font-semibold text-ink-primary">
                  {selectedClient.name}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {selectedClient.id}
                  </span>
                  <Badge tone={SEGMENT_TONE[selectedClient.segment]} size="xs">
                    {selectedClient.segment}
                  </Badge>
                  <StatusBadge status={selectedClient.portalAccess} size="xs" />
                </div>
              </div>
            </div>
          ) : null
        }
        footer={
          selectedClient ? (
            <div className="flex w-full items-center justify-between gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<MessageCircle className="h-3.5 w-3.5 text-emerald-status" />}
                onClick={(e) => handleWhatsAppClick(e, selectedClient)}
              >
                Message on WhatsApp
              </Button>
              <Button variant="secondary" size="sm" onClick={() => setSelectedClientId(null)}>
                Close
              </Button>
            </div>
          ) : undefined
        }
      >
        {selectedClient && (
          <div className="space-y-6">
            {/* Contact & Engagement Summary */}
            <section className="space-y-3">
              <h3 className="text-xs font-semibold text-ink-secondary">
                Primary Contact &amp; Retainer
              </h3>
              <div className="grid grid-cols-1 gap-3 rounded-lg border border-subtle bg-surface-subtle/40 p-4 sm:grid-cols-2">
                <div>
                  <p className="text-[11px] text-ink-muted">Contact Person</p>
                  <p className="mt-0.5 text-sm font-medium text-ink-primary">
                    {selectedClient.primaryContact}
                  </p>
                  {selectedClient.designation && (
                    <p className="text-xs text-ink-secondary">{selectedClient.designation}</p>
                  )}
                </div>
                <div>
                  <p className="text-[11px] text-ink-muted">Location</p>
                  <p className="mt-0.5 text-sm font-medium text-ink-primary">
                    {selectedClient.city}, {selectedClient.state}
                  </p>
                  <p className="text-xs text-ink-secondary tabular-nums">
                    Onboarded {formatShortDate(selectedClient.onboardedDate)}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-ink-muted">Retainer Type</p>
                  <p className="mt-0.5 text-sm font-medium text-ink-primary">
                    {selectedClient.retainerType}
                  </p>
                </div>
                <div>
                  <p className="text-[11px] text-ink-muted">Lead Advocate</p>
                  <div className="mt-1 flex items-center gap-2">
                    <Avatar
                      name={TEAM_BY_ID[selectedClient.leadAdvocateId].name}
                      initials={TEAM_BY_ID[selectedClient.leadAdvocateId].initials}
                      size="xs"
                    />
                    <span className="text-sm font-medium text-ink-primary">
                      {TEAM_BY_ID[selectedClient.leadAdvocateId].shortName}
                    </span>
                  </div>
                </div>
                <div>
                  <p className="text-[11px] text-ink-muted">Email</p>
                  <a
                    href={`mailto:${selectedClient.email}`}
                    className="mt-0.5 inline-block text-sm text-accent hover:underline break-all"
                  >
                    {selectedClient.email}
                  </a>
                </div>
                <div>
                  <p className="text-[11px] text-ink-muted">Telephone &amp; WhatsApp</p>
                  <p className="mt-0.5 text-sm text-ink-primary tabular-nums">
                    {selectedClient.phone}
                  </p>
                  {selectedClient.whatsappPhone !== selectedClient.phone && (
                    <p className="text-xs text-ink-secondary tabular-nums">
                      WA: {selectedClient.whatsappPhone}
                    </p>
                  )}
                </div>
              </div>
            </section>

            {/* Regulatory Identifiers (GSTIN / CIN) */}
            {(selectedClient.gstin || selectedClient.cin) && (
              <section className="space-y-3">
                <h3 className="text-xs font-semibold text-ink-secondary">
                  Entity Registration Identifiers
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {selectedClient.gstin && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-subtle bg-surface px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[11px] text-ink-muted">GSTIN</p>
                        <p className="font-mono text-xs font-medium text-ink-primary tabular-nums">
                          {selectedClient.gstin}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Copy GSTIN"
                        onClick={() =>
                          handleCopy('GSTIN', selectedClient.gstin!, `${selectedClient.id}-gstin`)
                        }
                      >
                        {copiedField === `${selectedClient.id}-gstin` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-status" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  )}
                  {selectedClient.cin && (
                    <div className="flex items-center justify-between gap-2 rounded-lg border border-subtle bg-surface px-3.5 py-2.5">
                      <div className="min-w-0">
                        <p className="text-[11px] text-ink-muted">CIN / LLPIN</p>
                        <p className="font-mono text-xs font-medium text-ink-primary tabular-nums">
                          {selectedClient.cin}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        aria-label="Copy CIN"
                        onClick={() =>
                          handleCopy('CIN', selectedClient.cin!, `${selectedClient.id}-cin`)
                        }
                      >
                        {copiedField === `${selectedClient.id}-cin` ? (
                          <Check className="h-3.5 w-3.5 text-emerald-status" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              </section>
            )}

            {/* Quick Portal Access Toggle */}
            <section className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold text-ink-secondary">
                  <ShieldCheck className="h-3.5 w-3.5 text-ink-muted" />
                  Client Portal Access
                </h3>
                <StatusBadge status={selectedClient.portalAccess} size="xs" />
              </div>
              <div className="flex flex-col gap-3 rounded-lg border border-subtle bg-surface p-3.5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-ink-secondary leading-relaxed">
                  {selectedClient.portalAccess === 'Active'
                    ? 'Client can view orders, hearing dates, and shared bundles.'
                    : selectedClient.portalAccess === 'Invited'
                      ? 'Invitation pending acceptance by primary contact.'
                      : 'Portal access is disabled; shared files are hidden from client.'}
                </p>
                <div className="flex items-center gap-1.5 shrink-0">
                  {PORTAL_OPTIONS.map((status) => {
                    const active = selectedClient.portalAccess === status;
                    return (
                      <Button
                        key={status}
                        variant={active ? 'primary' : 'outline'}
                        size="xs"
                        onClick={() => {
                          if (!active) {
                            handlePortalAccessChange(selectedClient.id, status);
                          }
                        }}
                      >
                        {status}
                      </Button>
                    );
                  })}
                </div>
              </div>
            </section>

            {/* Chamber Notes */}
            <section className="space-y-2">
              <h3 className="text-xs font-semibold text-ink-secondary">Briefing Notes</h3>
              <p className="max-w-[68ch] text-sm text-ink-secondary leading-relaxed">
                {selectedClient.notes}
              </p>
            </section>

            {/* Linked Matters */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-ink-secondary">
                  Linked Matters ({selectedClientMatters.length})
                </h3>
              </div>
              {selectedClientMatters.length === 0 ? (
                <EmptyState
                  compact
                  title="No matters linked yet"
                  description="New litigations filed for this client will appear here automatically."
                />
              ) : (
                <div className="divide-y divide-subtle overflow-hidden rounded-lg border border-subtle bg-surface">
                  {selectedClientMatters.map((matter) => (
                    <button
                      key={matter.id}
                      type="button"
                      onClick={() => {
                        if (Object.prototype.hasOwnProperty.call(MATTERS_BY_ID, matter.id)) {
                          openMatterDrawer(matter.id);
                        }
                      }}
                      className="flex w-full items-start justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-hover/50"
                    >
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[11px] font-medium text-ink-muted tabular-nums">
                            {matter.id}
                          </span>
                          <span className="font-mono text-[11px] text-ink-secondary tabular-nums">
                            {formatCNR(matter.cnr)}
                          </span>
                          <MatterTypeBadge type={matter.practiceArea} />
                        </div>
                        <p className="text-sm font-medium text-ink-primary leading-snug">
                          {matter.title}
                        </p>
                        <p className="text-xs text-ink-muted">
                          {matter.court} · NDH{' '}
                          <span className="tabular-nums text-ink-secondary">
                            {formatShortDate(matter.nextHearingDate)}
                          </span>
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1.5 shrink-0">
                        <StatusBadge status={matter.status} size="xs" />
                        <ExternalLink className="h-3.5 w-3.5 text-ink-muted" />
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </Drawer>

      {/* Add Client Modal */}
      <Modal
        open={addModalOpen}
        onClose={() => setAddModalOpen(false)}
        size="lg"
        title="Add Client or Entity"
        description="Register a corporate entity or individual retainer in the chambers directory."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setAddModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" form="add-client-form">
              Save Client
            </Button>
          </>
        }
      >
        <form id="add-client-form" onSubmit={handleSubmitClient} className="space-y-4">
          {formError && (
            <div className="rounded-md border border-rose-status/30 bg-rose-soft px-3 py-2 text-xs font-medium text-rose-status">
              {formError}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Input
              label="Client / Entity Name *"
              placeholder="e.g. Aravalli Power Transmission Ltd."
              value={form.name}
              onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
              containerClassName="sm:col-span-2"
              required
            />

            <Select
              label="Segment"
              value={form.segment}
              onChange={(e) =>
                setForm((f) => ({ ...f, segment: e.target.value as ClientSegment }))
              }
              options={SEGMENT_OPTIONS.map((s) => ({ value: s, label: s }))}
            />

            <Select
              label="Retainer Type"
              value={form.retainerType}
              onChange={(e) =>
                setForm((f) => ({ ...f, retainerType: e.target.value as RetainerType }))
              }
              options={RETAINER_OPTIONS.map((r) => ({ value: r, label: r }))}
            />

            <Input
              label="Primary Contact *"
              placeholder="e.g. Vivek Kulkarni"
              value={form.primaryContact}
              onChange={(e) => setForm((f) => ({ ...f, primaryContact: e.target.value }))}
              required
            />

            <Input
              label="Designation"
              placeholder="e.g. General Counsel"
              value={form.designation}
              onChange={(e) => setForm((f) => ({ ...f, designation: e.target.value }))}
            />

            <Input
              label="Email *"
              type="email"
              placeholder="legal@entity.in"
              value={form.email}
              onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
              required
            />

            <Input
              label="Phone *"
              placeholder="+91 98110 42318"
              value={form.phone}
              onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
              required
            />

            <Input
              label="WhatsApp Number"
              placeholder="Defaults to phone number"
              value={form.whatsappPhone}
              onChange={(e) => setForm((f) => ({ ...f, whatsappPhone: e.target.value }))}
            />

            <Select
              label="Portal Access"
              value={form.portalAccess}
              onChange={(e) =>
                setForm((f) => ({ ...f, portalAccess: e.target.value as PortalAccessStatus }))
              }
              options={PORTAL_OPTIONS.map((p) => ({ value: p, label: p }))}
            />

            <Input
              label="City"
              placeholder="New Delhi"
              value={form.city}
              onChange={(e) => setForm((f) => ({ ...f, city: e.target.value }))}
            />

            <Input
              label="State"
              placeholder="Delhi"
              value={form.state}
              onChange={(e) => setForm((f) => ({ ...f, state: e.target.value }))}
            />

            {isCorporateSegment(form.segment) && (
              <>
                <Input
                  label="GSTIN (Optional)"
                  placeholder="07AAACA1234B1Z5"
                  value={form.gstin}
                  onChange={(e) => setForm((f) => ({ ...f, gstin: e.target.value }))}
                  className="font-mono uppercase"
                />
                <Input
                  label="CIN / LLPIN (Optional)"
                  placeholder="U40101DL2016PLC291042"
                  value={form.cin}
                  onChange={(e) => setForm((f) => ({ ...f, cin: e.target.value }))}
                  className="font-mono uppercase"
                />
              </>
            )}

            <Select
              label="Lead Advocate"
              value={form.leadAdvocateId}
              onChange={(e) =>
                setForm((f) => ({ ...f, leadAdvocateId: e.target.value as AdvocateId }))
              }
              options={TEAM.map((m) => ({
                value: m.id,
                label: `${m.shortName} — ${m.role}`,
              }))}
              containerClassName="sm:col-span-2"
            />

            <Textarea
              label="Briefing Notes"
              placeholder="Scope of engagement, active forums, or billing instructions..."
              value={form.notes}
              onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
              containerClassName="sm:col-span-2"
            />
          </div>
        </form>
      </Modal>
    </div>
  );
}
