# Game and team fabric

Game and team details use the animated leather curtain. Refresh and section changes retain the canvas, wind phase, and palette. Player profiles use a plain background.

The renderer uses the shader and Rust texture generator from [Exact Lob at 67869d3](https://github.com/SchroederNathan/lob/tree/67869d37a65036138d6113791a790e034056bde7/lob/gpu). It uses 64-point leather tiles and a 0.25 cloth time multiplier. The generated TypeScript packages the shader and all nine RGBA8 texture mips without runtime file access or a Rust toolchain.

Run the checks from the repository root:

```sh
bun run check
bun run check:curtain
bun run check:curtain:gpu
```

`check:curtain` requires `rustc`. To regenerate the packaged assets, run `node scripts/curtain/generate.mjs`. The script verifies the recorded local shader checksum and the original Rust generator and texture checksums.

`check:curtain:gpu` requires Chromium. Install it with `bunx playwright-core install chromium`, or set `CURTAIN_CHROMIUM_PATH` to an existing Chromium executable. It runs the production renderer on browser WebGPU with SwiftShader, reads its pixels, and checks readiness, wind, palette updates, pause/resume, resizing, device loss, and cancellation. It also mounts the real React web surface without `navigator.gpu` to check fallback. This software GPU check does not establish native visual parity.

After `bun run export`, run `bun scripts/curtain/check-export.mjs dist` to verify the exact texture stream in the iOS, Android, and web bundles. The web check also rejects a native surface implementation in the bundle.

Wind counts rendered active time. Palette blending uses wall time and retains unchanged transitions when motion stops. The first completed GPU frame starts the 800 ms reveal. Reduced motion draws a static frame. Focus, app visibility, and the composited visible bottom govern scheduling. The 688-point canvas begins 128 points above the top of the detail screen. Negative pull offsets cancel the list's overscroll movement, matching the source contract. iOS scroll offsets include the automatic navigation inset once through the header height.

`react-native-webgpu` adds a native module and config plugin. App version 1.0.1 gives it a new `appVersion` runtime and requires a native rebuild. A 1.0.0 client cannot receive this change by OTA. Use the `simulator` EAS profile for an iOS release simulator build. The [verification record](verification/curtain.md) describes the native checks and remaining coverage limits.
