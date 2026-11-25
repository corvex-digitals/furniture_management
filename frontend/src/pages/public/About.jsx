import { useState } from 'react';
import { Button, Container, Eyebrow, SectionHeading, TextLink } from '../../components/storefront/ui';
import Dialog from '../../components/storefront/Dialog';
import CustomRequestForm from '../../components/storefront/CustomRequestForm';
import NewsCard from '../../components/storefront/NewsCard';
import { useFetch } from '../../hooks/useStorefront';
import usePageTitle from '../../hooks/usePageTitle';
import { newsApi } from '../../services/newsApi';
import livingImg from '../../assets/placeholder/living.webp';
import bedroomImg from '../../assets/placeholder/bedroom.webp';

const SERVICES = [
  { title: 'Custom furniture', text: 'Furniture designed and made to fit your home or office, finished with care.' },
  { title: 'Kitchens & closets', text: 'Fitted cabinets and closets that make the most of your storage and everyday routine.' },
  { title: 'CNC-cut decorative panels', text: 'Precise computer-cut patterns for feature walls, grilles and privacy screens.' },
  { title: 'TV walls & interior finishing', text: 'Accent walls, media consoles and wood finishing that bring a room together.' },
  { title: 'Office & commercial furniture', text: 'Desks, reception counters and meeting spaces built for the way you work.' },
  { title: 'Design & planning', text: '3D renders, exact drawings and layout plans before anything is made.' },
];

const STEPS = [
  { title: 'Consultation', text: 'We listen, visit or measure your space, and agree on what you need.' },
  { title: 'Design', text: 'You see drawings or 3D renders and choose materials and finishes.' },
  { title: 'Craft', text: 'Our workshop in Addis Ababa builds your piece with traditional skill and CNC precision.' },
  { title: 'Install', text: 'We deliver, install and make sure everything is just right.' },
];

const LatestNews = () => {
  const { data } = useFetch('news-public', () => newsApi.getNews());
  const items = (Array.isArray(data) ? data : [])
    .filter((n) => n.status === 'Published')
    .sort((a, b) => new Date(b.publishDate) - new Date(a.publishDate))
    .slice(0, 3);
  if (!items.length) return null;
  return (
    <section aria-labelledby="news-title" className="bg-surface py-12 sm:py-14">
      <Container>
        <SectionHeading eyebrow="From the workshop" title="Latest news." id="news-title" action={<TextLink to="/news">All news</TextLink>} />
        <ul className="grid gap-5 min-[600px]:grid-cols-2 min-[900px]:grid-cols-3">
          {items.map((n) => <li key={n.id}><NewsCard item={n} /></li>)}
        </ul>
      </Container>
    </section>
  );
};

const About = () => {
  usePageTitle('Our story', 'AddHomes is a furniture and interior company from Addis Ababa that turns ideas into beautifully crafted, functional spaces.');
  const [inquiryOpen, setInquiryOpen] = useState(false);

  return (
    <>
      <section aria-labelledby="about-title" className="grid overflow-hidden bg-sand min-[760px]:min-h-[420px] min-[760px]:grid-cols-[48%_52%]">
        <div className="self-center px-[6%] py-10 min-[760px]:px-10">
          <Eyebrow>Our story</Eyebrow>
          <h1 id="about-title" className="mb-4 mt-3.5 text-balance text-[36px] leading-[1.12] tracking-[-1.6px] sm:text-[44px]">
            Ideas, crafted into spaces you live in.
          </h1>
          <p className="max-w-[440px] text-muted-strong">
            We're a furniture and interior company from Addis Ababa that turns your ideas into beautifully crafted,
            functional spaces — built to last and designed to inspire.
          </p>
        </div>
        <div className="relative h-[240px] min-[640px]:h-[300px] min-[760px]:h-auto">
          <img src={livingImg} alt="A warm living room with natural wood furniture" className="absolute inset-0 h-full w-full object-cover" />
        </div>
      </section>

      <section className="py-12 sm:py-16">
        <Container className="grid items-start gap-10 min-[900px]:grid-cols-[1fr_1fr] min-[900px]:gap-16">
          <div>
            <h2 className="text-[30px] leading-[1.2] tracking-[-1px] sm:text-[36px]">Traditional skill, modern precision.</h2>
            <p className="mt-5 text-[17px] leading-[1.75] text-ink">
              At AddHomes, we combine traditional woodworking skills with modern CNC technology to make accurate, durable
              and visually refined pieces.
            </p>
            <p className="mt-4 leading-[1.75] text-muted">
              From custom closets and kitchens to decorative wall panels and office furniture, every project is built with
              attention to detail and a commitment to quality. Our goal is to turn ideas into functional and beautiful
              spaces through thoughtful design and professional execution.
            </p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="rounded-[10px] border border-line bg-white p-6">
              <Eyebrow>Our vision</Eyebrow>
              <p className="mt-3 text-[15px] leading-[1.7]">
                To become one of Ethiopia's leading creative furniture and interior brands, known for innovative,
                high-quality and reliable craftsmanship.
              </p>
            </div>
            <div className="rounded-[10px] border border-line bg-white p-6">
              <Eyebrow>Our mission</Eyebrow>
              <p className="mt-3 text-[15px] leading-[1.7]">
                To provide functional, stylish and durable furniture and interiors that make modern living and working
                spaces better.
              </p>
            </div>
            <div className="h-56 overflow-hidden rounded-[10px] sm:col-span-2">
              <img src={bedroomImg} alt="" loading="lazy" className="h-full w-full object-cover" />
            </div>
          </div>
        </Container>
      </section>

      <section aria-labelledby="services-title" className="border-t border-line py-12 sm:py-16">
        <Container>
          <SectionHeading eyebrow="What we make" title="One workshop, every room." id="services-title" />
          <ul className="grid border-l border-t border-line min-[600px]:grid-cols-2 min-[900px]:grid-cols-3">
            {SERVICES.map((s) => (
              <li key={s.title} className="border-b border-r border-line p-6">
                <h3 className="text-lg font-semibold">{s.title}</h3>
                <p className="mt-2 text-[15px] text-muted">{s.text}</p>
              </li>
            ))}
          </ul>
        </Container>
      </section>

      <section aria-labelledby="process-title" className="bg-sand py-12 sm:py-16">
        <Container>
          <SectionHeading eyebrow="How we work" title="From first sketch to final finish." id="process-title" />
          <ol className="grid gap-6 min-[600px]:grid-cols-2 min-[900px]:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.title} className="border-t border-[#C6B6A3] pt-4">
                <span className="font-heading text-sm font-semibold text-walnut">{String(i + 1).padStart(2, '0')}</span>
                <h3 className="mt-1 text-lg font-semibold">{step.title}</h3>
                <p className="mt-1.5 text-[15px] text-muted-strong">{step.text}</p>
              </li>
            ))}
          </ol>
          <div className="mt-9 flex flex-wrap items-center gap-4">
            <Button onClick={() => setInquiryOpen(true)}>Discuss your project <span aria-hidden="true">↗</span></Button>
            <TextLink to="/shop">Or browse ready designs</TextLink>
          </div>
        </Container>
      </section>

      <LatestNews />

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

export default About;
