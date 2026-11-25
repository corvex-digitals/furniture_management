import { imageSrc } from './imageUrl';

/** Use catalogue photography only; never fall back to AI concept art. */
export const collectionImage = (collection, width = 800) => {
  const url = [collection?.imageUrl, collection?.coverUrl]
    .find((value) => value && !value.startsWith('/uploads/demo/'));
  return url ? imageSrc(url, width) : undefined;
};
