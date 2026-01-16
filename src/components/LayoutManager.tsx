import React, { useRef, useState } from 'react';
import {
  Layout,
  LayoutSection,
  LayoutElement,
  LayoutElementType,
  type FormField,
  HeadingLevel,
  TextAlign,
  LAYOUT_SCHEMA_VERSION,
  COLUMN_PRESETS,
  ColumnPresetType
} from '../types';
import { migrateLayout } from '../lib/schema';

export interface LayoutManagerProps {
  initialLayout?: Layout;
  onSave?: (layout: Layout) => void;
  onChange?: (layout: Layout) => void;
}

export const LayoutManager: React.FC<LayoutManagerProps> = ({ initialLayout, onSave, onChange }) => {
  const initial = initialLayout
    ? migrateLayout(initialLayout)
    : {
        schemaVersion: LAYOUT_SCHEMA_VERSION,
        id: crypto.randomUUID(),
        name: 'New Layout',
        sections: [],
        created: new Date().toISOString(),
        lastModified: new Date().toISOString()
      };

  const [layout, setLayout] = useState<Layout>(initial);
  const [history, setHistory] = useState<Layout[]>([initial]);
  const [historyIndex, setHistoryIndex] = useState<number>(0);
  const historyIndexRef = useRef<number>(0);

  const [selectedSectionId, setSelectedSectionId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  const withStop = (handler: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation();
    handler();
  };

  const focusRing = 'focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2';

  const supportedPalette: LayoutElementType[] = ['heading', 'text', 'image', 'card', 'form'];

  const HISTORY_LIMIT = 50;

  const pushHistory = (next: Layout) => {
    setHistory((prev) => {
      const base = prev.slice(0, historyIndexRef.current + 1);
      const appended = [...base, next];

      if (appended.length > HISTORY_LIMIT) {
        const trimmed = appended.slice(appended.length - HISTORY_LIMIT);
        const nextIdx = trimmed.length - 1;
        historyIndexRef.current = nextIdx;
        setHistoryIndex(nextIdx);
        return trimmed;
      }

      const nextIdx = appended.length - 1;
      historyIndexRef.current = nextIdx;
      setHistoryIndex(nextIdx);
      return appended;
    });
  };

  const applyLayout = (newLayout: Layout, opts?: { push?: boolean }) => {
    const updated = { ...newLayout, lastModified: new Date().toISOString() };
    setLayout(updated);
    onChange?.(updated);
    if (opts?.push !== false) pushHistory(updated);
  };

  const canUndo = historyIndex > 0;
  const canRedo = historyIndex < history.length - 1;

  const undo = () => {
    if (!canUndo) return;
    const nextIndex = historyIndex - 1;
    const state = history[nextIndex];
    historyIndexRef.current = nextIndex;
    setHistoryIndex(nextIndex);
    applyLayout(state, { push: false });
  };

  const redo = () => {
    if (!canRedo) return;
    const nextIndex = historyIndex + 1;
    const state = history[nextIndex];
    historyIndexRef.current = nextIndex;
    setHistoryIndex(nextIndex);
    applyLayout(state, { push: false });
  };

  const createElement = (type: LayoutElementType): LayoutElement => {
    const id = crypto.randomUUID();

    switch (type) {
      case 'text':
        return { id, type: 'text', content: { text: '' } };
      case 'image':
        return { id, type: 'image', content: { src: '', alt: '' } };
      case 'heading':
        return { id, type: 'heading', content: { text: '', level: 'h2' } };
      case 'card':
        return { id, type: 'card', content: { title: 'Card Title' } };
      case 'form':
        return {
          id,
          type: 'form',
          content: {
            fields: [{ type: 'email', required: true, name: `field_${crypto.randomUUID()}` }],
            button: { text: 'Submit', variant: 'primary' }
          }
        };
      default:
        return { id, type, content: {} };
    }
  };

  const addSection = () => {
    const newSection: LayoutSection = {
      id: crypto.randomUUID(),
      name: `Section ${layout.sections.length + 1}`,
      type: 'container',
      columns: [{ id: crypto.randomUUID(), width: '100%', elements: [] }]
    };
    
    applyLayout({
      ...layout,
      sections: [...layout.sections, newSection]
    });
  };

  const duplicateSection = (sectionId: string) => {
    const idx = layout.sections.findIndex((s) => s.id === sectionId);
    if (idx === -1) return;
    const original = layout.sections[idx];
    const duplicated: LayoutSection = {
      ...original,
      id: crypto.randomUUID(),
      name: `${original.name} (Copy)`,
      columns: original.columns.map((col) => ({
        ...col,
        id: crypto.randomUUID(),
        elements: col.elements.map((el) => ({ ...el, id: crypto.randomUUID() }))
      }))
    };
    const updated = [...layout.sections];
    updated.splice(idx + 1, 0, duplicated);
    applyLayout({ ...layout, sections: updated });
  };

  const deleteSection = (sectionId: string) => {
    const updated = layout.sections.filter((s) => s.id !== sectionId);
    applyLayout({ ...layout, sections: updated });
    if (selectedSectionId === sectionId) {
      setSelectedSectionId(null);
      setSelectedElementId(null);
    }
  };

  const moveSection = (sectionId: string, direction: 'up' | 'down') => {
    const idx = layout.sections.findIndex((s) => s.id === sectionId);
    if (idx === -1) return;
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= layout.sections.length) return;
    const updated = [...layout.sections];
    const [item] = updated.splice(idx, 1);
    updated.splice(target, 0, item);
    applyLayout({ ...layout, sections: updated });
  };

  const updateSectionColumns = (sectionId: string, preset: ColumnPresetType) => {
    const sectionIndex = layout.sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) return;

    const existingColumns = layout.sections[sectionIndex].columns;
    const newColumns = COLUMN_PRESETS[preset].map((colConfig, idx) => {
      const existing = existingColumns[idx];
      return {
        id: existing?.id ?? crypto.randomUUID(),
        width: colConfig.width,
        elements: existing?.elements ?? []
      };
    });

    // If the new preset has fewer columns, merge remaining elements into the last column.
    if (existingColumns.length > newColumns.length) {
      const overflowElements = existingColumns.slice(newColumns.length).flatMap((c) => c.elements);
      if (overflowElements.length) {
        const lastIdx = newColumns.length - 1;
        newColumns[lastIdx] = {
          ...newColumns[lastIdx],
          elements: [...newColumns[lastIdx].elements, ...overflowElements]
        };
      }
    }

    const updatedSections = [...layout.sections];
    updatedSections[sectionIndex] = {
      ...updatedSections[sectionIndex],
      columns: newColumns
    };

    applyLayout({ ...layout, sections: updatedSections });
  };

  const addElementToColumn = (sectionId: string, columnId: string, type: LayoutElementType) => {
    const sectionIndex = layout.sections.findIndex(s => s.id === sectionId);
    if (sectionIndex === -1) return;

    const columnIndex = layout.sections[sectionIndex].columns.findIndex(c => c.id === columnId);
    if (columnIndex === -1) return;
    const newElement = createElement(type);

    const updatedSections = [...layout.sections];
    const section = updatedSections[sectionIndex];
    const updatedColumns = [...section.columns];
    const column = updatedColumns[columnIndex];
    const updatedColumn = { ...column, elements: [...column.elements, newElement] };
    updatedColumns[columnIndex] = updatedColumn;
    updatedSections[sectionIndex] = { ...section, columns: updatedColumns };

    applyLayout({ ...layout, sections: updatedSections });
    setSelectedSectionId(sectionId);
    setSelectedElementId(newElement.id);
  };

  const findSelectedElement = () => {
    if (!selectedSectionId || !selectedElementId) return null;
    const section = layout.sections.find((s) => s.id === selectedSectionId);
    if (!section) return null;
    for (const col of section.columns) {
      const el = col.elements.find((e) => e.id === selectedElementId);
      if (el) return { sectionId: section.id, columnId: col.id, element: el };
    }
    return null;
  };

  const updateElement = (sectionId: string, columnId: string, elementId: string, patch: Partial<LayoutElement>) => {
    const sectionIndex = layout.sections.findIndex((s) => s.id === sectionId);
    if (sectionIndex === -1) return;
    const columnIndex = layout.sections[sectionIndex].columns.findIndex((c) => c.id === columnId);
    if (columnIndex === -1) return;
    const elementIndex = layout.sections[sectionIndex].columns[columnIndex].elements.findIndex((e) => e.id === elementId);
    if (elementIndex === -1) return;

    const updatedSections = [...layout.sections];
    const section = updatedSections[sectionIndex];
    const updatedColumns = [...section.columns];
    const column = updatedColumns[columnIndex];

    const updatedElements = [...column.elements];
    updatedElements[elementIndex] = { ...updatedElements[elementIndex], ...patch } as LayoutElement;

    const updatedColumn = { ...column, elements: updatedElements };
    updatedColumns[columnIndex] = updatedColumn;
    updatedSections[sectionIndex] = { ...section, columns: updatedColumns };
    applyLayout({ ...layout, sections: updatedSections });
  };

  const deleteElement = (sectionId: string, columnId: string, elementId: string) => {
    const sectionIndex = layout.sections.findIndex((s) => s.id === sectionId);
    if (sectionIndex === -1) return;
    const columnIndex = layout.sections[sectionIndex].columns.findIndex((c) => c.id === columnId);
    if (columnIndex === -1) return;

    const updatedSections = [...layout.sections];
    const section = updatedSections[sectionIndex];
    const updatedColumns = [...section.columns];
    const column = updatedColumns[columnIndex];

    const updatedColumn = { ...column, elements: column.elements.filter((e) => e.id !== elementId) };
    updatedColumns[columnIndex] = updatedColumn;
    updatedSections[sectionIndex] = { ...section, columns: updatedColumns };
    applyLayout({ ...layout, sections: updatedSections });
    if (selectedElementId === elementId) setSelectedElementId(null);
  };

  const duplicateElement = (sectionId: string, columnId: string, elementId: string) => {
    const sectionIndex = layout.sections.findIndex((s) => s.id === sectionId);
    if (sectionIndex === -1) return;
    const columnIndex = layout.sections[sectionIndex].columns.findIndex((c) => c.id === columnId);
    if (columnIndex === -1) return;
    const elements = layout.sections[sectionIndex].columns[columnIndex].elements;
    const idx = elements.findIndex((e) => e.id === elementId);
    if (idx === -1) return;
    const original = elements[idx];
    const copy: LayoutElement = { ...original, id: crypto.randomUUID() } as LayoutElement;

    const updatedSections = [...layout.sections];
    const section = updatedSections[sectionIndex];
    const updatedColumns = [...section.columns];
    const column = updatedColumns[columnIndex];

    const updatedElements = [...column.elements];
    updatedElements.splice(idx + 1, 0, copy);

    const updatedColumn = { ...column, elements: updatedElements };
    updatedColumns[columnIndex] = updatedColumn;
    updatedSections[sectionIndex] = { ...section, columns: updatedColumns };
    applyLayout({ ...layout, sections: updatedSections });
    setSelectedElementId(copy.id);
  };

  const moveElement = (sectionId: string, columnId: string, elementId: string, direction: 'up' | 'down') => {
    const sectionIndex = layout.sections.findIndex((s) => s.id === sectionId);
    if (sectionIndex === -1) return;
    const columnIndex = layout.sections[sectionIndex].columns.findIndex((c) => c.id === columnId);
    if (columnIndex === -1) return;
    const elements = layout.sections[sectionIndex].columns[columnIndex].elements;
    const idx = elements.findIndex((e) => e.id === elementId);
    if (idx === -1) return;
    const target = direction === 'up' ? idx - 1 : idx + 1;
    if (target < 0 || target >= elements.length) return;

    const updatedSections = [...layout.sections];
    const section = updatedSections[sectionIndex];
    const updatedColumns = [...section.columns];
    const column = updatedColumns[columnIndex];

    const updatedElements = [...column.elements];
    const [item] = updatedElements.splice(idx, 1);
    updatedElements.splice(target, 0, item);

    const updatedColumn = { ...column, elements: updatedElements };
    updatedColumns[columnIndex] = updatedColumn;
    updatedSections[sectionIndex] = { ...section, columns: updatedColumns };
    applyLayout({ ...layout, sections: updatedSections });
  };

  const updateLayout = (newLayout: Layout) => applyLayout(newLayout);

  const validate = (l: Layout): string[] => {
    const warnings: string[] = [];
    for (const section of l.sections) {
      for (const column of section.columns) {
        for (const el of column.elements) {
          if (el.type === 'image') {
            if (!el.content.src?.trim()) warnings.push('Image is missing src');
            if (!el.content.alt?.trim()) warnings.push('Image is missing alt text');
          }
          if (el.type === 'heading' && !el.content.text?.trim()) warnings.push('Heading text is empty');
          if (el.type === 'text' && !el.content.text?.trim()) warnings.push('Text block is empty');
          if (el.type === 'card' && !el.content.title?.trim()) warnings.push('Card title is empty');
          if (el.type === 'form') {
            if (!el.content.fields?.length) warnings.push('Form has no fields');
            if (!el.content.button?.text?.trim()) warnings.push('Form button text is empty');
          }
        }
      }
    }
    return warnings;
  };

  const warnings = validate(layout);

  const selected = findSelectedElement();

  const renderInspectorFields = () => {
    if (!selected) return null;

    switch (selected.element.type) {
      case 'heading': {
        const content = selected.element.content;
        return (
          <div className="space-y-2">
            <input
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Heading text"
              value={content.text}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, text: e.target.value }
                })
              }
              placeholder="Heading text"
            />
            <select
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Heading level"
              value={content.level}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, level: e.target.value as HeadingLevel }
                })
              }
            >
              {(['h1', 'h2', 'h3', 'h4', 'h5', 'h6'] as HeadingLevel[]).map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
            <select
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Heading alignment"
              value={content.align ?? 'left'}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, align: e.target.value as TextAlign }
                })
              }
            >
              {(['left', 'center', 'right'] as TextAlign[]).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        );
      }
      case 'text': {
        const content = selected.element.content;
        return (
          <div className="space-y-2">
            <textarea
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Text"
              rows={4}
              value={content.text}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, text: e.target.value }
                })
              }
              placeholder="Text"
            />
            <select
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Text alignment"
              value={content.align ?? 'left'}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, align: e.target.value as TextAlign }
                })
              }
            >
              {(['left', 'center', 'right'] as TextAlign[]).map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>
        );
      }
      case 'image': {
        const content = selected.element.content;
        return (
          <div className="space-y-2">
            <input
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Image src"
              value={content.src}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, src: e.target.value }
                })
              }
              placeholder="src"
            />
            <input
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Image alt text"
              value={content.alt}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, alt: e.target.value }
                })
              }
              placeholder="alt"
            />
            <input
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Image link href"
              value={content.href ?? ''}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, href: e.target.value || undefined }
                })
              }
              placeholder="link href (optional)"
            />
          </div>
        );
      }
      case 'card': {
        const content = selected.element.content;
        return (
          <div className="space-y-2">
            <input
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Card title"
              value={content.title}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, title: e.target.value }
                })
              }
              placeholder="title"
            />
            <input
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Card description"
              value={content.description ?? ''}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, description: e.target.value || undefined }
                })
              }
              placeholder="description (optional)"
            />
            <textarea
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Card body"
              rows={3}
              value={content.body ?? ''}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, body: e.target.value || undefined }
                })
              }
              placeholder="body (optional)"
            />
            <input
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Card image"
              value={content.image ?? ''}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: { ...content, image: e.target.value || undefined }
                })
              }
              placeholder="image (optional)"
            />
            <input
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Card button text"
              value={content.button?.text ?? ''}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: {
                    ...content,
                    button: {
                      ...(content.button ?? { variant: 'primary' }),
                      text: e.target.value
                    }
                  }
                })
              }
              placeholder="button text (optional)"
            />
            <select
              className="w-full border rounded px-2 py-1 text-sm"
              aria-label="Card button variant"
              value={content.button?.variant ?? 'primary'}
              onChange={(e) =>
                updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                  content: {
                    ...content,
                    button: {
                      ...(content.button ?? { text: '' }),
                      variant: e.target.value as any
                    }
                  }
                })
              }
            >
              {['primary', 'secondary', 'ghost'].map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        );
      }
      case 'form': {
        const content = selected.element.content;
        const fields = content.fields ?? [];
        return (
          <div className="space-y-3">
            <div className="text-xs text-black/60">Fields</div>
            {fields.map((f, idx) => (
              <div key={idx} className="border rounded p-2 bg-white space-y-2">
                <select
                  className="w-full border rounded px-2 py-1 text-sm"
                  aria-label={`Form field ${idx + 1} type`}
                  value={f.type}
                  onChange={(e) => {
                    const nextFields = [...fields];
                    nextFields[idx] = { ...nextFields[idx], type: e.target.value as FormField['type'] };
                    updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                      content: { ...content, fields: nextFields }
                    });
                  }}
                >
                  {['email', 'text', 'tel', 'textarea', 'url'].map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
                <input
                  className="w-full border rounded px-2 py-1 text-sm"
                  aria-label={`Form field ${idx + 1} placeholder`}
                  value={f.placeholder ?? ''}
                  onChange={(e) => {
                    const nextFields = [...fields];
                    nextFields[idx] = { ...nextFields[idx], placeholder: e.target.value };
                    updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                      content: { ...content, fields: nextFields }
                    });
                  }}
                  placeholder="placeholder"
                />
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    aria-label={`Form field ${idx + 1} required`}
                    checked={!!f.required}
                    onChange={(e) => {
                      const nextFields = [...fields];
                      nextFields[idx] = { ...nextFields[idx], required: e.target.checked };
                      updateElement(selected.sectionId, selected.columnId, selected.element.id, {
                        content: { ...content, fields: nextFields }
                      });
                    }}
                  />
                  Required
                </label>
              </div>
            ))}
          </div>
        );
      }
      default:
        return <div className="text-xs text-black/50">No inspector for this element type yet.</div>;
    }
  };

  return (
    <div className="flex h-full bg-gray-100">
      {/* Sidebar Controls */}
      <div className="w-64 bg-white border-r p-4 flex flex-col gap-4 overflow-y-auto">
        <div>
          <h2 className="font-bold text-lg mb-2">Layout Structure</h2>
          <button 
            onClick={addSection}
            className={`w-full py-2 px-4 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors ${focusRing}`}
          >
            + Add Section
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={undo}
            disabled={!canUndo}
            className={`py-2 px-3 text-sm border rounded bg-white hover:bg-gray-50 disabled:opacity-50 ${focusRing}`}
          >
            Undo
          </button>
          <button
            type="button"
            onClick={redo}
            disabled={!canRedo}
            className={`py-2 px-3 text-sm border rounded bg-white hover:bg-gray-50 disabled:opacity-50 ${focusRing}`}
          >
            Redo
          </button>
        </div>

        <div className="border rounded p-3 bg-white">
          <div className="flex items-center justify-between">
            <div className="font-semibold text-sm">Validation</div>
            <div aria-live="polite" className={`text-xs ${warnings.length ? 'text-amber-700' : 'text-emerald-700'}`}>
              {warnings.length ? `${warnings.length} warning${warnings.length === 1 ? '' : 's'}` : 'OK'}
            </div>
          </div>
          {warnings.length ? (
            <ul className="mt-2 text-xs text-black/70 list-disc pl-4 space-y-1">
              {warnings.slice(0, 8).map((w, idx) => (
                <li key={`${w}-${idx}`}>{w}</li>
              ))}
              {warnings.length > 8 ? <li>…and {warnings.length - 8} more</li> : null}
            </ul>
          ) : (
            <div className="mt-2 text-xs text-black/60">No obvious issues found.</div>
          )}
        </div>

        {selectedSectionId && (
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-2">Column Layout</h3>
            <div className="grid grid-cols-2 gap-2">
              {Object.keys(COLUMN_PRESETS).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => updateSectionColumns(selectedSectionId, preset as ColumnPresetType)}
                  className={`p-2 text-xs border rounded hover:bg-gray-50 text-center ${focusRing}`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="mt-4">
              <h3 className="font-semibold mb-2">Add Element</h3>
              <div className="grid grid-cols-2 gap-2">
                {supportedPalette.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      const section = layout.sections.find((s) => s.id === selectedSectionId);
                      const firstColumnId = section?.columns?.[0]?.id;
                      if (!firstColumnId) return;
                      addElementToColumn(selectedSectionId, firstColumnId, t);
                    }}
                    className={`p-2 text-xs border rounded hover:bg-gray-50 text-center ${focusRing}`}
                  >
                    {t}
                  </button>
                ))}
              </div>
              <div className="text-[11px] text-black/50 mt-2">
                Adds to first column of selected section.
              </div>
            </div>
          </div>
        )}

        {selected && (
          <div className="border-t pt-4">
            <h3 className="font-semibold mb-2">Inspector</h3>
            <div className="text-xs text-black/60 mb-2">{selected.element.type}</div>

            {renderInspectorFields()}

            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className={`flex-1 text-xs border rounded px-2 py-2 hover:bg-gray-50 ${focusRing}`}
                onClick={() => duplicateElement(selected.sectionId, selected.columnId, selected.element.id)}
              >
                Duplicate
              </button>
              <button
                type="button"
                className={`flex-1 text-xs border rounded px-2 py-2 hover:bg-gray-50 ${focusRing}`}
                onClick={() => deleteElement(selected.sectionId, selected.columnId, selected.element.id)}
              >
                Delete
              </button>
            </div>
          </div>
        )}

        <div className="mt-auto pt-4 border-t">
          <button
            onClick={() => onSave?.(layout)}
            className={`w-full py-2 px-4 bg-green-700 text-white rounded hover:bg-green-800 ${focusRing}`}
          >
            Save Layout
          </button>
        </div>
      </div>

      {/* Main Canvas */}
      <div className="flex-1 p-8 overflow-y-auto">
        <div className="max-w-5xl mx-auto space-y-4">
          {layout.sections.length === 0 ? (
            <div className="text-center py-20 text-gray-400 border-2 border-dashed border-gray-300 rounded-lg">
              <p className="text-xl">Empty Layout</p>
              <p>Click "Add Section" to start building</p>
            </div>
          ) : (
            layout.sections.map((section) => (
              <div
                key={section.id}
                className={`bg-white rounded-lg shadow-sm border-2 transition-all ${
                  selectedSectionId === section.id ? 'border-blue-500 ring-2 ring-blue-100' : 'border-transparent hover:border-gray-300'
                }`}
              >
                {/* Section Header */}
                <div className="w-full px-4 py-2 border-b bg-gray-50 flex justify-between items-center rounded-t-lg">
                  <button
                    type="button"
                    aria-pressed={selectedSectionId === section.id}
                    onClick={() => {
                      setSelectedSectionId(section.id);
                      setSelectedElementId(null);
                    }}
                    className={`flex-1 text-left font-medium text-gray-700 ${focusRing}`}
                  >
                    {section.name}
                  </button>

                  <div className="text-xs text-gray-500 flex items-center gap-2">
                    <span aria-label="Column count">{section.columns.length} Columns</span>
                    <div className="inline-flex gap-1" aria-label="Section actions">
                      <button
                        type="button"
                        title="Move section up"
                        aria-label="Move section up"
                        className={`text-xs border rounded px-2 py-1 hover:bg-white ${focusRing}`}
                        onClick={withStop(() => moveSection(section.id, 'up'))}
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        title="Move section down"
                        aria-label="Move section down"
                        className={`text-xs border rounded px-2 py-1 hover:bg-white ${focusRing}`}
                        onClick={withStop(() => moveSection(section.id, 'down'))}
                      >
                        ↓
                      </button>
                      <button
                        type="button"
                        title="Duplicate section"
                        aria-label="Duplicate section"
                        className={`text-xs border rounded px-2 py-1 hover:bg-white ${focusRing}`}
                        onClick={withStop(() => duplicateSection(section.id))}
                      >
                        Copy
                      </button>
                      <button
                        type="button"
                        title="Delete section"
                        aria-label="Delete section"
                        className={`text-xs border rounded px-2 py-1 hover:bg-white ${focusRing}`}
                        onClick={withStop(() => deleteSection(section.id))}
                      >
                        Del
                      </button>
                    </div>
                  </div>
                </div>

                {/* Columns Container */}
                <div className="p-4 flex gap-4">
                  {section.columns.map((column) => (
                    <div 
                      key={column.id}
                      style={{ width: column.width }}
                      className="min-h-[100px] bg-gray-50 border border-dashed border-gray-300 rounded p-2 flex flex-col gap-2"
                    >
                      {/* Elements */}
                      {column.elements.map((element) => (
                        <div
                          key={element.id}
                          className={`bg-white p-3 border rounded shadow-sm text-sm ${selectedElementId === element.id ? 'border-blue-500' : ''}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <button
                              type="button"
                              className={`font-medium text-black/70 text-left hover:underline ${focusRing}`}
                                aria-pressed={selectedElementId === element.id}
                                aria-label={`Select element ${element.type}`}
                              onClick={withStop(() => {
                                setSelectedSectionId(section.id);
                                setSelectedElementId(element.id);
                              })}
                            >
                              {element.type}
                            </button>
                            <div className="flex gap-1">
                              <button type="button" title="Move element up" aria-label="Move element up" className={`text-xs border rounded px-2 py-1 hover:bg-gray-50 ${focusRing}`} onClick={withStop(() => moveElement(section.id, column.id, element.id, 'up'))}>
                                ↑
                              </button>
                              <button type="button" title="Move element down" aria-label="Move element down" className={`text-xs border rounded px-2 py-1 hover:bg-gray-50 ${focusRing}`} onClick={withStop(() => moveElement(section.id, column.id, element.id, 'down'))}>
                                ↓
                              </button>
                              <button type="button" title="Duplicate element" aria-label="Duplicate element" className={`text-xs border rounded px-2 py-1 hover:bg-gray-50 ${focusRing}`} onClick={withStop(() => duplicateElement(section.id, column.id, element.id))}>
                                Copy
                              </button>
                              <button type="button" title="Delete element" aria-label="Delete element" className={`text-xs border rounded px-2 py-1 hover:bg-gray-50 ${focusRing}`} onClick={withStop(() => deleteElement(section.id, column.id, element.id))}>
                                Del
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                      
                      {/* Add Element Button */}
                      <div className="mt-auto pt-2 flex justify-center gap-2">
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); addElementToColumn(section.id, column.id, 'text'); }}
                          className={`text-xs bg-white border px-2 py-1 rounded hover:bg-gray-50 ${focusRing}`}
                        >
                          + Text
                        </button>
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); addElementToColumn(section.id, column.id, 'image'); }}
                          className={`text-xs bg-white border px-2 py-1 rounded hover:bg-gray-50 ${focusRing}`}
                        >
                          + Img
                        </button>
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); addElementToColumn(section.id, column.id, 'heading'); }}
                          className={`text-xs bg-white border px-2 py-1 rounded hover:bg-gray-50 ${focusRing}`}
                        >
                          + H
                        </button>
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); addElementToColumn(section.id, column.id, 'card'); }}
                          className={`text-xs bg-white border px-2 py-1 rounded hover:bg-gray-50 ${focusRing}`}
                        >
                          + Card
                        </button>
                        <button 
                          type="button"
                          onClick={(e) => { e.stopPropagation(); addElementToColumn(section.id, column.id, 'form'); }}
                          className={`text-xs bg-white border px-2 py-1 rounded hover:bg-gray-50 ${focusRing}`}
                        >
                          + Form
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};

