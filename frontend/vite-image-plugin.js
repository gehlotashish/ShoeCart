import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const imagesRoot = path.resolve(__dirname, 'images');

/**
 * Expose /images/* in dev middleware and copy images/ into dist/images on production build.
 */
export function serveLegacyImages() {
  let outDir = path.resolve(__dirname, 'dist');

  return {
    name: 'serve-legacy-images',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use('/images', (req, res, next) => {
        const raw = (req.url || '').split('?')[0];
        const safeName = path.basename(decodeURIComponent(raw));
        const filePath = path.join(imagesRoot, safeName);
        if (!filePath.startsWith(imagesRoot)) {
          res.statusCode = 403;
          res.end();
          return;
        }
        fs.stat(filePath, (err, stat) => {
          if (err || !stat.isFile()) {
            next();
            return;
          }
          if (filePath.endsWith('.png')) {
            res.setHeader('Content-Type', 'image/png');
          } else if (filePath.endsWith('.jpg') || filePath.endsWith('.jpeg')) {
            res.setHeader('Content-Type', 'image/jpeg');
          }
          fs.createReadStream(filePath).pipe(res);
        });
      });
    },
    writeBundle() {
      const targetDir = path.join(outDir, 'images');
      if (fs.existsSync(imagesRoot)) {
        fs.cpSync(imagesRoot, targetDir, { recursive: true });
      }
    },
  };
}
