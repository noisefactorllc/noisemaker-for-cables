# Installing Noisemaker for Cables

The source package is `@noisefactor/noisemaker-for-cables`. Its installed op
and bundle identifiers remain stable for compatibility with existing patches.

## Cables Standalone 0.11.0 / 0.11.3

Keep the package directory intact. In Cables Standalone, add
`Ops.Extension.Noisemaker` as a project op directory, or keep the shipped
example beside it and open `examples/noisemaker-program.cables`. The example
contains this portable relative setting:

```json
{
  "dirs": {
    "ops": ["../Ops.Extension.Noisemaker"]
  }
}
```

Cables loads `lib_noisemaker-cablesgl.js` as an op-local dependency. The bundle
is self-contained and does not fetch shader code at runtime.

From a source checkout, point `CABLES_APP` at the Standalone executable and run
`npm run test:standalone` for a local release check. The development harness is
not included in the 16-file package archive. It opens the committed patch in
the real Electron editor, attaches over CDP, exercises edits, media, resize,
reset, delete/recreate, saved-project reload and op removal, and a project
saved with deprecated parameter names, and writes its ignored output under
`test-report/`.

The supported platforms are Windows x64, Intel macOS, macOS arm64 (Apple
silicon), and Linux x64, each with Standalone 0.11.0 and 0.11.3. The
export-kit workflow's weekly and manual runs run the smoke on all four
platforms for both versions on GitHub-hosted runners. Windows x64, Intel
macOS, and Linux x64 render through software GL there. macOS arm64 renders on
the runner's virtual Apple GPU (Apple Paravirtual device) through ANGLE Metal,
the path Apple-silicon users run. CI has no physical Apple GPU, so a run on a
physical Apple-silicon GPU is a manual check outside CI, and a run outside CI
renders on the host GPU. The
[compatibility report](https://github.com/noisefactorllc/noisemaker-for-cables/issues/5)
records the result of each platform and version and the source each was
measured at.

## Inputs

- **Render** renders one frame. A Cables main-loop trigger is the normal source.
- **DSL** is a complete multiline Polymorphic program.
- **Input Texture** supplies the same optional CGL texture to every `media()`
  step without CPU transfer.
- **MIDI State** accepts an externally managed `NoisemakerCablesGL.MidiState`
  object for `midi()` automation and device selection.
- **Audio State** accepts an externally managed `NoisemakerCablesGL.AudioState`
  object for `audio()` automation, device/channel selection, and raw samples.
- **Size** chooses **Canvas** or **Manual** dimensions.
- **Width** and **Height** apply in Manual mode and are clamped to GPU limits.
- **Time** is the normalized `0..1` loop position passed to the Noisemaker
  pipeline. Divide a seconds timer by the desired loop duration and wrap modulo
  `1` (the shipped example patch divides `Ops.Anim.Timer_v2` by `10` and wraps
  modulo `1` for a 10-second loop).
- **Reset** rebuilds the current program and clears feedback or simulation
  state.

## Outputs

- **Texture** is a stable Cables-owned RGBA16F texture containing the last
  successful frame.
- **Next** fires after a successful asynchronous render and host-state restore.
- **Ready** is true while a usable compiled pipeline exists.
- **Error** is empty on success or contains the current capability, compile,
  allocation, render, context, or disposal error.

DSL compilation is transactional. A new valid graph replaces the active graph
only after initialization succeeds. An invalid edit updates **Error** but keeps
the last-good pipeline and pixels available. Reset and context restoration use
the same guarded lifecycle.

## Polymorphic DSL

The adapter runs the complete reference DSL rather than a reduced Cables
syntax. Named arguments, surface reads and writes, named subchains, feedback,
points and agents, simulations, volumes, cubemaps, remapping UBOs, meshes, and
all locked effect namespaces remain available.

```text
search synth, filter, mixer

noise(seed: 7, ridges: true)
  .subchain(name: "detail stack", id: "detail-v1") {
    .blur()
    .sharpen()
  }
  .write(o0)

gradient()
  .blendMode(tex: read(o0))
  .write(o1)

render(o1)
```

## Requirements and v1 boundaries

The op requires CGL with WebGL2, `EXT_color_buffer_float`, and the pinned CGL
program and mesh cache shape. It does not require `OES_texture_float_linear` or
`EXT_float_blend`: the engine samples its float textures with nearest filtering,
and the catalog blends only into 16-bit float targets. A program that blends
into a 32-bit float target needs `EXT_float_blend` and fails before **Ready**
without it. Minimum limits are 4096 for maximum
texture size, 4 draw buffers, 9 fragment texture units, a 16,384-byte uniform
block, and 8 uniform-buffer bindings. Unsupported capabilities fail before
**Ready**.

Version 1 targets Cables CGL/WebGL2 in Standalone 0.11.0 and 0.11.3. Cables
CGP/WebGPU, generated one-op-per-effect authoring nodes, multiple independent
media input ports, and a second offscreen rendering context are not included.

The Program op does not request browser MIDI or microphone permissions. A host
or companion Cables op owns capture, updates the linked state object, and may
replace or disconnect it at any time. Linked state survives program rebuilds,
reset, and WebGL context restoration.
