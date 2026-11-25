import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Layers, MapPin, MessagesSquare, Quote, Ruler } from 'lucide-react';
import { Button, Container, Eyebrow, SectionHeading, TextLink } from '../../components/storefront/ui';
import ProductCard, { ProductCardSkeleton } from '../../components/storefront/ProductCard';
import Dialog from '../../components/storefront/Dialog';
import CustomRequestForm from '../../components/storefront/CustomRequestForm';
import CountUp from '../../components/storefront/CountUp';
import CollectionMarquee from '../../components/storefront/CollectionMarquee';
import { useCollections, useFetch, useSiteSettings, useTestimonials } from '../../hooks/useStorefront';
import storefrontApi from '../../services/storefrontApi';
import { imageSrc } from '../../utils/imageUrl';
import usePageTitle from '../../hooks/usePageTitle';
import heroImg from '../../assets/placeholder/hero.webp';
import livingImg from '../../assets/placeholder/living.webp';
import bedroomImg from '../../assets/placeholder/bedroom.webp';


const SERVICE_STRIP = [
  { Icon: Ruler, label: 'Made for your space' },
  { Icon: Layers, label: 'Considered materials' },
  { Icon: MapPin, label: 'Crafted in Addis Ababa' },
  { Icon: MessagesSquare, label: 'Personal design support' },
];

const BENEFITS = [
  { title: 'Thoughtful value', text: 'Considered designs for your space and budget.' },
  { title: 'A personal touch', text: 'Choose dimensions, materials and finishes.' },
  { title: 'Care in every detail', text: 'Craftsmanship from first sketch to final finish.' },
];

// Kept from the previous site: the full range of custom work AddHomes takes on.
const SERVICES = [
  'Custom furniture',
  'Fitted kitchens & closets',
  'TV walls & interior finishing',
  'CNC-cut decorative panels',
  'Office & commercial furniture',
  'Design & 3D planning',
];

// One-time entrance for the hero (no looping motion). Reduced-motion users get the final state immediately
// via the storefront's global reduced-motion rule.
const EASE = 'cubic-bezier(0.22, 1, 0.36, 1)';
const rise = (delayMs, durationMs = 800) => ({ animation: `heroRise ${durationMs}ms ${EASE} ${delayMs}ms both` });

// Same request (and cache key) as the "Featured" section below, so the hero adds no extra API call.
const useFeaturedProducts = () =>
  useFetch('home-featured', (o) => storefrontApi.getProducts({ sort: 'featured', limit: 3 }, o));

/** Hero card: the first featured product (real photo), a direct path into a piece. Hidden if none. */
const HeroFeaturedPiece = () => {
  const { data } = useFeaturedProducts();
  const product = data?.items?.[0];
  if (!product) return null;
  const photo = product.photos?.[0];
  return (
    <Link
      to={`/products/${product.slug}`}
      // Mounts once the featured data arrives (usually after the hero text), so only a short delay.
      style={rise(300, 800)}
      className="group absolute bottom-5 right-[5%] flex w-[min(310px,90%)] items-center gap-3 rounded-[10px] border border-white/45 bg-ivory/95 p-2.5 pr-4 text-left text-ink shadow-[0_8px_24px_-12px_rgba(36,26,20,0.35)] transition-colors hover:bg-ivory sm:bottom-6 sm:right-[4%]"
    >
      {photo && (
        <img src={imageSrc(photo.url, 200)} alt="" className="h-[68px] w-[68px] shrink-0 rounded-md bg-card object-cover" />
      )}
      <span className="min-w-0">
        <span className="block text-[11px] font-semibold uppercase tracking-[1.4px] text-walnut">Featured piece</span>
        <span className="mt-0.5 line-clamp-2 text-[15px] font-medium leading-snug">{product.name}</span>
        <span className="block text-sm text-muted group-hover:text-walnut">View this piece <span aria-hidden="true">↗</span></span>
      </span>
    </Link>
  );
};

const Hero = () => (
  <section className="relative isolate min-h-[560px] overflow-hidden bg-sand px-5 pb-[200px] pt-7 sm:min-h-[620px] sm:pt-8">
    <img
      src={heroImg}
      alt="Natural oak dining table and chairs in a warm, light-filled room"
      className="absolute inset-0 -z-10 h-full w-full object-cover object-[40%_center] sm:object-[50%_40%]"
      style={{ animation: `heroSettle 1600ms ${EASE} both` }}
      fetchPriority="high"
    />
    <div className="mx-auto max-w-[960px] text-center">
      <h1 style={rise(100)} className="text-balance text-[38px] leading-[1.12] tracking-[-1.5px] sm:text-[52px] sm:tracking-[-2.2px] lg:text-[54px]">
        Nature in your home
      </h1>
      <p style={rise(250)} className="mx-auto mt-5 max-w-[510px] text-balance text-base leading-[1.5] text-ink sm:text-lg">
        Explore a premium collection perfect for adding a natural touch to your home.
      </p>
      <div style={rise(400)} className="mt-8 flex justify-center sm:mt-10">
        <Button to="/shop" size="md">Shop the collection <span aria-hidden="true">↗</span></Button>
      </div>
    </div>

    <HeroFeaturedPiece />
  </section>
);

const ServiceStrip = () => (
  <div className="border-b border-line bg-ivory">
    <Container as="ul" className="grid grid-cols-2 gap-4 py-5 text-sm min-[900px]:grid-cols-4">
      {SERVICE_STRIP.map((item) => (
        <li key={item.label} className="flex items-center gap-2.5">
          <item.Icon className="h-[18px] w-[18px] shrink-0 text-walnut" aria-hidden="true" />{item.label}
        </li>
      ))}
    </Container>
  </div>
);

const Collections = () => {
  const { data: collections, loading } = useCollections();

  return (
    <section aria-labelledby="collections-title" className="py-10 sm:py-14">
      <Container>
        <SectionHeading
          eyebrow="Collections"
          title="A place for every piece."
          id="collections-title"
          action={<TextLink to="/shop">View all collections</TextLink>}
        />
        {loading && !collections && (
          <ul className="grid grid-cols-2 gap-4 min-[900px]:grid-cols-4">
            {[0, 1, 2, 3].map((i) => <li key={i} className="h-[200px] animate-pulse rounded-[7px] bg-surface sm:h-[230px]" />)}
          </ul>
        )}
      </Container>
      {collections && <CollectionMarquee collections={collections} />}
    </section>
  );
};

const Featured = () => {
  const { data, loading, error } = useFeaturedProducts();
  const items = data?.items || [];
  if (error || (!loading && items.length === 0)) return null;

  return (
    <section aria-labelledby="featured-title" className="bg-surface py-10 sm:py-14">
      <Container>
        <SectionHeading
          eyebrow="Featured pieces"
          title="Your next favorite."
          id="featured-title"
          action={<TextLink to="/shop">Shop all pieces</TextLink>}
        />
        <ul className="grid grid-cols-1 gap-5 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3">
          {loading && !data
            ? [0, 1, 2].map((i) => <li key={i}><ProductCardSkeleton /></li>)
            : items.map((p) => <li key={p.id}><ProductCard product={p} /></li>)}
        </ul>
      </Container>
    </section>
  );
};

const WhyAddHomes = () => (
  <section id="story" aria-labelledby="why-title" className="scroll-mt-20 py-10 sm:py-14">
    <Container className="grid items-center gap-7 min-[650px]:grid-cols-2 min-[650px]:gap-11">
      <div>
        <Eyebrow>Why AddHomes</Eyebrow>
        <h2 id="why-title" className="mt-2 text-[30px] leading-[1.2] tracking-[-1px] sm:text-[36px]">
          Beautiful by design.<br />Made for everyday.
        </h2>
        <ol className="mt-2">
          {BENEFITS.map((b, i) => (
            <li key={b.title} className="mt-6 flex gap-3.5">
              <span className="grid h-[25px] w-[25px] shrink-0 place-items-center rounded-full border border-[#a9ae9e] text-sm text-walnut">
                {String(i + 1).padStart(2, '0')}
              </span>
              <div>
                <h3 className="text-lg font-semibold tracking-[-0.25px]">{b.title}</h3>
                <p className="mt-1 max-w-[300px] text-muted">{b.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <TextLink to="/about" className="mt-7">Read our story</TextLink>
      </div>
      <div className="h-[300px] overflow-hidden rounded-xl bg-sand sm:h-[365px]">
        <img src={bedroomImg} alt="A warm bedroom with terracotta upholstery and olive bedding" loading="lazy" className="h-full w-full object-cover" />
      </div>
    </Container>
  </section>
);

const CustomBanner = ({ onDiscuss }) => (
  <section id="custom" aria-labelledby="custom-title" className="scroll-mt-20 bg-sand">
    <div className="mx-auto grid max-w-[1400px] min-[650px]:grid-cols-[1.3fr_0.9fr]">
      <div className="px-[6%] py-9 min-[650px]:py-12 min-[650px]:pl-[8%] min-[650px]:pr-8">
        <Eyebrow>Made just for you</Eyebrow>
        <h2 id="custom-title" className="mt-2 text-[30px] leading-[1.2] tracking-[-1px] sm:text-[34px]">
          Your space. Your vision.<br />Our craftsmanship.
        </h2>
        <p className="mt-3 text-base text-muted-strong">Custom furniture, fitted kitchens and storage, designed around you.</p>
        <ul className="mt-5 grid gap-x-6 gap-y-2 text-[15px] text-ink sm:grid-cols-2">
          {SERVICES.map((s) => (
            <li key={s} className="flex items-center gap-2">
              <Check className="h-4 w-4 shrink-0 text-walnut" aria-hidden="true" />{s}
            </li>
          ))}
        </ul>
        <div className="mt-7 flex flex-col items-start gap-3.5">
          <Button onClick={onDiscuss}>Discuss your project <span aria-hidden="true">↗</span></Button>
          <p className="text-sm text-muted-strong">Consultation → Design → Craft → Install</p>
        </div>
      </div>
      <div className="relative h-[260px] min-[650px]:h-auto min-[650px]:min-h-[380px]">
        <img src={livingImg} alt="Warm living room with a cream sofa and natural wood furniture" loading="lazy" className="absolute inset-0 h-full w-full object-cover" />
      </div>
    </div>
  </section>
);

const Stats = () => {
  const { data: settings } = useSiteSettings();
  const stats = settings?.stats;
  if (!stats?.show || !stats.items?.length) return null;
  return (
    <section aria-label="AddHomes in numbers" className="mt-10 bg-white sm:mt-16">
      <Container className="grid grid-cols-2 items-center gap-x-4 gap-y-6 py-10 min-[900px]:grid-cols-[1.25fr_repeat(4,1fr)] sm:py-12">
        <div className="col-span-2 min-[900px]:col-span-1">
          <p className="text-[13px] font-semibold tracking-[1.6px] text-walnut">OUR CRAFT, IN NUMBERS</p>
          <p className="mt-2 font-heading text-xl leading-tight tracking-[-0.5px] sm:text-2xl">Small details.<br />Lasting impact.</p>
        </div>
        {stats.items.map((s) => (
          <div key={s.label} className="flex flex-col gap-1 border-l border-line pl-4 sm:pl-6">
            <strong className="font-heading text-[38px] font-medium leading-[1.15] tracking-[-1.6px] sm:text-[42px]">
              <CountUp value={s.value} /><span className="text-[28px] text-walnut">{s.suffix}</span>
            </strong>
            <span className="text-[15px] text-muted-strong">{s.label}</span>
          </div>
        ))}
      </Container>
    </section>
  );
};

const initials = (name = '') =>
  name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '★';

/** Customer stories: tinted band + white cards; the quote icon and named author make it read as a real review. */
const Testimonials = () => {
  const { data } = useTestimonials();
  const items = (data || []).slice(0, 2);
  if (!items.length) return null;
  return (
    <section aria-labelledby="stories-title" className="bg-surface py-12 sm:py-16">
      <Container>
        <Eyebrow>Customer stories</Eyebrow>
        <h2 id="stories-title" className="mt-2 text-[30px] leading-[1.2] tracking-[-1px] sm:text-[36px]">At home with AddHomes.</h2>
        <p className="mt-2 max-w-xl text-muted">In their own words — people we've designed and made furniture for.</p>
        <div className="mt-8 grid gap-6 min-[760px]:grid-cols-2">
          {items.map((t) => (
            <figure key={t.id} className="flex flex-col rounded-[12px] border border-line bg-white p-6 shadow-[0_8px_24px_-18px_rgba(36,26,20,0.35)] sm:p-7">
              <span className="grid h-10 w-10 place-items-center rounded-full bg-walnut/10 text-walnut" aria-hidden="true">
                <Quote className="h-5 w-5 fill-current" strokeWidth={0} />
              </span>
              <blockquote className="mb-6 mt-4 font-heading text-[19px] leading-[1.6] tracking-[-0.3px] text-ink sm:text-xl">
                “{t.quote}”
              </blockquote>
              <figcaption className="mt-auto flex items-center gap-3 border-t border-line pt-5">
                {t.photoUrl ? (
                  <img src={imageSrc(t.photoUrl, 120)} alt="" loading="lazy" className="h-12 w-12 shrink-0 rounded-full object-cover" />
                ) : (
                  <span className="grid h-12 w-12 shrink-0 place-items-center rounded-full bg-walnut font-heading text-[17px] font-semibold text-white" aria-hidden="true">
                    {initials(t.author)}
                  </span>
                )}
                <span className="min-w-0">
                  <strong className="block font-semibold text-walnut">{t.author}</strong>
                  {t.location && (
                    <span className="mt-0.5 flex items-center gap-1 text-sm text-muted">
                      <MapPin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      {t.location}
                    </span>
                  )}
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </Container>
    </section>
  );
};

const Home = () => {
  usePageTitle(null);
  const [inquiryOpen, setInquiryOpen] = useState(false);

  return (
    <>
      <Hero />
      <ServiceStrip />
      <Collections />
      <Featured />
      <WhyAddHomes />
      <CustomBanner onDiscuss={() => setInquiryOpen(true)} />
      <Stats />
      <Testimonials />

      <Dialog
        open={inquiryOpen}
        onClose={() => setInquiryOpen(false)}
        title="Discuss your project"
        description="Two quick steps — then we'll call you to arrange a free consultation."
      >
        <CustomRequestForm onDone={() => setInquiryOpen(false)} />
      </Dialog>
    </>
  );
};

export default Home;
