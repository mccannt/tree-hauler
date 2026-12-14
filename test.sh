set -e
node build.cjs
node_modules/.bin/esbuild check.js --platform=node --target=node20 --bundle --loader:.woff=binary --loader:.wasm=binary --format=esm --outfile=test.mjs
node test.mjs
