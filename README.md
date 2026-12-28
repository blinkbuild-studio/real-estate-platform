# Urban Heights by SS Construction: 3D website

## Put it online
Upload everything inside the `dist` folder to any web host (Netlify, Vercel, Hostinger, cPanel). There is no server code or database.
Opening `dist/index.html` by double-clicking will not work, because browsers block 3D files that way. Use a host, or run it locally as shown below.

## Update prices, availability, RERA and phone numbers
Edit `src/data.js`, then rebuild.
- `rera`: add the MP RERA number.
- `whatsapp`: the number that receives enquiries.
- `GRID`: one row per floor. a = available, b = booked, s = sold.
- `priceOf`: the price rule. Replace it with real prices.
- `SAMPLE`: set to `false` once the figures are real. This removes every "Sample" label.

## Run and build
    npm install
    npm run dev       # preview on your computer
    npm run build     # refreshes the dist folder

## Change the building
- `src/plan.js`: walls, doors, windows and room sizes, in feet, traced from the brochure's typical floor plan.
- `src/floor.js`: furniture. `src/site.js`: parking, compound and terrace. `src/mats.js`: colours and finishes.
- After changing any of these, the light must be baked again (needs gcc):

      mkdir -p ../work && gcc -O3 -march=native -ffast-math -o ../work/trace tools/trace.c -lm -lpthread
      npm run bake

## Credits
See `public/credits.txt`.
