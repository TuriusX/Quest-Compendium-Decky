import deckyPlugin from "@decky/rollup";
import { readFileSync, readdirSync } from "node:fs";

export default deckyPlugin({
  // Keep the examples available offline via Decky Loader's local asset route.
  plugins: [{
    name: "quest-examples",
    buildStart() {
      for (const dir of ["src/examples","src/playing"]) {
        for (const file of readdirSync(dir).filter(name=>/\.(webp|woff2)$|-license\.txt$/.test(name))) {
          const path = dir + "/" + file;
          this.addWatchFile(path);
          this.emitFile({ type: "asset", fileName: "assets/" + file, source: readFileSync(path) });
        }
      }
    }
  }]
})
