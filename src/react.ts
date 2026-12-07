/**
 * Rendering for Gatsby pages and templates: the rich text and image components of `@exponentialcms/react`, for the
 * fields the source plugin puts on its nodes (`body { xml }`, `image { alt variations { alias url width height } }`).
 * They build React elements, never HTML strings, so no `dangerouslySetInnerHTML` is needed.
 *
 *   import { ExpImage, RichText } from '@exponentialcms/gatsby/react';
 */

import {
  ExpImage as ReactExpImage,
  RichText as ReactRichText,
  safeImageUrl as reactSafeImageUrl,
  type ExpImageProps as ReactExpImageProps,
  type ImageValue as ReactImageValue,
  type RichTextComponents as ReactRichTextComponents,
  type RichTextProps as ReactRichTextProps,
} from '@exponentialcms/react';

/**
 * Renders a rich text field of a node (`ezxmltext`) as React elements: no HTML string is inserted, link addresses
 * pass `safeHref` (`javascript:` and the like become plain text), `target="_blank"` links get
 * `rel="noopener noreferrer"`, embeds and custom tags render through your components. The same component as
 * `RichText` of `@exponentialcms/react`; select the field's `xml` (and `links`, Exponential 6.0.15 or later) in the
 * plugin's `selection` and in the page query.
 *
 * @example
 * ```tsx
 * import { RichText } from '@exponentialcms/gatsby/react';
 *
 * export default function ArticleTemplate({ data }: { data: { exponentialContent: { name: string; body: { xml: string | null } | null } } }) {
 *   const node = data.exponentialContent;
 *   return (
 *     <article>
 *       <h1>{node.name}</h1>
 *       <RichText xml={node.body?.xml} headingOffset={1} resolveLink={(l) => (l.nodeId ? `/node/${l.nodeId}/` : undefined)} />
 *     </article>
 *   );
 * }
 * ```
 */
export const RichText: typeof ReactRichText = ReactRichText;

/**
 * An `<img>` of one image alias of a node's image field, with its width and height, a `srcset` of other aliases by
 * width, `loading="lazy"` (unless `eager`) and `decoding="async"`; nothing when the alias was not asked for or its
 * address is not safe. The same component as `ExpImage` of `@exponentialcms/react`; select
 * `image { alt variations(aliases: ["i480", "i1200"]) { alias url width height } }`.
 *
 * @example
 * ```tsx
 * import { ExpImage, type ImageValue } from '@exponentialcms/gatsby/react';
 *
 * export function Teaser({ image }: { image: ImageValue | null }) {
 *   return <ExpImage image={image} alias="i480" srcSetAliases={['i480', 'i1200']} sizes="(min-width: 800px) 50vw, 100vw" />;
 * }
 * ```
 */
export const ExpImage: typeof ReactExpImage = ReactExpImage;

/**
 * An image address that is safe in `src`: `http:`, `https:` or a path on the site; `javascript:`, `data:`,
 * `//other-host` and schemes hidden by control characters give `null`. The same function as `safeImageUrl` of
 * `@exponentialcms/react`.
 *
 * @example
 * ```ts
 * import { safeImageUrl } from '@exponentialcms/gatsby/react';
 *
 * safeImageUrl('/var/site/storage/images/a.jpg'); // '/var/site/storage/images/a.jpg'
 * safeImageUrl('javascript:alert(1)');            // null
 * ```
 */
export const safeImageUrl: typeof reactSafeImageUrl = reactSafeImageUrl;

/**
 * The props of {@link RichText}: `xml` or `document`, and every option of {@link RichTextComponents}.
 *
 * @example
 * ```ts
 * import type { RichTextProps } from '@exponentialcms/gatsby/react';
 *
 * const props: RichTextProps = { xml: '<section><paragraph>Hello</paragraph></section>', headingOffset: 1 };
 * ```
 */
export type RichTextProps = ReactRichTextProps;

/**
 * How {@link RichText} renders what belongs to your site: `resolveLink`, `links`, `link` (Gatsby's `Link`), `embed`,
 * `custom` and `headingOffset`.
 *
 * @example
 * ```ts
 * import type { RichTextComponents } from '@exponentialcms/gatsby/react';
 *
 * const components: RichTextComponents = { resolveLink: (l) => (l.nodeId ? `/node/${l.nodeId}/` : undefined), headingOffset: 1 };
 * ```
 */
export type RichTextComponents = ReactRichTextComponents;

/**
 * The props of {@link ExpImage}: `image`, `alias`, `srcSetAliases`, `sizes`, `className`, `loading`, `alt`.
 *
 * @example
 * ```ts
 * import type { ExpImageProps } from '@exponentialcms/gatsby/react';
 *
 * const props: ExpImageProps = { image: null, alias: 'i1200', srcSetAliases: ['i480', 'i1200'], sizes: '100vw', loading: 'eager' };
 * ```
 */
export type ExpImageProps = ReactExpImageProps;

/**
 * The fields of an image that {@link ExpImage} reads: `alt` and `variations` (`alias`, `url`, `width`, `height`).
 *
 * @example
 * ```ts
 * import type { ImageValue } from '@exponentialcms/gatsby/react';
 *
 * const image: ImageValue = { alt: 'Harbour', variations: [{ alias: 'i480', url: '/h-480.jpg', width: 480, height: 320 }] };
 * ```
 */
export type ImageValue = ReactImageValue;
