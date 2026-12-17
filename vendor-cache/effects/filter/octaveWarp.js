/* filter/octaveWarp */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Octave Warp",namespace:"filter",func:"octaveWarp",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"Per-octave noise warp distortion",tags:["distort"],globals:{freq:{type:"float",default:2,uniform:"frequency",min:1,max:10,step:.1,randMax:5,ui:{label:"scale",control:"slider"}},octaves:{type:"int",default:3,uniform:"octaves",min:1,max:5,step:1,ui:{label:"octaves",control:"slider"}},displacement:{type:"float",default:.2,uniform:"displacement",min:0,max:1,step:.01,randMax:.5,ui:{label:"displacement",control:"slider"}},speed:{type:"int",default:1,uniform:"speed",min:0,max:5,zero:0,ui:{label:"speed",control:"slider"}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,ui:{label:"seed",control:"slider"}},wrap:{type:"int",default:0,uniform:"wrap",choices:{mirror:0,repeat:1,clamp:2},ui:{label:"wrap",control:"dropdown"}},antialias:{type:"boolean",default:!0,uniform:"antialias",ui:{label:"antialias",control:"checkbox"}}},passes:[{name:"render",program:"octaveWarp",inputs:{inputTex:"inputTex"},uniforms:{frequency:"frequency",octaves:"octaves",displacement:"displacement",speed:"speed",seed:"seed",wrap:"wrap"},outputs:{fragColor:"outputTex"}}],tiling:"none",tilingReason:"warps input coordinates by resolution-proportional multi-octave UV offsets",loopLevel:"exact"});var s={octaveWarp:{glsl:`/*
 * Octave Warp - per-octave noise warp distortion
 * For each octave i, generates noise at frequency\xD72^i, uses it to
 * displace UV coordinates, samples input at displaced position.
 * Displacement decreases with each octave (displacement / 2^i).
 */

#ifdef GL_ES
precision highp float;
precision highp int;
#endif

uniform sampler2D inputTex;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float time;
uniform float frequency;
uniform float octaves;
uniform float displacement;
uniform float speed;
uniform float wrap;
uniform float seed;
uniform bool antialias;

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

// PCG PRNG: lattice hashes take integer cell indices so WebGL2 and
// WebGPU agree bit-for-bit; the fold keeps negative cells unique and
// the seed enters as an integer.
float hash21(ivec2 cell) {
    uvec3 folded = uvec3(
        uint(abs(cell.x)) * 2u + uint(cell.x < 0),
        uint(abs(cell.y)) * 2u + uint(cell.y < 0),
        uint(abs(int(seed)))
    );
    return float(nm_pcg3d(folded).x) / float(0xffffffffu);
}

float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);

    float a = hash21(ivec2(i));
    float b = hash21(ivec2(i) + ivec2(1, 0));
    float c = hash21(ivec2(i) + ivec2(0, 1));
    float d = hash21(ivec2(i) + ivec2(1, 1));

    return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

const float TAU = 6.28318530717959;

// Multi-octave noise for smoother results
// Uses circular path through noise space so t=0 and t=1 are seamless
// phase offsets the angle per octave, radius scales the circular path
float simplexNoise(vec2 p, float t, float phase, float radius) {
    float angle = t * TAU + phase;
    float cx = cos(angle) * radius;
    float cy = sin(angle) * radius;
    float n = noise(p + vec2(cx, cy));
    n += noise(p * 2.0 + vec2(-cy, cx) * 0.75) * 0.5;
    n += noise(p * 4.0 + vec2(cx, -cy) * 0.5) * 0.25;
    return n / 1.75;
}

float wrapFloat(float value, float limit, int mode) {
    if (limit <= 0.0) return 0.0;
    float norm = value / limit;
    if (mode == 0) {
        // Mirror
        norm = abs(mod(norm + 1.0, 2.0) - 1.0);
    } else if (mode == 1) {
        // Repeat
        norm = mod(norm, 1.0);
        if (norm < 0.0) norm += 1.0;
    } else {
        // Clamp
        norm = clamp(norm, 0.0, 1.0);
    }
    return norm * limit;
}

void main() {
    vec2 fullRes = fullResolution.x > 0.0 ? fullResolution : resolution;
    vec2 dims = fullRes;
    float width = dims.x;
    float height = dims.y;

    // Adjust frequency for aspect ratio
    float baseFreq = 11.0 - frequency;
    float aspect = width / height;
    vec2 freq = vec2(baseFreq);
    if (aspect > 1.0) {
        freq.y *= aspect;
    } else {
        freq.x /= aspect;
    }

    vec2 uv = (gl_FragCoord.xy + tileOffset) / fullRes;
    vec2 sampleCoord = uv * dims;

    int numOctaves = max(int(octaves), 1);
    float displaceBase = displacement;

    // Per-octave warping
    for (int octave = 1; octave <= 10; octave++) {
        if (octave > numOctaves) break;

        float multiplier = pow(2.0, float(octave));
        vec2 freqScaled = freq * 0.5 * multiplier;

        if (freqScaled.x >= width || freqScaled.y >= height) break;

        // Per-octave phase and radius break up uniform circular motion
        float phase = float(octave) * 2.399;  // golden angle
        float radius = 0.5 / sqrt(multiplier);

        // Compute reference angles from noise
        vec2 noiseCoord = (sampleCoord / dims) * freqScaled;
        float refX = simplexNoise(noiseCoord + vec2(17.0, 29.0), time * speed, phase, radius);
        float refY = simplexNoise(noiseCoord + vec2(23.0, 31.0), time * speed, phase, radius);

        // Convert to signed range
        refX = refX * 2.0 - 1.0;
        refY = refY * 2.0 - 1.0;

        // Calculate displacement (decreases with each octave)
        float displaceScale = displaceBase / multiplier;
        vec2 offset = vec2(refX * displaceScale * width, refY * displaceScale * height);

        sampleCoord += offset;
        sampleCoord = vec2(
            wrapFloat(sampleCoord.x, width, int(wrap)),
            wrapFloat(sampleCoord.y, height, int(wrap))
        );
    }

    vec2 finalUV = vec2(
        wrapFloat(sampleCoord.x, width, int(wrap)),
        wrapFloat(sampleCoord.y, height, int(wrap))
    ) / dims;
    if (antialias) {
        vec2 dx = dFdx(finalUV);
        vec2 dy = dFdy(finalUV);
        vec4 col = vec4(0.0);
        col += texture(inputTex, finalUV + dx * -0.375 + dy * -0.125);
        col += texture(inputTex, finalUV + dx *  0.125 + dy * -0.375);
        col += texture(inputTex, finalUV + dx *  0.375 + dy *  0.125);
        col += texture(inputTex, finalUV + dx * -0.125 + dy *  0.375);
        fragColor = col * 0.25;
    } else {
        fragColor = texture(inputTex, finalUV);
    }
}
`,wgsl:`/*
 * Octave Warp - per-octave noise warp distortion
 * For each octave i, generates noise at frequency\xD72^i, uses it to
 * displace UV coordinates, samples input at displaced position.
 * Displacement decreases with each octave (displacement / 2^i).
 */

struct Uniforms {
    frequency: f32,
    octaves: f32,
    displacement: f32,
    speed: f32,
    wrap: f32,
    seed: f32,
    antialias: i32,
    resolution: vec2<f32>,
    tileOffset: vec2<f32>,
    fullResolution: vec2<f32>,
}

@group(0) @binding(0) var inputSampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> uniforms: Uniforms;
@group(0) @binding(3) var<uniform> time: f32;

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

// PCG PRNG: lattice hashes take integer cell indices so WebGL2 and
// WebGPU agree bit-for-bit; the fold keeps negative cells unique and
// the seed enters as an integer.
fn hash21(cell: vec2<i32>) -> f32 {
    let folded = vec3<u32>(
        u32(abs(cell.x)) * 2u + u32(cell.x < 0),
        u32(abs(cell.y)) * 2u + u32(cell.y < 0),
        u32(abs(i32(uniforms.seed))),
    );
    return f32(nm_pcg3d(folded).x) / f32(0xffffffffu);
}

fn noise(p: vec2<f32>) -> f32 {
    let i = floor(p);
    let f = fract(p);
    let ff = f * f * (3.0 - 2.0 * f);

    let a = hash21(vec2<i32>(i));
    let b = hash21(vec2<i32>(i) + vec2<i32>(1, 0));
    let c = hash21(vec2<i32>(i) + vec2<i32>(0, 1));
    let d = hash21(vec2<i32>(i) + vec2<i32>(1, 1));

    return mix(mix(a, b, ff.x), mix(c, d, ff.x), ff.y);
}

const TAU: f32 = 6.28318530717959;

// Multi-octave noise - circular path through noise space so t=0 and t=1 are seamless
// phase offsets the angle per octave, radius scales the circular path
fn simplexNoise(p: vec2<f32>, t: f32, phase: f32, radius: f32) -> f32 {
    let angle = t * TAU + phase;
    let cx = cos(angle) * radius;
    let cy = sin(angle) * radius;
    var n = noise(p + vec2<f32>(cx, cy));
    n = n + noise(p * 2.0 + vec2<f32>(-cy, cx) * 0.75) * 0.5;
    n = n + noise(p * 4.0 + vec2<f32>(cx, -cy) * 0.5) * 0.25;
    return n / 1.75;
}

fn wrapFloat(value: f32, limit: f32, mode: i32) -> f32 {
    if (limit <= 0.0) {
        return 0.0;
    }
    let norm = value / limit;
    if (mode == 0) {
        // Mirror: abs(mod(norm + 1, 2) - 1)
        let m = (norm + 1.0) - floor((norm + 1.0) * 0.5) * 2.0;
        return abs(m - 1.0) * limit;
    } else if (mode == 1) {
        // Repeat
        return (norm - floor(norm)) * limit;
    }
    // Clamp
    return clamp(value, 0.0, limit);
}

@fragment
fn main(@builtin(position) pos: vec4<f32>) -> @location(0) vec4<f32> {
    let fullRes = select(uniforms.resolution, uniforms.fullResolution, uniforms.fullResolution.x > 0.0);
    let dims = fullRes;
    let width = dims.x;
    let height = dims.y;

    // Adjust frequency for aspect ratio
    let baseFreq = 11.0 - uniforms.frequency;
    let aspect = width / height;
    var freq = vec2<f32>(baseFreq);
    if (aspect > 1.0) {
        freq.y = freq.y * aspect;
    } else {
        freq.x = freq.x / aspect;
    }

    let uv = (pos.xy + uniforms.tileOffset) / fullRes;
    var sampleCoord = uv * dims;

    let numOctaves = max(i32(uniforms.octaves), 1);
    let displaceBase = uniforms.displacement;

    // Per-octave warping
    for (var octave: i32 = 1; octave <= 10; octave = octave + 1) {
        if (octave > numOctaves) {
            break;
        }

        let multiplier = pow(2.0, f32(octave));
        let freqScaled = freq * 0.5 * multiplier;

        if (freqScaled.x >= width || freqScaled.y >= height) {
            break;
        }

        // Per-octave phase and radius break up uniform circular motion
        let phase = f32(octave) * 2.399;  // golden angle
        let radius = 0.5 / sqrt(multiplier);

        // Compute reference angles from noise
        let noiseCoord = (sampleCoord / dims) * freqScaled;
        let refX = simplexNoise(noiseCoord + vec2<f32>(17.0, 29.0), time * uniforms.speed, phase, radius) * 2.0 - 1.0;
        let refY = simplexNoise(noiseCoord + vec2<f32>(23.0, 31.0), time * uniforms.speed, phase, radius) * 2.0 - 1.0;

        // Calculate displacement (decreases with each octave)
        let displaceScale = displaceBase / multiplier;
        let offset = vec2<f32>(refX * displaceScale * width, refY * displaceScale * height);

        sampleCoord = sampleCoord + offset;
        sampleCoord = vec2<f32>(
            wrapFloat(sampleCoord.x, width, i32(uniforms.wrap)),
            wrapFloat(sampleCoord.y, height, i32(uniforms.wrap)),
        );
    }

    let finalUV = vec2<f32>(
        wrapFloat(sampleCoord.x, width, i32(uniforms.wrap)),
        wrapFloat(sampleCoord.y, height, i32(uniforms.wrap)),
    ) / dims;
    if (uniforms.antialias != 0) {
        let dx = dpdx(finalUV);
        let dy = dpdy(finalUV);
        var col = vec4<f32>(0.0);
        col += textureSample(inputTex, inputSampler, finalUV + dx * -0.375 + dy * -0.125);
        col += textureSample(inputTex, inputSampler, finalUV + dx *  0.125 + dy * -0.375);
        col += textureSample(inputTex, inputSampler, finalUV + dx *  0.375 + dy *  0.125);
        col += textureSample(inputTex, inputSampler, finalUV + dx * -0.125 + dy *  0.375);
        return col * 0.25;
    } else {
        return textureSample(inputTex, inputSampler, finalUV);
    }
}
`}},r=`# octaveWarp

Per-octave noise warp distortion

## Description

For each octave, generates noise at increasing frequencies and uses it to displace UV coordinates. Displacement decreases with each octave, building up layered organic warping. Each octave animates with a unique phase and radius to avoid uniform circular motion.

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| freq | float | 2 | 1-10 | Noise frequency |
| octaves | int | 3 | 1-5 | Number of octaves |
| displacement | float | 0.2 | 0-1 | Displacement amount |
| speed | int | 1 | 0-5 | Animation speed |
| seed | int | 1 | 1-100 | Random seed for noise pattern |
| wrap | int | mirror | mirror/repeat/clamp | Edge wrapping |
| antialias | boolean | true | on/off | 4x rotated-grid supersampling |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .octaveWarp()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(s).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(s))t.shaders[a]={...n}}t&&r&&(t.help=r);var f="filter/octaveWarp",d="filter",p="octaveWarp",m=t;export{m as default,f as effectId,p as effectName,r as help,d as namespace};
