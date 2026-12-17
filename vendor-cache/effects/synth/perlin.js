/* synth/perlin */
var i=class{constructor(e={}){this.state={},this.uniforms={};let n=e&&typeof e=="object"?e:{};n.name&&(this.name=n.name),n.namespace&&(this.namespace=n.namespace),n.func&&(this.func=n.func),n.description&&(this.description=n.description),n.tags&&(this.tags=n.tags),n.globals&&(this.globals=n.globals),n.passes&&(this.passes=n.passes),n.textures&&(this.textures=n.textures),n.textures3d&&(this.textures3d=n.textures3d),n.shaders&&(this.shaders=n.shaders),n.externalTexture&&(this.externalTexture=n.externalTexture),n.externalMesh&&(this.externalMesh=n.externalMesh),n.builtinMeshes&&(this.builtinMeshes=n.builtinMeshes),n.outputTex&&(this.outputTex=n.outputTex),n.outputTex3d&&(this.outputTex3d=n.outputTex3d),n.outputGeo&&(this.outputGeo=n.outputGeo),n.outputXyz&&(this.outputXyz=n.outputXyz),n.outputVel&&(this.outputVel=n.outputVel),n.outputRgba&&(this.outputRgba=n.outputRgba),n.cooperatingGroups&&(this.cooperatingGroups=n.cooperatingGroups),n.uniformLayout&&(this.uniformLayout=n.uniformLayout),n.uniformLayouts&&(this.uniformLayouts=n.uniformLayouts),n.paramAliases&&(this.paramAliases=n.paramAliases),n.openCategories&&(this.openCategories=n.openCategories),n.defaultProgram&&(this.defaultProgram=n.defaultProgram),n.hidden&&(this.hidden=!0),n.deprecatedBy&&(this.deprecatedBy=n.deprecatedBy),n.tiling!==void 0&&(this.tiling=n.tiling),n.tilingReason!==void 0&&(this.tilingReason=n.tilingReason),n.samplingRadius!==void 0&&(this.samplingRadius=n.samplingRadius),n.loopLevel!==void 0&&(this.loopLevel=n.loopLevel),typeof n.starter=="boolean"&&Object.defineProperty(this,"starter",{value:n.starter,writable:!0,configurable:!0,enumerable:!1}),n.onInit&&(this._configOnInit=n.onInit),n.onUpdate&&(this._configOnUpdate=n.onUpdate),n.onDestroy&&(this._configOnDestroy=n.onDestroy),n.asyncInit&&(this._configAsyncInit=n.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(e){return this._configOnUpdate?this._configOnUpdate.call(this,e):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(e){return this._configAsyncInit?this._configAsyncInit.call(this,e):Promise.resolve()}};var t=new i({name:"Perlin",namespace:"synth",func:"perlin",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"Perlin-like noise with optional warping",tags:["noise"],globals:{scale:{type:"float",default:25,min:0,max:100,randMin:15,uniform:"scale",ui:{label:"scale"}},octaves:{type:"int",default:1,min:1,max:6,uniform:"octaves",ui:{label:"octaves"}},colorMode:{type:"int",default:1,uniform:"colorMode",choices:{mono:0,rgb:1},ui:{label:"color mode",control:"dropdown"}},dimensions:{type:"int",default:2,min:2,max:3,uniform:"dimensions",define:"DIMENSIONS",ui:{label:"dimensions"}},ridges:{type:"boolean",default:!1,uniform:"ridges",ui:{label:"ridges"}},warpIterations:{type:"int",default:0,min:0,max:4,uniform:"warpIterations",ui:{label:"warp iterations",category:"warp"}},warpScale:{type:"float",default:50,min:0,max:100,uniform:"warpScale",ui:{label:"warp scale",category:"warp",enabledBy:{param:"warpIterations",neq:0}}},warpIntensity:{type:"float",default:50,min:0,max:100,uniform:"warpIntensity",ui:{label:"warp intensity",category:"warp",enabledBy:{param:"warpIterations",neq:0}}},seed:{type:"int",default:0,min:0,max:100,uniform:"seed",ui:{label:"seed"}},speed:{type:"int",default:1,min:0,max:5,zero:0,randMax:2,uniform:"speed",ui:{label:"speed"}}},passes:[{name:"main",program:"perlin",inputs:{},outputs:{color:"outputTex"}}],tiling:"exact",loopLevel:"exact"});var s={perlin:{glsl:`#version 300 es
precision highp float;
precision highp int;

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

// DIMENSIONS is a compile-time define injected by the runtime (see
// definition.js \`globals.dimensions.define\`). Picks 2D vs 3D noise at
// compile time so the unused implementation gets DCE'd. Avoids ANGLE\u2192D3D
// inlining both fbm2D + fbm3D + domainWarp2D + domainWarp3D into main(),
// which was producing a 1.3s compile via filter/adjust on Windows Chrome.
#ifndef DIMENSIONS
#define DIMENSIONS 2
#endif

uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float aspect;
uniform float time;
uniform float scale;
uniform int seed;
uniform int octaves;
uniform int colorMode;
uniform int ridges;
uniform int warpIterations;
uniform float warpScale;
uniform float warpIntensity;
uniform float speed;

out vec4 fragColor;

/* 3D gradient noise with quintic interpolation
   Animated using periodic z-axis for seamless looping
   2D output is a cross-section through 3D noise volume
   
   Also supports 2D periodic noise using time-animated gradients */

const float TAU = 6.283185307179586;
const float Z_PERIOD = 4.0;  // Period length in z-axis lattice units

// Integer lattice hashes: PCG over ivec3 inputs keeps WebGL2
// and WebGPU bit-identical; the fold keeps negative cells unique.
uvec3 foldIvec3(ivec3 p) {
    return uvec3(
        p.x >= 0 ? uint(p.x) * 2u : uint(-p.x) * 2u + 1u,
        p.y >= 0 ? uint(p.y) * 2u : uint(-p.y) * 2u + 1u,
        p.z >= 0 ? uint(p.z) * 2u : uint(-p.z) * 2u + 1u
    );
}

float latticeHash(ivec3 p, int seed, int k) {
    uvec3 f = foldIvec3(p + ivec3(seed));
    f.z ^= uint(k) * 0x9E3779B9u;
    return nm_hash_to_unorm(nm_hash_uvec3(f));
}

// Gradient from hash - returns normalized 3D vector
vec3 grad3(ivec3 p, int seed) {
    // Generate independent gradient components - each component is [-1, 1]
    vec3 g = vec3(
        latticeHash(p, seed, 0) * 2.0 - 1.0,
        latticeHash(p, seed, 1) * 2.0 - 1.0,
        latticeHash(p, seed, 2) * 2.0 - 1.0
    );

    return normalize(g);
}

// Quintic interpolation for smooth transitions (no visible seams)
float quintic(float t) {
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

float smoothlerp(float x, float a, float b) {
    return a + quintic(x) * (b - a);
}

// Wrap z index for periodicity at lattice level
float wrapZ(float z) {
    return mod(z, Z_PERIOD);
}

#if DIMENSIONS == 2
// 2D periodic grid function - gradient angle animates with time
float grid2D(vec2 st, vec2 cell, float timeAngle, float channelOffset) {
    ivec2 cellI = ivec2(cell) + ivec2(seed, seed);
    float angle = nm_hash_to_unorm(nm_hash_uvec3(foldIvec3(ivec3(cellI, 1)))) * TAU;
    angle += timeAngle + channelOffset * TAU;  // Animate gradient rotation
    vec2 gradient = vec2(cos(angle), sin(angle));
    vec2 dist = st - cell;
    return dot(gradient, dist);
}

// 2D periodic Perlin noise - time animates gradient angles for seamless loop
float noise2D(vec2 st, float timeAngle, float channelOffset) {
    vec2 cell = floor(st);
    vec2 f = fract(st);
    
    float tl = grid2D(st, cell, timeAngle, channelOffset);
    float tr = grid2D(st, vec2(cell.x + 1.0, cell.y), timeAngle, channelOffset);
    float bl = grid2D(st, vec2(cell.x, cell.y + 1.0), timeAngle, channelOffset);
    float br = grid2D(st, cell + 1.0, timeAngle, channelOffset);
    
    float upper = smoothlerp(f.x, tl, tr);
    float lower = smoothlerp(f.x, bl, br);
    float val = smoothlerp(f.y, upper, lower);
    
    return val;  // Returns -1..1
}
#endif

#if DIMENSIONS == 3
// 3D gradient noise - Perlin-style with quintic interpolation
// z-axis is periodic with period Z_PERIOD
float noise3D(vec3 p) {
    vec3 i = floor(p);
    vec3 f = fract(p);
    
    // Quintic interpolation curves
    vec3 u = vec3(quintic(f.x), quintic(f.y), quintic(f.z));
    
    // Wrap z indices for periodicity - gradients at z=0 and z=Z_PERIOD will match
    float iz0 = wrapZ(i.z);
    float iz1 = wrapZ(i.z + 1.0);
    ivec3 cellA = ivec3(int(i.x), int(i.y), int(iz0));
    ivec3 cellB = ivec3(int(i.x), int(i.y), int(iz1));

    // 8 corners of 3D cube with wrapped z
    float n000 = dot(grad3(cellA + ivec3(0, 0, 0), seed), f - vec3(0,0,0));
    float n100 = dot(grad3(cellA + ivec3(1, 0, 0), seed), f - vec3(1,0,0));
    float n010 = dot(grad3(cellA + ivec3(0, 1, 0), seed), f - vec3(0,1,0));
    float n110 = dot(grad3(cellA + ivec3(1, 1, 0), seed), f - vec3(1,1,0));
    float n001 = dot(grad3(cellB + ivec3(0, 0, 0), seed), f - vec3(0,0,1));
    float n101 = dot(grad3(cellB + ivec3(1, 0, 0), seed), f - vec3(1,0,1));
    float n011 = dot(grad3(cellB + ivec3(0, 1, 0), seed), f - vec3(0,1,1));
    float n111 = dot(grad3(cellB + ivec3(1, 1, 0), seed), f - vec3(1,1,1));
    
    // Trilinear interpolation along x
    float nx00 = mix(n000, n100, u.x);
    float nx10 = mix(n010, n110, u.x);
    float nx01 = mix(n001, n101, u.x);
    float nx11 = mix(n011, n111, u.x);
    
    // Interpolation along y
    float nxy0 = mix(nx00, nx10, u.y);
    float nxy1 = mix(nx01, nx11, u.y);
    
    // Final interpolation along z
    return mix(nxy0, nxy1, u.z);
}
#endif

#if DIMENSIONS == 2
// FBM for 2D periodic noise. Centered octaves with an RMS weight norm keep
// the summed field's spread constant across octave counts.
float fbm2D(vec2 st, float timeAngle, float channelOffset, int ridgedMode) {
    const int MAX_OCT = 8;
    float amplitude = 0.5;
    float frequency = 1.0;
    float sum = 0.0;
    float weightNormAcc = 0.0;
    int oct = octaves;
    if (oct < 1) oct = 1;
    
    for (int i = 0; i < MAX_OCT; i++) {
        if (i >= oct) break;
        vec2 ps = st * frequency;
        if (ridgedMode == 1) {
            // ridges folds the sampling domain, not the field
            // values, so the ridged variant keeps the unridged value
            // distribution across seeds.
            ps = floor(ps) + (1.0 - abs(2.0 * fract(ps) - 1.0));
        }
        float n = noise2D(ps, timeAngle, channelOffset);  // -1..1
        n = clamp(n * 1.5, -1.0, 1.0);
        n = (n + 1.0) * 0.5;
        sum += (n - 0.5) * amplitude;
        weightNormAcc += amplitude * amplitude;
        frequency *= 2.0;
        amplitude *= 0.5;
    }
    return clamp(0.5 + sum / sqrt(max(weightNormAcc, 1e-12)), 0.0, 1.0);
}
#endif

#if DIMENSIONS == 3
// FBM using 3D noise with circular time for seamless looping
// 2D cross-section moves through 3D noise as time varies
// Centered octaves with an RMS weight norm keep the summed field's spread
// constant across octave counts.
float fbm3D(vec2 st, float timeAngle, float channelOffset, int ridgedMode) {
    const int MAX_OCT = 8;
    float amplitude = 0.5;
    float frequency = 1.0;
    float sum = 0.0;
    float weightNormAcc = 0.0;
    int oct = octaves;
    if (oct < 1) oct = 1;
    
    // Linear time traversal with periodic z-axis
    // time goes 0->1, map to 0->Z_PERIOD for one complete loop
    float z = timeAngle / TAU * Z_PERIOD + channelOffset;
    
    for (int i = 0; i < MAX_OCT; i++) {
        if (i >= oct) break;
        vec3 p = vec3(st * frequency, z);
        if (ridgedMode == 1) {
            // ridges folds the sampling domain, not the field
            // values, so the ridged variant keeps the unridged value
            // distribution across seeds.
            p.xy = floor(p.xy) + (1.0 - abs(2.0 * fract(p.xy) - 1.0));
        }
        float n = noise3D(p);  // -1..1
        // Scale up by ~1.5 to spread the gaussian-ish distribution
        // Perlin noise rarely hits +-1, so this expands the usable range
        n = clamp(n * 1.5, -1.0, 1.0);
        n = (n + 1.0) * 0.5;  // normalize to 0..1
        sum += (n - 0.5) * amplitude;
        weightNormAcc += amplitude * amplitude;
        frequency *= 2.0;
        amplitude *= 0.5;
    }
    return clamp(0.5 + sum / sqrt(max(weightNormAcc, 1e-12)), 0.0, 1.0);
}
#endif

#if DIMENSIONS == 2
// Single-octave warp noise helper (cheap, no fbm)
float warpNoise2D(vec2 p, float timeAngle) {
    return noise2D(p, timeAngle, 0.0);
}

// Domain warp: iteratively displace coordinates using noise
// Each iteration uses a different spatial offset so it samples a distinct noise field
vec2 domainWarp2D(vec2 st, float timeAngle, int iterations, float wScale, float wIntensity) {
    float wFreq = max(0.1, 100.0 / max(wScale, 0.01));
    float disp = wIntensity * 0.02;
    vec2 p = st;
    for (int i = 0; i < 4; i++) {
        if (i >= iterations) break;
        float fi = float(i);
        float nx = warpNoise2D(p * wFreq + vec2(fi * 5.2 + 1.7, fi * 1.3 + 13.7), timeAngle);
        float ny = warpNoise2D(p * wFreq + vec2(fi * 2.8 + 7.3, fi * 4.1 + 3.9), timeAngle);
        p += vec2(nx, ny) * disp;
    }
    return p;
}
#endif

#if DIMENSIONS == 3
float warpNoise3D(vec2 p, float z) {
    return noise3D(vec3(p, z));
}

vec2 domainWarp3D(vec2 st, float z, int iterations, float wScale, float wIntensity) {
    float wFreq = max(0.1, 100.0 / max(wScale, 0.01));
    float disp = wIntensity * 0.02;
    vec2 p = st;
    for (int i = 0; i < 4; i++) {
        if (i >= iterations) break;
        float fi = float(i);
        float nx = warpNoise3D(p * wFreq + vec2(fi * 5.2 + 1.7, fi * 1.3 + 13.7), z);
        float ny = warpNoise3D(p * wFreq + vec2(fi * 2.8 + 7.3, fi * 4.1 + 3.9), z);
        p += vec2(nx, ny) * disp;
    }
    return p;
}
#endif

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 res = fullResolution;
    if (res.x < 1.0) res = vec2(1024.0, 1024.0);
    vec2 st = (gl_FragCoord.xy + tileOffset) / res;
    // Center UVs so zoom scales from center, not corner
    st -= 0.5;
    st.x *= aspect;
    // Invert scale to match vnoise convention: higher scale = fewer cells (zoomed in)
    float freq = max(0.1, 100.0 / max(scale, 0.01));
    st *= freq;
    // Offset to keep noise coords positive (avoids hash artifacts at boundaries)
    st += 1000.0;
    
    // time is 0-1 representing position around circle for seamless looping
    // speed multiplies the time to control animation speed
    float timeAngle = time * speed * TAU;

    // Apply domain warp if enabled
#if DIMENSIONS == 2
    if (warpIterations > 0) {
        st = domainWarp2D(st, timeAngle, warpIterations, warpScale, warpIntensity);
    }
#else
    float zWarp = timeAngle / TAU * Z_PERIOD;
    if (warpIterations > 0) {
        st = domainWarp3D(st, zWarp, warpIterations, warpScale, warpIntensity);
    }
#endif

    float r, g, b;

#if DIMENSIONS == 2
    // 2D periodic noise (faster)
    r = fbm2D(st, timeAngle, 0.0, ridges);
    g = fbm2D(st, timeAngle, 0.333, ridges);
    b = fbm2D(st, timeAngle, 0.667, ridges);
#else
    // 3D cross-section noise (original)
    r = fbm3D(st, timeAngle, 0.0, ridges);
    g = fbm3D(st, timeAngle, 1.33, ridges);
    b = fbm3D(st, timeAngle, 2.67, ridges);
#endif
    
    vec3 col;
    if (colorMode == 0) {
        // Mono mode
        col = vec3(r);
    } else {
        // RGB mode
        col = vec3(r, g, b);
    }
    
    fragColor = vec4(col, 1.0);
}
`,wgsl:`// WGSL version \u2013 WebGPU
//
// DIMENSIONS is a compile-time const injected by the runtime via injectDefines.
// See synth/perlin/definition.js \`globals.dimensions.define\`. Picking 2D vs 3D
// at compile time lets the WGSL compiler dead-code-eliminate the unused
// implementation. The Params.dimensions field is left in place to preserve the
// uniform layout but is no longer read by the shader.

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

struct Params {
    resolution: vec2<f32>,
    aspect: f32,
    time: f32,
    scale: f32,
    seed: i32,
    octaves: i32,
    colorMode: i32,
    dimensions: i32,
    ridges: i32,
    speed: f32,
    warpIterations: i32,
    warpScale: f32,
    warpIntensity: f32,
    tileOffset: vec2<f32>,
    fullResolution: vec2<f32>,
    renderScale: f32,
}

@group(0) @binding(0) var<uniform> params: Params;

/* 3D gradient noise with quintic interpolation
   Animated using periodic z-axis for seamless looping
   2D output is a cross-section through 3D noise volume

   Also supports 2D periodic noise using time-animated gradients */

const TAU: f32 = 6.283185307179586;
const Z_PERIOD: f32 = 4.0;  // Period length in z-axis lattice units

// Integer lattice hashes: PCG over ivec3 inputs keeps WebGPU
// and WebGL2 bit-identical; the fold keeps negative cells unique.
fn foldIvec3(p: vec3<i32>) -> vec3<u32> {
    return vec3<u32>(
        select(u32(-p.x) * 2u + 1u, u32(p.x) * 2u, p.x >= 0),
        select(u32(-p.y) * 2u + 1u, u32(p.y) * 2u, p.y >= 0),
        select(u32(-p.z) * 2u + 1u, u32(p.z) * 2u, p.z >= 0)
    );
}

fn latticeHash(p: vec3<i32>, seed: i32, k: i32) -> f32 {
    var f = foldIvec3(p + vec3<i32>(seed));
    f.z = f.z ^ (u32(k) * 0x9E3779B9u);
    return nm_hash_to_unorm(nm_hash_uvec3(f));
}

// Gradient from hash - returns normalized 3D vector
fn grad3(p: vec3<i32>, seed: i32) -> vec3<f32> {
    // Generate independent gradient components - each component is [-1, 1]
    let g = vec3<f32>(
        latticeHash(p, seed, 0) * 2.0 - 1.0,
        latticeHash(p, seed, 1) * 2.0 - 1.0,
        latticeHash(p, seed, 2) * 2.0 - 1.0
    );

    return normalize(g);
}

// Quintic interpolation for smooth transitions
fn quintic(t: f32) -> f32 {
    return t * t * t * (t * (t * 6.0 - 15.0) + 10.0);
}

fn smoothlerp(x: f32, a: f32, b: f32) -> f32 {
    return a + quintic(x) * (b - a);
}

// Wrap z index for periodicity at lattice level
fn wrapZ(z: f32) -> f32 {
    return (z % Z_PERIOD + Z_PERIOD) % Z_PERIOD;
}

// 2D periodic grid function - gradient angle animates with time
fn grid2D(st: vec2<f32>, cell: vec2<f32>, timeAngle: f32, channelOffset: f32) -> f32 {
    let cellI = vec2<i32>(cell) + vec2<i32>(params.seed, params.seed);
    var angle: f32 = nm_hash_to_unorm(nm_hash_uvec3(foldIvec3(vec3<i32>(cellI, 1)))) * TAU;
    angle = angle + timeAngle + channelOffset * TAU;  // Animate gradient rotation
    let gradient = vec2<f32>(cos(angle), sin(angle));
    let dist = st - cell;
    return dot(gradient, dist);
}

// 2D periodic Perlin noise - time animates gradient angles for seamless loop
fn noise2D(st: vec2<f32>, timeAngle: f32, channelOffset: f32) -> f32 {
    let cell = floor(st);
    let f = fract(st);

    let tl = grid2D(st, cell, timeAngle, channelOffset);
    let tr = grid2D(st, vec2<f32>(cell.x + 1.0, cell.y), timeAngle, channelOffset);
    let bl = grid2D(st, vec2<f32>(cell.x, cell.y + 1.0), timeAngle, channelOffset);
    let br = grid2D(st, cell + 1.0, timeAngle, channelOffset);

    let upper = smoothlerp(f.x, tl, tr);
    let lower = smoothlerp(f.x, bl, br);
    let val = smoothlerp(f.y, upper, lower);

    return val;  // Returns -1..1
}

// 3D gradient noise - Perlin-style with quintic interpolation
// z-axis is periodic with period Z_PERIOD
fn noise3D(p: vec3<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);

    let u = vec3<f32>(quintic(f.x), quintic(f.y), quintic(f.z));

    // Wrap z indices for periodicity - gradients at z=0 and z=Z_PERIOD will match
    let iz0 = wrapZ(i.z);
    let iz1 = wrapZ(i.z + 1.0);
    let cellA = vec3<i32>(i32(i.x), i32(i.y), i32(iz0));
    let cellB = vec3<i32>(i32(i.x), i32(i.y), i32(iz1));

    // 8 corners of 3D cube with wrapped z
    let n000 = dot(grad3(cellA + vec3<i32>(0, 0, 0), params.seed), f - vec3<f32>(0.0, 0.0, 0.0));
    let n100 = dot(grad3(cellA + vec3<i32>(1, 0, 0), params.seed), f - vec3<f32>(1.0, 0.0, 0.0));
    let n010 = dot(grad3(cellA + vec3<i32>(0, 1, 0), params.seed), f - vec3<f32>(0.0, 1.0, 0.0));
    let n110 = dot(grad3(cellA + vec3<i32>(1, 1, 0), params.seed), f - vec3<f32>(1.0, 1.0, 0.0));
    let n001 = dot(grad3(cellB + vec3<i32>(0, 0, 0), params.seed), f - vec3<f32>(0.0, 0.0, 1.0));
    let n101 = dot(grad3(cellB + vec3<i32>(1, 0, 0), params.seed), f - vec3<f32>(1.0, 0.0, 1.0));
    let n011 = dot(grad3(cellB + vec3<i32>(0, 1, 0), params.seed), f - vec3<f32>(0.0, 1.0, 1.0));
    let n111 = dot(grad3(cellB + vec3<i32>(1, 1, 0), params.seed), f - vec3<f32>(1.0, 1.0, 1.0));

    let nx00 = mix(n000, n100, u.x);
    let nx10 = mix(n010, n110, u.x);
    let nx01 = mix(n001, n101, u.x);
    let nx11 = mix(n011, n111, u.x);

    let nxy0 = mix(nx00, nx10, u.y);
    let nxy1 = mix(nx01, nx11, u.y);

    return mix(nxy0, nxy1, u.z);
}

// FBM for 2D periodic noise. Centered octaves with an RMS weight norm keep
// the summed field's spread constant across octave counts.
fn fbm2D(st: vec2<f32>, timeAngle: f32, channelOffset: f32, ridgedMode: i32) -> f32 {
    let MAX_OCT: i32 = 8;
    var amplitude: f32 = 0.5;
    var frequency: f32 = 1.0;
    var sum: f32 = 0.0;
    var weightNormAcc: f32 = 0.0;
    var oct = params.octaves;
    if (oct < 1) { oct = 1; }

    for (var i: i32 = 0; i < MAX_OCT; i = i + 1) {
        if (i >= oct) { break; }
        var ps: vec2<f32> = st * frequency;
        if (ridgedMode == 1) {
            // ridges folds the sampling domain, not the field
            // values, so the ridged variant keeps the unridged value
            // distribution across seeds.
            ps = floor(ps) + (1.0 - abs(2.0 * fract(ps) - 1.0));
        }
        var n = noise2D(ps, timeAngle, channelOffset);  // -1..1
        n = clamp(n * 1.5, -1.0, 1.0);
        n = (n + 1.0) * 0.5;
        sum = sum + (n - 0.5) * amplitude;
        weightNormAcc = weightNormAcc + amplitude * amplitude;
        frequency = frequency * 2.0;
        amplitude = amplitude * 0.5;
    }
    return clamp(0.5 + sum / sqrt(max(weightNormAcc, 1e-12)), 0.0, 1.0);
}

// FBM using 3D noise with circular time for seamless looping
// 2D cross-section moves through 3D noise as time varies
// Centered octaves with an RMS weight norm keep the summed field's spread
// constant across octave counts.
fn fbm3D(st: vec2<f32>, timeAngle: f32, channelOffset: f32, ridgedMode: i32) -> f32 {
    let MAX_OCT: i32 = 8;
    var amplitude: f32 = 0.5;
    var frequency: f32 = 1.0;
    var sum: f32 = 0.0;
    var weightNormAcc: f32 = 0.0;
    var oct = params.octaves;
    if (oct < 1) { oct = 1; }

    // Linear time traversal with periodic z-axis
    // time goes 0->1, map to 0->Z_PERIOD for one complete loop
    let z = timeAngle / TAU * Z_PERIOD + channelOffset;

    for (var i: i32 = 0; i < MAX_OCT; i = i + 1) {
        if (i >= oct) { break; }
        var p = vec3<f32>(st * frequency, z);
        if (ridgedMode == 1) {
            // ridges folds the sampling domain, not the field
            // values, so the ridged variant keeps the unridged value
            // distribution across seeds.
            p = vec3<f32>(floor(p.xy) + (1.0 - abs(2.0 * fract(p.xy) - 1.0)), p.z);
        }
        var n = noise3D(p);  // -1..1
        // Scale up by ~1.5 to spread the gaussian-ish distribution
        // Perlin noise rarely hits +-1, so this expands the usable range
        n = clamp(n * 1.5, -1.0, 1.0);
        n = (n + 1.0) * 0.5;  // normalize to 0..1
        sum = sum + (n - 0.5) * amplitude;
        weightNormAcc = weightNormAcc + amplitude * amplitude;
        frequency = frequency * 2.0;
        amplitude = amplitude * 0.5;
    }
    return clamp(0.5 + sum / sqrt(max(weightNormAcc, 1e-12)), 0.0, 1.0);
}

// Single-octave warp noise helpers (cheap, no fbm)
fn warpNoise2D(p: vec2<f32>, timeAngle: f32) -> f32 {
    return noise2D(p, timeAngle, 0.0);
}

fn warpNoise3D(p: vec2<f32>, z: f32) -> f32 {
    return noise3D(vec3<f32>(p, z));
}

// Domain warp: iteratively displace coordinates using noise
fn domainWarp2D(st: vec2<f32>, timeAngle: f32, iterations: i32, wScale: f32, wIntensity: f32) -> vec2<f32> {
    let wFreq = max(0.1, 100.0 / max(wScale, 0.01));
    let disp = wIntensity * 0.02;
    var p = st;
    for (var i: i32 = 0; i < 4; i = i + 1) {
        if (i >= iterations) { break; }
        let fi = f32(i);
        let nx = warpNoise2D(p * wFreq + vec2<f32>(fi * 5.2 + 1.7, fi * 1.3 + 13.7), timeAngle);
        let ny = warpNoise2D(p * wFreq + vec2<f32>(fi * 2.8 + 7.3, fi * 4.1 + 3.9), timeAngle);
        p = p + vec2<f32>(nx, ny) * disp;
    }
    return p;
}

fn domainWarp3D(st: vec2<f32>, z: f32, iterations: i32, wScale: f32, wIntensity: f32) -> vec2<f32> {
    let wFreq = max(0.1, 100.0 / max(wScale, 0.01));
    let disp = wIntensity * 0.02;
    var p = st;
    for (var i: i32 = 0; i < 4; i = i + 1) {
        if (i >= iterations) { break; }
        let fi = f32(i);
        let nx = warpNoise3D(p * wFreq + vec2<f32>(fi * 5.2 + 1.7, fi * 1.3 + 13.7), z);
        let ny = warpNoise3D(p * wFreq + vec2<f32>(fi * 2.8 + 7.3, fi * 4.1 + 3.9), z);
        p = p + vec2<f32>(nx, ny) * disp;
    }
    return p;
}

@fragment
fn main(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
    var res = params.resolution;
    if (res.x < 1.0) { res = vec2<f32>(1024.0, 1024.0); }
    var st = (position.xy + params.tileOffset) / params.fullResolution;
    // Center UVs so zoom scales from center, not corner
    st = st - 0.5;
    st.x = st.x * params.aspect;
    // Invert scale to match vnoise convention: higher scale = fewer cells (zoomed in)
    let freq = max(0.1, 100.0 / max(params.scale, 0.01));
    st = st * freq;
    // Offset to keep noise coords positive (avoids hash artifacts at boundaries)
    st = st + 1000.0;

    // time is 0-1 representing position around circle for seamless looping
    // speed multiplies the time to control animation speed
    let timeAngle = params.time * params.speed * TAU;

    // Apply domain warp if enabled
    if (params.warpIterations > 0) {
        if (DIMENSIONS == 2) {
            st = domainWarp2D(st, timeAngle, params.warpIterations, params.warpScale, params.warpIntensity);
        } else {
            let z = timeAngle / TAU * Z_PERIOD;
            st = domainWarp3D(st, z, params.warpIterations, params.warpScale, params.warpIntensity);
        }
    }

    var r: f32;
    var g: f32;
    var b: f32;

    if (DIMENSIONS == 2) {
        // 2D periodic noise (faster)
        r = fbm2D(st, timeAngle, 0.0, params.ridges);
        g = fbm2D(st, timeAngle, 0.333, params.ridges);
        b = fbm2D(st, timeAngle, 0.667, params.ridges);
    } else {
        // 3D cross-section noise (original)
        r = fbm3D(st, timeAngle, 0.0, params.ridges);
        g = fbm3D(st, timeAngle, 1.33, params.ridges);
        b = fbm3D(st, timeAngle, 2.67, params.ridges);
    }

    var col: vec3<f32>;
    if (params.colorMode == 0) {
        // Mono mode
        col = vec3<f32>(r);
    } else {
        // RGB mode
        col = vec3<f32>(r, g, b);
    }

    return vec4<f32>(col, 1.0);
}
`}},r=`# perlin

Perlin-like noise with a periodic Z

## Description

Generates classic Perlin gradient noise with optional fractal octaves. Supports 2D and 3D dimensions with animated looping through the Z axis.

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| scale | float | 25 | 0-100 | - |
| octaves | int | 1 | 1-6 | - |
| colorMode | int | rgb | mono/rgb | Color mode |
| dimensions | int | 2 | 2-3 | - |
| ridges | boolean | false | - | - |
| warpIterations | int | 0 | 0-4 | Domain warp iterations (0 = off) |
| warpScale | float | 50 | 0-100 | Warp noise frequency |
| warpIntensity | float | 50 | 0-100 | Warp displacement amount |
| seed | int | 0 | 0-100 | - |
| speed | int | 1 | 0-5 | - |

## Notes

- **Domain warp** displaces coordinates using noise before computing the main perlin noise, creating organic swirling distortion
- Higher iterations produce more complex, folded patterns
- warpScale controls the frequency of the warp noise relative to the base noise
- warpIntensity controls how far coordinates are displaced

## Usage

\`\`\`
search synth

perlin()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(s).length>0){t.shaders||(t.shaders={});for(let[a,e]of Object.entries(s))t.shaders[a]={...e}}t&&r&&(t.help=r);var u="synth/perlin",d="synth",p="perlin",m=t;export{m as default,u as effectId,p as effectName,r as help,d as namespace};
