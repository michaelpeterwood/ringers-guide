/**
 * Builds the offline worker (F-05): emits src/offline/sw.ts as sw.js at the
 * site root and puts this build's file list and version in front of it.
 * Only runs for `vite build`. Adds no dependency.
 */

import type { Plugin } from 'vite';

/** Small stable hash (FNV-1a, 32 bit) for naming the cache of a build. */
export function hashText(text: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

export interface BuildInfo {
  version: string;
  base: string;
  files: string[];
}

/**
 * The files to store and the version. Hashed file names change with their
 * content; index.html keeps its name, so its text goes into the version too.
 */
export function buildInfo(fileNames: readonly string[], indexHtml: string, base: string): BuildInfo {
  const files = fileNames.filter((f) => f !== 'sw.js' && !f.endsWith('.map')).sort();
  return { version: hashText(files.join('\n') + '\n' + indexHtml), base, files };
}

export const BUILD_GLOBAL = 'self.__RG_BUILD__';

export function offlinePlugin(): Plugin {
  let root = '';
  let base = '/';
  return {
    name: 'ringers-guide-offline',
    apply: 'build',
    enforce: 'post',
    configResolved(config) {
      root = config.root;
      base = config.base;
    },
    buildStart() {
      this.emitFile({ type: 'chunk', id: `${root}/src/offline/sw.ts`, fileName: 'sw.js' });
    },
    generateBundle(_options, bundle) {
      const sw = bundle['sw.js'];
      if (!sw || sw.type !== 'chunk') return this.error('The offline worker was not built');
      if (sw.imports.length || sw.dynamicImports.length) {
        return this.error('The offline worker must not share code with the app; it is loaded on its own');
      }
      const index = bundle['index.html'];
      const html = index && index.type === 'asset' ? String(index.source) : '';
      if (!html) return this.error('index.html was not found when building the offline worker');
      const info = buildInfo(Object.keys(bundle), html, base);
      sw.code = `${BUILD_GLOBAL}=${JSON.stringify(info)};\n${sw.code}`;
      if (!bundle['sw.js'] || (bundle['sw.js'] as { code?: string }).code?.startsWith(BUILD_GLOBAL) !== true) {
        return this.error('Could not add the file list to the offline worker');
      }
    },
  };
}
