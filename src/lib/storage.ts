import { supabase } from '@/lib/supabase'

export type PhotoBucket = 'receipts' | 'odometers' | 'attachments'

interface StorageRef {
  bucket: string
  path: string
}

// Photos are stored as the URL Supabase gives for an object
// (".../storage/v1/object/public/<bucket>/<path>"). The buckets are private,
// so that URL can't be opened directly: we read the bucket and path back out
// of it and ask for a short-lived signed link instead.
export function parseStorageUrl(url: string | null | undefined): StorageRef | null {
  if (!url) return null
  const match = url.match(/\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/]+)\/([^?#]+)/)
  if (!match) return null
  return { bucket: match[1], path: decodeURIComponent(match[2]) }
}

export async function uploadPhoto(bucket: PhotoBucket, userId: string, file: File): Promise<string> {
  const path = `${userId}/${crypto.randomUUID()}.jpg`
  const { error } = await supabase.storage.from(bucket).upload(path, file, { contentType: file.type || 'image/jpeg' })
  if (error) throw new Error(`Photo upload failed: ${error.message}`)
  return supabase.storage.from(bucket).getPublicUrl(path).data.publicUrl
}

export async function signedPhotoUrl(url: string, expiresInSeconds = 600): Promise<string | null> {
  const ref = parseStorageUrl(url)
  if (!ref) return null
  const { data, error } = await supabase.storage.from(ref.bucket).createSignedUrl(ref.path, expiresInSeconds)
  if (error) return null
  return data.signedUrl
}

// Best effort: a failed cleanup only leaves an unused file behind.
export async function removePhotos(urls: (string | null | undefined)[]): Promise<void> {
  const byBucket = new Map<string, string[]>()
  for (const url of urls) {
    const ref = parseStorageUrl(url)
    if (!ref) continue
    byBucket.set(ref.bucket, [...(byBucket.get(ref.bucket) ?? []), ref.path])
  }
  await Promise.all(
    [...byBucket].map(([bucket, paths]) => supabase.storage.from(bucket).remove(paths).catch(() => undefined)),
  )
}
