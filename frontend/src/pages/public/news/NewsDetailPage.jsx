import { Link, useParams } from 'react-router-dom';
import { Button, Container, Eyebrow, Notice, SectionHeading, Spinner, TextLink } from '../../../components/storefront/ui';
import NewsCard from '../../../components/storefront/NewsCard';
import { useFetch } from '../../../hooks/useStorefront';
import usePageTitle from '../../../hooks/usePageTitle';
import { newsApi } from '../../../services/newsApi';
import { formatDate } from '../../../utils/format';
import { imageSrc } from '../../../utils/imageUrl';

const NewsDetailPage = () => {
  const { id } = useParams();
  const { data: item, loading, error } = useFetch(`news:${id}`, () => newsApi.getNewsById(id));
  const { data: all } = useFetch('news-public', () => newsApi.getNews());
  usePageTitle(item?.title || 'News');

  if (loading) return <Spinner label="Loading…" className="py-32" />;
  if (error || !item) {
    return (
      <Container className="py-20">
        <Notice tone="info" title="This post isn't available" action={<Button size="sm" to="/news">All news</Button>}>
          It may have been moved or removed.
        </Notice>
      </Container>
    );
  }

  const photos = item.photos || [];
  const more = (Array.isArray(all) ? all : [])
    .filter((n) => n.status === 'Published' && n.id !== item.id)
    .sort((a, b) => new Date(b.publishDate) - new Date(a.publishDate))
    .slice(0, 3);

  return (
    <>
      {/* Narrow reading column (an inner wrapper: Container's own max width would override max-w-3xl) */}
      <Container className="py-10 sm:py-14">
      <article className="mx-auto max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-muted">
          <Link to="/news" className="hover:text-walnut">← All news</Link>
        </nav>
        <Eyebrow as="p"><time dateTime={item.publishDate}>{formatDate(item.publishDate, { day: 'numeric', month: 'long', year: 'numeric' })}</time></Eyebrow>
        <h1 className="mt-3 text-[34px] leading-[1.15] tracking-[-1.2px] sm:text-[42px]">{item.title}</h1>
        {item.author?.fullName && (
          <div className="mt-5 flex items-center gap-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-walnut font-heading text-sm font-semibold text-white" aria-hidden="true">
              {item.author.fullName.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('')}
            </span>
            <p className="leading-tight">
              <span className="block text-[15px] font-semibold text-ink">{item.author.fullName}</span>
              <span className="text-sm text-muted">AddHomes team</span>
            </p>
          </div>
        )}

        {photos[0] && (
          // Reasonable size: 16:9 within the reading column, never taller than about half the screen.
          <img src={imageSrc(photos[0].url, 1200)} alt={photos[0].description || ''} className="mt-8 aspect-[16/9] max-h-[55vh] w-full rounded-xl bg-card object-cover" />
        )}
        <div className="mt-8 whitespace-pre-line text-[17px] leading-[1.8] text-ink">{item.content}</div>
        {photos.length > 1 && (
          <div className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {photos.slice(1).map((p) => (
              <img key={p.id} src={imageSrc(p.url, 600)} alt={p.description || ''} loading="lazy" className="aspect-[4/3] w-full rounded-lg bg-card object-cover" />
            ))}
          </div>
        )}
      </article>
      </Container>

      {more.length > 0 && (
        <section aria-labelledby="more-news" className="bg-surface py-12">
          <Container>
            <SectionHeading eyebrow="Keep reading" title="More from the workshop." id="more-news" action={<TextLink to="/news">All news</TextLink>} />
            <ul className="grid gap-5 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3">
              {more.map((n) => <li key={n.id}><NewsCard item={n} /></li>)}
            </ul>
          </Container>
        </section>
      )}
    </>
  );
};

export default NewsDetailPage;
