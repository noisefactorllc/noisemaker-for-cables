/* synth/gabor */
var i=class{constructor(e={}){this.state={},this.uniforms={};let n=e&&typeof e=="object"?e:{};n.name&&(this.name=n.name),n.namespace&&(this.namespace=n.namespace),n.func&&(this.func=n.func),n.description&&(this.description=n.description),n.tags&&(this.tags=n.tags),n.globals&&(this.globals=n.globals),n.passes&&(this.passes=n.passes),n.textures&&(this.textures=n.textures),n.textures3d&&(this.textures3d=n.textures3d),n.shaders&&(this.shaders=n.shaders),n.externalTexture&&(this.externalTexture=n.externalTexture),n.externalMesh&&(this.externalMesh=n.externalMesh),n.builtinMeshes&&(this.builtinMeshes=n.builtinMeshes),n.outputTex&&(this.outputTex=n.outputTex),n.outputTex3d&&(this.outputTex3d=n.outputTex3d),n.outputGeo&&(this.outputGeo=n.outputGeo),n.outputXyz&&(this.outputXyz=n.outputXyz),n.outputVel&&(this.outputVel=n.outputVel),n.outputRgba&&(this.outputRgba=n.outputRgba),n.cooperatingGroups&&(this.cooperatingGroups=n.cooperatingGroups),n.uniformLayout&&(this.uniformLayout=n.uniformLayout),n.uniformLayouts&&(this.uniformLayouts=n.uniformLayouts),n.paramAliases&&(this.paramAliases=n.paramAliases),n.openCategories&&(this.openCategories=n.openCategories),n.defaultProgram&&(this.defaultProgram=n.defaultProgram),n.hidden&&(this.hidden=!0),n.deprecatedBy&&(this.deprecatedBy=n.deprecatedBy),n.tiling!==void 0&&(this.tiling=n.tiling),n.tilingReason!==void 0&&(this.tilingReason=n.tilingReason),n.samplingRadius!==void 0&&(this.samplingRadius=n.samplingRadius),n.loopLevel!==void 0&&(this.loopLevel=n.loopLevel),typeof n.starter=="boolean"&&Object.defineProperty(this,"starter",{value:n.starter,writable:!0,configurable:!0,enumerable:!1}),n.onInit&&(this._configOnInit=n.onInit),n.onUpdate&&(this._configOnUpdate=n.onUpdate),n.onDestroy&&(this._configOnDestroy=n.onDestroy),n.asyncInit&&(this._configAsyncInit=n.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(e){return this._configOnUpdate?this._configOnUpdate.call(this,e):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(e){return this._configAsyncInit?this._configAsyncInit.call(this,e):Promise.resolve()}};var t=new i({name:"Gabor",namespace:"synth",func:"gabor",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"Anisotropic bandlimited noise via sparse Gabor convolution",tags:["noise"],globals:{scale:{type:"float",default:75,uniform:"scale",min:1,max:100,ui:{label:"scale",control:"slider"}},orientation:{type:"float",default:0,uniform:"orientation",min:-180,max:180,ui:{label:"orientation",control:"slider"}},bandwidth:{type:"float",default:75,uniform:"bandwidth",min:1,max:100,ui:{label:"bandwidth",control:"slider"}},isotropy:{type:"float",default:0,uniform:"isotropy",min:0,max:100,ui:{label:"isotropy",control:"slider"}},density:{type:"int",default:3,uniform:"density",min:1,max:8,randMax:5,ui:{label:"density",control:"slider"}},octaves:{type:"int",default:1,uniform:"octaves",min:1,max:5,ui:{label:"octaves",control:"slider"}},speed:{type:"int",default:1,uniform:"speed",min:0,max:5,zero:0,ui:{label:"speed",control:"slider"}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,ui:{label:"seed",control:"slider"}}},passes:[{name:"render",program:"gabor",outputs:{fragColor:"outputTex"}}],uniformLayout:{resolution:{slot:0,components:"xy"},time:{slot:0,components:"z"},seed:{slot:0,components:"w"},scale:{slot:1,components:"x"},orientation:{slot:1,components:"y"},bandwidth:{slot:1,components:"z"},isotropy:{slot:1,components:"w"},density:{slot:2,components:"x"},octaves:{slot:2,components:"y"},speed:{slot:2,components:"z"},tileOffset:{slot:3,components:"xy"},fullResolution:{slot:3,components:"zw"}},tiling:"exact",loopLevel:"exact"});var s={gabor:{glsl:`/*
 * Gabor noise \u2014 sparse convolution of anisotropic Gabor kernels.
 * Each grid cell scatters random impulse points; the final value is the sum
 * of Gabor kernel contributions from the 3\xD73 cell neighborhood.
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

// Integer PCG PRNG: lattice hashes take ivec3 inputs so WebGL2
// and WebGPU agree bit-for-bit; the fold keeps negative cells unique.
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float time;
uniform float seed;
uniform float scale;
uniform float orientation;
uniform float bandwidth;
uniform float isotropy;
uniform float density;
uniform float octaves;
uniform float speed;
out vec4 fragColor;

#define PI 3.14159265359
#define TAU 6.28318530718

// Integer PCG PRNG: lattice hashes take ivec3 inputs so WebGL2
// and WebGPU agree bit-for-bit; the fold keeps negative cells unique.
vec3 prng_i32(ivec3 p) {
    uvec3 folded = uvec3(
        p.x >= 0 ? uint(p.x) * 2u : uint(-p.x) * 2u + 1u,
        p.y >= 0 ? uint(p.y) * 2u : uint(-p.y) * 2u + 1u,
        p.z >= 0 ? uint(p.z) * 2u : uint(-p.z) * 2u + 1u
    );
    return vec3(nm_pcg3d(folded)) / float(0xffffffffu);
}

float map(float value, float inMin, float inMax, float outMin, float outMax) {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

// Sum Gabor kernels from 3\xD73 cell neighborhood
float gaborNoise(vec2 st, float freq, float sigma, float baseAngle, float iso, int impulses, float t, int seedO) {
    vec2 cell = floor(st);
    vec2 frac = fract(st);
    ivec2 cellI = ivec2(cell);
    float sum = 0.0;

    for (int dy = -1; dy <= 1; dy++) {
        for (int dx = -1; dx <= 1; dx++) {
            vec2 neighbor = vec2(float(dx), float(dy));
            ivec2 cellId = cellI + ivec2(dx, dy);

            for (int k = 0; k < 8; k++) {
                if (k >= impulses) break;

                // Random impulse position and properties
                vec3 r1 = prng_i32(ivec3(cellId, seedO + k * 7));
                vec3 r2 = prng_i32(ivec3(seedO + k * 13, cellId));

                vec2 impulsePos = r1.xy;
                // Animate with time*TAU for clean 0-1 looping
                impulsePos += vec2(sin(t + r2.x * TAU), cos(t + r2.y * TAU)) * 0.15;

                vec2 delta = neighbor + impulsePos - frac;

                // Per-impulse orientation: blend between fixed angle and random
                float angle = mix(baseAngle, r2.z * TAU, iso);
                vec2 dir = vec2(cos(angle), sin(angle));

                // Random weight \xB11
                float weight = r1.z < 0.5 ? -1.0 : 1.0;

                float envelope = exp(-dot(delta, delta) / (2.0 * sigma * sigma));
                float phase = TAU * freq * dot(dir, delta);
                sum += weight * envelope * cos(phase);
            }
        }
    }
    return sum;
}

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 st = globalCoord / fullResolution.y;

    float freq = map(scale, 1.0, 100.0, 20.0, 1.0);
    float sigma = map(bandwidth, 1.0, 100.0, 0.05, 0.35);
    float baseAngle = orientation * PI / 180.0;
    float iso = isotropy / 100.0;
    int impulses = int(density);
    int oct = int(octaves);
    int seedI = int(seed);
    float spd = floor(speed);
    float t = time * TAU * spd;

    vec2 p = st * freq;

    // Fractal octave summation. Centered per-octave kernels with an RMS weight
    // norm keep the summed distribution's spread constant across octave counts.
    float value = 0.0;
    float weightNormAcc = 0.0;
    float amplitude = 1.0;
    vec2 pOct = p;

    for (int i = 0; i < 5; i++) {
        if (i >= oct) break;
        float octFreq = 1.0 + float(i) * 0.5;
        float octSigma = sigma / (1.0 + float(i) * 0.5);
        float fi = float(i);
        value += amplitude * gaborNoise(pOct, octFreq, octSigma, baseAngle, iso, impulses, t + fi * 3.7, seedI + i * 17);
        weightNormAcc += amplitude * amplitude;
        amplitude *= 0.5;
        pOct *= 2.0;
    }
    value /= sqrt(max(weightNormAcc, 1e-12));

    float n = 1.0 / (1.0 + exp(-value * 3.0));
    fragColor = vec4(vec3(n), 1.0);
}
`,wgsl:`/*
 * Gabor noise \u2014 sparse convolution of anisotropic Gabor kernels.
 * Each grid cell scatters random impulse points; the final value is the sum
 * of Gabor kernel contributions from the 3\xD73 cell neighborhood.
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

const PI: f32 = 3.14159265359;
const TAU: f32 = 6.28318530718;

// Integer PCG PRNG: lattice hashes take vec3<i32> inputs so
// WebGL2 and WebGPU agree bit-for-bit; the fold keeps negative cells unique.
fn prng_i32(p: vec3<i32>) -> vec3<f32> {
    let folded = vec3<u32>(
        select(u32(-p.x) * 2u + 1u, u32(p.x) * 2u, p.x >= 0),
        select(u32(-p.y) * 2u + 1u, u32(p.y) * 2u, p.y >= 0),
        select(u32(-p.z) * 2u + 1u, u32(p.z) * 2u, p.z >= 0)
    );
    return vec3<f32>(nm_pcg3d(folded)) / f32(0xffffffffu);
}

fn map(value: f32, inMin: f32, inMax: f32, outMin: f32, outMax: f32) -> f32 {
    return outMin + (outMax - outMin) * (value - inMin) / (inMax - inMin);
}

fn gaborNoise(st: vec2<f32>, freq: f32, sigma: f32, baseAngle: f32, iso: f32, impulses: i32, t: f32, seedO: i32) -> f32 {
    let cell = floor(st);
    let fr = fract(st);
    let cellI = vec2<i32>(cell);
    var sum = 0.0;

    for (var dy: i32 = -1; dy <= 1; dy = dy + 1) {
        for (var dx: i32 = -1; dx <= 1; dx = dx + 1) {
            let neighbor = vec2<f32>(f32(dx), f32(dy));
            let cellId = cellI + vec2<i32>(dx, dy);

            for (var k: i32 = 0; k < 8; k = k + 1) {
                if (k >= impulses) { break; }

                // Random impulse position and properties
                let r1 = prng_i32(vec3<i32>(cellId, seedO + k * 7));
                let r2 = prng_i32(vec3<i32>(seedO + k * 13, cellId));

                var impulsePos = r1.xy;
                impulsePos = impulsePos + vec2<f32>(sin(t + r2.x * TAU), cos(t + r2.y * TAU)) * 0.15;

                let delta = neighbor + impulsePos - fr;

                let angle = mix(baseAngle, r2.z * TAU, iso);
                let dir = vec2<f32>(cos(angle), sin(angle));

                var weight = 1.0;
                if (r1.z < 0.5) { weight = -1.0; }

                let envelope = exp(-dot(delta, delta) / (2.0 * sigma * sigma));
                let phase = TAU * freq * dot(dir, delta);
                sum = sum + weight * envelope * cos(phase);
            }
        }
    }
    return sum;
}

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let resolution = uniforms.data[0].xy;
    let time = uniforms.data[0].z;
    let seed = uniforms.data[0].w;

    let scale = uniforms.data[1].x;
    let orientation = uniforms.data[1].y;
    let bandwidth = uniforms.data[1].z;
    let isotropy = uniforms.data[1].w;

    let density = uniforms.data[2].x;
    let octaves = uniforms.data[2].y;
    let speed = uniforms.data[2].z;
    let tileOffset = uniforms.data[3].xy;
    let fullResolution = uniforms.data[3].zw;
    var st = (pos.xy + tileOffset) / fullResolution.y;

    let freq = map(scale, 1.0, 100.0, 20.0, 1.0);
    let sigma = map(bandwidth, 1.0, 100.0, 0.05, 0.35);
    let baseAngle = orientation * PI / 180.0;
    let iso = isotropy / 100.0;
    let impulses = i32(density);
    let oct = i32(octaves);
    let seedI = i32(seed);
    let spd = floor(speed);
    let t = time * TAU * spd;

    var p = st * freq;

    // Fractal octave summation. Centered per-octave kernels with an RMS weight
    // norm keep the summed distribution's spread constant across octave counts.
    var value = 0.0;
    var weightNormAcc = 0.0;
    var amplitude = 1.0;
    var pOct = p;

    for (var i: i32 = 0; i < 5; i = i + 1) {
        if (i >= oct) { break; }
        let octFreq = 1.0 + f32(i) * 0.5;
        let octSigma = sigma / (1.0 + f32(i) * 0.5);
        let fi = f32(i);
        value = value + amplitude * gaborNoise(pOct, octFreq, octSigma, baseAngle, iso, impulses, t + fi * 3.7, seedI + i * 17);
        weightNormAcc = weightNormAcc + amplitude * amplitude;
        amplitude = amplitude * 0.5;
        pOct = pOct * 2.0;
    }
    value = value / sqrt(max(weightNormAcc, 1e-12));

    let n = 1.0 / (1.0 + exp(-value * 3.0));
    return vec4<f32>(vec3<f32>(n), 1.0);
}
`}},a=`# gabor

Anisotropic bandlimited noise via sparse Gabor convolution

## Description

Generates procedural noise by scattering Gabor kernels (windowed cosines) across a grid. Unlike isotropic noise generators, Gabor noise supports directional control, making it suitable for wood grain, fabric, flowing water, brushed metal, and other oriented textures.

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| scale | float | 75 | 1-100 | Spatial frequency of the noise |
| orientation | float | 0 | -180-180 | Dominant grain direction in degrees |
| bandwidth | float | 75 | 1-100 | Kernel width \u2014 lower values give sharper, more defined patterns |
| isotropy | float | 0 | 0-100 | 0 = fully directional, 100 = random orientations per kernel |
| density | int | 3 | 1-8 | Number of impulse points per grid cell |
| octaves | int | 1 | 1-5 | Fractal layering \u2014 each octave adds finer detail |
| speed | int | 1 | 0-5 | Animation rate (0 = frozen) |
| seed | int | 1 | 1-100 | Randomization seed |

## Notes

- **Orientation** is the key differentiator from other noise types \u2014 it controls the dominant direction of the pattern
- **Isotropy** at 0 gives strongly directional patterns; at 100 each kernel picks a random angle, producing noise closer to standard isotropic noise
- **Density** increases the number of kernels per cell \u2014 higher values give smoother, more filled results but cost more to compute
- **Octaves** layer noise at increasing frequencies, adding fine detail on top of coarser structure

## Usage

\`\`\`
search synth

gabor()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(s).length>0){t.shaders||(t.shaders={});for(let[o,e]of Object.entries(s))t.shaders[o]={...e}}t&&a&&(t.help=a);var f="synth/gabor",d="synth",p="gabor",m=t;export{m as default,f as effectId,p as effectName,a as help,d as namespace};
