import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

const notices = ['three', '@dimforge/rapier3d-compat', '@fontsource/barlow', '@fontsource/barlow-condensed']
  .map(
    (pkg) =>
      pkg + '\n' + readFileSync(new URL('./node_modules/' + pkg + '/LICENSE', import.meta.url), 'utf8'),
  )
  .join('\n\n')

export default defineConfig({
  plugins: [
    {
      name: 'runtime-notices',
      transformIndexHtml() {
        return [
          {
            tag: 'template',
            attrs: { id: 'third-party-licenses' },
            children: notices.replaceAll('&', '&amp;').replaceAll('<', '&lt;'),
          },
        ]
      },
    },
    viteSingleFile(),
  ],
})
