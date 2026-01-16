import React from 'react';
import type {
  Layout,
  LayoutElement,
  HeadingLevel,
  TextAlign
} from '../types';

export interface LayoutRendererProps {
  layout: Layout;
}

function alignClass(align?: TextAlign): string {
  switch (align) {
    case 'center':
      return 'text-center';
    case 'right':
      return 'text-right';
    default:
      return 'text-left';
  }
}

function headingClass(level: HeadingLevel): string {
  switch (level) {
    case 'h1':
      return 'text-3xl font-bold';
    case 'h2':
      return 'text-2xl font-semibold';
    case 'h3':
      return 'text-xl font-semibold';
    case 'h4':
      return 'text-lg font-semibold';
    case 'h5':
      return 'text-base font-semibold';
    case 'h6':
      return 'text-sm font-semibold';
  }
}

function renderHeading(level: HeadingLevel, className: string, style: React.CSSProperties, text: string) {
  switch (level) {
    case 'h1':
      return (
        <h1 className={className} style={style}>
          {text}
        </h1>
      );
    case 'h2':
      return (
        <h2 className={className} style={style}>
          {text}
        </h2>
      );
    case 'h3':
      return (
        <h3 className={className} style={style}>
          {text}
        </h3>
      );
    case 'h4':
      return (
        <h4 className={className} style={style}>
          {text}
        </h4>
      );
    case 'h5':
      return (
        <h5 className={className} style={style}>
          {text}
        </h5>
      );
    case 'h6':
      return (
        <h6 className={className} style={style}>
          {text}
        </h6>
      );
  }
}

function renderImage(element: Extract<LayoutElement, { type: 'image' }>) {
  const { src, alt, width, height, href, align } = element.content;
  const style: React.CSSProperties = {
    width: width || undefined,
    height: height || undefined
  };

  let alignExtra = '';
  if (align === 'center') alignExtra = 'mx-auto';
  if (align === 'right') alignExtra = 'ml-auto';

  if (!src) {
    return (
      <div
        className={`rounded border bg-white p-3 text-sm text-black/60 ${alignExtra}`}
        style={style}
      >
        Image: missing src
      </div>
    );
  }

  const img = <img src={src} alt={alt || ''} style={style} className={`max-w-full ${alignExtra}`} />;

  if (!href) return img;
  return (
    <a href={href} className="inline-block">
      {img}
    </a>
  );
}

function renderCard(element: Extract<LayoutElement, { type: 'card' }>) {
  const { title, description, body, image, button } = element.content;
  let buttonNode: React.ReactNode = null;
  if (button) {
    if (button.href) {
      buttonNode = (
        <a href={button.href} className="mt-3 inline-block rounded bg-black px-3 py-2 text-sm text-white">
          {button.text}
        </a>
      );
    } else {
      buttonNode = (
        <button type="button" className="mt-3 rounded bg-black px-3 py-2 text-sm text-white">
          {button.text}
        </button>
      );
    }
  }

  return (
    <div className="rounded-lg border bg-white p-4">
      {image ? <img src={image} alt={title} className="mb-3 w-full rounded" /> : null}
      <div className="font-semibold">{title}</div>
      {description ? <div className="text-sm text-black/60">{description}</div> : null}
      {body ? <div className="mt-2 text-sm text-black/80">{body}</div> : null}
      {buttonNode}
    </div>
  );
}

function renderForm(element: Extract<LayoutElement, { type: 'form' }>) {
  const { fields, button } = element.content;
  return (
    <form className="space-y-3" onSubmit={(e) => e.preventDefault()}>
      {fields.map((field, idx) => {
        const key = field.name || `${field.type}-${idx}`;
        const commonProps = {
          name: field.name,
          placeholder: field.placeholder,
          required: field.required,
          className: 'w-full rounded border px-3 py-2 text-sm'
        };

        if (field.type === 'textarea') {
          return <textarea key={key} {...commonProps} rows={4} />;
        }

        return <input key={key} {...commonProps} type={field.type} />;
      })}
      <button type="submit" className="rounded bg-black px-4 py-2 text-sm text-white">
        {button.text}
      </button>
    </form>
  );
}

function renderElement(element: LayoutElement) {
  switch (element.type) {
    case 'heading': {
      const { text, level, align, color } = element.content;
      const className = `${headingClass(level)} ${alignClass(align)}`;
      const style: React.CSSProperties = color ? { color } : {};
      return renderHeading(level, className, style, text);
    }

    case 'text': {
      const { text, align, color } = element.content;
      const className = `text-base text-black/80 ${alignClass(align)}`;
      const style: React.CSSProperties = color ? { color } : {};
      return (
        <p className={className} style={style}>
          {text}
        </p>
      );
    }

    case 'image': {
      return renderImage(element);
    }

    case 'card': {
      return renderCard(element);
    }

    case 'form': {
      return renderForm(element);
    }

    default:
      return (
        <div className="rounded border bg-white p-3 text-sm text-black/70">
          Unsupported element: <span className="font-mono">{element.type}</span>
        </div>
      );
  }
}

export const LayoutRenderer: React.FC<LayoutRendererProps> = ({ layout }) => {
  return (
    <div className="space-y-6">
      {layout.sections.map((section) => {
        const sectionStyle: React.CSSProperties = section.background
          ? { background: section.background }
          : {};

        const inner = (
          <div className="space-y-4">
            <div className="flex gap-4">
              {section.columns.map((col) => (
                <div key={col.id} style={{ width: col.width }} className="space-y-3">
                  {col.elements.map((el) => (
                    <div key={el.id}>{renderElement(el)}</div>
                  ))}
                </div>
              ))}
            </div>
          </div>
        );

        return (
          <section key={section.id} style={sectionStyle} className="rounded-lg border bg-white/60 p-4">
            {section.type === 'container' ? <div className="mx-auto max-w-5xl">{inner}</div> : inner}
          </section>
        );
      })}
    </div>
  );
};
