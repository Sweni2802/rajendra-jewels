import React from 'react';
import { Link } from 'react-router-dom';
import { Play } from 'lucide-react';
import { isVideoUrl } from '../pages/admin/AdminProductEdit';

const DEFAULT_FALLBACK_IMAGE = 'https://images.unsplash.com/photo-1605100804763-247f67b3557e?auto=format&fit=crop&w=800&q=80';

export default function ProductCard({ product, priority = false }) {
  const puritiesText = product.available_purities?.join(', ') || '18kt, 14kt';
  const coloursText = product.available_colours?.join(' • ') || 'Yellow, White, Rose Gold';
  const isVideo = isVideoUrl(product.primary_image);

  return (
    <div className="group relative bg-white border border-luxuryBorder/70 hover:border-gold transition-all duration-300 flex flex-col h-full rounded-sm overflow-hidden shadow-sm hover:shadow-luxury-hover">
      {/* Large Hero Media container */}
      <div className="relative aspect-[4/5] sm:aspect-[4/5] overflow-hidden bg-ivory/40">
        <Link to={`/product/${product.slug}`} className="block w-full h-full">
          {isVideo ? (
            <div className="relative w-full h-full bg-neutral-950 flex items-center justify-center">
              <video
                src={product.primary_image}
                autoPlay
                loop
                muted
                playsInline
                preload="metadata"
                className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              />
              <div className="absolute bottom-3 right-3 bg-black/65 text-gold rounded-full p-1.5 backdrop-blur-xs shadow-md border border-gold/30 pointer-events-none">
                <Play size={10} className="fill-gold" />
              </div>
            </div>
          ) : (
            <img
              src={product.primary_image || DEFAULT_FALLBACK_IMAGE}
              alt={product.name}
              onError={(e) => {
                e.currentTarget.onerror = null;
                e.currentTarget.src = DEFAULT_FALLBACK_IMAGE;
              }}
              className="w-full h-full object-cover object-center transition-transform duration-700 ease-out group-hover:scale-105"
              loading={priority ? undefined : 'lazy'}
              fetchPriority={priority ? 'high' : undefined}
            />
          )}
        </Link>

        {/* Collection Pill Tag */}
        {product.collections?.length > 0 && (
          <div className="absolute top-4 left-4 bg-charcoal/90 text-ivory text-xs uppercase tracking-[0.2em] px-3.5 py-1 font-medium backdrop-blur-sm shadow-sm">
            {product.collections[0]}
          </div>
        )}
      </div>

      {/* Product Information */}
      <div className="p-4 sm:p-5 lg:p-6 flex flex-col flex-1 justify-between text-center bg-white">
        <div className="space-y-2">
          {/* Purity & Metal Colour specs */}
          <p className="text-xs sm:text-[13px] uppercase tracking-wider text-subText font-medium">
            {puritiesText} • {coloursText}
          </p>

          {/* Product Name */}
          <h3 className="font-serif text-base sm:text-lg lg:text-xl text-charcoal group-hover:text-gold transition-colors font-medium leading-snug line-clamp-2 min-h-[2.75rem] sm:min-h-[3.25rem] flex items-center justify-center">
            <Link to={`/product/${product.slug}`}>{product.name}</Link>
          </h3>
        </div>

        {/* View Action */}
        <div className="mt-3.5 sm:mt-4 pt-3 border-t border-luxuryBorder/50">
          <Link
            to={`/product/${product.slug}`}
            className="inline-flex items-center gap-1.5 text-xs sm:text-[13px] uppercase tracking-[0.22em] text-gold font-semibold group-hover:text-gold-dark group-hover:translate-x-1 transition-all py-1.5"
          >
            <span>View Creation</span>
            <span>→</span>
          </Link>
        </div>
      </div>
    </div>
  );
}
