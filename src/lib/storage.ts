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
  folder: StorageFolder;
  publicUrl: string;
  size: number;
  mimeType: string;
  createdAt: string;
}

export async function uploadPortfolioFile(
  file: File,
  folder: StorageFolder
): Promise<string> {
  const fileExt = file.name.split('.').pop();
  const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).substring(2, 8)}.${fileExt}`;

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

export async function listPortfolioFiles(
  folders: StorageFolder[] = ALL_STORAGE_FOLDERS
): Promise<StoredFileItem[]> {
  const results = await Promise.all(
    folders.map(async (folder) => {
      const { data, error } = await supabase.storage
        .from('portfolio-media')
        .list(folder, {
          limit: 100,
          sortBy: { column: 'created_at', order: 'desc' },
        });

      if (error || !data) return [];

      return data
        .filter((item) => item.name && !item.name.endsWith('/'))
        .map((item) => {
          const path = `${folder}/${item.name}`;
          const { data: urlData } = supabase.storage
            .from('portfolio-media')
            .getPublicUrl(path);
          return {
            name: item.name,
            path,
            folder,
            publicUrl: urlData.publicUrl,
            size: Number(item.metadata?.size ?? 0),
            mimeType: String(item.metadata?.mimetype ?? ''),
            createdAt: item.created_at || item.updated_at || new Date().toISOString(),
          };
        });
    })
  );

  return results
    .flat()
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function deletePortfolioFile(path: string): Promise<void> {
  const { error } = await supabase.storage
    .from('portfolio-media')
    .remove([path]);
  if (error) throw error;
}
