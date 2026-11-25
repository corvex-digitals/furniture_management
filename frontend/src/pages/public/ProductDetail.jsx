import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Clock, MessagesSquare, Ruler, Truck } from 'lucide-react';
import { Button, Container, Eyebrow, Notice, SectionHeading, Spinner, TextLink } from '../../components/storefront/ui';
import ProductCard from '../../components/storefront/ProductCard';
import Dialog from '../../components/storefront/Dialog';
import CustomRequestForm from '../../components/storefront/CustomRequestForm';
import ProductGallery from '../../components/storefront/ProductGallery';
import { useFetch, useSiteSettings } from '../../hooks/useStorefront';
import usePageTitle from '../../hooks/usePageTitle';
import storefrontApi from '../../services/storefrontApi';
import { formatPrice, leadTimeLabel } from '../../utils/format';

/** Accessible tabs (arrow keys, Home/End) for the product information panel. */
const InfoTabs = ({ tabs }) => {
  const [selected, setSelected] = useState(tabs[0].id);
  const refs = useRef({});
  const current = tabs.find((t) => t.id === selected) || tabs[0];

  const onKeyDown = (e) => {
    const i = tabs.findIndex((t) => t.id === selected);
    let next;
    if (e.key === 'ArrowRight') next = (i + 1) % tabs.length;
    else if (e.key === 'ArrowLeft') next = (i - 1 + tabs.length) % tabs.length;
    else if (e.key === 'Home') next = 0;
    else if (e.key === 'End') next = tabs.length - 1;
    else return;
    e.preventDefault();
    setSelected(tabs[next].id);
    refs.current[tabs[next].id]?.focus();
  };

  return (
    <section aria-label="Product information" className="bg-surface">
      <Container className="pb-7">
        <div role="tablist" aria-label="Product information" onKeyDown={onKeyDown} className="grid grid-cols-2 border-b border-line sm:flex sm:gap-x-9">
          {tabs.map((t) => (
            <button
              key={t.id}
              ref={(el) => { refs.current[t.id] = el; }}
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={t.id === selected}
              aria-controls="tab-panel"
              tabIndex={t.id === selected ? 0 : -1}
              onClick={() => setSelected(t.id)}
              className={`relative py-4 text-left text-[15px] sm:py-5 sm:text-base ${
                t.id === selected ? 'font-semibold text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-walnut' : 'text-muted hover:text-ink'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
        <div id="tab-panel" role="tabpanel" aria-labelledby={`tab-${current.id}`} tabIndex={0} className="grid items-start gap-6 py-7 min-[650px]:grid-cols-2 min-[650px]:gap-16">
          <div className="max-w-[440px] space-y-5 leading-[1.75] text-muted">
            {current.paragraphs.filter(Boolean).map((p, i) => <p key={i} className="whitespace-pre-line">{p}</p>)}
          </div>
          {current.facts.length > 0 && (
            <dl className="min-w-0">
              {current.facts.map(([label, value]) => (
                <div key={label} className="border-b border-line py-2.5 first:pt-0">
                  <dt className="mb-0.5 text-sm text-walnut">{label}</dt>
                  <dd className="text-ink">{value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>
      </Container>
    </section>
  );
};

const buildTabs = (product, deliveryNote) => {
  const finishes = product.finishes.map((f) => f.name).join(', ');
  const tabs = [
    {
      id: 'description',
      label: 'Description',
      paragraphs: [product.description || product.shortDescription || 'Details for this piece are coming soon. Ask our team anything about it.'],
      facts: [
        product.collection && ['Collection', product.collection.name],
        product.material && ['Material', product.material],
        finishes && ['Finishes', finishes],
        ...product.specs.slice(0, 4).map((s) => [s.label, s.value]),
      ].filter(Boolean),
    },
  ];
  if (product.dimensions || product.sizeOptions.length) {
    tabs.push({
      id: 'dimensions',
      label: 'Dimensions',
      paragraphs: [
        'Plan the right fit for your room. Check doorways, stairs and the space around your furniture before ordering.',
        'Need something different? We can make most pieces to your measurements.',
      ],
      facts: [
        product.dimensions && ['Overall dimensions', product.dimensions],
        product.sizeOptions.length && ['Available sizes', product.sizeOptions.join(' · ')],
        ['Custom sizing', 'Ask our team about made-to-measure options'],
      ].filter(Boolean),
    });
  }
  if (product.materialsCare || product.specs.length || product.material) {
    tabs.push({
      id: 'materials',
      label: 'Materials & care',
      paragraphs: [product.materialsCare || 'Dust with a soft, dry cloth and wipe spills promptly. Care instructions for your piece are supplied with your order.'],
      facts: [product.material && ['Material', product.material], ...product.specs.map((s) => [s.label, s.value])].filter(Boolean),
    });
  }
  tabs.push({
    id: 'shipping',
    label: 'Shipping',
    paragraphs: [deliveryNote, product.isMadeToOrder ? 'Made-to-order pieces are built after your 50% deposit; the balance is due when your piece is finished.' : null],
    facts: [
      ['Availability', leadTimeLabel(product)],
      ['Delivery area', 'Confirmed for your address'],
      ['Installation', 'Arranged with our team for fitted pieces'],
    ],
  });
  return tabs;
};

const ProductDetail = () => {
  const { id: slug } = useParams();
  const navigate = useNavigate();
  const { data: product, loading, error, reload } = useFetch(`product:${slug}`, (o) => storefrontApi.getProduct(slug, o));
  const { data: related } = useFetch(product ? `related:${slug}` : null, (o) => storefrontApi.getRelated(slug, o));
  const { data: settings } = useSiteSettings();
  // The customer's picks, remembered per product; default to the first option.
  const [choice, setChoice] = useState({});
  const [inquiryOpen, setInquiryOpen] = useState(false);

  usePageTitle(product?.name, product?.shortDescription || undefined);

  // Old numeric links (/products/12) move to the slug URL
  useEffect(() => {
    if (product && product.slug !== slug) navigate(`/products/${product.slug}`, { replace: true });
  }, [product, slug, navigate]);

  if (loading && !product) return <Spinner label="Loading this piece…" className="py-32" />;

  if (error || !product) {
    const notFound = error?.status === 404;
    return (
      <Container className="py-20">
        <Notice
          tone={notFound ? 'info' : 'error'}
          title={notFound ? 'This piece is no longer available' : "We couldn't load this piece"}
          action={
            <div className="flex flex-wrap gap-3">
              {!notFound && <Button size="sm" variant="secondary" onClick={reload}>Try again</Button>}
              <Button size="sm" to="/shop">Browse the collection</Button>
            </div>
          }
        >
          {notFound ? 'It may have sold out or been renamed.' : error?.message}
        </Notice>
      </Container>
    );
  }

  const picked = choice.productId === product.id ? choice : {};
  const finish = picked.finish ?? product.finishes[0]?.name ?? '';
  const size = picked.size ?? product.sizeOptions[0] ?? '';
  const setFinish = (value) => setChoice({ productId: product.id, finish: value, size });
  const setSize = (value) => setChoice({ productId: product.id, finish, size: value });

  const orderPiece = () => {
    const params = new URLSearchParams();
    if (finish) params.set('finish', finish);
    if (size) params.set('size', size);
    navigate(`/order/${product.slug}${params.toString() ? `?${params}` : ''}`);
  };

  const deliveryNote = settings?.delivery?.note;

  return (
    <>
      <div className="mx-auto w-full max-w-[1380px] px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="pt-6 text-sm text-muted">
          <ol className="flex flex-wrap gap-2.5">
            <li><Link to="/" className="hover:text-walnut">Home</Link> <span aria-hidden="true">/</span></li>
            <li>
              <Link to={product.collection ? `/shop/${product.collection.slug}` : '/shop'} className="hover:text-walnut">
                {product.collection?.name || 'Collection'}
              </Link>{' '}
              <span aria-hidden="true">/</span>
            </li>
            <li aria-current="page" className="text-ink">{product.name}</li>
          </ol>
        </nav>

        <section className="grid items-start gap-6 py-6 pb-12 min-[900px]:grid-cols-[minmax(0,1.35fr)_minmax(0,0.85fr)]">
          <ProductGallery key={product.id} product={product} />

          <div className="min-w-0 min-[900px]:max-w-[440px]">
            <Eyebrow>{product.collection ? `${product.collection.name} collection` : 'AddHomes'}</Eyebrow>
            <h1 className="my-3 text-[32px] leading-[1.15] tracking-[-1.2px] sm:text-[36px]">{product.name}</h1>
            {(product.shortDescription || product.description) && (
              <p className="leading-[1.75] text-muted">{product.shortDescription || product.description}</p>
            )}

            <div className="my-5 border-y border-line py-5">
              <p className="font-heading text-[28px] font-semibold text-walnut">{formatPrice(product.price)}</p>
              <p className="mt-1 flex items-start gap-2 text-sm text-muted">
                <Clock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {leadTimeLabel(product)}
                  {product.price !== null && product.isMadeToOrder && ' · 50% deposit to start'}
                </span>
              </p>
            </div>

            {product.finishes.length > 0 && (
              <fieldset className="mb-5">
                <legend className="mb-2.5 flex w-full justify-between text-[15px]">
                  Finish <span className="text-muted">{finish}</span>
                </legend>
                <div className="flex flex-wrap gap-3">
                  {product.finishes.map((f) => (
                    <button
                      key={f.name}
                      type="button"
                      onClick={() => setFinish(f.name)}
                      aria-pressed={finish === f.name}
                      aria-label={f.name}
                      title={f.name}
                      style={{ backgroundColor: f.hex }}
                      className={`h-8 w-8 rounded-full border-[3px] border-ivory ${finish === f.name ? 'outline outline-1 outline-walnut' : 'outline outline-1 outline-line'}`}
                    />
                  ))}
                </div>
              </fieldset>
            )}

            {product.sizeOptions.length > 1 ? (
              <fieldset className="mb-5">
                <legend className="mb-2.5 text-[15px]">Size</legend>
                <div className="flex flex-wrap gap-2">
                  {product.sizeOptions.map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => setSize(s)}
                      aria-pressed={size === s}
                      className={`min-h-11 rounded-md border px-4 text-[15px] ${size === s ? 'border-walnut bg-white text-ink ring-1 ring-walnut' : 'border-line text-ink hover:border-walnut/50'}`}
                    >
                      {s}
                    </button>
                  ))}
                </div>
              </fieldset>
            ) : (product.sizeOptions[0] || product.dimensions) && (
              <div className="mb-5">
                <p className="mb-2.5 text-[15px]">Dimensions</p>
                <p className="rounded-md border border-line px-3.5 py-3 text-[15px] text-muted">{product.sizeOptions[0] || product.dimensions}</p>
              </div>
            )}

            <Button size="lg" className="w-full" onClick={orderPiece}>
              Order this piece <span aria-hidden="true">↗</span>
            </Button>
            <div className="mt-4 text-center">
              <TextLink onClick={() => setInquiryOpen(true)}>Want a different size or fabric? Ask us</TextLink>
            </div>

            <ul className="mt-5 grid gap-2.5 border-t border-line pt-5 text-[15px]">
              <li className="flex items-center gap-2.5"><Ruler className="h-4 w-4 text-walnut" aria-hidden="true" />Made-to-measure options</li>
              <li className="flex items-center gap-2.5"><Truck className="h-4 w-4 text-walnut" aria-hidden="true" />Delivery & installation arranged with you</li>
              <li className="flex items-center gap-2.5"><MessagesSquare className="h-4 w-4 text-walnut" aria-hidden="true" />Care advice from our team</li>
            </ul>
          </div>
        </section>
      </div>

      <InfoTabs key={product.id} tabs={buildTabs(product, deliveryNote)} />

      {related?.length > 0 && (
        <section aria-labelledby="related-title" className="py-12">
          <Container>
            <SectionHeading
              eyebrow="Complete the space"
              title="Better together."
              id="related-title"
              action={<TextLink to={product.collection ? `/shop/${product.collection.slug}` : '/shop'}>Browse collection</TextLink>}
            />
            <ul className="grid grid-cols-1 gap-5 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3">
              {related.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
            </ul>
          </Container>
        </section>
      )}

      <Dialog
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        title="Make it yours"
        description={`Tell us what to change on the ${product.name} and we'll call you with a quote.`}
      >
        <CustomRequestForm product={product} onDone={() => setInquiryOpen(false)} />
      </Dialog>
    </>
  );
};

export default ProductDetail;
