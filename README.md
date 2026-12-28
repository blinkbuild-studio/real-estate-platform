# 3D real estate website demo by blinkbuild.studio

## Put it online
Upload everything inside the `dist` folder to any web host (Netlify, Vercel, Hostinger, cPanel). There is no server code or database.
Opening `dist/index.html` by double-clicking will not work, because browsers block 3D files that way. Use a host, or run it locally as shown below.

## Edit the demo data
Edit `src/data.js` (email, links, sample prices and availability), then rebuild.

## Run and build
    npm install
    npm run dev       # preview on your computer
    npm run build     # refreshes the dist folder

## Change the building
- `src/plan.js`: walls, doors, windows and room sizes, in feet.
- `src/floor.js`: furniture. `src/site.js`: parking, compound and terrace. `src/mats.js`: colours and finishes.
- After changing any of these, the light must be baked again (needs gcc):

      mkdir -p ../work && gcc -O3 -march=native -ffast-math -o ../work/trace tools/trace.c -lm -lpthread
      npm run bake

## Credits
See `public/credits.txt`.
