import { useEffect, useState } from 'react'
import { ImageOff } from 'lucide-react'
import Modal from './Modal'
import Spinner from './Spinner'
import { signedPhotoUrl } from '@/lib/storage'

export interface Photo {
  label: string
  url: string
}

interface PhotoViewerProps {
  photos: Photo[] | null
  onClose: () => void
}

// Opens stored receipt / odometer photos through short-lived signed links,
// because the storage buckets are private.
export default function PhotoViewer({ photos, onClose }: PhotoViewerProps) {
  const [signed, setSigned] = useState<(string | null)[] | null>(null)

  useEffect(() => {
    if (!photos) return
    let cancelled = false
    setSigned(null)
    Promise.all(photos.map((p) => signedPhotoUrl(p.url))).then((urls) => {
      if (!cancelled) setSigned(urls)
    })
    return () => { cancelled = true }
  }, [photos])

  return (
    <Modal open={!!photos} onClose={onClose} title={photos && photos.length > 1 ? 'Photos' : photos?.[0]?.label ?? 'Photo'}>
      {!signed ? (
        <div className="flex justify-center py-12"><Spinner /></div>
      ) : (
        <div className="space-y-4">
          {photos!.map((p, i) => (
            <figure key={p.url}>
              {signed[i] ? (
                <a href={signed[i]!} target="_blank" rel="noreferrer" title="Open full size">
                  <img
                    src={signed[i]!}
                    alt={p.label}
                    className="w-full max-h-[65vh] object-contain rounded-md border border-line bg-surface-sidebar"
                  />
                </a>
              ) : (
                <div className="flex flex-col items-center justify-center gap-2 py-10 rounded-md border border-dashed border-line text-ink-faint text-sm">
                  <ImageOff size={20} />
                  Photo could not be loaded
                </div>
              )}
              {photos!.length > 1 && <figcaption className="text-xs text-ink-muted mt-1">{p.label}</figcaption>}
            </figure>
          ))}
        </div>
      )}
    </Modal>
  )
}
