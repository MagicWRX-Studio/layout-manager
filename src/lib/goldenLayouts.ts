import {
  LAYOUT_SCHEMA_VERSION,
  type Layout
} from '../types';

export const GOLDEN_LAYOUTS: Record<string, Layout> = {
  'base-template': {
    schemaVersion: LAYOUT_SCHEMA_VERSION,
    id: 'golden-base-template',
    name: 'Base Template (Golden)',
    description: 'Golden layout used for renderer/editor regression tests.',
    tags: ['golden', 'starter'],
    demoUrl: 'http://localhost:3004',
    created: '2025-01-15T10:00:00Z',
    lastModified: '2025-01-15T10:00:00Z',
    sections: [
      {
        id: 'hero-section',
        name: 'Hero Section',
        type: 'container',
        background: '#f9fafb',
        columns: [
          {
            id: 'hero-col',
            width: '100%',
            elements: [
              {
                id: 'hero-heading',
                type: 'heading',
                content: { text: 'Base Template', level: 'h1', align: 'center' }
              },
              {
                id: 'hero-text',
                type: 'text',
                content: {
                  text: 'Canonical starter layout used to validate renderer + editor round-trip.'
                }
              }
            ]
          }
        ]
      },
      {
        id: 'cards-section',
        name: 'Feature Cards',
        type: 'container',
        columns: [
          {
            id: 'card-col-1',
            width: '50%',
            elements: [
              {
                id: 'card-1',
                type: 'card',
                content: {
                  title: 'Quick Start',
                  description: 'Get running quickly.',
                  body: 'Use shared components and layouts to compose pages.',
                  button: { text: 'Get Started', variant: 'primary' }
                }
              }
            ]
          },
          {
            id: 'card-col-2',
            width: '50%',
            elements: [
              {
                id: 'card-2',
                type: 'card',
                content: {
                  title: 'Learn More',
                  description: 'Docs and examples.',
                  body: 'Explore configuration and deployment patterns.',
                  button: { text: 'Documentation', variant: 'ghost' }
                }
              }
            ]
          }
        ]
      }
    ]
  },

  newsletter: {
    schemaVersion: LAYOUT_SCHEMA_VERSION,
    id: 'golden-newsletter',
    name: 'Newsletter (Golden)',
    description: 'Golden layout to validate form rendering and section backgrounds.',
    tags: ['golden', 'form'],
    created: '2025-01-15T11:00:00Z',
    lastModified: '2025-01-15T11:00:00Z',
    sections: [
      {
        id: 'newsletter-section',
        name: 'Newsletter',
        type: 'container',
        background: '#f7ea48',
        columns: [
          {
            id: 'newsletter-col',
            width: '100%',
            elements: [
              {
                id: 'newsletter-heading',
                type: 'heading',
                content: { text: 'Stay Updated', level: 'h2', align: 'center' }
              },
              {
                id: 'newsletter-text',
                type: 'text',
                content: { text: 'This form is a golden fixture for preview + regression.', align: 'center' }
              },
              {
                id: 'newsletter-form',
                type: 'form',
                content: {
                  fields: [{ type: 'email', placeholder: 'Enter your email', required: true, name: 'email' }],
                  button: { text: 'Subscribe', variant: 'primary' }
                }
              }
            ]
          }
        ]
      }
    ]
  }
};
