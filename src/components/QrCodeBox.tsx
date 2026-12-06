import React, { useState } from "react";

interface QrCodeBoxProps {
  value: string;
  size?: number;
  alt?: string;
}

export const QrCodeBox: React.FC<QrCodeBoxProps> = ({ value, size = 160, alt = "QR Code" }) => {
  const [imgError, setImgError] = useState(false);
  const encoded = encodeURIComponent(value);
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=${size}x${size}&data=${encoded}`;

  if (imgError) {
    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 100 100"
        role="img"
        aria-label={alt}
        style={{ background: "#ffffff", padding: "6px", borderRadius: "8px", border: "1px solid #cbd5e1" }}
      >
        <rect x="6" y="6" width="24" height="24" fill="none" stroke="#0f172a" strokeWidth="5" />
        <rect x="13" y="13" width="10" height="10" fill="#0f172a" />
        <rect x="70" y="6" width="24" height="24" fill="none" stroke="#0f172a" strokeWidth="5" />
        <rect x="77" y="13" width="10" height="10" fill="#0f172a" />
        <rect x="6" y="70" width="24" height="24" fill="none" stroke="#0f172a" strokeWidth="5" />
        <rect x="13" y="77" width="10" height="10" fill="#0f172a" />
        <rect x="40" y="14" width="8" height="8" fill="#0f172a" />
        <rect x="52" y="22" width="10" height="10" fill="#0f172a" />
        <rect x="40" y="40" width="18" height="18" fill="#0f172a" />
        <rect x="14" y="44" width="14" height="10" fill="#0f172a" />
        <rect x="66" y="46" width="14" height="10" fill="#0f172a" />
        <rect x="44" y="70" width="14" height="10" fill="#0f172a" />
        <rect x="70" y="70" width="20" height="20" fill="#0f172a" />
      </svg>
    );
  }

  return (
    <img
      src={qrUrl}
      width={size}
      height={size}
      alt={alt}
      onError={() => setImgError(true)}
      style={{
        display: "block",
        background: "#ffffff",
        padding: "8px",
        borderRadius: "10px",
        border: "1px solid #cbd5e1",
      }}
    />
  );
};

export default QrCodeBox;
