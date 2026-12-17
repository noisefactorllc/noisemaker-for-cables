/* filter/snow */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Snow",namespace:"filter",func:"snow",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"TV snow/static noise",tags:["noise"],globals:{alpha:{type:"float",default:.5,uniform:"alpha",min:0,max:1,step:.01,zero:0,ui:{label:"alpha",control:"slider"}},pause:{type:"boolean",default:!1,uniform:"pause",ui:{label:"pause",control:"checkbox"}},density:{type:"float",default:75,uniform:"density",min:0,max:100,ui:{label:"density",control:"slider"}}},passes:[{name:"main",program:"snow",inputs:{inputTex:"inputTex"},uniforms:{alpha:"alpha",pause:"pause",density:"density"},outputs:{fragColor:"outputTex"}}],tiling:"exact"});var s={snow:{glsl:`#version 300 es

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

// Snow effect: blends animated static noise into the source image.

const uint CHANNEL_COUNT = 4u;
const float TAU = 6.283185307179586;
const vec3 TIME_SEED_OFFSETS = vec3(97.0, 57.0, 131.0);
const vec3 STATIC_SEED = vec3(37.0, 17.0, 53.0);
const vec3 LIMITER_SEED = vec3(113.0, 71.0, 193.0);


uniform sampler2D inputTex;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float alpha;
uniform float time;
uniform float pause;
uniform float density;

out vec4 fragColor;

uint as_u32(float value) {
    return uint(max(round(value), 0.0));
}

float clamp_01(float value) {
    return clamp(value, 0.0, 1.0);
}

float normalized_sine(float value) {
    return (sin(value) + 1.0) * 0.5;
}

float periodic_value(float time, float value) {
    return normalized_sine((time - value) * TAU);
}

// Static-noise hash: PCG3D over the integer global pixel cell with the
// float phase (the z coordinate) folded in as exact f32 bits, so WebGL2
// and WebGPU agree bit-for-bit; the fold keeps negative cells unique.
float snow_hash(ivec2 cell, uint phase_bits) {
    uvec3 folded = uvec3(
        uint(cell.x >= 0 ? cell.x * 2 : -cell.x * 2 + 1),
        uint(cell.y >= 0 ? cell.y * 2 : -cell.y * 2 + 1),
        phase_bits
    );
    return nm_hash_to_unorm(nm_pcg3d(folded).x);
}

float snow_noise(vec2 coord, float time, float speed, vec3 seed) {
    float phase = fract(time);
    float angle = phase * TAU;
    float z_base = cos(angle) * speed;
    ivec2 base_cell = ivec2(coord + seed.xy);
    float base_value = snow_hash(base_cell, floatBitsToUint(z_base + seed.z));

    if (speed == 0.0 || phase == 0.0) {
        return base_value;
    }

    vec3 time_seed = seed + TIME_SEED_OFFSETS;
    ivec2 time_cell = ivec2(coord + time_seed.xy);
    float time_value = snow_hash(time_cell, floatBitsToUint(1.0 + time_seed.z));
    float scaled_time = periodic_value(phase, time_value) * speed;
    float periodic = periodic_value(scaled_time, base_value);
    return clamp(periodic, 0.0, 1.0);
}

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    ivec2 coords = ivec2(int(gl_FragCoord.x), int(gl_FragCoord.y));
    vec4 texel = texelFetch(inputTex, coords, 0);

    float alphaVal = clamp(alpha, 0.0, 1.0);
    if (alphaVal == 0.0) {
        fragColor = texel;
        return;
    }

    vec2 pixelCoord = vec2(gl_FragCoord.x + tileOffset.x, gl_FragCoord.y + tileOffset.y);
    float timeVal = pause > 0.5 ? 0.0 : time;
    float speedVal = 100.0;

    float static_value = snow_noise(pixelCoord, timeVal, speedVal, STATIC_SEED);
    float limiter_value = snow_noise(pixelCoord, timeVal, speedVal, LIMITER_SEED);
    float d = max(density * 0.01, 0.0001);
    float exponent = (1.0 - d) / d;
    float limiter_mask = pow(min(limiter_value, 0.99), exponent) * alphaVal;

    vec3 static_color = vec3(static_value);
    vec3 mixed_rgb = mix(texel.xyz, static_color, vec3(limiter_mask));

    fragColor = vec4(mixed_rgb, texel.w);
}
`,wgsl:`// Snow effect: blends animated static noise into the source image.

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

const CHANNEL_COUNT : u32 = 4u;
const TAU : f32 = 6.283185307179586;
const TIME_SEED_OFFSETS : vec3<f32> = vec3<f32>(97.0, 57.0, 131.0);
const STATIC_SEED : vec3<f32> = vec3<f32>(37.0, 17.0, 53.0);
const LIMITER_SEED : vec3<f32> = vec3<f32>(113.0, 71.0, 193.0);

struct SnowParams {
    width : f32,
    height : f32,
    channels : f32,
    alpha : f32,
    time : f32,
    pause : f32,
    density : f32,
    _pad0 : f32,
    tileOffset : vec2<f32>,
};

@group(0) @binding(0) var inputTex : texture_2d<f32>;
@group(0) @binding(1) var<storage, read_write> output_buffer : array<f32>;
@group(0) @binding(2) var<uniform> params : SnowParams;

fn as_u32(value : f32) -> u32 {
    return u32(max(round(value), 0.0));
}

fn clamp_01(value : f32) -> f32 {
    return clamp(value, 0.0, 1.0);
}

fn write_pixel(base_index : u32, rgb : vec3<f32>, alpha : f32) {
    output_buffer[base_index + 0u] = rgb.x;
    output_buffer[base_index + 1u] = rgb.y;
    output_buffer[base_index + 2u] = rgb.z;
    output_buffer[base_index + 3u] = alpha;
}

fn normalized_sine(value : f32) -> f32 {
    return (sin(value) + 1.0) * 0.5;
}

fn periodic_value(time : f32, value : f32) -> f32 {
    return normalized_sine((time - value) * TAU);
}

// Static-noise hash: PCG3D over the integer global pixel cell with the
// float phase (the z coordinate) folded in as exact f32 bits, so WebGL2
// and WebGPU agree bit-for-bit; the fold keeps negative cells unique.
fn snow_hash(cell : vec2<i32>, phase_bits : u32) -> f32 {
    let folded : vec3<u32> = vec3<u32>(
        select(u32(-cell.x) * 2u + 1u, u32(cell.x) * 2u, cell.x >= 0),
        select(u32(-cell.y) * 2u + 1u, u32(cell.y) * 2u, cell.y >= 0),
        phase_bits
    );
    return nm_hash_to_unorm(nm_pcg3d(folded).x);
}

fn snow_noise(coord : vec2<f32>, time : f32, speed : f32, seed : vec3<f32>) -> f32 {
    let phase : f32 = fract(time);
    let angle : f32 = phase * TAU;
    let z_base : f32 = cos(angle) * speed;
    let base_cell : vec2<i32> = vec2<i32>(coord + seed.xy);
    let base_value : f32 = snow_hash(base_cell, bitcast<u32>(z_base + seed.z));

    if (speed == 0.0 || phase == 0.0) {
        return base_value;
    }

    let time_seed : vec3<f32> = seed + TIME_SEED_OFFSETS;
    let time_cell : vec2<i32> = vec2<i32>(coord + time_seed.xy);
    let time_value : f32 = snow_hash(time_cell, bitcast<u32>(1.0 + time_seed.z));
    let scaled_time : f32 = periodic_value(phase, time_value) * speed;
    let periodic : f32 = periodic_value(scaled_time, base_value);
    return clamp(periodic, 0.0, 1.0);
}

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid : vec3<u32>) {
    let width : u32 = max(as_u32(params.width), 1u);
    let height : u32 = max(as_u32(params.height), 1u);
    if (gid.x >= width || gid.y >= height) {
        return;
    }

    let alpha : f32 = clamp(params.alpha, 0.0, 1.0);
    let base_index : u32 = (gid.y * width + gid.x) * CHANNEL_COUNT;
    let coords : vec2<i32> = vec2<i32>(i32(gid.x), i32(gid.y));
    let texel : vec4<f32> = textureLoad(inputTex, coords, 0);

    if (alpha == 0.0) {
        write_pixel(base_index, texel.xyz, texel.w);
        return;
    }

    let coord : vec2<f32> = vec2<f32>(f32(gid.x) + 0.5 + params.tileOffset.x, f32(gid.y) + 0.5 + params.tileOffset.y);
    let time : f32 = select(params.time, 0.0, params.pause > 0.5);
    let speed : f32 = 100.0;

    let static_value : f32 = snow_noise(coord, time, speed, STATIC_SEED);
    let limiter_value : f32 = snow_noise(coord, time, speed, LIMITER_SEED);
    let d : f32 = max(params.density * 0.01, 0.0001);
    let exponent : f32 = (1.0 - d) / d;
    let limiter_mask : f32 = pow(min(limiter_value, 0.99), exponent) * alpha;

    let static_color : vec3<f32> = vec3<f32>(static_value);
    let mixed_rgb : vec3<f32> = mix(texel.xyz, static_color, vec3<f32>(limiter_mask));

    write_pixel(base_index, mixed_rgb, texel.w);
}
`}},o=`# snow

TV snow/static noise

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| alpha | float | 0.5 | 0-1 | Alpha |
| pause | boolean | false | - | Pause |
| density | float | 75 | 0-100 | Density |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .snow()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(s).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(s))t.shaders[a]={...n}}t&&o&&(t.help=o);var f="filter/snow",d="filter",_="snow",h=t;export{h as default,f as effectId,_ as effectName,o as help,d as namespace};
