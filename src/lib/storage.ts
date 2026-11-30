import { supabase } from './supabase';

export type StorageFolder =
  | 'projects'
  | 'profile'
  | 'resume'
  | 'logos'
  | 'certificates'
  | 'blog';

export const ALL_STORAGE_FOLDERS: StorageFolder[] = [
  'blog',
  'projects',
  'profile',
  'logos',
  'certificates',
  'resume',
];

export interface StoredFileItem {
  name: string;
  path: string;
  folder: string;
  publicUrl: string;
  size: number;
  mimeType: string;
  createdAt: string;
}

export interface StorageTreeResult {
  files: StoredFileItem[];
  folders: string[];
}

export async function uploadPortfolioFile(
  file: File,
  folder: string
): Promise<string> {
  const cleanFolder = folder.replace(/^\/+|\/+$/g, '');
  const fileExt = file.name.split('.').pop();
  const baseName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;
  const fileName = cleanFolder ? `${cleanFolder}/${baseName}` : baseName;

  const { error: uploadError } = await supabase.storage
    .from('portfolio-media')
    .upload(fileName, file, {
      cacheControl: '3600',
      upsert: false,
    });

  if (uploadError) throw uploadError;

  const { data } = supabase.storage
    .from('portfolio-media')
    .getPublicUrl(fileName);

  return data.publicUrl;
}

export async function createPortfolioFolder(folderPath: string): Promise<void> {
  const clean = folderPath.replace(/^\/+|\/+$/g, '');
  if (!clean) return;
  if (clean.split('/').length > 3) {
    throw new Error('Maximum folder depth is 3 levels.');
  }

  const keepPath = `${clean}/.keep`;
  const emptyBlob = new Blob([''], { type: 'text/plain' });
  const { error } = await supabase.storage
    .from('portfolio-media')
    .upload(keepPath, emptyBlob, {
      cacheControl: '3600',
      upsert: true,
    });

  if (error) throw error;
}

export async function listPortfolioTree(maxDepth = 3): Promise<StorageTreeResult> {
  const files: StoredFileItem[] = [];
  const folderSet = new Set<string>();

  async function walk(prefix: string, depth: number) {
    const { data, error } = await supabase.storage
      .from('portfolio-media')
      .list(prefix, {
        limit: 200,
        sortBy: { column: 'created_at', order: 'desc' },
      });

    if (error) {
      console.error(`Failed to list storage prefix "${prefix}":`, error);
      return;
    }
    if (!data) return;

    const subFolders: string[] = [];

    for (const item of data) {
      if (!item.name) continue;
      // In Supabase Storage, folders have id === null or metadata === null
      const isFolder = item.id === null || item.metadata === null;
      const fullPath = prefix ? `${prefix}/${item.name}` : item.name;

      if (isFolder) {
        folderSet.add(fullPath);
        if (depth < maxDepth) {
          subFolders.push(fullPath);
        }
      } else {
        if (item.name === '.keep') continue;
        const { data: urlData } = supabase.storage
          .from('portfolio-media')
          .getPublicUrl(fullPath);
        files.push({
          name: item.name,
          path: fullPath,
          folder: prefix || 'root',
          publicUrl: urlData.publicUrl,
          size: Number(item.metadata?.size ?? 0),
          mimeType: String(item.metadata?.mimetype ?? ''),
          createdAt: item.created_at || item.updated_at || new Date().toISOString(),
        });
      }
    }

    if (subFolders.length > 0) {
      await Promise.all(subFolders.map((sub) => walk(sub, depth + 1)));
    }
  }

  await walk('', 0);

  return {
    files: files.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ),
    folders: Array.from(folderSet).sort(),
  };
}

export async function listPortfolioFiles(
  _folders: StorageFolder[] = ALL_STORAGE_FOLDERS
): Promise<StoredFileItem[]> {
  const { files } = await listPortfolioTree(3);
  return files;
}

export async function deletePortfolioFile(path: string): Promise<void> {
  const { error } = await supabase.storage
    .from('portfolio-media')
    .remove([path]);
  if (error) throw error;
}

export async function deletePortfolioFolder(folderPath: string): Promise<void> {
  const clean = folderPath.replace(/^\/+|\/+$/g, '');
  if (!clean) return;

  const pathsToRemove: string[] = [];

  async function collectPaths(prefix: string) {
    const { data, error } = await supabase.storage
      .from('portfolio-media')
      .list(prefix, { limit: 1000 });

    if (error) throw error;
    if (!data) return;

    const subFolders: string[] = [];
    for (const item of data) {
      if (!item.name) continue;
      const fullPath = `${prefix}/${item.name}`;
      const isFolder = item.id === null || item.metadata === null;
      if (isFolder) {
        subFolders.push(fullPath);
      } else {
        pathsToRemove.push(fullPath);
      }
    }

    if (subFolders.length > 0) {
      await Promise.all(subFolders.map((sub) => collectPaths(sub)));
    }
  }

  await collectPaths(clean);

  // Remove in batches of 100
  for (let i = 0; i < pathsToRemove.length; i += 100) {
    const batch = pathsToRemove.slice(i, i + 100);
    const { error } = await supabase.storage
      .from('portfolio-media')
      .remove(batch);
    if (error) throw error;
  }
}
