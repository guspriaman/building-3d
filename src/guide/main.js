const visual = document.querySelector('[data-guide-model]')
const stage = visual.querySelector('.visual-stage')
const canvasHost = visual.querySelector('.visual-canvas')
const picture = visual.querySelector('.visual-image')
const help = visual.querySelector('[data-view-help]')
const reset = visual.querySelector('.reset-view')
const imageButton = visual.querySelector('[data-view=image]')
const modelButton = visual.querySelector('[data-view="3d"]')
const imageHelp = help.textContent
let viewer

function showView(interactive) {
  canvasHost.hidden = !interactive
  picture.toggleAttribute('hidden', interactive)
  reset.hidden = !interactive
  modelButton.setAttribute('aria-pressed', String(interactive))
  imageButton.setAttribute('aria-pressed', String(!interactive))
  help.textContent = interactive ? viewer.help : imageHelp
  if (interactive) viewer.render()
}

modelButton.disabled = false
modelButton.addEventListener('click', async () => {
  if (viewer) {
    showView(true)
    return
  }

  modelButton.disabled = true
  help.textContent = 'Memuat model 3D…'
  try {
    const { createViewer } = await import('./viewer.js')
    viewer = createViewer(stage, canvasHost, visual.dataset.guideModel)
    modelButton.disabled = false
    showView(true)
  } catch (error) {
    console.error('Pratinjau panduan:', error)
    help.textContent = 'Pratinjau 3D tidak dapat dimuat. Gambar tetap tersedia.'
  }
})
imageButton.addEventListener('click', () => {
  if (viewer) showView(false)
})
reset.addEventListener('click', () => viewer.reset())
