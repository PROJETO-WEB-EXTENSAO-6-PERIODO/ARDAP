import { useState, type ReactNode } from "react";
import { api } from "../services/api";

function urlCompleta(src: string) {
  return src.startsWith("/") ? `${api.defaults.baseURL}${src}` : src;
}

export function FotoAnimal({
  src,
  alt,
  className,
  fallback = null,
}: {
  src: string | null | undefined;
  alt: string;
  className?: string;
  fallback?: ReactNode;
}) {
  const [falhou, setFalhou] = useState<string | null>(null);

  if (!src || falhou === src) return <>{fallback}</>;
  return (
    <img
      src={urlCompleta(src)}
      alt={alt}
      className={className}
      loading="lazy"
      decoding="async"
      onError={() => setFalhou(src)}
    />
  );
}
