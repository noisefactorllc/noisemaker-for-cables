/* filter/corrupt */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Corrupt",namespace:"filter",func:"corrupt",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"Scanline-based data corruption",tags:["distort","glitch"],globals:{intensity:{type:"float",default:50,uniform:"intensity",min:0,max:100,ui:{label:"intensity",control:"slider"}},bandHeight:{type:"float",default:10,uniform:"bandHeight",min:1,max:100,ui:{label:"band height",control:"slider"}},sort:{type:"float",default:50,uniform:"sort",min:0,max:100,ui:{label:"sort",control:"slider"}},shift:{type:"float",default:50,uniform:"shift",min:0,max:100,ui:{label:"shift",control:"slider"}},channelShift:{type:"float",default:0,uniform:"channelShift",min:0,max:100,ui:{label:"channel shift",control:"slider"}},melt:{type:"float",default:0,uniform:"melt",min:0,max:100,ui:{label:"melt",control:"slider"}},scatter:{type:"float",default:0,uniform:"scatter",min:0,max:100,ui:{label:"scatter",control:"slider"}},bits:{type:"float",default:0,uniform:"bits",min:0,max:100,ui:{label:"bits",control:"slider"}},speed:{type:"int",default:1,uniform:"speed",min:0,max:5,zero:0,ui:{label:"speed",control:"slider"}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,ui:{label:"seed",control:"slider"}}},passes:[{name:"render",program:"corrupt",inputs:{inputTex:"inputTex"},outputs:{fragColor:"outputTex"}}],uniformLayout:{time:{slot:0,components:"x"},seed:{slot:0,components:"y"},intensity:{slot:0,components:"z"},sort:{slot:0,components:"w"},shift:{slot:1,components:"x"},bits:{slot:1,components:"y"},channelShift:{slot:1,components:"z"},speed:{slot:1,components:"w"},melt:{slot:2,components:"x"},scatter:{slot:2,components:"y"},bandHeight:{slot:2,components:"z"},renderScale:{slot:2,components:"w"},tileOffset:{slot:3,components:"xy"},fullResolution:{slot:3,components:"zw"}},tiling:"none",tilingReason:"shifts and sorts horizontal byte-stream bands by resolution-proportional UV offsets"});var o={corrupt:{glsl:`/*
 * Scanline-based data corruption.
 * All corruption operates along horizontal scanlines, simulating linear
 * byte-stream corruption: pixel sorting, horizontal shifting, bit manipulation,
 * and channel separation.
 */

#ifdef GL_ES
precision highp float;
precision highp int;
#endif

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

uniform sampler2D inputTex;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float time;
uniform float seed;
uniform float intensity;
uniform float sort;
uniform float shift;
uniform float bits;
uniform float channelShift;
uniform float speed;
uniform float melt;
uniform float scatter;
uniform float bandHeight;
uniform float renderScale;

out vec4 fragColor;

#define PI 3.14159265359
#define TAU 6.28318530718

// Integer PCG PRNG via shared/hash.glsl
vec3 prng_i32(ivec3 p) {
    uvec3 folded = uvec3(
        p.x >= 0 ? uint(p.x) * 2u : uint(-p.x) * 2u + 1u,
        p.y >= 0 ? uint(p.y) * 2u : uint(-p.y) * 2u + 1u,
        p.z >= 0 ? uint(p.z) * 2u : uint(-p.z) * 2u + 1u
    );
    uvec3 h = nm_pcg3d(folded);
    return vec3(nm_hash_to_unorm(h.x), nm_hash_to_unorm(h.y), nm_hash_to_unorm(h.z));
}

// Periodic staggered discrete step over unit loop time in [0, 1), anchored to floor(phase * 8.0) at t = 0
int staggeredStep(float loopT, float phase, int spdI) {
    if (spdI <= 0) return int(floor(phase * 8.0));
    int totalSteps = spdI * 50;
    int raw = int(floor(loopT * float(totalSteps) + phase * 8.0));
    return ((raw % totalSteps) + totalSteps) % totalSteps;
}

// Per-row time: each row gets its own phase offset so corruption
// rolls through the image rather than all rows jumping simultaneously
int rowTime(int row, int seedI, float loopT, int spdI) {
    float phase = prng_i32(ivec3(row, seedI + 777, 0)).x;
    return staggeredStep(loopT, phase, spdI);
}

// Hash for a scanline region
vec3 lineHash(int line, int seedI, int rt) {
    return prng_i32(ivec3(line, seedI, rt));
}

// Pixel sorting: shift UV horizontally based on brightness threshold
vec2 pixelSort(vec2 uv, int row, float sortAmt, int rt, int seedI, float resX) {
    vec3 rh = lineHash(row, seedI, rt);
    float threshold = mix(0.8, 0.2, sortAmt);
    float regionSize = 3.0 + rh.y * 20.0;
    int region = int(floor(uv.x * resX / regionSize));
    vec3 regionHash = prng_i32(ivec3(region, row, seedI + rt));
    float regionPos = fract(uv.x * resX / regionSize);
    float sortShift = regionPos * regionHash.x * sortAmt * 0.15;
    if (regionHash.y > threshold) {
        uv.x = fract(uv.x + sortShift);
    }
    return uv;
}

// Byte-shift: displace scanline chunks horizontally
vec2 byteShift(vec2 uv, int row, float shiftAmt, int rt, int seedI, float resX) {
    vec3 rh = lineHash(row, seedI, rt);
    float chunkWidth = 8.0 + rh.x * 80.0;
    int chunk = int(floor(uv.x * resX / chunkWidth));
    vec3 ch = prng_i32(ivec3(chunk, row + 200, seedI + rt));
    float shiftPx = (ch.x - 0.5) * 2.0 * shiftAmt * resX * 0.15;
    float sparsity = mix(0.85, 0.3, shiftAmt);
    if (ch.y > sparsity) {
        uv.x = fract(uv.x + shiftPx / resX);
    }
    return uv;
}

// Bit corruption: quantize, XOR patterns, bit shifting
vec3 bitCorrupt(vec3 color, vec2 uv, int row, float bitAmt, int rt, int seedI, float resX) {
    vec3 bh = lineHash(row + 400, seedI, rt);
    float levels = mix(256.0, 2.0, bitAmt * bitAmt);
    color = floor(color * levels + 0.5) / levels;
    if (bitAmt > 0.3) {
        float xorStrength = (bitAmt - 0.3) / 0.7;
        int px = int(floor(uv.x * resX));
        vec3 xorHash = prng_i32(ivec3(px, row, seedI + rt + 500));
        vec3 mask = step(vec3(1.0 - xorStrength * 0.5), xorHash);
        color = mix(color, 1.0 - color, mask);
    }
    if (bitAmt > 0.6) {
        float shiftStr = (bitAmt - 0.6) / 0.4;
        float bitShift = floor(bh.x * 4.0) + 1.0;
        float scale = pow(2.0, bitShift);
        color = fract(color * mix(1.0, scale, shiftStr));
    }
    return color;
}

// Melt: vertical displacement weighted by position, pixels drip downward
vec2 meltDisplace(vec2 uv, float meltAmt, float loopT, float angleT, int spdI, int seedI, float resX) {
    int col = int(floor(uv.x * resX / 3.0));
    float colPhase = prng_i32(ivec3(col, seedI + 601, 0)).x;
    int dripStep = staggeredStep(loopT, colPhase, spdI);
    vec3 dripHash = prng_i32(ivec3(col, seedI + 600, dripStep));
    float gravity = (1.0 - uv.y) * (1.0 - uv.y);
    float dripAmt = dripHash.x * meltAmt * gravity * 0.4;
    float dripProb = mix(0.9, 0.2, meltAmt);
    if (dripHash.y > dripProb) {
        float wobble = sin(uv.y * 20.0 + dripHash.z * TAU + angleT) * meltAmt * 0.02;
        uv.y = clamp(uv.y + dripAmt, 0.0, 1.0);
        uv.x = fract(uv.x + wobble);
    }
    return uv;
}

// Scatter: per-pixel random displacement
vec2 scatterDisplace(vec2 uv, float scatterAmt, float loopT, int spdI, int seedI, float rs, vec2 tileOff) {
    ivec2 scaledCoord = ivec2(floor((gl_FragCoord.xy + tileOff) / rs));
    vec3 phaseHash = prng_i32(ivec3(scaledCoord, seedI + 700));
    int pixTime = staggeredStep(loopT, phaseHash.x, spdI);
    vec3 pixHash = prng_i32(ivec3(scaledCoord, pixTime + seedI));
    float threshold = mix(0.98, 0.1, scatterAmt * scatterAmt);
    if (pixHash.x > threshold) {
        vec3 dirHash = prng_i32(ivec3(scaledCoord + ivec2(1000), pixTime + seedI));
        float dist = scatterAmt * 0.15 * (0.5 + pixHash.y * 0.5);
        uv.x = fract(uv.x + (dirHash.x - 0.5) * dist);
        uv.y = clamp(uv.y + (dirHash.y - 0.5) * dist, 0.0, 1.0);
    }
    return uv;
}

void main() {
    vec2 tileDims = vec2(textureSize(inputTex, 0));
    vec2 resolution = fullResolution.x > 0.0 ? fullResolution : tileDims;
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 uv = globalCoord / resolution;
    // Scale pixel-space coordinates so corruption patterns maintain their
    // visual size regardless of export resolution
    float rs = max(renderScale, 1.0);
    float resX = resolution.x / rs;
    int seedI = int(round(seed));
    int spdI = max(int(round(speed)), 0);
    float loopT = fract(time);
    float angleT = loopT * TAU * float(spdI);

    // Scanline grouping \u2014 scale band height so rows stay visually consistent
    float rawRow = globalCoord.y / rs;
    float bh = max(1.0, floor(bandHeight * 0.32));
    int row = int(floor(rawRow / bh));

    // Per-row staggered time \u2014 rows change state independently
    int rt = rowTime(row, seedI, loopT, spdI);

    // Per-scanline corruption probability
    vec3 rowHash = lineHash(row, seedI, rt);
    float prob = intensity / 100.0;
    bool isCorrupt = rowHash.x < prob;

    vec2 sampleUv = uv;

    // 2D effects (not band-based)
    float meltAmt = melt / 100.0;
    if (meltAmt > 0.0) {
        sampleUv = meltDisplace(sampleUv, meltAmt, loopT, angleT, spdI, seedI, resX);
    }
    float scatterAmt = scatter / 100.0;
    if (scatterAmt > 0.0) {
        sampleUv = scatterDisplace(sampleUv, scatterAmt, loopT, spdI, seedI, rs, tileOffset);
    }

    // Band-based corruption to UV
    if (isCorrupt) {
        float sortAmt = sort / 100.0;
        float shiftAmt = shift / 100.0;
        if (sortAmt > 0.0) {
            sampleUv = pixelSort(sampleUv, row, sortAmt, rt, seedI, resX);
        }
        if (shiftAmt > 0.0) {
            sampleUv = byteShift(sampleUv, row, shiftAmt, rt, seedI, resX);
        }
    }

    // Sample color from input
    vec3 color = texture(inputTex, sampleUv).rgb;

    // Channel separation
    if (channelShift > 0.0 && isCorrupt) {
        float chAmt = channelShift / 100.0;
        vec3 chHash = lineHash(row + 300, seedI, rt);
        float rShift = (chHash.x - 0.5) * chAmt * 0.08;
        float bShift = (chHash.y - 0.5) * chAmt * 0.08;
        vec2 rUv = vec2(fract(sampleUv.x + rShift), sampleUv.y);
        vec2 bUv = vec2(fract(sampleUv.x + bShift), sampleUv.y);
        color.r = texture(inputTex, rUv).r;
        color.b = texture(inputTex, bUv).b;
    }

    // Bit corruption
    if (bits > 0.0 && isCorrupt) {
        color = bitCorrupt(color, uv, row, bits / 100.0, rt, seedI, resX);
    }

    fragColor = vec4(color, 1.0);
}
`,wgsl:`/*
 * Scanline-based data corruption.
 * All corruption operates along horizontal scanlines, simulating linear
 * byte-stream corruption: pixel sorting, horizontal shifting, bit manipulation,
 * and channel separation.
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
    data: array<vec4<f32>, 4>,
}

@group(0) @binding(0) var<uniform> uniforms: Uniforms;
@group(0) @binding(1) var samp: sampler;
@group(0) @binding(2) var inputTex: texture_2d<f32>;

const PI: f32 = 3.14159265359;
const TAU: f32 = 6.28318530718;

// Integer PCG PRNG via shared/hash.wgsl
fn prng_i32(p: vec3<i32>) -> vec3<f32> {
    let folded = vec3<u32>(
        select(u32(-p.x) * 2u + 1u, u32(p.x) * 2u, p.x >= 0),
        select(u32(-p.y) * 2u + 1u, u32(p.y) * 2u, p.y >= 0),
        select(u32(-p.z) * 2u + 1u, u32(p.z) * 2u, p.z >= 0),
    );
    let h = nm_pcg3d(folded);
    return vec3<f32>(nm_hash_to_unorm(h.x), nm_hash_to_unorm(h.y), nm_hash_to_unorm(h.z));
}

fn staggeredStep(loopT: f32, phase: f32, spdI: i32) -> i32 {
    if (spdI <= 0) {
        return i32(floor(phase * 8.0));
    }
    let totalSteps = spdI * 50;
    let raw = i32(floor(loopT * f32(totalSteps) + phase * 8.0));
    return ((raw % totalSteps) + totalSteps) % totalSteps;
}

fn rowTime(row: i32, seedI: i32, loopT: f32, spdI: i32) -> i32 {
    let phase = prng_i32(vec3<i32>(row, seedI + 777, 0)).x;
    return staggeredStep(loopT, phase, spdI);
}

fn lineHash(line: i32, seedI: i32, rt: i32) -> vec3<f32> {
    return prng_i32(vec3<i32>(line, seedI, rt));
}

fn pixelSort(uv_in: vec2<f32>, row: i32, sortAmt: f32, rt: i32, seedI: i32, resX: f32) -> vec2<f32> {
    var uv = uv_in;
    let rh = lineHash(row, seedI, rt);
    let threshold = mix(0.8, 0.2, sortAmt);
    let regionSize = 3.0 + rh.y * 20.0;
    let region = i32(floor(uv.x * resX / regionSize));
    let regionHash = prng_i32(vec3<i32>(region, row, seedI + rt));
    let regionPos = fract(uv.x * resX / regionSize);
    let sortShift = regionPos * regionHash.x * sortAmt * 0.15;
    if (regionHash.y > threshold) {
        uv.x = fract(uv.x + sortShift);
    }
    return uv;
}

fn byteShift(uv_in: vec2<f32>, row: i32, shiftAmt: f32, rt: i32, seedI: i32, resX: f32) -> vec2<f32> {
    var uv = uv_in;
    let rh = lineHash(row, seedI, rt);
    let chunkWidth = 8.0 + rh.x * 80.0;
    let chunk = i32(floor(uv.x * resX / chunkWidth));
    let ch = prng_i32(vec3<i32>(chunk, row + 200, seedI + rt));
    let shiftPx = (ch.x - 0.5) * 2.0 * shiftAmt * resX * 0.15;
    let sparsity = mix(0.85, 0.3, shiftAmt);
    if (ch.y > sparsity) {
        uv.x = fract(uv.x + shiftPx / resX);
    }
    return uv;
}

fn bitCorrupt(color_in: vec3<f32>, uv: vec2<f32>, row: i32, bitAmt: f32, rt: i32, seedI: i32, resX: f32) -> vec3<f32> {
    var color = color_in;
    let bh = lineHash(row + 400, seedI, rt);
    let levels = mix(256.0, 2.0, bitAmt * bitAmt);
    color = floor(color * levels + 0.5) / levels;
    if (bitAmt > 0.3) {
        let xorStrength = (bitAmt - 0.3) / 0.7;
        let px = i32(floor(uv.x * resX));
        let xorHash = prng_i32(vec3<i32>(px, row, seedI + rt + 500));
        let mask = step(vec3<f32>(1.0 - xorStrength * 0.5), xorHash);
        color = mix(color, 1.0 - color, mask);
    }
    if (bitAmt > 0.6) {
        let shiftStr = (bitAmt - 0.6) / 0.4;
        let bitShift = floor(bh.x * 4.0) + 1.0;
        let scale = pow(2.0, bitShift);
        color = fract(color * mix(1.0, scale, shiftStr));
    }
    return color;
}

fn meltDisplace(uv_in: vec2<f32>, meltAmt: f32, loopT: f32, angleT: f32, spdI: i32, seedI: i32, resX: f32) -> vec2<f32> {
    var uv = uv_in;
    let col = i32(floor(uv.x * resX / 3.0));
    let colPhase = prng_i32(vec3<i32>(col, seedI + 601, 0)).x;
    let dripStep = staggeredStep(loopT, colPhase, spdI);
    let dripHash = prng_i32(vec3<i32>(col, seedI + 600, dripStep));
    let gravity = (1.0 - uv.y) * (1.0 - uv.y);
    let dripAmt = dripHash.x * meltAmt * gravity * 0.4;
    let dripProb = mix(0.9, 0.2, meltAmt);
    if (dripHash.y > dripProb) {
        let wobble = sin(uv.y * 20.0 + dripHash.z * TAU + angleT) * meltAmt * 0.02;
        uv.y = clamp(uv.y + dripAmt, 0.0, 1.0);
        uv.x = fract(uv.x + wobble);
    }
    return uv;
}

fn scatterDisplace(uv_in: vec2<f32>, scatterAmt: f32, loopT: f32, spdI: i32, seedI: i32, rs: f32, tileOff: vec2<f32>, fragCoord: vec2<f32>) -> vec2<f32> {
    var uv = uv_in;
    let scaledCoord = vec2<i32>(floor((fragCoord + tileOff) / rs));
    let phaseHash = prng_i32(vec3<i32>(scaledCoord, seedI + 700));
    let pixTime = staggeredStep(loopT, phaseHash.x, spdI);
    let pixHash = prng_i32(vec3<i32>(scaledCoord, pixTime + seedI));
    let threshold = mix(0.98, 0.1, scatterAmt * scatterAmt);
    if (pixHash.x > threshold) {
        let dirHash = prng_i32(vec3<i32>(scaledCoord + vec2<i32>(1000), pixTime + seedI));
        let dist = scatterAmt * 0.15 * (0.5 + pixHash.y * 0.5);
        uv.x = fract(uv.x + (dirHash.x - 0.5) * dist);
        uv.y = clamp(uv.y + (dirHash.y - 0.5) * dist, 0.0, 1.0);
    }
    return uv;
}

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let time = uniforms.data[0].x;
    let seedI = i32(round(uniforms.data[0].y));
    let intensity = uniforms.data[0].z;
    let sort = uniforms.data[0].w;

    let shift = uniforms.data[1].x;
    let bits = uniforms.data[1].y;
    let channelShift = uniforms.data[1].z;
    let spdI = max(i32(round(uniforms.data[1].w)), 0);

    let melt = uniforms.data[2].x;
    let scatter = uniforms.data[2].y;
    let bandHeight = uniforms.data[2].z;
    let renderScale = uniforms.data[2].w;

    let tileOffset = uniforms.data[3].xy;
    let fullResolution = uniforms.data[3].zw;

    let tileDims = vec2<f32>(textureDimensions(inputTex));
    let resolution = select(tileDims, fullResolution, fullResolution.x > 0.0);
    let globalCoord = pos.xy + tileOffset;
    let uv = globalCoord / resolution;
    // Scale pixel-space coordinates so corruption patterns maintain their
    // visual size regardless of export resolution
    let rs = max(renderScale, 1.0);
    let resX = resolution.x / rs;
    let loopT = fract(time);
    let angleT = loopT * TAU * f32(spdI);

    // Scanline grouping - scale band height so rows stay visually consistent
    let rawRow = globalCoord.y / rs;
    let bh = max(1.0, floor(bandHeight * 0.32));
    let row = i32(floor(rawRow / bh));

    // Per-row staggered time
    let rt = rowTime(row, seedI, loopT, spdI);

    // Per-scanline corruption probability
    let rowHash = lineHash(row, seedI, rt);
    let prob = intensity / 100.0;
    let isCorrupt = rowHash.x < prob;

    var sampleUv = uv;

    // 2D effects (not band-based)
    let meltAmt = melt / 100.0;
    if (meltAmt > 0.0) {
        sampleUv = meltDisplace(sampleUv, meltAmt, loopT, angleT, spdI, seedI, resX);
    }
    let scatterAmt = scatter / 100.0;
    if (scatterAmt > 0.0) {
        sampleUv = scatterDisplace(sampleUv, scatterAmt, loopT, spdI, seedI, rs, tileOffset, pos.xy);
    }

    // Band-based corruption to UV
    if (isCorrupt) {
        let sortAmt = sort / 100.0;
        let shiftAmt = shift / 100.0;
        if (sortAmt > 0.0) {
            sampleUv = pixelSort(sampleUv, row, sortAmt, rt, seedI, resX);
        }
        if (shiftAmt > 0.0) {
            sampleUv = byteShift(sampleUv, row, shiftAmt, rt, seedI, resX);
        }
    }

    // Sample color from input. Use textureSampleLevel because the channel-shift
    // and bit-corruption branches below depend on per-pixel values, which
    // disqualifies plain textureSample (which requires uniform control flow
    // for implicit derivatives). textureSampleLevel takes an explicit mip
    // level, no derivatives needed. These shaders don't use mipmaps anyway.
    var color = textureSampleLevel(inputTex, samp, sampleUv, 0.0).rgb;

    // Channel separation
    if (channelShift > 0.0 && isCorrupt) {
        let chAmt = channelShift / 100.0;
        let chHash = lineHash(row + 300, seedI, rt);
        let rShift = (chHash.x - 0.5) * chAmt * 0.08;
        let bShift = (chHash.y - 0.5) * chAmt * 0.08;
        let rUv = vec2<f32>(fract(sampleUv.x + rShift), sampleUv.y);
        let bUv = vec2<f32>(fract(sampleUv.x + bShift), sampleUv.y);
        color.r = textureSampleLevel(inputTex, samp, rUv, 0.0).r;
        color.b = textureSampleLevel(inputTex, samp, bUv, 0.0).b;
    }

    // Bit corruption
    if (bits > 0.0 && isCorrupt) {
        color = bitCorrupt(color, uv, row, bits / 100.0, rt, seedI, resX);
    }

    return vec4<f32>(color, 1.0);
}
`}},s=`# corrupt

Scanline-based data corruption with pixel sorting, byte shifting, and bit manipulation

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| intensity | float | 50 | 0-100 | Corruption probability per scanline |
| bandHeight | float | 10 | 1-100 | Scanline grouping height |
| sort | float | 50 | 0-100 | Pixel sorting amount |
| shift | float | 50 | 0-100 | Horizontal byte shifting |
| channelShift | float | 0 | 0-100 | RGB channel separation |
| melt | float | 0 | 0-100 | Vertical drip displacement |
| scatter | float | 0 | 0-100 | Per-pixel random displacement |
| bits | float | 0 | 0-100 | Bit manipulation and quantization |
| speed | int | 1 | 0-5 | Animation speed |
| seed | int | 1 | 1-100 | Random seed |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .corrupt()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(o).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(o))t.shaders[r]={...n}}t&&s&&(t.help=s);var f="filter/corrupt",p="filter",h="corrupt",d=t;export{d as default,f as effectId,h as effectName,s as help,p as namespace};
