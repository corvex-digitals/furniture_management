import { useEffect } from 'react';

const DEFAULT_TITLE = 'AddHomes — Furniture & custom interiors in Addis Ababa';

/** Sets document.title to "<title> · AddHomes" (or the default when title is empty) and an optional meta description. */
export default function usePageTitle(title, description) {
  useEffect(() => {
    document.title = title ? `${title} · AddHomes` : DEFAULT_TITLE;
    if (description) {
      const meta = document.querySelector('meta[name="description"]');
      if (meta) meta.setAttribute('content', description);
    }
  }, [title, description]);
}
