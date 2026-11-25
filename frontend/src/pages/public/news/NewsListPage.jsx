import { useMemo, useState } from 'react';
import { Newspaper, Search } from 'lucide-react';
import { Button, Container, EmptyState, Eyebrow, Input, Notice, Spinner } from '../../../components/storefront/ui';
import NewsCard from '../../../components/storefront/NewsCard';
import { useFetch } from '../../../hooks/useStorefront';
import usePageTitle from '../../../hooks/usePageTitle';
import { newsApi } from '../../../services/newsApi';

const NewsListPage = () => {
  usePageTitle('News');
  const { data, loading, error, reload } = useFetch('news-public', () => newsApi.getNews());
  const [query, setQuery] = useState('');

  const items = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (Array.isArray(data) ? data : [])
      .filter((n) => n.status === 'Published')
      .filter((n) => !q || `${n.title} ${n.content}`.toLowerCase().includes(q))
      .sort((a, b) => new Date(b.publishDate) - new Date(a.publishDate));
  }, [data, query]);

  return (
    <Container className="py-10 sm:py-14">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-6">
        <div>
          <Eyebrow>From the workshop</Eyebrow>
          <h1 className="mt-3 text-[36px] leading-tight tracking-[-1.4px] sm:text-[44px]">News</h1>
          <p className="mt-2 max-w-lg text-muted">New pieces, finished projects and updates from the AddHomes team.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" aria-hidden="true" />
          <label htmlFor="news-search" className="sr-only">Search news</label>
          <Input id="news-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search news" className="pl-10" />
        </div>
      </div>

      {loading ? (
        <Spinner label="Loading news…" />
      ) : error ? (
        <Notice tone="error" title="We couldn't load the news" action={<Button size="sm" variant="secondary" onClick={reload}>Try again</Button>}>
          {error.message}
        </Notice>
      ) : items.length === 0 ? (
        <EmptyState icon={Newspaper} title={query ? 'No posts match your search' : 'No news yet'}>
          {query ? 'Try a different word.' : 'Check back soon for updates from the workshop.'}
        </EmptyState>
      ) : (
        <ul className="grid gap-5 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3">
          {items.map((n) => <li key={n.id}><NewsCard item={n} headingLevel="h2" /></li>)}
        </ul>
      )}
    </Container>
  );
};

export default NewsListPage;
