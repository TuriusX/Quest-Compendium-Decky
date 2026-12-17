import deckyPlugin from "@decky/rollup";
import { readFileSync } from "node:fs";

export default deckyPlugin({
  // Keep the examples available offline via Decky Loader's local asset route.
  plugins: [{
    name: "quest-examples",
    buildStart() {
      for (const file of ["er.webp", "rosymorn-monastery.webp"]) {
        const path = "src/examples/" + file;
        this.addWatchFile(path);
        this.emitFile({ type: "asset", fileName: "assets/" + file, source: readFileSync(path) });
      }
    }
  }]
})
