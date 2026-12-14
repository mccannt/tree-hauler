# Tree Hauler

[Open Tree Hauler](https://mccannt.github.io/tree-hauler/) or download docs/index.html and open it in a modern browser. It works offline. No account is required. The printable truck is an independent vector drawing modeled after the Farm Fresh truck preview. Its default size with James is 90.5 × 83.2 × 5 mm.

Use Name, Monogram or None. Preview fonts shows your own text in the bundled fonts. The upload button accepts static TTF, OTF and WOFF files. An uploaded font stays in memory for this session. Adjust lettering changes size, position, weight and the backing around the text.

Tap a part to assign its filament slot. Change a swatch to recolor every part using that slot. Drag to rotate, pinch or scroll to zoom. The top toolbar flips the model, shows a cross-section and expands the preview. Tap the dimensions to switch units. Exports always include the entire model.

Red warnings indicate disconnected parts. Check the hanger, letter strokes and thin connections in your slicer before printing. A connected shape may still be too thin for a given nozzle. The hanger can detach if pulled too far out. A centered nameplate gets a short support under the chassis.

Import the 3MF into your current plate with your usual printer selected. The file carries an explicit color on every triangle and part-level slot hints without printer, filament or process presets. In Bambu Studio keep the full color count in Simplify Colors, choose Next, match each color to a filament and select Confirm. Skip imports a single color. Compare the result with the slot legend before slicing. For a plate with matching colors already set up, select **Use existing Bambu filament slots** in the export dialog. This adds native Bambu face paint indexed by slot number. The displayed colors then depend on your existing filament list.

For the ZIP, unzip and import all STLs together as one multipart object without individually centering or dropping them. One STL combines the design without color assignments. The optional settings checkbox saves preferences in browser storage when downloading. Names and initials are excluded.

## Build

Use Node 22 and npm. Run npm ci and npm run build. The generated standalone browser app is docs/index.html. The build writes fonts.js and WOFF files from Fontsource dependencies. Third-party license texts are included in the generated HTML. Run npm test to build sample files and exercise the geometry and all bundled fonts. Run python3 verify.py after npm test to check the sample triangle edges.

The app uses Manifold for solid geometry, OpenType.js for font outlines, fflate for packaging, and a canvas projection for the interactive layer preview. The slicer receives the full geometry independently of the preview camera.
