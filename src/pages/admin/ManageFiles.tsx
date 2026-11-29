import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Copy,
  File as FileIcon,
  FolderOpen,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ALL_STORAGE_FOLDERS,
  StorageFolder,
  StoredFileItem,
  deletePortfolioFile,
  listPortfolioFiles,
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

export default function ManageFiles() {
  const [files, setFiles] = useState<StoredFileItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [uploadFolder, setUploadFolder] = useState<StorageFolder>('blog');
  const [folderFilter, setFolderFilter] = useState<'all' | StorageFolder>('all');
  const [search, setSearch] = useState('');
  const [selectedPaths, setSelectedPaths] = useState<Set<string>>(new Set());
  const [copiedPath, setCopiedPath] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<string[] | null>(null);
  const [deleting, setDeleting] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchFiles = async () => {
    setLoading(true);
    const items = await listPortfolioFiles(ALL_STORAGE_FOLDERS);
    setFiles(items);
    setLoading(false);
  };

  useEffect(() => {
    fetchFiles();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return files.filter((f) => {
      if (folderFilter !== 'all' && f.folder !== folderFilter) return false;
      if (q && !f.name.toLowerCase().includes(q) && !f.folder.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [files, folderFilter, search]);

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

  const handleUploadFiles = async (fileList: FileList) => {
    setUploading(true);
    try {
      for (const file of Array.from(fileList)) {
        await uploadPortfolioFile(file, uploadFolder);
      }
      await fetchFiles();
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
      await fetchFiles();
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to delete file(s)');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Top Bar (Shopify Files style) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <FolderOpen size={18} className="text-neutral-300" />
          <h1 className="text-lg sm:text-xl font-bold">Files</h1>
        </div>

        <div className="flex items-center gap-2.5">
          <select
            value={uploadFolder}
            onChange={(e) => setUploadFolder(e.target.value as StorageFolder)}
            aria-label="Upload folder"
            className="px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-neutral-300 focus:outline-none focus:border-orange-500"
          >
            {ALL_STORAGE_FOLDERS.map((f) => (
              <option key={f} value={f}>
                Folder: {f}
              </option>
            ))}
          </select>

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

      {/* Unified Files Table Card */}
      <div className="bg-neutral-900/70 border border-neutral-800 rounded-xl overflow-hidden">
        {/* Search & Filter Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 border-b border-neutral-800">
          <div className="flex items-center gap-2 flex-1 min-w-[220px]">
            <select
              value={folderFilter}
              onChange={(e) => setFolderFilter(e.target.value as 'all' | StorageFolder)}
              aria-label="Filter by folder"
              className="px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-800 text-xs font-medium text-neutral-200 focus:outline-none focus:border-orange-500"
            >
              <option value="all">All</option>
              {ALL_STORAGE_FOLDERS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <div className="relative flex-1 max-w-md">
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
          <div className="py-14 px-4 text-center text-sm text-neutral-400">
            No files found.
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
                            className="font-medium text-neutral-100 hover:text-orange-400 transition truncate max-w-[240px]"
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
    </div>
  );
}
