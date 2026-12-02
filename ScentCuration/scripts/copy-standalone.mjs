import { copyFileSync } from 'node:fs'
copyFileSync(new URL('../dist/app.html', import.meta.url), new URL('../index.html', import.meta.url))
console.log('Standalone index.html created.')
