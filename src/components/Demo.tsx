'use client';

import React from 'react';
import { LayoutManager } from '../components/LayoutManager';

export default function LayoutManagerDemo() {
  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold mb-4">Layout Manager</h2>
        <p className="text-sm text-gray-600 mb-6">
          A drag-and-drop layout builder for creating responsive page layouts with sections, columns, and content elements.
        </p>
      </div>

      <div className="border rounded-lg p-4">
        <LayoutManager
          onSave={(layout) => console.log('Layout saved:', layout)}
          onChange={(layout) => console.log('Layout changed:', layout)}
        />
      </div>
    </div>
  );
}