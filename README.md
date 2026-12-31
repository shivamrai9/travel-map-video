# Travel map video maker

Turns a location history export into an animated 3D map film and saves it as an MP4. Everything runs in the browser. There is no server, no build step and no API key.

## Run it on your computer

The page loads its map data from separate files, so it needs a small web server. Opening `index.html` by double-clicking will not work.

```bash
python3 -m http.server 8000
```

On Windows, use `py -m http.server 8000`. Then open http://localhost:8000.

## Publish it with GitHub Pages

1. Put these files in a repository, with `index.html` at the top level.
2. Open **Settings**, then **Pages**.
3. Under **Source**, choose **Deploy from a branch**.
4. Choose the **main** branch and the **/ (root)** folder, then **Save**.

The site appears at `https://YOUR-USERNAME.github.io/YOUR-REPOSITORY/`. Every later push to `main` updates it.

When you change a file in `js`, `css` or `vendor`, change the `?v=` number on every script and stylesheet in `index.html` (they all use the same one). Browsers keep old files for up to 10 minutes, and the new number makes them load the matching versions at once.

## Without a location file

**Don’t have a Timeline.json file?** opens a four-step trip builder: states, places, starting point, then main character moments. Places outside India can be added too. Each stop can have a month, or a month and day; the film shows only the dates that were entered. Each stop can also have up to two photos, shown as small round pins on the map that stay on the route. The choices and photos are kept in the browser's own storage on that device and are not uploaded.

## Files it reads

Google Timeline JSON (Android and iPhone), Google Takeout ZIP, Apple Health ZIP, GPX, KML, GeoJSON and CSV.

## Where to change things

| To change | Edit |
| --- | --- |
| Page text and controls | `index.html` |
| Page colours and layout | `css/style.css` |
| Supported file formats | `js/parse.js` |
| Which stops are shown, timing, camera moves | `js/story.js` |
| Globe, route, vehicles, text in the video | `js/render.js` |
| Car, train and plane models to choose from | `js/models3d.js` (files in `models/`) |
| States, places, spots inside cities and their icons | `js/places.js` |
| Trip builder steps | `js/builder.js` |
| Storing the photos added to stops | `js/photos.js` |
| Loading page shown after a file is chosen | `js/loader.js` |
| Full page shown while a video is made | `js/studio.js` |
| Street map colours and roads | `js/streets.js` |
| Street map service | `js/tiles.js` |
| Buttons, preview, video export, sample trip | `js/app.js` |

`js/streets-worker.js` runs `streets.js` in the background. `data`, `images` and `vendor` hold map data, Earth images and libraries.

## Places inside a city

A Timeline file shows the places where someone spent 25 minutes or more inside each city, from the middle setting of **Stops shown** upwards. Stops that Google marks as home or work are not featured as places inside a city. Google's phone export has no place names, so they come from `SPOTS` in `js/places.js` or, with street maps on, from the street map.

## Privacy

Location files are read on the visitor's device and are not uploaded. With street maps on, OpenFreeMap (street styles, area names and names of stops) and Esri (satellite photos) receive requests for the map areas shown. The page font comes from Google Fonts. Do not commit your own location export: `.gitignore` blocks the common file names.

## Credits

- Street maps: [OpenFreeMap](https://openfreemap.org) © [OpenMapTiles](https://www.openmaptiles.org/), data from [OpenStreetMap](https://www.openstreetmap.org/copyright). Keep this credit on the page and in videos.
- Satellite photos: Esri World Imagery (Esri, Maxar, Earthstar Geographics), credited in the corner of the video while shown.
- Borders and coastlines: Natural Earth. Cities: GeoNames, CC BY 4.0. Earth images: NASA, from the three-globe package.
- 3D models: from [Poly Pizza](https://poly.pizza) (CC BY 3.0 and CC0; each author is listed in `js/models3d.js` and on the page) and the concept car from the [Khronos glTF Sample Assets](https://github.com/KhronosGroup/glTF-Sample-Assets) by Eric Chadwick, Darmstadt Graphics Group (CC BY 4.0).
- Libraries: topojson-client, mp4-muxer, vector-tile, pbf, three.js. Licences are in `vendor/licenses`.

Borders show Natural Earth's view and may differ from a country's official map.
