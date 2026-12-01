import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { defineConfig } from 'vite'
import { guideSections } from './src/guide/catalog.js'
import { renderGuidePage } from './src/guide/render.js'
import { drawingPage } from './src/drawings/render.js'

const guideEntry = 'panduan/index.html'
const guidePath = resolve(import.meta.dirname, guideEntry)
const sectionsById = new Map(guideSections.map((section) => [section.id, section]))

export default defineConfig({
  plugins: [{
    name: 'building-guide-pages',
    configureServer(server) {
      server.middlewares.use(async (request, response, next) => {
        const url = new URL(request.url, 'http://localhost')
        const path = url.pathname.replace(/index\.html$/, '').replace(/\/$/, '')
        if (path === '/panduan/gambar-kerja') {
          if (!url.pathname.endsWith('/') && !url.pathname.endsWith('/index.html')) {
            response.writeHead(302, { Location: `${url.pathname}/${url.search}` }).end()
          } else {
            try {
              const page = drawingPage()
              response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(page)
            } catch (error) {
              next(error)
            }
          }
          return
        }
        const match = /^\/panduan(?:\/([a-z0-9-]+))?$/.exec(path)
        if (!match) return next()
        const section = sectionsById.get(match[1])
        if (match[1] && !section) return next()
        if (!url.pathname.endsWith('/') && !url.pathname.endsWith('/index.html')) {
          response.writeHead(302, { Location: `${url.pathname}/${url.search}` }).end()
          return
        }
        try {
          const template = await readFile(guidePath, 'utf8')
          const html = await server.transformIndexHtml(`/${guideEntry}`, renderGuidePage(template, section), url.pathname)
          response.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' }).end(html)
        } catch (error) {
          next(error)
        }
      })
    },
    generateBundle: {
      order: 'post',
      handler(_options, bundle) {
        const entry = bundle[guideEntry]
        if (entry?.type !== 'asset') throw new Error('Guide HTML entry was not generated.')
        const template = String(entry.source)
        entry.source = renderGuidePage(template)
        const nestedTemplate = template.replace(/\b(src|href)="\.\.\/assets\//g, '$1="../../assets/')
        this.emitFile({ type: 'asset', fileName: 'panduan/gambar-kerja/index.html', source: drawingPage() })
        for (const section of guideSections) {
          this.emitFile({
            type: 'asset',
            fileName: `panduan/${section.id}/index.html`,
            source: renderGuidePage(nestedTemplate, section),
          })
        }
      },
    },
  }],
  input: [resolve(import.meta.dirname, 'index.html'), guidePath],
})
