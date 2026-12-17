import { useState } from 'react';
import { PaperPlaneRight, X } from '@phosphor-icons/react';

interface AttachmentPreviewModalProps {
  imageUrl: string;
  accentColor: string;
  onCancel: () => void;
  onSend: (caption: string) => void;
}

export function AttachmentPreviewModal({
  imageUrl,
  accentColor,
  onCancel,
  onSend,
}: AttachmentPreviewModalProps) {
  const [caption, setCaption] = useState('');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Attachment preview"
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0F172A] text-white"
    >
      <div className="flex items-center justify-between px-4 pt-10 pb-3">
        <button
          type="button"
          onClick={onCancel}
          aria-label="Cancel attachment"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
        >
          <X className="h-5 w-5" weight="bold" />
        </button>
        <span className="text-[15px] font-semibold text-white">Attachment Preview</span>
        <span className="w-11" aria-hidden="true" />
      </div>

      <div className="flex flex-1 items-center justify-center overflow-hidden px-4">
        <img
          src={imageUrl}
          alt="Selected attachment preview"
          className="max-h-[65vh] w-full rounded-[14px] object-contain"
        />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSend(caption);
        }}
        className="flex items-center gap-2.5 px-4 pt-3 pb-8 safe-bottom"
      >
        <input
          type="text"
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
          placeholder="Add a caption…"
          aria-label="Image caption"
          className="min-h-[46px] flex-1 rounded-full bg-white/14 px-4 text-[15px] text-white placeholder:text-white/65 focus:outline-none focus:ring-2 focus:ring-white/40"
        />
        <button
          type="submit"
          aria-label="Send photo"
          style={{ backgroundColor: accentColor }}
          className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-white shadow-md hover:opacity-95 cursor-pointer"
        >
          <PaperPlaneRight className="h-5 w-5" weight="fill" />
        </button>
      </form>
    </div>
  );
}

interface ChatImageViewerProps {
  imageUrl: string;
  caption?: string;
  onClose: () => void;
}

export function ChatImageViewer({ imageUrl, caption, onClose }: ChatImageViewerProps) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Photo view"
      onClick={onClose}
      className="fixed inset-0 z-50 flex flex-col justify-between bg-[#0F172A]/95 p-4 text-white"
    >
      <div className="flex justify-end pt-8">
        <button
          type="button"
          onClick={onClose}
          aria-label="Close photo view"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25 cursor-pointer"
        >
          <X className="h-5 w-5" weight="bold" />
        </button>
      </div>
      <div className="flex flex-1 items-center justify-center overflow-hidden">
        <img
          src={imageUrl}
          alt={caption || 'Chat image'}
          onClick={(e) => e.stopPropagation()}
          className="max-h-[75vh] w-full rounded-[12px] object-contain"
        />
      </div>
      {caption ? (
        <p className="pb-6 text-center text-[14px] text-white/90">{caption}</p>
      ) : (
        <div className="pb-6" />
      )}
    </div>
  );
}
