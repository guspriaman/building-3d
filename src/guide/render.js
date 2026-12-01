import { guideSections } from './catalog.js'

const escape = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])

export function renderGuidePage(template, section) {
  const guideHref = section ? '../' : './'
  const modelHref = section ? '../../' : '../'
  const modelId = section?.id ?? 'rumah'
  const heading = section?.title ?? 'Panduan komponen'
  const introducing = section?.intro ?? 'Jelajahi bagian Rumah Modular 9 × 11 m. Pilih komponen untuk melihat ukuran, bentuk, dan letaknya pada model.'
  const index = guideSections.indexOf(section)
  const groups = Map.groupBy(guideSections, ({ group }) => group)
  const text = section ? `
    <dl class="facts">${section.facts.map(([label, value]) => `
      <div><dt>${escape(label)}</dt><dd>${escape(value)}</dd></div>`).join('')}</dl>
    <section class="detail">
      <h2>Rincian model</h2>
      <ul>${section.details.map((detail) => `<li>${escape(detail)}</li>`).join('')}</ul>
    </section>
    ${section.note ? `<aside class="model-note"><h2>Catatan desain</h2><p>${escape(section.note)}</p></aside>` : ''}
    ${section.id === 'pondasi-sloof' ? `<p><a href="${modelHref}?tampilan=pondasi">Jelajahi jalur pondasi di model 3D ↗</a></p>` : ''}
    <nav class="page-links" aria-label="Halaman komponen">
      ${index > 0 ? detailLink(guideSections[index - 1], 'Sebelumnya') : ''}
      ${index < guideSections.length - 1 ? detailLink(guideSections[index + 1], 'Berikutnya') : ''}
    </nav>` : `
    <div class="catalog" id="daftar-komponen">
      ${[...groups].map(([group, items]) => `
        <section class="catalog-group">
          <h2>${escape(group)}</h2>
          <ul>${items.map((item) => `
            <li><a href="./${item.id}/">
              <span><strong>${escape(item.title)}</strong><small>${escape(item.subtitle)}</small></span>
              <span aria-hidden="true">↗</span>
            </a></li>`).join('')}</ul>
        </section>`).join('')}
    </div>`

  const content = `
    <a class="skip-link" href="#isi">Lewati ke isi</a>
    <header class="site-header">
      <div class="site-header__inner">
        <a class="brand" href="${guideHref}"><span class="brand-mark" aria-hidden="true"></span>Bangunan 3D</a>
        <nav aria-label="Navigasi utama">
          <a href="${guideHref}"${section ? '' : ' aria-current="page"'}>Panduan</a>
          <a href="${guideHref}gambar-kerja/">Denah dan potongan</a>
          <a class="model-link" href="${modelHref}">Model utuh <span aria-hidden="true">↗</span></a>
        </nav>
      </div>
    </header>
    <main class="guide" id="isi">
      <header class="guide-title">
        ${section ? `<a class="back-link" href="${guideHref}">← Daftar komponen</a>` : ''}
        <h1>${escape(heading)}</h1>
        <p class="intro">${escape(introducing)}</p>
      </header>
      <figure class="visual" data-guide-model="${modelId}">
        <figcaption class="visual-bar">
          <span class="visual-label">${section ? 'Pratinjau komponen' : 'Model rumah modular'}</span>
          <div class="view-switch" role="group" aria-label="Mode pratinjau">
            <button type="button" data-view="image" aria-pressed="true">Gambar</button>
            <button type="button" data-view="3d" aria-pressed="false" disabled>3D</button>
          </div>
        </figcaption>
        <div class="visual-stage">
          <img class="visual-image" src="${guideHref}media/${modelId}.webp" alt="Gambar model ${escape(heading)}">
          <div class="visual-canvas" aria-label="Pratinjau 3D ${escape(heading)}" hidden></div>
        </div>
        <div class="visual-footer">
          <span data-view-help role="status">Pilih 3D untuk memutar atau memperbesar model.</span>
          <button type="button" class="reset-view" hidden>Reset sudut</button>
        </div>
      </figure>
      <article class="guide-body">${text}</article>
    </main>
    <footer class="site-footer"><a href="${modelHref}">Buka model bangunan utuh ↗</a></footer>`

  return template
    .replace('<title>Panduan komponen · Bangunan 3D</title>', `<title>${escape(heading)} · Bangunan 3D</title>`)
    .replace('<meta name="description" content="Panduan komponen Rumah Modular 9 × 11 m.">', `<meta name="description" content="${escape(introducing)}">`)
    .replace('<!-- guide-page -->', content)
}

function detailLink(section, label) {
  return `<a href="../${section.id}/"><small>${label}</small><strong>${escape(section.title)}</strong></a>`
}
