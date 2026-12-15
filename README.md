# Tree Hauler

[Open Tree Hauler](https://mccannt.github.io/tree-hauler/) or download docs/index.html and open it in a modern browser. It works offline. No account is required. The printable truck is an independent vector drawing modeled after the Farm Fresh truck preview. Its default size with James is 90.5 × 83.2 × 5 mm.

Choose Truck, School bus, Cable ferry or Reeds Point Pub under Ornament type.

Reeds Point Pub uses four slots for black, royal blue, red and white. The pub name stays on the blue banner. Names and monograms fit automatically on the red ribbon. Choose None to leave it blank. The default ornament with James and the ribbon loop measures 76.6 × 90.1 × 5.4 mm. The pub ornament keeps its own colours and size when switching designs.

The ferry is shown broadside with a wreath on the bridge and raised ramps at both ends. Names and monograms fit on the side of the burgundy hull. The two ramps share a filament assignment. The ferry defaults to 113.1 × 54.4 × 5 mm with James and the ribbon loop. Its body height is adjustable independently of the truck and bus.

The bus carries a decorated fir on the roof and uses black, green, yellow and white by default. Names and monograms fit between the wheels on the yellow side panel. Select None for the standard SCHOOL BUS lettering. Switching keeps the name, with separate slot 3 colours and body and lettering assignments for each vehicle.

Use Name, Monogram or None. Preview fonts shows your own text in the bundled fonts. The upload button accepts static TTF, OTF and WOFF files. An uploaded font stays in memory for this session. Adjust lettering changes size, position, weight and the backing around the text.

Tap a part to assign its filament slot. Change a swatch to recolor every part using that slot. Drag to rotate, pinch or scroll to zoom. The top toolbar flips the model, shows a cross-section and expands the preview. Tap the dimensions to switch units. Exports always include the entire model.

Red warnings indicate disconnected parts. Check the hanger, letter strokes and thin connections in your slicer before printing. A connected shape may still be too thin for a given nozzle. The hanger can detach if pulled too far out. A centered nameplate gets a short support under the chassis.

**To keep the design colors, open the downloaded 3MF as a project in Bambu Studio.** Choose the matching printer, nozzle and system process in the export window before downloading. The project uses the colors in the preview, including any swatch or slot changes. Geometry-only import discards the project palette. Check materials and AMS mapping before printing.

The project references Bambu system profiles and PLA Basic. It can switch the selected profiles in Studio. It does not contain custom preset files. Printer and process selections are remembered locally for each preview bed. If you want to keep the current slicer setup, choose a model-only option and either match colors manually or use the filament slot numbers on your existing plate.

For the ZIP, unzip and import all STLs together as one multipart object without individually centering or dropping them. One STL combines the design without color assignments. The optional settings checkbox saves preferences in browser storage when downloading. Names and initials are excluded.

## Build

Use Node 22 and npm. Run npm ci and npm run build. The generated standalone browser app is docs/index.html. The build writes fonts.js and WOFF files from Fontsource dependencies. Third-party license texts are included in the generated HTML. Run npm test to build sample files and exercise the geometry and all bundled fonts. Run python3 verify.py after npm test to check the sample triangle edges.

The app uses Manifold for solid geometry, OpenType.js for font outlines, fflate for packaging, and a canvas projection for the interactive layer preview. The slicer receives the full geometry independently of the preview camera.
