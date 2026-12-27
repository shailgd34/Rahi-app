import { useMemo } from 'react';
import { encodeBookingQrPayload, encodeQrMatrix } from '@/utils/qrCode';

export function BookingQrCode({
  bookingId,
  token,
  size = 168,
}: {
  bookingId: string;
  token: string;
  size?: number;
}) {
  const payload = useMemo(() => encodeBookingQrPayload(bookingId, token), [bookingId, token]);
  const matrix = useMemo(() => encodeQrMatrix(payload), [payload]);
  const n = matrix.length;
  const quiet = 2;
  const viewSize = n + quiet * 2;

  return (
    <div
      data-keep-light="true"
      className="inline-flex flex-col items-center rounded-[14px] bg-white p-3 ring-1 ring-[#E2E8F0] shadow-xs"
    >
      <svg
        role="img"
        aria-label={`Scannable QR code for booking ${bookingId}`}
        viewBox={`0 0 ${viewSize} ${viewSize}`}
        width={size}
        height={size}
        shapeRendering="crispEdges"
      >
        <rect x={0} y={0} width={viewSize} height={viewSize} fill="#FFFFFF" />
        {matrix.map((row, r) =>
          row.map((dark, c) =>
            dark ? (
              <rect
                key={`${r}-${c}`}
                x={c + quiet}
                y={r + quiet}
                width={1}
                height={1}
                fill="#0F172A"
              />
            ) : null,
          ),
        )}
      </svg>
    </div>
  );
}
