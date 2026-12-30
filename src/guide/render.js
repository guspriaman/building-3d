import { BUILDING, MODULES, ENSUITE, TERRACE, COLUMN_GRID_Z, gridAtRow, gridCode } from '../building/layout.js'
import { getDrawingData } from '../drawings/model-data.js'
import { guideSections } from './catalog.js'

const escape = (value) => String(value).replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char])

export function renderGuidePage(template, section) {
  const guideHref = section ? '../' : './'
  const modelHref = section ? '../../' : '../'
  const modelId = section?.id ?? 'rumah'
  const editorRoom = { 'ruang-tamu': 'ruang-tamu', 'ruang-makan': 'ruang-makan', 'ruang-kerja': 'kamar-2' }[modelId]
  const showPlan = modelId !== 'atap-limasan'
  const heading = section?.title ?? 'Panduan komponen'
  const introducing = section?.intro ?? 'Jelajahi bagian Rumah Modular 9 × 14 m. Pilih komponen untuk melihat ukuran, bentuk, dan letaknya pada model.'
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
    ${['kamar-mandi', 'pondasi-sloof', 'kolom-ring-balok'].includes(section.id) ? `<p><a href="${modelHref}?tampilan=rangka-km">Pisah dan susun rangka kamar mandi ↗</a></p>` : ''}
    ${['kamar-mandi', 'pondasi-sloof'].includes(section.id) ? `<p><a href="${modelHref}?tampilan=air">Periksa jalur air dan pembuangan di dekat poer K2 dan A3 ↗</a></p>` : ''}
    ${showPlan ? `<p><a href="${modelHref}?tampilan=denah">Buka denah utama 3D ↗</a></p>` : ''}
    ${section.id === 'jendela-ventilasi' ? `<p><a href="${modelHref}?tampilan=angin-angin">Lihat roster dan kanopi cor dari depan ↗</a></p><p><a href="${modelHref}?tampilan=jendela-depan">Lihat kedua daun tengah terbuka ↗</a></p><p>Roster ruang tamu · <a href="${modelHref}?tampilan=roster-kiri">Sisi kiri ↗</a> · <a href="${modelHref}?tampilan=roster-kanan">Sisi kanan ↗</a></p>` : ''}
    ${section.id === 'kanopi' ? `<p><a href="${modelHref}?tampilan=kanopi">Pisah dan susun komponen kanopi ↗</a></p>` : ''}
    ${section.id === 'pintu' ? `<p><a href="${modelHref}?tampilan=pintu-utama">Lihat pintu utama dari teras ↗</a></p>` : ''}
    ${['ruang-makan', 'pintu'].includes(section.id) ? `<p><a href="${modelHref}?tampilan=pintu-samping">Lihat pintu samping dari ruang makan ↗</a></p>` : ''}
    ${['denah-lantai', 'kolom-ring-balok'].includes(section.id) ? `<p><a href="${modelHref}?tampilan=tiang">Atur 16 tiang A1–D4 ↗</a></p>` : ''}
    ${section.id === 'pondasi-sloof' ? `<p><a href="${modelHref}?tampilan=pondasi">Jelajahi jalur pondasi di model 3D ↗</a></p>` : ''}
    ${editorRoom || ['kamar-tidur', 'denah-lantai'].includes(section.id) ? `<p><a href="${modelHref}?tampilan=perabot${editorRoom ? '&amp;ruang=' + editorRoom : ''}">Atur perabot ↗</a></p>` : ''}
    ${section.id === 'kamar-tidur' ? `<p>Denah kamar kanan · <a href="${modelHref}?tampilan=kamar-2">Kamar 2 ↗</a> · <a href="${modelHref}?tampilan=kamar-3">Kamar 3 ↗</a></p>` : ''}
    ${editorRoom ? `<p><a href="${modelHref}?tampilan=${editorRoom}">Lihat posisi ruang di model utuh ↗</a></p>` : ''}
    ${['kamar-mandi', 'kamar-tidur'].includes(section.id) ? `<p><a href="${modelHref}?tampilan=kamar-mandi">Lihat Kamar 1 di model utuh ↗</a> · <a href="../gambar-kerja/#A-04">Detail A-04 ↗</a></p>` : ''}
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
            <button type="button" data-view="image" aria-pressed="true">${showPlan ? 'Denah' : 'Gambar'}</button>
            <button type="button" data-view="3d" aria-pressed="false" disabled>3D</button>
          </div>
        </figcaption>
        <div class="visual-stage">
          ${showPlan ? roomPlan(modelId) : `<img class="visual-image" src="${guideHref}media/${modelId}.webp" alt="Gambar model ${escape(heading)}">`}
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
    .replace('<meta name="description" content="Panduan komponen Rumah Modular 9 × 14 m.">', `<meta name="description" content="${escape(introducing)}">`)
    .replace('<!-- guide-page -->', content)
}

let planData
function roomPlan(modelId) {
  planData ??= getDrawingData()
  const lighting = ['plafon', 'instalasi-listrik'].includes(modelId)
  const openings = ['pintu', 'jendela-ventilasi', 'pengaku-bukaan'].includes(modelId)
  const structure = ['pondasi-sloof', 'kolom-ring-balok', 'rangka-atap'].includes(modelId)
  const terrace = ['kanopi', 'halaman-jalan'].includes(modelId)
  const symbols = []
  const point = (x, z) => [x * 40, (z - BUILDING.backZ) * 40]
  if (structure) {
    const foundation = modelId === 'pondasi-sloof'
    const grid = COLUMN_GRID_Z.map((z, row) => gridAtRow(row).map(x => point(x, z)))
    const line = (a, b) => symbols.push(`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="#46857c" stroke-width="5"/>`)
    for (const [row, points] of grid.entries()) {
      for (const [col, xy] of points.entries()) {
        if (col) line(points[col - 1], xy)
        if (row && (foundation || row > 1 || !col || col === points.length - 1)) line(grid[row - 1][col], xy)
      }
    }
    const posts = [-TERRACE.postX, TERRACE.postX].map(x => point(x, TERRACE.postZ))
    line(...posts)
    for (const [i, xy] of posts.entries()) {
      line(grid[0][i + 1], xy)
      symbols.push(`<g transform="translate(${xy.join(' ')})"><circle r="13" fill="#16584e"/><text y="4" font-size="12" fill="white">T${i + 1}</text></g>`)
    }
    if (modelId !== 'rangka-atap') {
      const k1 = point(ENSUITE.right, ENSUITE.back)
      const k2 = point(ENSUITE.right, ENSUITE.front)
      const k3 = point(ENSUITE.left, ENSUITE.front)
      line(k2, k1)
      line(k2, k3)
      for (const [code, xy] of [['K1', k1], ['K2', k2], ['K3', k3]]) {
        if (foundation && code !== 'K2') continue
        symbols.push(`<g transform="translate(${xy.join(' ')})"><circle r="12" fill="#95512b"/><text y="4" font-size="12" fill="white">${code}</text></g>`)
      }
    }
    for (const [row, points] of grid.entries()) {
      for (const [col, [x, y]] of points.entries()) {
        const code = gridCode(col, row)
        symbols.push(`<g data-grid="${code}" transform="translate(${x} ${y})">
          <rect x="-15" y="-13" width="30" height="26" rx="${foundation ? 3 : 12}" fill="#16584e" stroke="white"/>
          <text y="5" font-size="14" font-weight="700" fill="white">${code}</text></g>`)
      }
    }
  }
  const facadeY = point(0, BUILDING.frontZ)[1]
  let endY = structure ? point(0, TERRACE.postZ)[1] : facadeY
  if (terrace) {
    const { apron, stonePaving, canopyBounds, canopyPosts, road } = planData
    const rect = ({ min, max }, fill) => {
      const [x, y] = point(min[0], min[2])
      return `<rect x="${x}" y="${y}" width="${(max[0] - min[0]) * 40}" height="${(max[2] - min[2]) * 40}" fill="${fill}"/>`
    }
    endY = point(0, canopyBounds.max[2])[1]
    for (const paving of stonePaving) {
      const [x, y] = point((paving.min[0] + paving.max[0]) / 2, (paving.min[2] + paving.max[2]) / 2)
      symbols.push(rect(paving, '#dbe1e3'), `<text x="${x}" y="${y}" font-size="13">Andesit</text>`)
    }
    symbols.push(rect(apron, '#9dc6bb'), `<g stroke="#476961" stroke-dasharray="5 4">${rect(canopyBounds, 'none')}</g>`,
      ...canopyPosts.map(post => rect(post, '#203e39')),
      `<text y="${(facadeY + endY) / 2}" font-weight="700">Teras<tspan x="0" dy="19">4,30 × 3,35 m</tspan></text>`)
    endY = point(0, road.min[2])[1]
  }
  if (lighting) {
    for (const { label, b } of planData.circuits.find(circuit => circuit.id === 'L1').segments) {
      if (!label.startsWith('Lampu ')) continue
      const [x, y] = point(b[0], b[2])
      symbols.push(`<g transform="translate(${x} ${y})" stroke="#88551a" stroke-width="2">
        <circle r="9" fill="#ffdc7b"/><path d="M-6 -6L6 6M-6 6L6 -6"/></g>`)
    }
  }
  if (openings) {
    for (const opening of planData.openings) {
      const door = opening.kind === 'door'
      if ((opening.kind === 'vent' && !opening.alongZ) || (modelId === 'pintu' && !door) || (modelId === 'jendela-ventilasi' && door)) continue
      const [x, y] = point(opening.x, opening.z)
      const half = opening.width * 20
      symbols.push(`<g transform="translate(${x} ${y})">
        <path transform="rotate(${opening.alongZ ? 90 : 0})" d="M${-half} 0H${half}" stroke="${door ? '#a05a32' : '#247d91'}" stroke-width="6"/>
        <rect x="-15" y="-10" width="30" height="20" rx="4" fill="#203e39"/>
        <text font-size="12" fill="white" y="4">${opening.code}</text></g>`)
    }
  }
  const focus = {
    'ruang-tamu': ['front-open'],
    'kamar-tidur': MODULES.filter(room => room.type.startsWith('bedroom')).map(room => room.id),
    'kamar-mandi': ['middle-left-bedroom'],
    'ruang-makan': ['rear-dining', 'rear-center'],
    'ruang-kerja': ['middle-right-bedroom'],
  }[modelId]
  const rooms = MODULES.map(({ id, planName, width, depth, position: [x, , z] }) => {
    const fill = !focus || focus.includes(id) ? '#fff6e5' : '#eff5f1'
    return `<g data-room="${id}" transform="translate(${point(x, z).join(' ')})">
      <rect x="${-width * 20}" y="${-depth * 20}" width="${width * 40}" height="${depth * 40}" fill="${fill}"/>
      <g transform="translate(0 ${id === 'middle-left-bedroom' ? 42 : lighting ? -32 : 0})">
        <text y="-4" font-weight="700">${escape(planName)}</text><text y="17" font-size="14">${width} × ${depth} m</text>
      </g>
    </g>`
  }).join('')
  const planWalls = [...planData.wallCores, ...planData.columns].filter(({ min, max }) => min[1] < 1.2 && max[1] > 1.2)
      .map(({ min, max }) => `<rect x="${min[0] * 40}" y="${(min[2] - BUILDING.backZ) * 40}" width="${(max[0] - min[0]) * 40}" height="${(max[2] - min[2]) * 40}"/>`).join('')
  return `<svg class="visual-image" xmlns="http://www.w3.org/2000/svg" viewBox="-204 -49 408 ${endY + 98}" role="img"
    aria-label="Jalan di bawah. Kamar 1 dan ruang makan di kiri, Kamar 2 dan Kamar 3 di kanan." text-anchor="middle" font-size="16" fill="#203e39">
    <text y="-24" font-size="14" letter-spacing="2" font-weight="700">BELAKANG</text>
    ${rooms}
    <g transform="translate(${ENSUITE.centerX * 40} ${(ENSUITE.centerZ - BUILDING.backZ) * 40})">
      <rect x="${-ENSUITE.width * 20}" y="${-ENSUITE.depth * 20}" width="${ENSUITE.width * 40}" height="${ENSUITE.depth * 40}" fill="#c6e6e3"/>
      ${lighting || openings || structure ? '<text y="-17" font-size="13" font-weight="700">KM</text>' : `
        <text y="-8" font-size="13" font-weight="700">Kamar</text>
        <text y="8" font-size="13" font-weight="700">mandi</text>
        <text y="24" font-size="11">${ENSUITE.width} × ${ENSUITE.depth.toLocaleString('id-ID', {maximumFractionDigits: 2})} m</text>`}
    </g>
    <g fill="#34594e">${planWalls}</g>
    ${symbols.join('')}
    <text y="${endY + 34}" font-size="14" font-weight="700" letter-spacing="2">DEPAN · JALAN</text>
  </svg>`
}

function detailLink(section, label) {
  return `<a href="../${section.id}/"><small>${label}</small><strong>${escape(section.title)}</strong></a>`
}
