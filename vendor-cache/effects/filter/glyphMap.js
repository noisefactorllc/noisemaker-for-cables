/* filter/glyphMap */
var i=class{constructor(e={}){this.state={},this.uniforms={};let n=e&&typeof e=="object"?e:{};n.name&&(this.name=n.name),n.namespace&&(this.namespace=n.namespace),n.func&&(this.func=n.func),n.description&&(this.description=n.description),n.tags&&(this.tags=n.tags),n.globals&&(this.globals=n.globals),n.passes&&(this.passes=n.passes),n.textures&&(this.textures=n.textures),n.textures3d&&(this.textures3d=n.textures3d),n.shaders&&(this.shaders=n.shaders),n.externalTexture&&(this.externalTexture=n.externalTexture),n.externalMesh&&(this.externalMesh=n.externalMesh),n.builtinMeshes&&(this.builtinMeshes=n.builtinMeshes),n.outputTex&&(this.outputTex=n.outputTex),n.outputTex3d&&(this.outputTex3d=n.outputTex3d),n.outputGeo&&(this.outputGeo=n.outputGeo),n.outputXyz&&(this.outputXyz=n.outputXyz),n.outputVel&&(this.outputVel=n.outputVel),n.outputRgba&&(this.outputRgba=n.outputRgba),n.cooperatingGroups&&(this.cooperatingGroups=n.cooperatingGroups),n.uniformLayout&&(this.uniformLayout=n.uniformLayout),n.uniformLayouts&&(this.uniformLayouts=n.uniformLayouts),n.paramAliases&&(this.paramAliases=n.paramAliases),n.openCategories&&(this.openCategories=n.openCategories),n.defaultProgram&&(this.defaultProgram=n.defaultProgram),n.hidden&&(this.hidden=!0),n.deprecatedBy&&(this.deprecatedBy=n.deprecatedBy),n.tiling!==void 0&&(this.tiling=n.tiling),n.tilingReason!==void 0&&(this.tilingReason=n.tilingReason),n.samplingRadius!==void 0&&(this.samplingRadius=n.samplingRadius),n.loopLevel!==void 0&&(this.loopLevel=n.loopLevel),typeof n.starter=="boolean"&&Object.defineProperty(this,"starter",{value:n.starter,writable:!0,configurable:!0,enumerable:!1}),n.onInit&&(this._configOnInit=n.onInit),n.onUpdate&&(this._configOnUpdate=n.onUpdate),n.onDestroy&&(this._configOnDestroy=n.onDestroy),n.asyncInit&&(this._configAsyncInit=n.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(e){return this._configOnUpdate?this._configOnUpdate.call(this,e):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(e){return this._configAsyncInit?this._configAsyncInit.call(this,e):Promise.resolve()}};var t=new i({name:"Glyph Map",namespace:"filter",func:"glyphMap",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"ASCII/glyph art conversion using procedural glyphs",tags:["color","pixel"],globals:{cellSize:{type:"int",default:16,uniform:"cellSize",min:4,max:32,ui:{label:"cell size",control:"slider"}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,ui:{label:"seed",control:"slider"}},colorMode:{type:"int",default:1,uniform:"colorMode",choices:{mono:0,rgb:1},ui:{label:"color mode",control:"dropdown"}}},passes:[{name:"render",program:"glyphMap",inputs:{inputTex:"inputTex"},outputs:{fragColor:"outputTex"}}],tiling:"overlap",samplingRadius:{param:"cellSize",renderScale:!0},loopLevel:"exact"});var l={glyphMap:{glsl:`/*
 * Glyph Map effect
 * Converts image to ASCII/glyph art using hardcoded 5x7 glyph bitmaps
 * ordered by density. Each cell maps input brightness to a glyph.
 */

#ifdef GL_ES
precision highp float;
#endif

uniform sampler2D inputTex;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float renderScale;
uniform int cellSize;
uniform int seed;
uniform int colorMode;

out vec4 fragColor;

// Bit-exact 32-bit unsigned integer hash, random, and lattice helpers (GLSL ES 3.00).
// Shared module shared/hash.glsl. Contains no version directive.

uint nm_hash_u32(uint u) {
    uint state = u * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

uint nm_hash_uvec2(uvec2 v) {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y));
}

uint nm_hash_uvec3(uvec3 v) {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y ^ nm_hash_u32(v.z)));
}

uint nm_hash_uvec4(uvec4 v) {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y ^ nm_hash_u32(v.z ^ nm_hash_u32(v.w))));
}

uvec3 nm_pcg3d(uvec3 v) {
    v = v * 1664525u + 1013904223u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    v ^= v >> 16u;
    v.x += v.y * v.z;
    v.y += v.z * v.x;
    v.z += v.x * v.y;
    return v;
}

float nm_hash_to_unorm(uint h) {
    return float(h >> 8u) * (1.0 / 16777216.0);
}

uint nm_seed_u32(int seed) {
    return uint(seed);
}

uint nm_rand_u32(uint seed, uint index) {
    return nm_hash_uvec2(uvec2(seed, index));
}

float nm_rand_f32(uint seed, uint index) {
    return nm_hash_to_unorm(nm_rand_u32(seed, index));
}

int nm_lattice_i32(float x) {
    return int(floor(x));
}

ivec2 nm_lattice_ivec2(vec2 p) {
    return ivec2(floor(p));
}

ivec3 nm_lattice_ivec3(vec3 p) {
    return ivec3(floor(p));
}

uint nm_cell_hash2(ivec2 cell, uint seed) {
    return nm_hash_uvec3(uvec3(uint(cell.x), uint(cell.y), seed));
}

uint nm_cell_hash3(ivec3 cell, uint seed) {
    return nm_hash_uvec4(uvec4(uint(cell.x), uint(cell.y), uint(cell.z), seed));
}

// Glyph variant hash per cell: PCG3D over the integer cell index and
// seed, so WebGL2 and WebGPU agree bit-for-bit; the fold keeps negative
// cells unique.
float hash(ivec2 cell, int seedValue) {
    uvec3 folded = uvec3(
        uint(cell.x >= 0 ? cell.x * 2 : -cell.x * 2 + 1),
        uint(cell.y >= 0 ? cell.y * 2 : -cell.y * 2 + 1),
        uint(seedValue >= 0 ? seedValue * 2 : -seedValue * 2 + 1)
    );
    return float(nm_pcg3d(folded).x) / float(0xffffffffu);
}

// 16 glyphs encoded as 5x7 bitmaps (35 bits packed into int array)
// Ordered from empty (lowest density) to full (highest density)
// Each glyph: 7 rows of 5 bits, row 0 is top. Bit 4 is leftmost.
// Encoding: row[i] = 5-bit value, glyph = row0..row6

// Glyph 0: space (density ~0.00)
//  .....
//  .....
//  .....
//  .....
//  .....
//  .....
//  .....

// Glyph 1: period (density ~0.06)
//  .....
//  .....
//  .....
//  .....
//  .....
//  ..#..
//  .....

// Glyph 2: colon (density ~0.11)
//  .....
//  ..#..
//  .....
//  .....
//  .....
//  ..#..
//  .....

// Glyph 3: dash - (density ~0.14)
//  .....
//  .....
//  .....
//  .###.
//  .....
//  .....
//  .....

// Glyph 4: + (density ~0.20)
//  .....
//  ..#..
//  ..#..
//  .###.
//  ..#..
//  ..#..
//  .....

// Glyph 5: = (density ~0.17)
//  .....
//  .....
//  .###.
//  .....
//  .###.
//  .....
//  .....

// Glyph 6: * (density ~0.26)
//  .....
//  .#.#.
//  ..#..
//  .###.
//  ..#..
//  .#.#.
//  .....

// Glyph 7: o (density ~0.34)
//  .....
//  .....
//  .###.
//  .#.#.
//  .#.#.
//  .###.
//  .....

// Glyph 8: X (density ~0.34)
//  .....
//  .#.#.
//  .#.#.
//  ..#..
//  .#.#.
//  .#.#.
//  .....

// Glyph 9: # (density ~0.46)
//  .....
//  .#.#.
//  #####
//  .#.#.
//  #####
//  .#.#.
//  .....

// Glyph 10: % (density ~0.37)
//  ##..#
//  ##.#.
//  ..#..
//  .#..#
//  .#.##
//  #..##
//  .....

// Glyph 11: A (density ~0.40)
//  ..#..
//  .#.#.
//  #...#
//  #####
//  #...#
//  #...#
//  .....

// Glyph 12: W (density ~0.46)
//  #...#
//  #...#
//  #.#.#
//  #.#.#
//  ##.##
//  .#.#.
//  .....

// Glyph 13: M (density ~0.46)
//  #...#
//  ##.##
//  #.#.#
//  #.#.#
//  #...#
//  #...#
//  .....

// Glyph 14: @ (density ~0.63)
//  .###.
//  #...#
//  #.###
//  #.#.#
//  #.##.
//  #....
//  .###.

// Glyph 15: full block (density 1.00)
//  #####
//  #####
//  #####
//  #####
//  #####
//  #####
//  #####

const int GLYPH_COUNT = 16;

// Return 1.0 if pixel (x, y) is set in glyph g, else 0.0
// x: 0-4 (left to right), y: 0-6 (top to bottom)
float glyphPixel(int g, int x, int y) {
    // Encode each glyph as 7 row values (5 bits each)
    // Bit layout per row: bit4=col0(left), bit0=col4(right)

    int row = 0;

    if (g == 0) {
        // space - all zero
        return 0.0;
    } else if (g == 1) {
        // period
        if (y == 5) row = 4; // ..#..
        else return 0.0;
    } else if (g == 2) {
        // colon
        if (y == 1 || y == 5) row = 4; // ..#..
        else return 0.0;
    } else if (g == 3) {
        // dash
        if (y == 3) row = 14; // .###.
        else return 0.0;
    } else if (g == 4) {
        // plus
        if (y == 1 || y == 2 || y == 4 || y == 5) row = 4; // ..#..
        else if (y == 3) row = 14; // .###.
        else return 0.0;
    } else if (g == 5) {
        // equals
        if (y == 2 || y == 4) row = 14; // .###.
        else return 0.0;
    } else if (g == 6) {
        // asterisk
        if (y == 1 || y == 5) row = 10; // .#.#.
        else if (y == 2 || y == 4) row = 4; // ..#..
        else if (y == 3) row = 14; // .###.
        else return 0.0;
    } else if (g == 7) {
        // o
        if (y == 2 || y == 5) row = 14; // .###.
        else if (y == 3 || y == 4) row = 10; // .#.#.
        else return 0.0;
    } else if (g == 8) {
        // X
        if (y == 1 || y == 2 || y == 4 || y == 5) row = 10; // .#.#.
        else if (y == 3) row = 4; // ..#..
        else return 0.0;
    } else if (g == 9) {
        // hash #
        if (y == 1 || y == 3 || y == 5) row = 10; // .#.#.
        else if (y == 2 || y == 4) row = 31; // #####
        else return 0.0;
    } else if (g == 10) {
        // percent %
        if (y == 0) row = 25; // ##..#
        else if (y == 1) row = 26; // ##.#.
        else if (y == 2) row = 4;  // ..#..
        else if (y == 3) row = 9;  // .#..#
        else if (y == 4) row = 11; // .#.##
        else if (y == 5) row = 19; // #..##
        else return 0.0;
    } else if (g == 11) {
        // A
        if (y == 0) row = 4;  // ..#..
        else if (y == 1) row = 10; // .#.#.
        else if (y == 2) row = 17; // #...#
        else if (y == 3) row = 31; // #####
        else if (y == 4 || y == 5) row = 17; // #...#
        else return 0.0;
    } else if (g == 12) {
        // W
        if (y == 0 || y == 1) row = 17; // #...#
        else if (y == 2 || y == 3) row = 21; // #.#.#
        else if (y == 4) row = 27; // ##.##
        else if (y == 5) row = 10; // .#.#.
        else return 0.0;
    } else if (g == 13) {
        // M
        if (y == 0) row = 17; // #...#
        else if (y == 1) row = 27; // ##.##
        else if (y == 2 || y == 3) row = 21; // #.#.#
        else if (y == 4 || y == 5) row = 17; // #...#
        else return 0.0;
    } else if (g == 14) {
        // @
        if (y == 0 || y == 6) row = 14; // .###.
        else if (y == 1) row = 17; // #...#
        else if (y == 2) row = 23; // #.###
        else if (y == 3) row = 21; // #.#.#
        else if (y == 4) row = 22; // #.##.
        else if (y == 5) row = 16; // #....
        else return 0.0;
    } else {
        // full block
        return 1.0;
    }

    // Extract bit: bit (4 - x) from row
    int bit = (row >> (4 - x)) & 1;
    return float(bit);
}

// Sample inputTex at a global pixel coordinate via integer texel coordinates
// (matching inputTex's nearest-neighbor sampling without dividing by the
// tile's texture size, which rounds differently on non-power-of-two tiles).
vec4 sampleInputAt(vec2 globalPx, ivec2 texSize) {
    ivec2 maxCoord = texSize - ivec2(1);
    ivec2 coord = clamp(ivec2(floor(globalPx)) - ivec2(tileOffset), ivec2(0), maxCoord);
    return texelFetch(inputTex, coord, 0);
}

void main() {
    ivec2 texSize = textureSize(inputTex, 0);
    vec2 resolution = vec2(texSize);
    vec2 pixelCoord = gl_FragCoord.xy + tileOffset;

    int cs = max(int(float(cellSize) * renderScale), 1);
    // Cell-size cap applies only when tiling, so normal-size output matches
    // the pre-tile-aware shader for all parameters. Tiling is detected from
    // the full-image size differing from the local render size: tileOffset
    // alone cannot detect tiling because the origin tile's offset is (0, 0).
    bool isTileRendering = any(notEqual(fullResolution, resolution));
    if (isTileRendering) { cs = min(cs, 512); }
    float csf = float(cs);

    vec2 cellIndex = floor(pixelCoord / csf);

    vec2 localPos = fract(pixelCoord / csf);
    int gx = int(floor(localPos.x * 5.0));
    // Glyph row 0 is the top row, while localPos.y runs up the cell.
    int gy = 6 - clamp(int(floor(localPos.y * 7.0)), 0, 6);
    gx = clamp(gx, 0, 4);

    vec2 cellCenter = (cellIndex + 0.5) * csf;
    vec4 srcColor = sampleInputAt(cellCenter, texSize);

    float luma = dot(srcColor.rgb, vec3(0.299, 0.587, 0.114));

    int glyphIdx = int(floor(luma * float(GLYPH_COUNT)));
    glyphIdx = clamp(glyphIdx, 0, GLYPH_COUNT - 1);

    float cellHash = hash(ivec2(cellIndex), seed);
    int variant = int(floor(cellHash * 3.0));

    if (variant == 1 && glyphIdx > 0 && glyphIdx < GLYPH_COUNT - 1) {
        glyphIdx = glyphIdx;
    } else if (variant == 2 && glyphIdx > 1) {
        glyphIdx = glyphIdx - 1;
    }

    float glyphVal = glyphPixel(glyphIdx, gx, gy);

    if (colorMode > 0) {
        fragColor = vec4(srcColor.rgb * glyphVal, 1.0);
    } else {
        fragColor = vec4(vec3(glyphVal), 1.0);
    }
}
`,wgsl:`/*
 * Glyph Map effect
 * Converts image to ASCII/glyph art using hardcoded 5x7 glyph bitmaps
 * ordered by density. Each cell maps input brightness to a glyph.
 */

// Bit-exact 32-bit unsigned integer hash, random, and lattice helpers (WGSL).
// Shared module shared/hash.wgsl. Contains no enable or requires directive.

fn nm_hash_u32(u: u32) -> u32 {
    let state: u32 = u * 747796405u + 2891336453u;
    let word: u32 = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    return (word >> 22u) ^ word;
}

fn nm_hash_uvec2(v: vec2<u32>) -> u32 {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y));
}

fn nm_hash_uvec3(v: vec3<u32>) -> u32 {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y ^ nm_hash_u32(v.z)));
}

fn nm_hash_uvec4(v: vec4<u32>) -> u32 {
    return nm_hash_u32(v.x ^ nm_hash_u32(v.y ^ nm_hash_u32(v.z ^ nm_hash_u32(v.w))));
}

fn nm_pcg3d(v_in: vec3<u32>) -> vec3<u32> {
    var v: vec3<u32> = v_in * 1664525u + 1013904223u;
    v.x = v.x + v.y * v.z;
    v.y = v.y + v.z * v.x;
    v.z = v.z + v.x * v.y;
    v = v ^ (v >> vec3<u32>(16u));
    v.x = v.x + v.y * v.z;
    v.y = v.y + v.z * v.x;
    v.z = v.z + v.x * v.y;
    return v;
}

fn nm_hash_to_unorm(h: u32) -> f32 {
    return f32(h >> 8u) * (1.0 / 16777216.0);
}

fn nm_seed_u32(seed: i32) -> u32 {
    return bitcast<u32>(seed);
}

fn nm_rand_u32(seed: u32, index: u32) -> u32 {
    return nm_hash_uvec2(vec2<u32>(seed, index));
}

fn nm_rand_f32(seed: u32, index: u32) -> f32 {
    return nm_hash_to_unorm(nm_rand_u32(seed, index));
}

fn nm_lattice_i32(x: f32) -> i32 {
    return i32(floor(x));
}

fn nm_lattice_ivec2(p: vec2<f32>) -> vec2<i32> {
    return vec2<i32>(floor(p));
}

fn nm_lattice_ivec3(p: vec3<f32>) -> vec3<i32> {
    return vec3<i32>(floor(p));
}

fn nm_cell_hash2(cell: vec2<i32>, seed: u32) -> u32 {
    return nm_hash_uvec3(vec3<u32>(bitcast<u32>(cell.x), bitcast<u32>(cell.y), seed));
}

fn nm_cell_hash3(cell: vec3<i32>, seed: u32) -> u32 {
    return nm_hash_uvec4(vec4<u32>(bitcast<u32>(cell.x), bitcast<u32>(cell.y), bitcast<u32>(cell.z), seed));
}

struct Uniforms {
    cellSize: i32,
    seed: i32,
    colorMode: i32,
    _pad: i32,
    renderScale: f32,
    tileOffset: vec2<f32>,
    fullResolution: vec2<f32>,
}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> uniforms: Uniforms;

const GLYPH_COUNT: i32 = 16;

// Glyph variant hash per cell: PCG3D over the integer cell index and
// seed, so WebGL2 and WebGPU agree bit-for-bit; the fold keeps negative
// cells unique.
fn hash(cell: vec2<i32>, seedValue: i32) -> f32 {
    let folded = vec3<u32>(
        select(u32(-cell.x) * 2u + 1u, u32(cell.x) * 2u, cell.x >= 0),
        select(u32(-cell.y) * 2u + 1u, u32(cell.y) * 2u, cell.y >= 0),
        select(u32(-seedValue) * 2u + 1u, u32(seedValue) * 2u, seedValue >= 0)
    );
    return f32(nm_pcg3d(folded).x) / f32(0xffffffffu);
}

// Get one row (5 bits) of a glyph bitmap
// g: glyph index (0-15), y: row (0-6)
// Returns the 5-bit row value
fn glyphRow(g: i32, y: i32) -> i32 {
    // Glyph 0: space
    if (g == 0) { return 0; }
    // Glyph 1: period
    if (g == 1) {
        if (y == 5) { return 4; }
        return 0;
    }
    // Glyph 2: colon
    if (g == 2) {
        if (y == 1 || y == 5) { return 4; }
        return 0;
    }
    // Glyph 3: dash
    if (g == 3) {
        if (y == 3) { return 14; }
        return 0;
    }
    // Glyph 4: plus
    if (g == 4) {
        if (y == 1 || y == 2 || y == 4 || y == 5) { return 4; }
        if (y == 3) { return 14; }
        return 0;
    }
    // Glyph 5: equals
    if (g == 5) {
        if (y == 2 || y == 4) { return 14; }
        return 0;
    }
    // Glyph 6: asterisk
    if (g == 6) {
        if (y == 1 || y == 5) { return 10; }
        if (y == 2 || y == 4) { return 4; }
        if (y == 3) { return 14; }
        return 0;
    }
    // Glyph 7: o
    if (g == 7) {
        if (y == 2 || y == 5) { return 14; }
        if (y == 3 || y == 4) { return 10; }
        return 0;
    }
    // Glyph 8: X
    if (g == 8) {
        if (y == 1 || y == 2 || y == 4 || y == 5) { return 10; }
        if (y == 3) { return 4; }
        return 0;
    }
    // Glyph 9: hash #
    if (g == 9) {
        if (y == 1 || y == 3 || y == 5) { return 10; }
        if (y == 2 || y == 4) { return 31; }
        return 0;
    }
    // Glyph 10: percent %
    if (g == 10) {
        if (y == 0) { return 25; }
        if (y == 1) { return 26; }
        if (y == 2) { return 4; }
        if (y == 3) { return 9; }
        if (y == 4) { return 11; }
        if (y == 5) { return 19; }
        return 0;
    }
    // Glyph 11: A
    if (g == 11) {
        if (y == 0) { return 4; }
        if (y == 1) { return 10; }
        if (y == 2) { return 17; }
        if (y == 3) { return 31; }
        if (y == 4 || y == 5) { return 17; }
        return 0;
    }
    // Glyph 12: W
    if (g == 12) {
        if (y == 0 || y == 1) { return 17; }
        if (y == 2 || y == 3) { return 21; }
        if (y == 4) { return 27; }
        if (y == 5) { return 10; }
        return 0;
    }
    // Glyph 13: M
    if (g == 13) {
        if (y == 0) { return 17; }
        if (y == 1) { return 27; }
        if (y == 2 || y == 3) { return 21; }
        if (y == 4 || y == 5) { return 17; }
        return 0;
    }
    // Glyph 14: @
    if (g == 14) {
        if (y == 0 || y == 6) { return 14; }
        if (y == 1) { return 17; }
        if (y == 2) { return 23; }
        if (y == 3) { return 21; }
        if (y == 4) { return 22; }
        if (y == 5) { return 16; }
        return 0;
    }
    // Glyph 15: full block
    return 31;
}

// Return 1.0 if pixel (x, y) is set in glyph g, else 0.0
fn glyphPixel(g: i32, x: i32, y: i32) -> f32 {
    let row = glyphRow(g, y);
    // WGSL requires the right-hand side of \`>>\` to be a u32 (or vecN<u32>)
    let bit = (row >> u32(4 - x)) & 1;
    return f32(bit);
}

// Sample inputTex at a global pixel coordinate via integer texel coordinates
// (matching inputTex's nearest-neighbor sampling without dividing by the
// tile's texture size, which rounds differently on non-power-of-two tiles).
fn sampleInputAt(globalPx: vec2<f32>, texDims: vec2<i32>) -> vec4<f32> {
    let maxCoord = texDims - vec2<i32>(1);
    let coord = clamp(vec2<i32>(floor(globalPx)) - vec2<i32>(uniforms.tileOffset), vec2<i32>(0), maxCoord);
    return textureLoad(inputTex, coord, 0);
}

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let texDims = vec2<i32>(textureDimensions(inputTex));
    let texSize = vec2<f32>(texDims);
    let tileOffset = uniforms.tileOffset;
    // Tiling is detected from the full-image size differing from the local
    // render size. tileOffset alone cannot detect tiling: the origin tile's
    // offset is (0, 0), the same value the runtime writes when not tiling.
    let isTile = any(uniforms.fullResolution != texSize);
    let pixelCoord = pos.xy + tileOffset;
    var cs = max(i32(f32(uniforms.cellSize) * uniforms.renderScale), 1);
    if (isTile) {
        cs = min(cs, 512);
    }
    let csf = f32(cs);

    // Which cell are we in?
    let cellIndex = floor(pixelCoord / csf);

    // Local position within the cell, mapped to 5x7 glyph grid
    let localPos = fract(pixelCoord / csf);
    var gx = i32(floor(localPos.x * 5.0));
    // Glyph row 0 is the top row, while localPos.y runs up the cell.
    let gy = 6 - clamp(i32(floor(localPos.y * 7.0)), 0, 6);
    gx = clamp(gx, 0, 4);

    // Sample the center of the cell for brightness
    let cellCenter = (cellIndex + 0.5) * csf;
    let srcColor = sampleInputAt(cellCenter, texDims);

    // Compute luminance
    let luma = dot(srcColor.rgb, vec3<f32>(0.299, 0.587, 0.114));

    // Map luminance to glyph index (0 to GLYPH_COUNT-1)
    var glyphIdx = i32(floor(luma * f32(GLYPH_COUNT)));
    glyphIdx = clamp(glyphIdx, 0, GLYPH_COUNT - 1);

    // Use seed to rotate/shift glyph selection for variety
    let cellHash = hash(vec2<i32>(cellIndex), uniforms.seed);
    let variant = i32(floor(cellHash * 3.0));

    if (variant == 2 && glyphIdx > 1) {
        glyphIdx = glyphIdx - 1;
    }

    // Get the glyph pixel value
    let glyphVal = glyphPixel(glyphIdx, gx, gy);

    if (uniforms.colorMode > 0) {
        return vec4<f32>(srcColor.rgb * glyphVal, 1.0);
    } else {
        return vec4<f32>(vec3<f32>(glyphVal), 1.0);
    }
}
`}},o=`# glyphMap

ASCII/glyph art conversion using procedural glyphs

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| cellSize | int | 16 | 4-32 | Glyph cell size in pixels |
| seed | int | 1 | 1-100 | Random seed |
| colorMode | int | 1 (rgb) | mono, rgb | Mono or per-channel RGB |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .glyphMap()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(l).length>0){t.shaders||(t.shaders={});for(let[r,e]of Object.entries(l))t.shaders[r]={...e}}t&&o&&(t.help=o);var c="filter/glyphMap",h="filter",y="glyphMap",p=t;export{p as default,c as effectId,y as effectName,o as help,h as namespace};
