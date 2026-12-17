# Rahi — Design System v1.0

Extract the ZIP. In Figma Desktop, open your existing Rahi Design file and choose the target page. Use Plugins > Development > Import plugin from manifest and choose manifest.json. Run Rahi Design System v1.0 on that page. It does not run in FigJam. All images and icons are bundled in code.js. No network or build step is needed.

Install licensed General Sans, Manrope and Noto Sans Devanagari fonts before running for the closest match. If a weight is missing, the generator prefers an available weight or Inter. The typography chapter identifies the loaded font.

Read the three columns from top to bottom, left to right. Each chapter lives inside the single master. Use Assets to insert instances. Choose State for controls and Active for navigation. The variant gallery demonstrates states. It does not execute service calls or simulate a payment. Review type, text wrapping, focus, component resizing, Hindi shaping and asset crops in Figma before publishing.

The plugin checks for the master across pages and stops if it detects previously created Rahi styles or the Light collection. New artwork goes to the right of existing layers. Do not rename or delete the master and rerun in the same document. Local variables and styles belong to the whole file. Use a fresh Design file for a clean build.

The library uses the light token definitions, category themes, original PNG/JPG fills and editable Phosphor vectors. Source-style prices are examples except for the configured contact and publishing fees. The requested horizontal tagline is Helping Hand. Full logo artwork retains its original lettering. Image fills can be swapped but their pixels are not vector paths. State motifs, the suggested grid and some component combinations are design extensions.

Developer source files library.js and build.mjs are in the workspace folder. Run node rahi-design-system/build.mjs from the Rahi workspace to rebuild after editing library.js. The distributable ZIP needs only the generated plugin, manifest, instructions and icon licence.

