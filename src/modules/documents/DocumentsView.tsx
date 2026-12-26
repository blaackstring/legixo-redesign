import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Check,
  ChevronRight,
  Copy,
  FileCheck2,
  FileSpreadsheet,
  FileText,
  Folder,
  FolderPlus,
  Gavel,
  HardDrive,
  Home,
  Image as ImageIcon,
  LayoutGrid,
  List,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  CLIENTS_BY_ID,
  DOCUMENTS,
  MATTERS,
  MATTERS_BY_ID,
  TEAM_BY_ID,
} from '@/data';
import type {
  DocumentCategory,
  DocumentFolderId,
  DocumentItem,
  FileFormat,
  MatterId,
} from '@/types/legal';
import { useAppState } from '@/context';
import {
  Avatar,
  AvatarGroup,
  Badge,
  Button,
  ConfirmDialog,
  Drawer,
  EmptyState,
  Input,
  Modal,
  SearchInput,
  Select,
  Tabs,
  Textarea,
} from '@/components/ui';
import {
  cn,
  copyToClipboard,
  formatFileSize,
  formatShortDate,
  listItemVariants,
} from '@/lib';

type ViewMode = 'list' | 'grid';
type CreateMode = 'file' | 'folder';

interface FolderMeta {
  id: DocumentFolderId;
  label: string;
  description: string;
}

const VAULT_FOLDERS: FolderMeta[] = [
  {
    id: 'my-drive',
    label: 'My Drive',
    description: 'Personal briefing binders, working submissions, and standby drafts.',
  },
  {
    id: 'cases',
    label: 'Cases',
    description: 'Filed pleadings, Vakalatnamas, certified orders, and matter bundles.',
  },
  {
    id: 'firm',
    label: 'Firm',
    description: 'Standard chamber SOPs, filing checklists, and master templates.',
  },
  {
    id: 'miscellaneous',
    label: 'Miscellaneous',
    description: 'Court fee receipts, dispatch registers, site maps, and rosters.',
  },
  {
    id: 'shared',
    label: 'Shared',
    description: 'Client portal packs and documents shared across chamber counsel.',
  },
  {
    id: 'trash',
    label: 'Trash',
    description: 'Deleted items retained for 30 days before permanent removal.',
  },
];

const FOLDER_LABEL_MAP: Record<DocumentFolderId, string> = {
  'my-drive': 'My Drive',
  cases: 'Cases',
  firm: 'Firm',
  miscellaneous: 'Miscellaneous',
  shared: 'Shared',
  trash: 'Trash',
};

const CATEGORY_OPTIONS: DocumentCategory[] = [
  'Vakalatnama',
  'Writ Petition',
  'Affidavit',
  'Certified Copy of Order',
  'Reply',
  'Legal Notice',
  'Arbitration Agreement',
  'Board Resolution',
  'Rejoinder',
  'Evidence Index',
  'Synopsis & Dates',
  'Written Statement',
  'Judgment',
  'SOP / Template',
];

const FILE_FORMAT_OPTIONS: Array<Exclude<FileFormat, 'FOLDER'>> = ['PDF', 'DOCX', 'XLSX', 'PNG'];

function inferFolderFromOrigin(originPath?: string): Exclude<DocumentFolderId, 'trash'> {
  if (!originPath) return 'my-drive';
  const normalized = originPath.toLowerCase();
  if (normalized.startsWith('cases')) return 'cases';
  if (normalized.startsWith('firm')) return 'firm';
  if (normalized.startsWith('miscellaneous')) return 'miscellaneous';
  if (normalized.startsWith('shared')) return 'shared';
  return 'my-drive';
}

function getFileIconConfig(doc: DocumentItem): {
  Icon: typeof FileText;
  bgClass: string;
  textClass: string;
  label: string;
} {
  if (doc.kind === 'folder' || doc.format === 'FOLDER') {
    return {
      Icon: Folder,
      bgClass: 'bg-amber-soft',
      textClass: 'text-amber-status',
      label: 'Folder',
    };
  }
  if (doc.category === 'Judgment' || doc.category === 'Certified Copy of Order') {
    return {
      Icon: Gavel,
      bgClass: 'bg-indigo-soft',
      textClass: 'text-indigo-status',
      label: doc.category === 'Judgment' ? 'Judgment' : 'Order',
    };
  }
  switch (doc.format) {
    case 'PDF':
      return {
        Icon: FileText,
        bgClass: 'bg-rose-soft',
        textClass: 'text-rose-status',
        label: 'PDF',
      };
    case 'DOCX':
      return {
        Icon: FileText,
        bgClass: 'bg-accent-soft',
        textClass: 'text-accent',
        label: 'DOCX',
      };
    case 'XLSX':
      return {
        Icon: FileSpreadsheet,
        bgClass: 'bg-emerald-soft',
        textClass: 'text-emerald-status',
        label: 'XLSX',
      };
    case 'PNG':
      return {
        Icon: ImageIcon,
        bgClass: 'bg-indigo-soft',
        textClass: 'text-indigo-status',
        label: 'PNG',
      };
    default:
      return {
        Icon: FileText,
        bgClass: 'bg-surface-subtle',
        textClass: 'text-ink-secondary',
        label: doc.format,
      };
  }
}

function DocIconTile({ doc, size = 'md' }: { doc: DocumentItem; size?: 'sm' | 'md' | 'lg' }) {
  const { Icon, bgClass, textClass } = getFileIconConfig(doc);
  const dims =
    size === 'sm' ? 'h-8 w-8 rounded-md' : size === 'lg' ? 'h-11 w-11 rounded-lg' : 'h-9 w-9 rounded-md';
  const iconSize = size === 'sm' ? 'h-4 w-4' : size === 'lg' ? 'h-5 w-5' : 'h-4 w-4';
  return (
    <span className={cn('inline-flex shrink-0 items-center justify-center', dims, bgClass, textClass)}>
      <Icon className={iconSize} aria-hidden="true" />
    </span>
  );
}

interface CreateItemForm {
  mode: CreateMode;
  name: string;
  folder: Exclude<DocumentFolderId, 'trash'>;
  category: DocumentCategory;
  format: Exclude<FileFormat, 'FOLDER'>;
  sizeKb: string;
  matterId: string;
  summary: string;
}

export function DocumentsView() {
  const { openMatterDrawer, openAskAI, toast } = useAppState();

  const [documents, setDocuments] = useState<DocumentItem[]>(() => [...DOCUMENTS]);
  const [activeFolder, setActiveFolder] = useState<DocumentFolderId>('cases');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<ViewMode>('list');
  const [previewDocId, setPreviewDocId] = useState<string | null>(null);
  const [pendingDeleteDoc, setPendingDeleteDoc] = useState<DocumentItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [form, setForm] = useState<CreateItemForm>({
    mode: 'file',
    name: '',
    folder: 'cases',
    category: 'Synopsis & Dates',
    format: 'PDF',
    sizeKb: '480',
    matterId: '',
    summary: '',
  });

  const folderCounts = useMemo(() => {
    const counts: Record<DocumentFolderId, number> = {
      'my-drive': 0,
      cases: 0,
      firm: 0,
      miscellaneous: 0,
      shared: 0,
      trash: 0,
    };
    for (const doc of documents) {
      counts[doc.folder] += 1;
    }
    return counts;
  }, [documents]);

  const activeFolderMeta = useMemo(
    () => VAULT_FOLDERS.find((f) => f.id === activeFolder) ?? VAULT_FOLDERS[0],
    [activeFolder]
  );

  const visibleDocuments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return documents
      .filter((doc) => doc.folder === activeFolder)
      .filter((doc) => {
        if (!q) return true;
        const matter = doc.matterId ? MATTERS_BY_ID[doc.matterId] : undefined;
        const addedBy = TEAM_BY_ID[doc.addedById];
        return (
          doc.name.toLowerCase().includes(q) ||
          doc.id.toLowerCase().includes(q) ||
          doc.category.toLowerCase().includes(q) ||
          doc.summary.toLowerCase().includes(q) ||
          (doc.matterId?.toLowerCase().includes(q) ?? false) ||
          (matter?.shortTitle.toLowerCase().includes(q) ?? false) ||
          (doc.originPath?.toLowerCase().includes(q) ?? false) ||
          addedBy.shortName.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        if (a.kind !== b.kind) return a.kind === 'folder' ? -1 : 1;
        return b.updatedAt.localeCompare(a.updatedAt);
      });
  }, [documents, activeFolder, search]);

  const previewDoc = useMemo(
    () => documents.find((d) => d.id === previewDocId) ?? null,
    [documents, previewDocId]
  );

  const handleCopyDocId = async (docId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const ok = await copyToClipboard(docId);
    if (ok) {
      setCopiedId(docId);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === docId ? null : prev));
      }, 1600);
      toast({ title: 'Document code copied', description: docId, variant: 'success' });
    }
  };

  const handleMoveToTrash = (doc: DocumentItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const originPath = doc.matterId
      ? `${FOLDER_LABEL_MAP[doc.folder]} / ${doc.matterId}`
      : FOLDER_LABEL_MAP[doc.folder];
    setDocuments((prev) =>
      prev.map((item) =>
        item.id === doc.id
          ? {
              ...item,
              folder: 'trash',
              originPath,
              deletedAt: '2026-12-26',
            }
          : item
      )
    );
    if (previewDocId === doc.id) {
      setPreviewDocId(null);
    }
    toast({
      title: 'Moved to Trash',
      description: `${doc.name} can be restored from Trash within 30 days.`,
      variant: 'info',
    });
  };

  const handleRestore = (doc: DocumentItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const targetFolder = inferFolderFromOrigin(doc.originPath);
    setDocuments((prev) =>
      prev.map((item) =>
        item.id === doc.id
          ? {
              ...item,
              folder: targetFolder,
              originPath: undefined,
              deletedAt: undefined,
              updatedAt: '2026-12-26',
            }
          : item
      )
    );
    toast({
      title: 'Document restored',
      description: `${doc.name} moved back to ${FOLDER_LABEL_MAP[targetFolder]}.`,
      variant: 'success',
    });
  };

  const handleConfirmPermanentDelete = () => {
    if (!pendingDeleteDoc) return;
    const deletedName = pendingDeleteDoc.name;
    setDocuments((prev) => prev.filter((item) => item.id !== pendingDeleteDoc.id));
    if (previewDocId === pendingDeleteDoc.id) {
      setPreviewDocId(null);
    }
    setPendingDeleteDoc(null);
    toast({
      title: 'Deleted permanently',
      description: `${deletedName} was removed from the vault.`,
      variant: 'warning',
    });
  };

  const handleOpenCreateModal = (mode: CreateMode = 'file') => {
    const defaultFolder: Exclude<DocumentFolderId, 'trash'> =
      activeFolder === 'trash' ? 'my-drive' : activeFolder;
    setForm({
      mode,
      name: '',
      folder: defaultFolder,
      category: mode === 'folder' ? 'Folder' : 'Synopsis & Dates',
      format: 'PDF',
      sizeKb: '480',
      matterId: '',
      summary: '',
    });
    setFormError(null);
    setCreateModalOpen(true);
  };

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = form.name.trim();
    if (!trimmedName) {
      setFormError(form.mode === 'folder' ? 'Folder name is required.' : 'File name is required.');
      return;
    }

    const nextNum = documents.reduce((max, doc) => {
      const parsed = Number.parseInt(doc.id.split('-')[2] ?? '0', 10);
      return Number.isFinite(parsed) ? Math.max(max, parsed) : max;
    }, 0) + 1;
    const newId = `DOC-2026-${String(nextNum).padStart(3, '0')}`;

    const isFolder = form.mode === 'folder';
    const ext = form.format.toLowerCase();
    const finalName = isFolder
      ? trimmedName
      : trimmedName.includes('.')
        ? trimmedName
        : `${trimmedName}.${ext}`;
    const sizeBytes = isFolder ? 0 : Math.max(12, Number.parseInt(form.sizeKb, 10) || 480) * 1024;
    const linkedMatterId = form.matterId ? (form.matterId as MatterId) : undefined;
    const linkedClientId = linkedMatterId ? MATTERS_BY_ID[linkedMatterId].clientId : undefined;

    const newItem: DocumentItem = {
      id: newId,
      name: finalName,
      kind: isFolder ? 'folder' : 'file',
      folder: form.folder,
      category: isFolder ? 'Folder' : form.category,
      format: isFolder ? 'FOLDER' : form.format,
      sizeLabel: isFolder ? '0 files' : formatFileSize(sizeBytes),
      sizeBytes,
      matterId: linkedMatterId,
      clientId: linkedClientId,
      addedById: 'ADV-001',
      updatedAt: '2026-12-26',
      version: isFolder ? undefined : 'v1.0',
      signed: false,
      itemCount: isFolder ? 0 : undefined,
      summary:
        form.summary.trim() ||
        (isFolder
          ? 'New chamber folder created to organize case records and working drafts.'
          : 'Uploaded to Legixo Document Vault for review and matter indexing.'),
    };

    setDocuments((prev) => [newItem, ...prev]);
    setActiveFolder(form.folder);
    setCreateModalOpen(false);
    toast({
      title: isFolder ? 'Folder created' : 'Document uploaded',
      description: `${newItem.name} added to ${FOLDER_LABEL_MAP[form.folder]}.`,
      variant: 'success',
    });
  };

  const isTrash = activeFolder === 'trash';

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-semibold tracking-tight text-ink-primary">
            Document Vault
          </h1>
          <p className="mt-0.5 text-sm text-ink-secondary">
            Indexed pleadings, certified orders, master templates, and client-shared bundles.
          </p>
        </div>
        <Button
          variant="primary"
          size="md"
          leftIcon={<Upload className="h-4 w-4" />}
          onClick={() => handleOpenCreateModal('file')}
        >
          Upload / New Folder
        </Button>
      </div>

      {/* 6 Animated Underline Tabs */}
      <Tabs<DocumentFolderId>
        layoutId="documents-vault-tabs"
        variant="underline"
        value={activeFolder}
        onChange={setActiveFolder}
        items={VAULT_FOLDERS.map((f) => ({
          id: f.id,
          label: f.label,
          count: folderCounts[f.id],
          icon:
            f.id === 'trash' ? (
              <Trash2 className="h-3.5 w-3.5" />
            ) : f.id === 'my-drive' ? (
              <HardDrive className="h-3.5 w-3.5" />
            ) : undefined,
        }))}
      />

      {/* Breadcrumb Strip + Search & View Toggle */}
      <div className="flex flex-col gap-3 rounded-lg border border-subtle bg-surface p-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-3 min-w-0">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-ink-muted shrink-0">
            <button
              type="button"
              onClick={() => setActiveFolder('my-drive')}
              className="inline-flex items-center gap-1 rounded px-1 py-0.5 hover:bg-surface-subtle hover:text-ink-primary transition-colors"
            >
              <Home className="h-3.5 w-3.5" />
              Vault
            </button>
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="font-medium text-ink-primary">{activeFolderMeta.label}</span>
          </nav>
          <span className="hidden h-4 w-px bg-subtle sm:inline-block" aria-hidden="true" />
          <p className="truncate text-xs text-ink-secondary">{activeFolderMeta.description}</p>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row sm:items-center shrink-0">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Search name, code, matter..."
            containerClassName="w-full sm:w-64"
          />
          <Tabs<ViewMode>
            layoutId="documents-view-toggle"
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

      {/* Trash Retention Banner */}
      {isTrash && visibleDocuments.length > 0 && (
        <div className="flex flex-col gap-2 rounded-lg border border-amber-status/30 bg-amber-soft/60 px-4 py-2.5 text-xs text-ink-primary sm:flex-row sm:items-center sm:justify-between">
          <span>
            Items in Trash retain their origin folder path for 30 days. Restore any file or delete permanently.
          </span>
          <span className="font-mono font-medium tabular-nums text-amber-status shrink-0">
            {visibleDocuments.length} in Trash
          </span>
        </div>
      )}

      {/* Document Listing */}
      {visibleDocuments.length === 0 ? (
        <EmptyState
          icon={isTrash ? <Trash2 className="h-5 w-5" /> : <Folder className="h-5 w-5" />}
          title={search ? 'No matching documents' : isTrash ? 'Trash is empty' : `No items in ${activeFolderMeta.label}`}
          description={
            search
              ? `No files or folders matched "${search}" inside ${activeFolderMeta.label}.`
              : isTrash
                ? 'Deleted documents appear here before permanent removal.'
                : 'Upload a court filing or create a folder to organize records here.'
          }
          action={
            search ? (
              <Button variant="secondary" size="sm" onClick={() => setSearch('')}>
                Clear search
              </Button>
            ) : !isTrash ? (
              <Button
                variant="secondary"
                size="sm"
                leftIcon={<Upload className="h-3.5 w-3.5" />}
                onClick={() => handleOpenCreateModal('file')}
              >
                Upload to {activeFolderMeta.label}
              </Button>
            ) : undefined
          }
        />
      ) : viewMode === 'list' ? (
        <div className="overflow-hidden rounded-lg border border-subtle bg-surface">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] border-collapse text-left">
              <thead>
                <tr className="border-b border-subtle bg-surface-subtle/60">
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                    Document / Folder
                  </th>
                  <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                    Code
                  </th>
                  {isTrash ? (
                    <>
                      <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                        Original Path
                      </th>
                      <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                        Deleted
                      </th>
                    </>
                  ) : (
                    <>
                      <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                        Linked Matter
                      </th>
                      <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                        Added By
                      </th>
                      <th className="px-4 py-2.5 text-xs font-medium text-ink-secondary">
                        Updated
                      </th>
                    </>
                  )}
                  <th className="px-4 py-2.5 text-right text-xs font-medium text-ink-secondary">
                    Size
                  </th>
                  <th className="px-4 py-2.5 text-right text-xs font-medium text-ink-secondary">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-subtle">
                {visibleDocuments.map((doc) => {
                  const author = TEAM_BY_ID[doc.addedById];
                  const matter = doc.matterId ? MATTERS_BY_ID[doc.matterId] : undefined;
                  const iconMeta = getFileIconConfig(doc);

                  return (
                    <tr
                      key={doc.id}
                      onClick={() => setPreviewDocId(doc.id)}
                      className="cursor-pointer transition-colors duration-150 hover:bg-surface-hover/50"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <DocIconTile doc={doc} size="sm" />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span className="truncate text-sm font-medium text-ink-primary">
                                {doc.name}
                              </span>
                              {doc.signed && (
                                <span title="Signed & executed">
                                  <FileCheck2
                                    className="h-3.5 w-3.5 text-emerald-status shrink-0"
                                    aria-label="Signed document"
                                  />
                                </span>
                              )}
                            </div>
                            <p className="truncate text-xs text-ink-muted">
                              {doc.category}
                              {doc.version ? ` · ${doc.version}` : ''}
                              {` · ${iconMeta.label}`}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={(e) => handleCopyDocId(doc.id, e)}
                          className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 font-mono text-[11px] text-ink-secondary tabular-nums hover:bg-surface-subtle hover:text-ink-primary transition-colors"
                          title="Copy document code"
                        >
                          {doc.id}
                          {copiedId === doc.id ? (
                            <Check className="h-3 w-3 text-emerald-status" />
                          ) : (
                            <Copy className="h-3 w-3 opacity-60" />
                          )}
                        </button>
                      </td>

                      {isTrash ? (
                        <>
                          <td className="px-4 py-3">
                            <span className="text-xs text-ink-secondary">
                              {doc.originPath ?? 'My Drive'}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-xs text-ink-muted tabular-nums whitespace-nowrap">
                            {doc.deletedAt ? formatShortDate(doc.deletedAt) : '—'}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-4 py-3">
                            {doc.matterId && matter ? (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  openMatterDrawer(doc.matterId!);
                                }}
                                className="inline-flex items-center gap-1.5 rounded-full border border-subtle bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary hover:border-accent hover:text-accent transition-colors whitespace-nowrap"
                              >
                                <span className="font-mono tabular-nums">{doc.matterId}</span>
                                <span className="max-w-[140px] truncate">{matter.shortTitle}</span>
                              </button>
                            ) : (
                              <span className="text-xs text-ink-muted">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-2 whitespace-nowrap">
                              <Avatar name={author.name} initials={author.initials} size="xs" />
                              <span className="text-xs text-ink-secondary">{author.shortName}</span>
                            </div>
                          </td>
                          <td className="px-4 py-3 text-xs text-ink-muted tabular-nums whitespace-nowrap">
                            {formatShortDate(doc.updatedAt)}
                          </td>
                        </>
                      )}

                      <td className="px-4 py-3 text-right font-mono text-xs text-ink-secondary tabular-nums whitespace-nowrap">
                        {doc.sizeLabel}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {isTrash ? (
                            <>
                              <Button
                                variant="outline"
                                size="xs"
                                leftIcon={<RotateCcw className="h-3 w-3" />}
                                onClick={(e) => handleRestore(doc, e)}
                              >
                                Restore
                              </Button>
                              <Button
                                variant="ghost"
                                size="xs"
                                className="text-rose-status hover:bg-rose-soft hover:text-rose-status"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setPendingDeleteDoc(doc);
                                }}
                              >
                                Delete
                              </Button>
                            </>
                          ) : (
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Move ${doc.name} to Trash`}
                              title="Move to Trash"
                              className="text-ink-muted hover:text-rose-status hover:bg-rose-soft"
                              onClick={(e) => handleMoveToTrash(doc, e)}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          )}
                        </div>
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
          className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3"
        >
          <AnimatePresence mode="popLayout">
            {visibleDocuments.map((doc) => {
              const author = TEAM_BY_ID[doc.addedById];
              const matter = doc.matterId ? MATTERS_BY_ID[doc.matterId] : undefined;
              return (
                <motion.article
                  key={doc.id}
                  layout="position"
                  variants={listItemVariants}
                  initial="initial"
                  animate="animate"
                  exit={{ opacity: 0, scale: 0.98, transition: { duration: 0.12 } }}
                  whileHover={{ y: -1 }}
                  transition={{ duration: 0.15 }}
                  onClick={() => setPreviewDocId(doc.id)}
                  className="flex cursor-pointer flex-col justify-between gap-3 rounded-lg border border-subtle bg-surface p-4 transition-colors duration-150 hover:border-strong hover:bg-surface-hover/30"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <DocIconTile doc={doc} size="md" />
                      <div className="flex items-center gap-1.5">
                        {doc.signed && (
                          <Badge tone="emerald" size="xs">
                            Signed
                          </Badge>
                        )}
                        <button
                          type="button"
                          onClick={(e) => handleCopyDocId(doc.id, e)}
                          className="inline-flex items-center gap-1 rounded bg-surface-subtle px-1.5 py-0.5 font-mono text-[10px] text-ink-muted tabular-nums hover:text-ink-primary transition-colors"
                          title="Copy document code"
                        >
                          {doc.id}
                          {copiedId === doc.id ? (
                            <Check className="h-2.5 w-2.5 text-emerald-status" />
                          ) : (
                            <Copy className="h-2.5 w-2.5 opacity-60" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1 min-w-0">
                      <h2 className="line-clamp-2 text-sm font-semibold text-ink-primary leading-snug">
                        {doc.name}
                      </h2>
                      <p className="text-xs text-ink-muted">
                        {doc.category} · <span className="tabular-nums">{doc.sizeLabel}</span>
                      </p>
                    </div>

                    {isTrash ? (
                      <div className="space-y-1 rounded-md bg-surface-subtle/70 px-2.5 py-2 text-[11px] text-ink-secondary">
                        <p className="truncate">
                          <span className="text-ink-muted">From:</span> {doc.originPath ?? 'My Drive'}
                        </p>
                        <p className="tabular-nums">
                          <span className="text-ink-muted">Deleted:</span>{' '}
                          {doc.deletedAt ? formatShortDate(doc.deletedAt) : '—'}
                        </p>
                      </div>
                    ) : (
                      matter &&
                      doc.matterId && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openMatterDrawer(doc.matterId!);
                          }}
                          className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-subtle bg-surface-subtle px-2 py-0.5 text-[11px] font-medium text-ink-secondary hover:border-accent hover:text-accent transition-colors"
                        >
                          <span className="font-mono tabular-nums shrink-0">{doc.matterId}</span>
                          <span className="truncate">{matter.shortTitle}</span>
                        </button>
                      )
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-subtle pt-3">
                    {isTrash ? (
                      <div className="flex w-full items-center justify-between gap-2">
                        <Button
                          variant="outline"
                          size="xs"
                          leftIcon={<RotateCcw className="h-3 w-3" />}
                          onClick={(e) => handleRestore(doc, e)}
                        >
                          Restore
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-rose-status hover:bg-rose-soft hover:text-rose-status"
                          onClick={(e) => {
                            e.stopPropagation();
                            setPendingDeleteDoc(doc);
                          }}
                        >
                          Delete Permanently
                        </Button>
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-2 min-w-0">
                          <Avatar name={author.name} initials={author.initials} size="xs" />
                          <span className="truncate text-xs text-ink-muted tabular-nums">
                            {formatShortDate(doc.updatedAt)}
                          </span>
                        </div>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label={`Move ${doc.name} to Trash`}
                          title="Move to Trash"
                          className="text-ink-muted hover:text-rose-status hover:bg-rose-soft"
                          onClick={(e) => handleMoveToTrash(doc, e)}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </>
                    )}
                  </div>
                </motion.article>
              );
            })}
          </AnimatePresence>
        </motion.div>
      )}

      {/* Document Preview Drawer */}
      <Drawer
        open={Boolean(previewDoc)}
        onClose={() => setPreviewDocId(null)}
        size="lg"
        title={
          previewDoc ? (
            <div className="flex items-center gap-3 min-w-0">
              <DocIconTile doc={previewDoc} size="md" />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-ink-primary">
                  {previewDoc.name}
                </p>
                <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[11px] text-ink-muted tabular-nums">
                    {previewDoc.id}
                  </span>
                  <Badge tone="neutral" size="xs">
                    {previewDoc.format}
                  </Badge>
                  {previewDoc.signed && (
                    <Badge tone="emerald" size="xs">
                      Signed
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          ) : null
        }
        footer={
          previewDoc ? (
            <div className="flex w-full flex-wrap items-center justify-between gap-2">
              {previewDoc.folder === 'trash' ? (
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                    onClick={() => {
                      handleRestore(previewDoc);
                      setPreviewDocId(null);
                    }}
                  >
                    Restore
                  </Button>
                  <Button
                    variant="danger"
                    size="sm"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => setPendingDeleteDoc(previewDoc)}
                  >
                    Delete Permanently
                  </Button>
                </div>
              ) : (
                <div className="flex items-center gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="text-rose-status hover:bg-rose-soft hover:text-rose-status"
                    leftIcon={<Trash2 className="h-3.5 w-3.5" />}
                    onClick={() => handleMoveToTrash(previewDoc)}
                  >
                    Move to Trash
                  </Button>
                  <Button
                    variant="accent-soft"
                    size="sm"
                    leftIcon={<Sparkles className="h-3.5 w-3.5" />}
                    onClick={() => {
                      const matter = previewDoc.matterId
                        ? MATTERS_BY_ID[previewDoc.matterId]
                        : undefined;
                      openAskAI({
                        matterId: previewDoc.matterId ?? null,
                        matterTitle: matter?.shortTitle ?? null,
                        initialPrompt: `Summarize key legal points and action items from ${previewDoc.id} (${previewDoc.name}).`,
                      });
                    }}
                  >
                    Ask AI
                  </Button>
                </div>
              )}
              <Button variant="secondary" size="sm" onClick={() => setPreviewDocId(null)}>
                Close
              </Button>
            </div>
          ) : undefined
        }
      >
        {previewDoc && (
          <div className="space-y-6">
            {/* Metadata Grid */}
            <section className="grid grid-cols-2 gap-3 rounded-lg border border-subtle bg-surface-subtle/40 p-4 text-xs sm:grid-cols-3">
              <div>
                <p className="text-[11px] text-ink-muted">Location</p>
                <p className="mt-0.5 font-medium text-ink-primary">
                  {FOLDER_LABEL_MAP[previewDoc.folder]}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-ink-muted">Category</p>
                <p className="mt-0.5 font-medium text-ink-primary">{previewDoc.category}</p>
              </div>
              <div>
                <p className="text-[11px] text-ink-muted">Size</p>
                <p className="mt-0.5 font-mono font-medium text-ink-primary tabular-nums">
                  {previewDoc.sizeLabel}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-ink-muted">Updated</p>
                <p className="mt-0.5 font-medium text-ink-primary tabular-nums">
                  {formatShortDate(previewDoc.updatedAt)}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-ink-muted">Version</p>
                <p className="mt-0.5 font-mono font-medium text-ink-primary">
                  {previewDoc.version ?? (previewDoc.kind === 'folder' ? `${previewDoc.itemCount ?? 0} items` : '—')}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-ink-muted">Added By</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <Avatar
                    name={TEAM_BY_ID[previewDoc.addedById].name}
                    initials={TEAM_BY_ID[previewDoc.addedById].initials}
                    size="xs"
                  />
                  <span className="truncate font-medium text-ink-primary">
                    {TEAM_BY_ID[previewDoc.addedById].shortName}
                  </span>
                </div>
              </div>
            </section>

            {/* Trash origin metadata */}
            {previewDoc.folder === 'trash' && (
              <section className="rounded-lg border border-amber-status/30 bg-amber-soft/50 p-3.5 text-xs">
                <p className="font-medium text-ink-primary">Trash Recovery Details</p>
                <p className="mt-1 text-ink-secondary">
                  Original location: <span className="font-medium">{previewDoc.originPath ?? 'My Drive'}</span>
                </p>
                <p className="mt-0.5 text-ink-secondary tabular-nums">
                  Deleted on: {previewDoc.deletedAt ? formatShortDate(previewDoc.deletedAt) : '—'}
                </p>
              </section>
            )}

            {/* Summary */}
            <section className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold text-ink-secondary">
                  Legal Record Summary
                </h3>
                <button
                  type="button"
                  onClick={() => handleCopyDocId(previewDoc.id)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                >
                  {copiedId === previewDoc.id ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                  Copy {previewDoc.id}
                </button>
              </div>
              <p className="max-w-[68ch] text-sm text-ink-secondary leading-relaxed">
                {previewDoc.summary}
              </p>
            </section>

            {/* Synthetic Paper Preview Surface */}
            {previewDoc.kind === 'file' && (
              <section className="space-y-2">
                <h3 className="text-xs font-semibold text-ink-secondary">
                  Document Sheet Preview
                </h3>
                <div className="rounded-lg border border-subtle bg-surface-subtle/30 p-5 space-y-3">
                  <div className="flex items-center justify-between border-b border-subtle pb-3">
                    <div className="space-y-0.5">
                      <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                        {previewDoc.id} · {previewDoc.category.toUpperCase()}
                      </p>
                      <p className="text-sm font-semibold text-ink-primary">
                        {previewDoc.matterId
                          ? MATTERS_BY_ID[previewDoc.matterId].court
                          : 'Deshmukh Chambers — Internal Record'}
                      </p>
                    </div>
                    <Badge tone="neutral" size="xs">
                      Sample Demo Data
                    </Badge>
                  </div>
                  <div className="space-y-2 text-xs text-ink-secondary leading-relaxed max-w-[65ch]">
                    {previewDoc.matterId && (
                      <p>
                        <span className="font-medium text-ink-primary">Matter:</span>{' '}
                        {MATTERS_BY_ID[previewDoc.matterId].title} (
                        <span className="font-mono">{MATTERS_BY_ID[previewDoc.matterId].filingNumber}</span>)
                      </p>
                    )}
                    {previewDoc.clientId && (
                      <p>
                        <span className="font-medium text-ink-primary">Client:</span>{' '}
                        {CLIENTS_BY_ID[previewDoc.clientId].name}
                      </p>
                    )}
                    <p>{previewDoc.summary}</p>
                    <p className="pt-2 text-[11px] text-ink-muted">
                      Preview rendered from synthetic workspace metadata. Original binary file is not attached in Demo Mode.
                    </p>
                  </div>
                </div>
              </section>
            )}

            {/* Linked Matter & Shared With */}
            {(previewDoc.matterId || (previewDoc.sharedWithIds && previewDoc.sharedWithIds.length > 0)) && (
              <section className="space-y-3">
                {previewDoc.matterId && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold text-ink-secondary">Linked Matter</h3>
                    <button
                      type="button"
                      onClick={() => openMatterDrawer(previewDoc.matterId!)}
                      className="flex w-full items-center justify-between gap-3 rounded-lg border border-subtle bg-surface px-3.5 py-2.5 text-left transition-colors hover:border-accent hover:bg-accent-soft/30"
                    >
                      <div className="min-w-0">
                        <p className="font-mono text-[11px] text-ink-muted tabular-nums">
                          {previewDoc.matterId} · {MATTERS_BY_ID[previewDoc.matterId].filingNumber}
                        </p>
                        <p className="truncate text-sm font-medium text-ink-primary">
                          {MATTERS_BY_ID[previewDoc.matterId].title}
                        </p>
                      </div>
                      <ChevronRight className="h-4 w-4 text-ink-muted shrink-0" />
                    </button>
                  </div>
                )}

                {previewDoc.sharedWithIds && previewDoc.sharedWithIds.length > 0 && (
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-semibold text-ink-secondary">Shared With</h3>
                    <div className="flex items-center gap-3">
                      <AvatarGroup
                        items={previewDoc.sharedWithIds.map((id) => ({
                          name: TEAM_BY_ID[id].name,
                          initials: TEAM_BY_ID[id].initials,
                        }))}
                        size="sm"
                      />
                      <span className="text-xs text-ink-secondary">
                        {previewDoc.sharedWithIds.map((id) => TEAM_BY_ID[id].shortName).join(', ')}
                      </span>
                    </div>
                  </div>
                )}
              </section>
            )}
          </div>
        )}
      </Drawer>

      {/* Permanent Delete Confirm Dialog */}
      <ConfirmDialog
        open={Boolean(pendingDeleteDoc)}
        onClose={() => setPendingDeleteDoc(null)}
        onConfirm={handleConfirmPermanentDelete}
        title="Delete permanently?"
        description={
          pendingDeleteDoc
            ? `This will permanently remove "${pendingDeleteDoc.name}" (${pendingDeleteDoc.id}) from the Document Vault. This action cannot be undone.`
            : ''
        }
        confirmLabel="Delete Permanently"
        destructive
      />

      {/* Upload / New Folder Modal */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        size="md"
        title="Upload Document or Create Folder"
        description="Add a new legal filing record or folder into the vault."
        footer={
          <>
            <Button variant="ghost" size="sm" onClick={() => setCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button variant="primary" size="sm" type="submit" form="create-doc-form">
              {form.mode === 'folder' ? 'Create Folder' : 'Add Document'}
            </Button>
          </>
        }
      >
        <form id="create-doc-form" onSubmit={handleCreateSubmit} className="space-y-4">
          <Tabs<CreateMode>
            layoutId="documents-create-mode"
            variant="pill"
            size="sm"
            fullWidth
            value={form.mode}
            onChange={(mode) => {
              setForm((f) => ({
                ...f,
                mode,
                category: mode === 'folder' ? 'Folder' : 'Synopsis & Dates',
              }));
              setFormError(null);
            }}
            items={[
              { id: 'file', label: 'Upload File', icon: <Upload className="h-3.5 w-3.5" /> },
              { id: 'folder', label: 'New Folder', icon: <FolderPlus className="h-3.5 w-3.5" /> },
            ]}
          />

          {formError && (
            <div className="rounded-md border border-rose-status/30 bg-rose-soft px-3 py-2 text-xs font-medium text-rose-status">
              {formError}
            </div>
          )}

          <Input
            label={form.mode === 'folder' ? 'Folder Name *' : 'Document Name *'}
            placeholder={
              form.mode === 'folder'
                ? 'e.g. MAT-002 — Rejoinder Annexures'
                : 'e.g. Amended_Synopsis_WP_4821_2025.pdf'
            }
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            required
          />

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Select
              label="Destination Folder"
              value={form.folder}
              onChange={(e) =>
                setForm((f) => ({
                  ...f,
                  folder: e.target.value as Exclude<DocumentFolderId, 'trash'>,
                }))
              }
              options={VAULT_FOLDERS.filter((f) => f.id !== 'trash').map((f) => ({
                value: f.id,
                label: f.label,
              }))}
            />

            {form.mode === 'file' ? (
              <Select
                label="Category"
                value={form.category}
                onChange={(e) =>
                  setForm((f) => ({ ...f, category: e.target.value as DocumentCategory }))
                }
                options={CATEGORY_OPTIONS.map((c) => ({ value: c, label: c }))}
              />
            ) : (
              <Select
                label="Linked Matter (Optional)"
                value={form.matterId}
                onChange={(e) => setForm((f) => ({ ...f, matterId: e.target.value }))}
                options={[
                  { value: '', label: 'None (General)' },
                  ...MATTERS.map((m) => ({ value: m.id, label: `${m.id} · ${m.shortTitle}` })),
                ]}
              />
            )}
          </div>

          {form.mode === 'file' && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <Select
                label="Format"
                value={form.format}
                onChange={(e) =>
                  setForm((f) => ({
                    ...f,
                    format: e.target.value as Exclude<FileFormat, 'FOLDER'>,
                  }))
                }
                options={FILE_FORMAT_OPTIONS.map((fmt) => ({ value: fmt, label: fmt }))}
              />
              <Input
                label="Approx. Size (KB)"
                type="number"
                min={10}
                max={50000}
                value={form.sizeKb}
                onChange={(e) => setForm((f) => ({ ...f, sizeKb: e.target.value }))}
                className="tabular-nums"
              />
              <Select
                label="Linked Matter"
                value={form.matterId}
                onChange={(e) => setForm((f) => ({ ...f, matterId: e.target.value }))}
                options={[
                  { value: '', label: 'None' },
                  ...MATTERS.map((m) => ({ value: m.id, label: `${m.id} · ${m.shortTitle}` })),
                ]}
              />
            </div>
          )}

          <Textarea
            label="Summary / Filing Note"
            placeholder="Brief note describing contents, filing date, or annexure references..."
            value={form.summary}
            onChange={(e) => setForm((f) => ({ ...f, summary: e.target.value }))}
          />
        </form>
      </Modal>
    </div>
  );
}
