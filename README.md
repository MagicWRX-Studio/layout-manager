# @magicwrx/layout-manager

A visual page builder and layout management library for the Amazing Business Platform.

## Installation

```bash
npm install @magicwrx/layout-manager
```

## Usage

```tsx
import { LayoutManager } from '@magicwrx/layout-manager';

function AdminPage() {
  const handleSave = (layout) => {
    console.log('Saving layout:', layout);
  };

  return (
    <LayoutManager onSave={handleSave} />
  );
}
```

## Features

- Drag and drop interface (planned)
- Component library (Hero, Text, Image, Columns)
- JSON serialization of layouts
- React 19 compatible
