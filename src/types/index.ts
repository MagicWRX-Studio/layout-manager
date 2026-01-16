export const LAYOUT_SCHEMA_VERSION = 1 as const;
export type LayoutSchemaVersion = typeof LAYOUT_SCHEMA_VERSION;

export type TextAlign = 'left' | 'center' | 'right';
export type HeadingLevel = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

// NOTE: Keep this list in sync with DOCs/TOOLS/TOOLS_LAYOUT_MANAGER.md.
export type LayoutElementType =
  // Core structure/content
  | 'text'
  | 'heading'
  | 'image'
  | 'card'
  | 'form'
  // Future parity types (frozen now; implemented later)
  | 'layout.spacer'
  | 'layout.divider'
  | 'text.paragraph'
  | 'text.list'
  | 'text.rich'
  | 'media.video'
  | 'media.embed'
  | 'action.button'
  | 'action.linkList'
  | 'action.socialLinks'
  | 'content.featureGrid'
  | 'gallery.grid'
  | 'gallery.masonry'
  | 'gallery.carousel'
  | 'gallery.lightbox'
  | 'gallery.artwork'
  | 'games.gameCards'
  | 'games.badges'
  | 'blog.preview'
  | 'blog.postList'
  | 'footer.standard'
  | 'header.brandNavbar'
  | 'header.brandHeaderContainer'
  | 'header.slidingImages'
  | 'advanced.customComponent'
  | 'advanced.customHtml';

export interface LayoutElementBase {
  id: string;
  type: LayoutElementType;
  settings?: Record<string, unknown>;
}

export interface TextElementContent {
  text: string;
  align?: TextAlign;
  color?: string;
}

export interface HeadingElementContent {
  text: string;
  level: HeadingLevel;
  align?: TextAlign;
  color?: string;
}

export interface ImageElementContent {
  src: string;
  alt: string;
  width?: string;
  height?: string;
  align?: TextAlign;
  href?: string;
}

export interface ButtonContent {
  text: string;
  href?: string;
  variant?: 'primary' | 'secondary' | 'ghost' | 'link';
}

export interface CardElementContent {
  title: string;
  description?: string;
  body?: string;
  image?: string;
  button?: ButtonContent;
}

export interface FormField {
  type: 'email' | 'text' | 'tel' | 'textarea' | 'url';
  placeholder?: string;
  required?: boolean;
  name?: string;
}

export interface FormElementContent {
  fields: FormField[];
  button: ButtonContent;
}

export type LayoutElement =
  | (LayoutElementBase & { type: 'text'; content: TextElementContent })
  | (LayoutElementBase & { type: 'heading'; content: HeadingElementContent })
  | (LayoutElementBase & { type: 'image'; content: ImageElementContent })
  | (LayoutElementBase & { type: 'card'; content: CardElementContent })
  | (LayoutElementBase & { type: 'form'; content: FormElementContent })
  // Frozen-but-not-yet-modeled element content types.
  // These remain `unknown` until the renderer/editor support lands.
  | (LayoutElementBase & {
      type: Exclude<LayoutElementType, 'text' | 'heading' | 'image' | 'card' | 'form'>;
      content: unknown;
    });

export interface LayoutColumn {
  id: string;
  width: string;
  elements: LayoutElement[];
  settings?: any;
}

export interface LayoutSection {
  id: string;
  name: string;
  type: string; // 'full-width', 'container', etc.
  background?: string;
  columns: LayoutColumn[];
  settings?: any;
}

export interface Layout {
  schemaVersion: LayoutSchemaVersion;
  id: string;
  name: string;
  description?: string;
  tags?: string[];
  demoUrl?: string;
  sections: LayoutSection[];
  created: string;
  lastModified: string;
}

export const LAYOUT_ELEMENT_TYPES: readonly LayoutElementType[] = [
  'text',
  'heading',
  'image',
  'card',
  'form',
  'layout.spacer',
  'layout.divider',
  'text.paragraph',
  'text.list',
  'text.rich',
  'media.video',
  'media.embed',
  'action.button',
  'action.linkList',
  'action.socialLinks',
  'content.featureGrid',
  'gallery.grid',
  'gallery.masonry',
  'gallery.carousel',
  'gallery.lightbox',
  'gallery.artwork',
  'games.gameCards',
  'games.badges',
  'blog.preview',
  'blog.postList',
  'footer.standard',
  'header.brandNavbar',
  'header.brandHeaderContainer',
  'header.slidingImages',
  'advanced.customComponent',
  'advanced.customHtml'
] as const;

export function isLayoutElementType(value: unknown): value is LayoutElementType {
  return typeof value === 'string' && (LAYOUT_ELEMENT_TYPES as readonly string[]).includes(value);
}

export type ColumnPresetType = '1' | '2-equal' | '2-sidebar' | '2-sidebar-reverse' | '3-equal' | '3-sidebar' | '4-equal';

export const COLUMN_PRESETS: Record<ColumnPresetType, { width: string }[]> = {
  '1': [{ width: '100%' }],
  '2-equal': [{ width: '50%' }, { width: '50%' }],
  '2-sidebar': [{ width: '70%' }, { width: '30%' }],
  '2-sidebar-reverse': [{ width: '30%' }, { width: '70%' }],
  '3-equal': [{ width: '33.33%' }, { width: '33.33%' }, { width: '33.33%' }],
  '3-sidebar': [{ width: '25%' }, { width: '50%' }, { width: '25%' }],
  '4-equal': [{ width: '25%' }, { width: '25%' }, { width: '25%' }, { width: '25%' }]
};
