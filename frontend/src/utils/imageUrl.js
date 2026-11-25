import { API_BASE_URL } from '../config/env';

/**
 * Resolves an image URL to a full absolute URL.
 * - If the URL is already absolute (http/https/data:), returns it as-is.
 * - If the URL is relative (e.g. /uploads/production/...), prepends the API base URL.
 */
export const resolveImageUrl = (url) => {
    if (!url) return null;
    if (url.startsWith('http') || url.startsWith('data:') || url.startsWith('blob:')) {
        return url;
    }
    return `${API_BASE_URL}${url}`;
};

/**
 * Resolve an image and, for Cloudinary uploads, ask for an optimised width
 * (f_auto,q_auto serves WebP/AVIF where supported).
 */
export const imageSrc = (url, width) => {
    const resolved = resolveImageUrl(url);
    if (!resolved || !width) return resolved;
    if (resolved.includes('res.cloudinary.com') && resolved.includes('/upload/') && !resolved.includes('/upload/f_auto')) {
        return resolved.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
    }
    return resolved;
};

/** srcSet for Cloudinary images; undefined for other hosts (they ignore width params). */
export const imageSrcSet = (url, widths = [400, 800, 1200]) => {
    const resolved = resolveImageUrl(url);
    if (!resolved || !resolved.includes('res.cloudinary.com')) return undefined;
    return widths.map((w) => `${imageSrc(url, w)} ${w}w`).join(', ');
};
