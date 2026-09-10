const fs = require('fs');
const { ReferenceImageStore } = require('./reference-image-store');

const dir = './.tmp-test-ref-images';
if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true, force: true });
fs.mkdirSync(dir, { recursive: true });

const store = new ReferenceImageStore(dir);
store.add('router', { originalname: 'router.png', buffer: Buffer.from('x') }, 'wifi router');
store.add('fiber', { originalname: 'fiber.png', buffer: Buffer.from('x') }, 'fiber ont');

const bestRouter = store.pickBestMatch('internet down router modem not working');
const bestFiber = store.pickBestMatch('fiber line is slow');

console.log(JSON.stringify({
  routerMatch: bestRouter && bestRouter.trigger,
  fiberMatch: bestFiber && bestFiber.trigger,
  tagList: Object.keys(store.tagList)
}, null, 2));

fs.rmSync(dir, { recursive: true, force: true });
