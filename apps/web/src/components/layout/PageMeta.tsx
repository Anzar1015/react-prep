const siteUrl = import.meta.env.VITE_SITE_URL?.replace(/\/+$/, '');

interface PageMetaProps {
  /** The full document title. */
  title: string;
  description?: string;
  /** The page's address, such as "/learn", for the canonical link. */
  path?: string;
  /** Keeps pages that only make sense to one person out of search results. */
  noIndex?: boolean;
}

/** React 19 moves these into <head>, and removes them when the page unmounts. */
export function PageMeta({ title, description, path, noIndex = false }: PageMetaProps) {
  return (
    <>
      <title>{title}</title>
      {description && <meta name="description" content={description} />}
      {siteUrl && path && <link rel="canonical" href={siteUrl + path} />}
      {noIndex && <meta name="robots" content="noindex" />}
    </>
  );
}
