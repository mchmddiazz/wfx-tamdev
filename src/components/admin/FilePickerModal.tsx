import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ImagePlus, Search, Upload, X } from 'lucide-react';
import {
  ALL_STORAGE_FOLDERS,
  StorageFolder,
  StoredFileItem,
  listPortfolioFiles,
  uploadPortfolioFile,
} from '../../lib/storage';

interface FilePickerModalProps {
  open: boolean;
  defaultFolder?: StorageFolder;
  title?: string;
  onSelect: (file: StoredFileItem) => void;
  onClose: () => void;
}

function formatBytes(bytes: number): string {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function FilePickerModal({
  open,
  defaultFolder = 'blog',
  title = 'Select or upload image',
  onSelect,
  onClose,
}: FilePickerModalProps) {
  const [files, setFiles] = useState<StoredFileItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [folderFilter, setFolderFilter] = useState<'all' | StorageFolder>('all');
  const [search, setSearch] = useState('');
  const uploadInputRef = useRef<HTMLInputElement>(null);

  const loadFiles = async () => {
    setLoading(true);
    const items = await listPortfolioFiles(ALL_STORAGE_FOLDERS);
    // Show images only in picker
    setFiles(
      items.filter(
        (f) =>
          f.mimeType.startsWith('image/') ||
          /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(f.name)
      )
    );
    setLoading(false);
  };

  useEffect(() => {
    if (open) {
      loadFiles();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !uploading) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, uploading, onClose]);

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

  const handleUpload = async (file: File) => {
    setUploading(true);
    try {
      const publicUrl = await uploadPortfolioFile(file, defaultFolder);
      onSelect({
        name: file.name,
        path: `${defaultFolder}/${file.name}`,
        folder: defaultFolder,
        publicUrl,
        size: file.size,
        mimeType: file.type,
        createdAt: new Date().toISOString(),
      });
    } catch (err: unknown) {
      alert(err instanceof Error ? err.message : 'Failed to upload image');
    } finally {
      setUploading(false);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={() => !uploading && onClose()}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 backdrop-blur-sm p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 10 }}
            transition={{ duration: 0.18 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[85vh] flex flex-col rounded-2xl bg-neutral-900 border border-neutral-800 shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="flex items-center justify-between px-5 py-4 border-b border-neutral-800">
              <h2 className="text-sm font-semibold text-white">{title}</h2>
              <div className="flex items-center gap-2">
                <input
                  ref={uploadInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleUpload(file);
                    e.target.value = '';
                  }}
                />
                <button
                  type="button"
                  onClick={() => uploadInputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-orange-600 text-white text-xs font-semibold hover:bg-orange-700 disabled:opacity-50 transition"
                >
                  <Upload size={13} />
                  <span>{uploading ? 'Uploading...' : 'Upload new'}</span>
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  disabled={uploading}
                  className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition"
                >
                  <X size={16} />
                </button>
              </div>
            </div>

            {/* Filter & Search */}
            <div className="flex flex-wrap items-center gap-2 px-5 py-3 border-b border-neutral-800 bg-neutral-950/50">
              <select
                value={folderFilter}
                onChange={(e) => setFolderFilter(e.target.value as 'all' | StorageFolder)}
                className="px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-neutral-200 focus:outline-none focus:border-orange-500"
              >
                <option value="all">All folders</option>
                {ALL_STORAGE_FOLDERS.filter((f) => f !== 'resume').map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>

              <div className="relative flex-1 min-w-[180px]">
                <Search
                  size={13}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500 pointer-events-none"
                />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search uploaded images..."
                  className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-xs text-neutral-200 placeholder:text-neutral-500 focus:outline-none focus:border-orange-500"
                />
              </div>
            </div>

            {/* Grid of Uploaded Images */}
            <div className="flex-1 overflow-y-auto p-5">
              {loading ? (
                <p className="text-xs text-neutral-400 text-center py-12">
                  Loading uploaded images...
                </p>
              ) : filtered.length === 0 ? (
                <div className="text-center py-12 space-y-3">
                  <div className="inline-flex p-3 rounded-xl bg-neutral-800 text-neutral-400">
                    <ImagePlus size={20} />
                  </div>
                  <p className="text-xs text-neutral-400">
                    No uploaded images found. Upload one to get started.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {filtered.map((item) => (
                    <button
                      key={item.path}
                      type="button"
                      onClick={() => onSelect(item)}
                      className="group text-left rounded-xl border border-neutral-800 bg-neutral-950 hover:border-orange-500 overflow-hidden transition flex flex-col"
                    >
                      <div className="aspect-square w-full bg-neutral-900 overflow-hidden">
                        <img
                          src={item.publicUrl}
                          alt={item.name}
                          loading="lazy"
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                        />
                      </div>
                      <div className="p-2 space-y-0.5">
                        <p className="text-[11px] font-medium text-neutral-200 truncate">
                          {item.name}
                        </p>
                        <p className="text-[10px] font-mono text-neutral-500 flex items-center justify-between">
                          <span>{item.folder}</span>
                          <span>{formatBytes(item.size)}</span>
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
