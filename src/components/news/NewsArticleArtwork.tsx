import { useEffect, useState } from "react";
import { Newspaper } from "lucide-react";

export default function NewsArticleArtwork({ src, title, className = "" }: { src?: string | null; title: string; className?: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [src]);
  const variant = [...title].reduce((sum, char) => sum + char.charCodeAt(0), 0) % 3;
  const usable = src && !/lovanet-og\.svg|data:image\/svg/i.test(src) && !failed;
  if (usable) return <img src={src} alt={title} loading="lazy" referrerPolicy="no-referrer" className={className} onError={() => setFailed(true)} />;
  return <div className={`news-article-artwork ${className}`} data-variant={variant} role="img" aria-label={`Article GTGWHTE : ${title}`}>
    <img src="/central-app-512-v33.png" alt="" className="news-article-artwork-logo" />
    <div className="news-article-artwork-label"><Newspaper aria-hidden="true" /><span>GTGWHTE</span></div>
  </div>;
}