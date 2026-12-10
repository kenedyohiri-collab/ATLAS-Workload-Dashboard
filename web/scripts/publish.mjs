// Copy the single-file build to the repo root so GitHub Pages serves it.
import { copyFileSync, statSync } from 'node:fs'
copyFileSync('dist/index.html', '../index.html')
console.log(`Published dist/index.html -> ../index.html (${(statSync('../index.html').size / 1024).toFixed(0)} KB)`)
