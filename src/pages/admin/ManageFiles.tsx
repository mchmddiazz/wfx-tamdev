import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  File as FileIcon,
  FileText,
  Folder,
  FolderPlus,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  StoredFileItem,
  createPortfolioFolder,
  deletePortfolioFile,
  deletePortfolioFolder,
  listPortfolioTree,
  uploadPortfolioFile,
} from '../../lib/storage';
import { ConfirmDialog } from '../../components/admin/ConfirmDialog';

function formatBytes(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function formatDate(iso: string): string {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

function isImageFile(item: StoredFileItem): boolean {
  return (
    item.mimeType.startsWith('image/') ||
    /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(item.name)
  );
}

interface FolderNode {
  name: string;
  path: string;
  depth: number;
  children: FolderNode[];
}

function buildFolderTree(paths: string[]): FolderNode[] {
  const roots: FolderNode[] = [];
  const map = new Map<string, FolderNode>();

  const sorted = [...paths].sort((a, b) => a.localeCompare(b));
  for (const fullPath of sorted) {
    const parts = fullPath.split('/').filter(Boolean).slice(0, 3);
    let currentPath = '';
    let parentChildren = roots;

    parts.forEach((part, idx) => {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      let node = map.get(currentPath);
      if (!node) {
        node = {
          name: part,
          path: currentPath,
          depth: idx + 1,
          children: [],
        };
        map.set(currentPath, node);
        parentChildren.push(node);
      }
      parentChildren = node.children;
    });
  }

  return roots;
}

export default function ManageFiles() {
  const [files, setFiles] = useState<StoredFileItem[]>([]);
  const [folders, setFolders] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);

  // Selected folder in tree ('' = root "Files" showing all files)
  const [selectedFolder, setSelectedFolder] = useState<string>('');
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set());

  // Create folder inline state
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');
  const [creatingBusy, setCreatingBusy] = useState(false);

  const [search, setSearch] = useState('');
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string[] | null>(null);
  const [deleteFolderTarget, setDeleteFolderTarget] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchTree = async () => {
    setLoading(true);
    const { files: nextFiles, folders: nextFolders } = await listPortfolioTree(3);
    setFiles(nextFiles);
    setFolders(nextFolders);
    setLoading(false);
  };

  useEffect(() => {
    fetchTree();
  }, []);

  const folderTree = useMemo(() => buildFolderTree(folders), [folders]);
  const selectedDepth = selectedFolder ? selectedFolder.split('/').length : 0;
  const canCreateSubfolder = selectedDepth < 3;

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      if (selectedFolder) {
        const matchesFolder =
          f.folder === selectedFolder || f.folder.startsWith(`${selectedFolder}/`);
        if (!matchesFolder) return false;
      }
      if (q && !f.name.toLowerCase().includes(q) && !f.folder.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [files, selectedFolder, search]);

  const allSelected =
    filtered.length > 0 && filtered.every((f) => selectedPaths.has(f.path));

  const toggleAll = () => {
    if (allSelected) {
      setSelectedPaths(new Set());
    } else {
      setSelectedPaths(new Set(filtered.map((f) => f.path)));
    }
  };

  const toggleOne = (path: string) => {
    setSelectedPaths((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const toggleExpand = (path: string) => {
    setExpandedFolders((prev) => {
      const next = new Set(prev);
      if (next.has(path)) next.delete(path);
      else next.add(path);
      return next;
    });
  };

  const handleCreateFolder = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = newFolderName
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9-_ ]/g, '')
      .replace(/\s+/g, '-');
    if (!cleaned || !canCreateSubfolder) return;

    const targetPath = selectedFolder ? `${selectedFolder}/${cleaned}` : cleaned;
    setCreatingBusy(true);
    try {
      await createPortfolioFolder(targetPath);
      if (selectedFolder) {
        setExpandedFolders((prev) => new Set(prev).add(selectedFolder));
      }
      setNewFolderName('');
      setIsCreatingFolder(false);
      setSelectedFolder(targetPath);
      await fetchTree();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to create folder');
    } finally {
      setCreatingBusy(false);
    }
  };

  const handleUploadFiles = async (fileList: FileList) => {
    setUploading(true);
    const targetFolder = selectedFolder || 'blog';
    try {
      for (const file of Array.from(fileList)) {
        await uploadPortfolioFile(file, targetFolder);
      }
      await fetchTree();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to upload file(s)');
    } finally {
      setUploading(false);
    }
  };

  const handleCopy = (item: StoredFileItem) => {
    navigator.clipboard.writeText(item.publicUrl);
    setCopiedPath(item.path);
    setTimeout(() => setCopiedPath(null), 1500);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      for (const path of deleteTarget) {
        await deletePortfolioFile(path);
      }
      setSelectedPaths(new Set());
      setDeleteTarget(null);
      await fetchTree();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to delete file(s)');
    } finally {
      setDeleting(false);
    }
  };

  const confirmDeleteFolder = async () => {
    if (!deleteFolderTarget) return;
    setDeleting(true);
    try {
      await deletePortfolioFolder(deleteFolderTarget);
      if (
        selectedFolder === deleteFolderTarget ||
        selectedFolder.startsWith(`${deleteFolderTarget}/`)
      ) {
        setSelectedFolder('');
      }
      setSelectedPaths(new Set());
      setDeleteFolderTarget(null);
      await fetchTree();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to delete folder');
    } finally {
      setDeleting(false);
    }
  };

  const renderTreeNodes = (nodes: FolderNode[]) =>
    nodes.map((node) => {
      const hasChildren = node.children.length > 0;
      const isExpanded = expandedFolders.has(node.path);
      const isSelected = selectedFolder === node.path;

      return (
        <div key={node.path} className="space-y-0.5">
          <div
            className={`group flex items-center justify-between gap-1.5 px-2 py-1.5 rounded-lg text-xs cursor-pointer transition ${
              isSelected
                ? 'bg-neutral-800 text-white font-medium'
                : 'text-neutral-400 hover:bg-neutral-800/50 hover:text-neutral-200'
            }`}
            style={{ paddingLeft: `${node.depth * 12}px` }}
            onClick={() => {
              setSelectedFolder(node.path);
              setSelectedPaths(new Set());
            }}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {hasChildren ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleExpand(node.path);
                  }}
                  className="p-0.5 text-neutral-500 hover:text-neutral-200"
                >
                  {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
                </button>
              ) : (
                <span className="w-4 shrink-0" />
              )}
              <Folder size={13} className="shrink-0 text-neutral-400" />
              <span className="truncate">{node.name}</span>
            </div>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                setDeleteFolderTarget(node.path);
              }}
              title={`Delete /${node.path}`}
              aria-label={`Delete folder ${node.name}`}
              className={`p-1 rounded text-neutral-500 hover:text-red-400 hover:bg-red-500/10 transition shrink-0 ${
                isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100 focus:opacity-100'
              }`}
            >
              <Trash2 size={11} />
            </button>
          </div>

          {hasChildren && isExpanded && (
            <div className="space-y-0.5">{renderTreeNodes(node.children)}</div>
          )}
        </div>
      );
    });

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-lg sm:text-xl font-bold">
          <FileText size={18} className="text-neutral-300" />
          <h1>Files</h1>
          {selectedFolder && (
            <span className="text-xs font-mono font-normal text-neutral-400">
              / {selectedFolder}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {selectedFolder && (
            <button
              type="button"
              onClick={() => setDeleteFolderTarget(selectedFolder)}
              title={`Delete /${selectedFolder} and all files inside`}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 hover:bg-red-500/20 transition"
            >
              <Trash2 size={13} />
              <span>Delete folder</span>
            </button>
          )}

          <button
            type="button"
            disabled={!canCreateSubfolder}
            onClick={() => setIsCreatingFolder((v) => !v)}
            title={
              canCreateSubfolder
                ? 'Create folder inside selected folder'
                : 'Maximum 3 folder levels reached'
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg bg-neutral-900 text-neutral-200 border border-neutral-800 hover:bg-neutral-800 disabled:opacity-40 transition"
          >
            <FolderPlus size={13} />
            <span>New folder</span>
          </button>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,application/pdf"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                handleUploadFiles(e.target.files);
              }
              e.target.value = '';
            }}
          />

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs sm:text-sm font-semibold rounded-lg bg-orange-600 text-white hover:bg-orange-700 disabled:opacity-50 transition"
          >
            <Plus size={14} />
            <span>{uploading ? 'Uploading...' : 'Files'}</span>
          </button>
        </div>
      </div>

      {/* 2-Column Layout: Folder Tree Sidebar + Files Table */}
      <div className="flex flex-col md:flex-row gap-4 items-start">
        {/* Additional Folder Tree Sidebar (max 3 levels) */}
        <aside className="w-full md:w-56 shrink-0 bg-neutral-900/70 border border-neutral-800 rounded-xl p-3 space-y-2">
          <div
            onClick={() => {
              setSelectedFolder('');
              setSelectedPaths(new Set());
            }}
            className={`flex items-center justify-between px-2.5 py-1.5 rounded-lg text-xs cursor-pointer transition ${
              selectedFolder === ''
                ? 'bg-neutral-800 text-white font-medium'
                : 'text-neutral-300 hover:bg-neutral-800/50'
            }`}
          >
            <span className="flex items-center gap-2">
              <FileText size={13} />
              <span>Files</span>
            </span>
            <span className="text-[10px] font-mono text-neutral-500">
              {files.length}
            </span>
          </div>

          <div className="space-y-0.5">{renderTreeNodes(folderTree)}</div>

          {isCreatingFolder && (
            <form onSubmit={handleCreateFolder} className="pt-2 border-t border-neutral-800 space-y-2">
              <p className="text-[10px] font-mono text-neutral-400">
                In: /{selectedFolder || 'root'} (lvl {selectedDepth + 1}/3)
              </p>
              <input
                type="text"
                autoFocus
                value={newFolderName}
                onChange={(e) => setNewFolderName(e.target.value)}
                placeholder="folder-name"
                className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-white placeholder:text-neutral-600 focus:outline-none focus:border-orange-500"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  disabled={creatingBusy || !newFolderName.trim()}
                  className="flex-1 py-1 rounded bg-orange-600 text-white text-[11px] font-semibold hover:bg-orange-700 disabled:opacity-50"
                >
                  {creatingBusy ? 'Creating...' : 'Create'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsCreatingFolder(false);
                    setNewFolderName('');
                  }}
                  className="px-2 py-1 rounded bg-neutral-800 text-[11px] text-neutral-300 hover:bg-neutral-700"
                >
                  Cancel
                </button>
              </div>
            </form>
          )}
        </aside>

        {/* Files Table Card */}
        <div className="flex-1 min-w-0 w-full bg-neutral-900/70 border border-neutral-800 rounded-xl overflow-hidden">
          {/* Search & Bulk Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-neutral-800">
            <div className="relative flex-1 min-w-[200px] max-w-md">
              <Search
                size={13}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search and filter"
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs text-neutral-200 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500"
              />
            </div>

            {selectedPaths.size > 0 && (
              <div className="flex items-center gap-2">
                <span className="text-xs text-neutral-400">
                  {selectedPaths.size} selected
                </span>
                <button
                  type="button"
                  onClick={() => setDeleteTarget(Array.from(selectedPaths))}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-red-500/15 hover:bg-red-500/25 text-xs text-red-400 transition"
                >
                  <Trash2 size={12} />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>

          {/* Table */}
          {loading ? (
            <div className="py-12 text-center text-xs text-neutral-400">
              Loading uploaded files...
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-14 px-4 text-center space-y-2">
              <p className="text-sm text-neutral-400">
                No files in {selectedFolder ? `/${selectedFolder}` : 'storage'} yet.
              </p>
              <p className="text-[11px] font-mono text-neutral-500">
                Upload files using the + Files button above.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-neutral-800 bg-neutral-950/50 text-[11px] font-medium text-neutral-400">
                    <th className="py-2.5 pl-4 pr-2 w-9">
                      <input
                        type="checkbox"
                        checked={allSelected}
                        onChange={toggleAll}
                        aria-label="Select all files"
                        className="rounded border-neutral-700 bg-neutral-900 accent-orange-600"
                      />
                    </th>
                    <th className="py-2.5 px-3">File name</th>
                    <th className="py-2.5 px-3">Folder</th>
                    <th className="py-2.5 px-3">Date added</th>
                    <th className="py-2.5 px-3">Size</th>
                    <th className="py-2.5 pl-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-800/80 text-xs">
                  {filtered.map((item) => {
                    const checked = selectedPaths.has(item.path);
                    return (
                      <tr
                        key={item.path}
                        className={`hover:bg-neutral-800/40 transition ${
                          checked ? 'bg-orange-500/5' : ''
                        }`}
                      >
                        <td className="py-2.5 pl-4 pr-2">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleOne(item.path)}
                            aria-label={`Select ${item.name}`}
                            className="rounded border-neutral-700 bg-neutral-900 accent-orange-600"
                          />
                        </td>
                        <td className="py-2.5 px-3">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 rounded-lg border border-neutral-800 bg-neutral-950 flex items-center justify-center shrink-0 overflow-hidden">
                              {isImageFile(item) ? (
                                <img
                                  src={item.publicUrl}
                                  alt={item.name}
                                  loading="lazy"
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <FileIcon size={14} className="text-neutral-500" />
                              )}
                            </div>
                            <a
                              href={item.publicUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="font-medium text-neutral-100 hover:text-orange-400 transition truncate max-w-[220px]"
                            >
                              {item.name}
                            </a>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 whitespace-nowrap">
                          <span className="text-[11px] px-2 py-0.5 rounded bg-neutral-800 text-neutral-300 font-mono">
                            {item.folder}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-neutral-400 whitespace-nowrap">
                          {formatDate(item.createdAt)}
                        </td>
                        <td className="py-2.5 px-3 text-neutral-400 font-mono whitespace-nowrap">
                          {formatBytes(item.size)}
                        </td>
                        <td className="py-2.5 pl-3 pr-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopy(item)}
                              title="Copy public URL"
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-[11px] text-neutral-200 transition"
                            >
                              {copiedPath === item.path ? (
                                <>
                                  <Check size={11} className="text-emerald-400" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={11} />
                                  <span>Copy URL</span>
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget([item.path])}
                              title="Delete file"
                              className="p-1.5 rounded bg-red-500/10 text-red-400 hover:bg-red-500/20 transition"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        variant="danger"
        title={`Delete ${deleteTarget?.length ?? 0} file${
          deleteTarget?.length === 1 ? '' : 's'
        }?`}
        description="Selected file(s) will be permanently deleted from Supabase Storage."
        confirmLabel="Delete permanently"
        busyLabel="Deleting..."
        busy={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />

      <ConfirmDialog
        open={Boolean(deleteFolderTarget)}
        variant="danger"
        title={`Delete folder "/${deleteFolderTarget ?? ''}"?`}
        description="This will permanently delete the folder and all files inside it (including nested subfolders) from Supabase Storage."
        confirmLabel="Delete folder"
        busyLabel="Deleting..."
        busy={deleting}
        onConfirm={confirmDeleteFolder}
        onCancel={() => setDeleteFolderTarget(null)}
      />
    </div>
  );
}
