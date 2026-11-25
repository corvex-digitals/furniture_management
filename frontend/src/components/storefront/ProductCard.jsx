import { Link } from 'react-router-dom';
import { ImageOff } from 'lucide-react';
import { formatPrice } from '../../utils/format';
import { imageSrc, imageSrcSet } from '../../utils/imageUrl';

/** Wireframe product card: image well, name, "ETB price | material". */
const ProductCard = ({ product, headingLevel = 'h3' }) => {
  const H = headingLevel;
  const photo = product.photos?.[0];
  return (
    <Link
      to={`/products/${product.slug}`}
      className="group flex h-full min-w-0 flex-col overflow-hidden rounded-[10px] border border-line bg-white text-ink transition-[border-color,box-shadow] duration-500 ease-out hover:border-walnut/40 hover:shadow-[0_10px_28px_-16px_rgba(36,26,20,0.35)]"
    >
      <div className="relative flex h-60 shrink-0 items-center justify-center overflow-hidden bg-card">
        {photo ? (
          <img
            src={imageSrc(photo.url, 600)}
            srcSet={imageSrcSet(photo.url, [400, 600, 900])}
            sizes="(min-width: 900px) 33vw, (min-width: 600px) 50vw, 100vw"
            alt={photo.alt || product.name}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-[650ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:scale-[1.04]"
          />
        ) : (
          <ImageOff className="h-8 w-8 stroke-[1.25] text-muted" aria-hidden="true" />
        )}
        {product.isMadeToOrder && (
          <span className="absolute left-3 top-3 rounded-full bg-ivory/95 px-2.5 py-1 text-xs font-semibold text-ink">
            Made to order
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 px-4 py-3.5">
        <H className="text-base font-semibold leading-snug">{product.name}</H>
        <p className="flex min-w-0 items-center gap-3 text-[15px] leading-snug">
          <span className="whitespace-nowrap font-semibold">{formatPrice(product.price)}</span>
          {(product.material || product.collection) && (
            <span className="min-w-0 truncate border-l border-[#9A9185] pl-3 text-sm">
              {product.material || product.collection?.name}
            </span>
          )}
        </p>
      </div>
    </Link>
  );
};

export const ProductCardSkeleton = () => (
  <div className="flex h-full flex-col overflow-hidden rounded-[10px] border border-line bg-white" aria-hidden="true">
    <div className="h-60 animate-pulse bg-card" />
    <div className="space-y-2 px-4 py-4">
      <div className="h-4 w-2/3 animate-pulse rounded bg-surface" />
      <div className="h-4 w-1/2 animate-pulse rounded bg-surface" />
    </div>
  </div>
);

export default ProductCard;
