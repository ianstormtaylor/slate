const fs = require('node:fs')
const path = require('node:path')

const packagesDirectory = path.resolve(__dirname, '../../packages')
const violations = []
let checked = 0

for (const pkg of fs.readdirSync(packagesDirectory)) {
  const distDirectory = path.join(packagesDirectory, pkg, 'dist')
  if (!fs.existsSync(distDirectory)) continue

  for (const file of fs.readdirSync(distDirectory)) {
    if (!file.endsWith('.map')) continue
    checked += 1
    const mapFile = path.join(distDirectory, file)
    const map = JSON.parse(fs.readFileSync(mapFile, 'utf8'))

    for (const source of map.sources || []) {
      const normalized = source.replace(/\\/g, '/')
      if (normalized.includes('.yarn/') || normalized.startsWith('/')) {
        violations.push(`${path.relative(process.cwd(), mapFile)}: ${source}`)
      }
    }
  }
}

if (violations.length) {
  console.error('Source maps contain Yarn cache or absolute source paths:')
  for (const violation of violations) console.error(`  ${violation}`)
  process.exitCode = 1
} else if (checked) {
  console.log(`${checked} source maps checked, no invalid source paths found`)
} else {
  console.log('No source maps found, skipping source map path check')
}
