import { Link } from 'react-router-dom';
import { Newspaper } from 'lucide-react';
import { formatDate } from '../../utils/format';
import { imageSrc } from '../../utils/imageUrl';

/** News / journal card: photo (or quiet placeholder), date, title, excerpt. */
const NewsCard = ({ item, headingLevel = 'h3' }) => {
  const H = headingLevel;
  const photo = item.photos?.[0]?.url;
  const excerpt = (item.content || '').replace(/\s+/g, ' ').trim();
  return (
    <Link to={`/news/${item.id}`} className="group flex h-full flex-col overflow-hidden rounded-[10px] border border-line bg-white transition-colors hover:border-walnut/40">
      <div className="grid h-48 place-items-center overflow-hidden bg-surface">
        {photo ? (
          <img src={imageSrc(photo, 600)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.035]" />
        ) : (
          <Newspaper className="h-8 w-8 stroke-[1.25] text-muted" aria-hidden="true" />
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <time dateTime={item.publishDate} className="text-sm text-walnut">{formatDate(item.publishDate)}</time>
        <H className="mt-1.5 text-lg font-semibold leading-snug">{item.title}</H>
        <p className="mt-2 line-clamp-3 text-[15px] text-muted">{excerpt}</p>
        <span className="mt-auto pt-4 text-[15px] font-medium text-walnut underline underline-offset-4">Read more</span>
      </div>
    </Link>
  );
};

export default NewsCard;
