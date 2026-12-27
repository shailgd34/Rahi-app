import { useState } from 'react';
import { FileText, Trash, UploadSimple, WarningCircle } from '@phosphor-icons/react';
import { formatFileSize } from '@/utils/format';
import { Button } from '@/components/ui/Button';

export interface UploadedMockFile {
  id: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  previewUrl?: string;
}

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5MB

export function FileUploadControl({
  label,
  helperText,
  files,
  onAddFile,
  onRemoveFile,
  allowPdf = true,
  simulateUploadFailure = false,
}: {
  label: string;
  helperText?: string;
  files: UploadedMockFile[];
  onAddFile: (file: UploadedMockFile) => void;
  onRemoveFile: (id: string) => void;
  allowPdf?: boolean;
  simulateUploadFailure?: boolean;
}) {
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleFilePick = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setError(null);
    const allowed = allowPdf
      ? ALLOWED_TYPES
      : ALLOWED_TYPES.filter((t) => t !== 'application/pdf');

    if (!allowed.includes(file.type)) {
      setError(
        `Unsupported file type (${file.type || 'unknown'}). Upload ${allowPdf ? 'JPG, PNG, WEBP, or PDF' : 'JPG, PNG, or WEBP'}.`,
      );
      return;
    }

    if (file.size > MAX_SIZE_BYTES) {
      setError(`File exceeds 5 MB limit (${formatFileSize(file.size)}). Choose a smaller file.`);
      return;
    }

    setUploading(true);
    await new Promise((r) => setTimeout(r, 350));
    setUploading(false);

    if (simulateUploadFailure) {
      setError('Simulated upload failure occurred. Please try again.');
      return;
    }

    const previewUrl = file.type.startsWith('image/')
      ? URL.createObjectURL(file)
      : undefined;

    onAddFile({
      id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      fileName: file.name,
      fileSizeBytes: file.size,
      mimeType: file.type,
      previewUrl,
    });
  };

  const handleAttachSampleMock = () => {
    setError(null);
    onAddFile({
      id: `mock-file-${Date.now()}`,
      fileName: allowPdf ? 'demo_verification_doc.pdf' : 'demo_listing_photo.jpg',
      fileSizeBytes: 218400,
      mimeType: allowPdf ? 'application/pdf' : 'image/jpeg',
      previewUrl: allowPdf ? undefined : '/assets/food/special-thali.webp',
    });
  };

  return (
    <div className="flex flex-col gap-2">
      <span className="type-caption font-semibold text-[var(--rahi-fg)]">{label}</span>
      {helperText && <span className="type-caption text-[var(--rahi-fg-muted)]">{helperText}</span>}

      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[var(--rahi-radius-badge)] border border-dashed border-[var(--rahi-action-primary)] bg-[var(--rahi-surface-alt)] px-4 py-2 type-body font-semibold text-[var(--rahi-action-primary)] hover:opacity-90">
          <UploadSimple className="h-4 w-4" />
          {uploading ? 'Uploading…' : 'Choose File'}
          <input
            type="file"
            accept={allowPdf ? '.jpg,.jpeg,.png,.webp,.pdf' : '.jpg,.jpeg,.png,.webp'}
            onChange={handleFilePick}
            className="sr-only"
          />
        </label>
        <Button size="sm" variant="secondary" onClick={handleAttachSampleMock}>
          Attach Demo Sample
        </Button>
      </div>

      {error && (
        <div role="alert" className="flex items-start gap-2 rounded-lg bg-[var(--rahi-error-tint)] p-2.5 text-[var(--rahi-error-fg)]">
          <WarningCircle className="h-4 w-4 shrink-0 mt-0.5" weight="fill" />
          <span className="type-caption font-medium">{error}</span>
        </div>
      )}

      {files.length > 0 && (
        <ul className="flex flex-col gap-2 mt-1">
          {files.map((f) => (
            <li
              key={f.id}
              className="flex items-center justify-between gap-3 rounded-[var(--rahi-radius-badge)] border border-[var(--rahi-border)] bg-[var(--rahi-surface)] p-2.5"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                {f.previewUrl ? (
                  <img src={f.previewUrl} alt={f.fileName} className="h-10 w-10 rounded-lg object-cover shrink-0" />
                ) : (
                  <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-[var(--rahi-surface-alt)] text-[var(--rahi-action-primary)] shrink-0">
                    <FileText className="h-5 w-5" />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="type-caption font-semibold text-[var(--rahi-fg)] truncate">{f.fileName}</p>
                  <p className="text-[13px] text-[var(--rahi-fg-muted)]">{formatFileSize(f.fileSizeBytes)}</p>
                </div>
              </div>
              <button
                type="button"
                aria-label={`Remove ${f.fileName}`}
                onClick={() => onRemoveFile(f.id)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[var(--rahi-error-fg)] hover:bg-[var(--rahi-error-tint)] cursor-pointer"
              >
                <Trash className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
