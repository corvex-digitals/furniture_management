import { Button, Container, Eyebrow } from '../../components/storefront/ui';
import usePageTitle from '../../hooks/usePageTitle';

const NotFound = () => {
  usePageTitle('Page not found');
  return (
    <Container className="flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
      <Eyebrow>Error 404</Eyebrow>
      <h1 className="mt-3 text-[38px] leading-tight tracking-[-1.4px] sm:text-[44px]">This room is empty.</h1>
      <p className="mt-3 max-w-md text-muted">The page you're looking for has moved or no longer exists.</p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Button to="/shop">Browse the collection</Button>
        <Button to="/" variant="secondary">Back to home</Button>
      </div>
    </Container>
  );
};

export default NotFound;
