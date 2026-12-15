{
  "name": "{{WORKSPACE_NAME}}-site",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "engines": {
    "node": ">=20.19"
  },
  "scripts": {
    "dev": "astro dev",
    "build": "astro build",
    "preview": "astro preview"
  },
  "dependencies": {
    "@astrojs/react": "^{{ASTRO_REACT_VERSION}}",
    "astro": "^{{ASTRO_VERSION}}",
    "lit": "^3.3.3",
    "marked": "^14.0.0",
    "shiki": "^3.0.0",
    "react": "^18.3.1",
    "react-dom": "^18.3.1"
  },
  "devDependencies": {
    "@storybook/react": "^{{STORYBOOK_VERSION}}",
    "@types/react": "^18.3.12",
    "@types/react-dom": "^18.3.1",
    "typescript": "^5.6.3"
  }
}
