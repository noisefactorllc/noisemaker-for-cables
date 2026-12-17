/* synth/osc2d */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Osc2D",namespace:"synth",func:"osc2d",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"2D oscillator pattern",tags:["geometric"],globals:{oscType:{type:"member",default:"oscType.sine",enum:"oscType",uniform:"oscType",ui:{label:"osc type"}},freq:{type:"int",default:5,min:1,max:32,step:1,zero:1,uniform:"frequency",ui:{label:"freq"}},speed:{type:"int",default:4,min:0,max:10,zero:0,uniform:"speed",ui:{label:"speed"}},rotation:{type:"int",default:0,min:-180,max:180,step:1,uniform:"rotation",ui:{label:"rotation"}},seed:{type:"int",default:0,min:0,max:1e3,uniform:"seed",ui:{label:"seed",control:"slider",enabledBy:{param:"oscType",in:["oscType.noise1d","oscType.noise2d"]}}}},passes:[{name:"main",program:"osc2d",inputs:{},outputs:{color:"outputTex"}}],tiling:"exact",loopLevel:"exact"});var o={osc2d:{glsl:`#version 300 es
precision highp float;

uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float aspect;
uniform float time;
uniform int oscType;
uniform int frequency;
uniform float speed;
uniform float rotation;
uniform int seed;

out vec4 fragColor;

const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;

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

// Simple 1D hash for noise
float hash11(int p, int s) {
    return nm_hash_to_unorm(nm_hash_uvec2(uvec2(uint(p), uint(s))));
}

// Value noise 1D - tiles at integer frequency boundaries
float tilingNoise1D(float x, float freq, int s) {
    // x is in [0, 1] range, scale by frequency
    float p = x * freq;
    float i = floor(p);
    float f = fract(p);
    f = f * f * (3.0 - 2.0 * f);  // smoothstep
    
    // Wrap indices for seamless tiling
    float i0 = mod(i, freq);
    float i1 = mod(i + 1.0, freq);
    
    float a = hash11(int(i0), s);
    float b = hash11(int(i1), s);
    
    return mix(a, b, f);
}

// Periodic value function: h/t Etienne Jacob
// https://bleuje.github.io/tutorial2/
// Python: periodic_value(time, value) = normalized_sine((time - value) * tau)
float periodicValue(float t, float v) {
    return (sin((t - v) * TAU) + 1.0) * 0.5;
}

// Rotate 2D coordinates
vec2 rotate2D(vec2 p, float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return vec2(p.x * c - p.y * s, p.x * s + p.y * c);
}

// All oscillator functions return 0->1->0 over t=0..1
float oscSine(float t) {
    // Use half-cycle sine: 0->1->0 over t=0..1
    return sin(fract(t) * PI);
}

float oscLinear(float t) {
    // Triangle wave: 0->1->0 over t=0..1
    t = fract(t);
    return 1.0 - abs(t * 2.0 - 1.0);
}

float oscSawtooth(float t) {
    // Sawtooth: 0->1 over t=0..1
    return fract(t);
}

float oscSawtoothInv(float t) {
    // Inverted sawtooth: 1->0 over t=0..1
    return 1.0 - fract(t);
}

float oscSquare(float t) {
    // Square wave: 0 or 1
    return step(0.5, fract(t));
}

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 res = fullResolution;
    if (res.x < 1.0) res = vec2(1024.0, 1024.0);

    // Normalized coordinates
    vec2 st = (gl_FragCoord.xy + tileOffset) / res;
    
    // Center for rotation
    st -= 0.5;
    st.x *= aspect;
    
    // Apply rotation
    float rotRad = rotation * PI / 180.0;
    st = rotate2D(st, rotRad);
    
    // Spatial position in [0, 1] for noise sampling
    float spatialPos = st.y + 0.5;
    float freq = float(frequency);
    
    // The oscillator value is based on position along y-axis
    // frequency controls how many bands appear across the image
    // speed controls how fast the animation runs
    float spatialPhase = st.y * freq;
    float timePhase = time * speed;
    float t = spatialPhase + timePhase;
    
    float val;
    if (oscType == 0) {
        // Sine
        val = oscSine(t);
    } else if (oscType == 1) {
        // Linear (triangle)
        val = oscLinear(t);
    } else if (oscType == 2) {
        // Sawtooth
        val = oscSawtooth(t);
    } else if (oscType == 3) {
        // Sawtooth inverted
        val = oscSawtoothInv(t);
    } else if (oscType == 4) {
        // Square
        val = oscSquare(t);
    } else if (oscType == 5) {
        // noise1d - scrolling version of noise2d
        // At t=0, must match noise2d exactly
        // Then scrolls the pattern over time
        float scrollOffset = fract(time * speed);
        float scrolledPos = fract(spatialPos + scrollOffset);
        
        // Same computation as noise2d at t=0
        float timeNoise = tilingNoise1D(scrolledPos, freq, seed + 12345);
        float valueNoise = tilingNoise1D(scrolledPos, freq, seed);
        float scaledTime = periodicValue(0.0, timeNoise) * speed;
        val = periodicValue(scaledTime, valueNoise);
    } else {
        // noise2d (oscType == 6) - two-stage periodic
        // Python: scaled_time = periodic_value(time, time_noise) * speed
        //         result = periodic_value(scaled_time, value_noise)
        
        // Get noise values at this spatial position (same sampling as noise1d)
        float timeNoise = tilingNoise1D(spatialPos, freq, seed + 12345);
        float valueNoise = tilingNoise1D(spatialPos, freq, seed);
        
        // Two-stage periodic: time -> periodic -> scale -> periodic
        float scaledTime = periodicValue(time, timeNoise) * speed;
        val = periodicValue(scaledTime, valueNoise);
    }
    
    fragColor = vec4(vec3(val), 1.0);
}
`,wgsl:`// WGSL version \u2013 WebGPU
@group(0) @binding(0) var<uniform> resolution: vec2<f32>;
@group(0) @binding(1) var<uniform> aspect: f32;
@group(0) @binding(2) var<uniform> time: f32;
@group(0) @binding(3) var<uniform> oscType: i32;
@group(0) @binding(4) var<uniform> frequency: i32;
@group(0) @binding(5) var<uniform> speed: f32;
@group(0) @binding(6) var<uniform> rotation: f32;
@group(0) @binding(7) var<uniform> seed: i32;
@group(0) @binding(8) var<uniform> tileOffset: vec2<f32>;
@group(0) @binding(9) var<uniform> fullResolution: vec2<f32>;

const PI: f32 = 3.141592653589793;
const TAU: f32 = 6.283185307179586;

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

// Simple 1D hash for noise
fn hash11(p: i32, s: i32) -> f32 {
    return nm_hash_to_unorm(nm_hash_uvec2(vec2<u32>(u32(p), u32(s))));
}

// Value noise 1D - tiles at integer frequency boundaries
fn tilingNoise1D(x: f32, freq: f32, s: i32) -> f32 {
    // x is in [0, 1] range, scale by frequency
    let p = x * freq;
    let i = floor(p);
    var f = fract(p);
    f = f * f * (3.0 - 2.0 * f);  // smoothstep
    
    // Wrap indices for seamless tiling
    let i0 = i - freq * floor(i / freq);
    let i1 = (i + 1.0) - freq * floor((i + 1.0) / freq);
    
    let a = hash11(i32(i0), s);
    let b = hash11(i32(i1), s);
    
    return mix(a, b, f);
}

// Periodic value function: h/t Etienne Jacob
// https://bleuje.github.io/tutorial2/
// Python: periodic_value(time, value) = normalized_sine((time - value) * tau)
fn periodicValue(t: f32, v: f32) -> f32 {
    return (sin((t - v) * TAU) + 1.0) * 0.5;
}

// Rotate 2D coordinates
fn rotate2D(p: vec2<f32>, angle: f32) -> vec2<f32> {
    let s = sin(angle);
    let c = cos(angle);
    return vec2<f32>(p.x * c - p.y * s, p.x * s + p.y * c);
}

// All oscillator functions return 0->1->0 over t=0..1
fn oscSine(t: f32) -> f32 {
    // Use half-cycle sine: 0->1->0 over t=0..1
    return sin(fract(t) * PI);
}

fn oscLinear(t: f32) -> f32 {
    // Triangle wave: 0->1->0 over t=0..1
    let tf = fract(t);
    return 1.0 - abs(tf * 2.0 - 1.0);
}

fn oscSawtooth(t: f32) -> f32 {
    // Sawtooth: 0->1 over t=0..1
    return fract(t);
}

fn oscSawtoothInv(t: f32) -> f32 {
    // Inverted sawtooth: 1->0 over t=0..1
    return 1.0 - fract(t);
}

fn oscSquare(t: f32) -> f32 {
    // Square wave: 0 or 1
    return step(0.5, fract(t));
}

@fragment
fn main(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
    var res = fullResolution;
    if (res.x < 1.0) { res = vec2<f32>(1024.0, 1024.0); }
    
    // Normalized coordinates
    var st = (position.xy + tileOffset) / res;
    
    // Center for rotation
    st = st - 0.5;
    st.x = st.x * aspect;
    
    // Apply rotation
    let rotRad = rotation * PI / 180.0;
    st = rotate2D(st, rotRad);
    
    // Spatial position in [0, 1] for noise sampling
    let spatialPos = st.y + 0.5;
    let freq = f32(frequency);
    
    // The oscillator value is based on position along y-axis
    // frequency controls how many bands appear across the image
    // speed controls how fast the animation runs
    let spatialPhase = st.y * freq;
    let timePhase = time * speed;
    let t = spatialPhase + timePhase;
    
    var val: f32;
    if (oscType == 0) {
        // Sine
        val = oscSine(t);
    } else if (oscType == 1) {
        // Linear (triangle)
        val = oscLinear(t);
    } else if (oscType == 2) {
        // Sawtooth
        val = oscSawtooth(t);
    } else if (oscType == 3) {
        // Sawtooth inverted
        val = oscSawtoothInv(t);
    } else if (oscType == 4) {
        // Square
        val = oscSquare(t);
    } else if (oscType == 5) {
        // noise1d - scrolling version of noise2d
        // At t=0, must match noise2d exactly
        // Then scrolls the pattern over time
        let scrollOffset = fract(time * speed);
        let scrolledPos = fract(spatialPos + scrollOffset);
        
        // Same computation as noise2d at t=0
        let timeNoise = tilingNoise1D(scrolledPos, freq, seed + 12345);
        let valueNoise = tilingNoise1D(scrolledPos, freq, seed);
        let scaledTime = periodicValue(0.0, timeNoise) * speed;
        val = periodicValue(scaledTime, valueNoise);
    } else {
        // noise2d (oscType == 6) - two-stage periodic
        // Python: scaled_time = periodic_value(time, time_noise) * speed
        //         result = periodic_value(scaled_time, value_noise)
        
        // Get noise values at this spatial position (same sampling as noise1d)
        let timeNoise = tilingNoise1D(spatialPos, freq, seed + 12345);
        let valueNoise = tilingNoise1D(spatialPos, freq, seed);
        
        // Two-stage periodic: time -> periodic -> scale -> periodic
        let scaledTime = periodicValue(time, timeNoise) * speed;
        val = periodicValue(scaledTime, valueNoise);
    }
    
    return vec4<f32>(vec3<f32>(val), 1.0);
}
`}},a=`# osc2d

2D oscillator pattern

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| oscType | member | oscType.sine | - | - |
| freq | int | 5 | 1-32 | - |
| speed | int | 4 | 0-10 | - |
| rotation | int | 0 | -180-180 | - |
| seed | int | 0 | 0-1000 | Seed |

## Usage

\`\`\`
search synth

osc2d()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(o).length>0){t.shaders||(t.shaders={});for(let[s,n]of Object.entries(o))t.shaders[s]={...n}}t&&a&&(t.help=a);var f="synth/osc2d",p="synth",d="osc2d",h=t;export{h as default,f as effectId,d as effectName,a as help,p as namespace};
