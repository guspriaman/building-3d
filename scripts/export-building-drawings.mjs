import { writeFileSync } from 'node:fs'
import { createDrawingSheets } from '../src/drawings/building-sheets.js'

const output = process.argv[2]
if (!output) throw new Error('Usage: node scripts/export-building-drawings.mjs <output.json>')
writeFileSync(output, JSON.stringify(createDrawingSheets()), 'utf8')
