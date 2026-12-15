// The home concern: the Getting-started page, which is the homepage.
import type { Concern, BuiltFile } from '../types.js';
import { readTemplate } from '../../templates.js';

export const home: Concern = {
  name: 'home',
  detect(): boolean {
    return true;
  },
  async build(): Promise<BuiltFile[]> {
    return [
      {
        path: 'GettingStarted.tsx',
        content: readTemplate('pages/GettingStarted.tsx.tpl'),
        route: { urlPath: '', title: 'Getting started' },
      },
    ];
  },
};
