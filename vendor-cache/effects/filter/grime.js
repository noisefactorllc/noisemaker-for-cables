/* filter/grime */
var s=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new s({name:"Grime",namespace:"filter",func:"grime",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"Grunge/grime texture overlay",tags:["noise"],globals:{strength:{type:"float",default:.5,uniform:"strength",min:0,max:1,step:.01,zero:0,ui:{label:"strength",control:"slider"}},seed:{type:"int",default:1,uniform:"seed",min:1,max:100,step:1,ui:{label:"seed",control:"slider"}}},passes:[{name:"main",program:"grime",inputs:{inputTex:"inputTex"},uniforms:{strength:"strength",seed:"seed"},outputs:{fragColor:"outputTex"}}],defaultProgram:`search filter, synth

solid(color: #ffffff)
 .grime(strength: 1)
.write(o0)`,tiling:"exact",loopLevel:"exact"});var a={grime:{glsl:`/*
 * Grime - dusty speckles and grime overlay
 *
 * Multi-octave noise with self-refraction, Chebyshev derivative,
 * dropout specks, and sparse noise blended to dirty the input.
 */

#ifdef GL_ES
precision highp float;
#endif

uniform sampler2D inputTex;
uniform vec2 resolution;
uniform vec2 fullResolution;
uniform vec2 tileOffset;
uniform float strength;
uniform float seed;

in vec2 v_texCoord;
out vec4 fragColor;

float clamp01(float v) {
    return clamp(v, 0.0, 1.0);
}

vec2 freq_for_shape(float freq, float w, float h) {
    if (w <= 0.0 || h <= 0.0) return vec2(freq);
    if (abs(w - h) < 0.5) return vec2(freq);
    if (h < w) return vec2(freq, freq * w / h);
    return vec2(freq * h / w, freq);
}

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
// the seed enters as exact f32 bits.
int lattice_fold(int v) {
    return v >= 0 ? v * 2 : -v * 2 + 1;
}

float hash21(ivec2 cell) {
    uvec3 folded = uvec3(uint(lattice_fold(cell.x)), uint(lattice_fold(cell.y)), 0u);
    return float(nm_pcg3d(folded).x) / float(0xffffffffu);
}

float hash31(ivec2 cell, uint seedBits) {
    uvec3 folded = uvec3(uint(lattice_fold(cell.x)), uint(lattice_fold(cell.y)), seedBits);
    return float(nm_pcg3d(folded).x) / float(0xffffffffu);
}

float fade(float t) {
    return t * t * (3.0 - 2.0 * t);
}

float value_noise(vec2 coord, float s) {
    vec2 cellf = floor(coord);
    vec2 f = fract(coord);
    ivec2 cell = ivec2(cellf);
    uint seedBits = floatBitsToUint(s);
    float tl = hash31(cell, seedBits);
    float tr = hash31(cell + ivec2(1, 0), seedBits);
    float bl = hash31(cell + ivec2(0, 1), seedBits);
    float br = hash31(cell + ivec2(1, 1), seedBits);
    vec2 st = vec2(fade(f.x), fade(f.y));
    return mix(mix(tl, tr, st.x), mix(bl, br, st.x), st.y);
}

vec2 seed_offset(float s) {
    float angle = s * 0.1375;
    float radius = 0.35 * (0.25 + 0.75 * sin(s * 1.37));
    return vec2(cos(angle), sin(angle)) * radius;
}

float simple_multires(vec2 uv, vec2 base_freq, float s) {
    vec2 freq = base_freq;
    float amp = 0.5;
    float total = 0.0;
    float accum = 0.0;

    for (int i = 0; i < 8; i++) {
        float os = s + float(i) * 37.11;
        vec2 off = seed_offset(os) / freq;
        accum += value_noise(uv * freq + off, os) * amp;
        total += amp;
        freq *= 2.0;
        amp *= 0.5;
    }

    return clamp01(accum / max(total, 0.001));
}

float refracted_field(vec2 uv, vec2 base_freq, vec2 px, float disp, float s) {
    float base_mask = simple_multires(uv, base_freq, s);
    float off_mask = simple_multires(fract(uv + 0.5), base_freq, s + 19.0);

    vec2 off_vec = vec2(
        (base_mask * 2.0 - 1.0) * disp * px.x,
        (off_mask * 2.0 - 1.0) * disp * px.y
    );
    return simple_multires(fract(uv + off_vec), base_freq, s + 41.0);
}

float chebyshev_gradient(vec2 uv, vec2 base_freq, vec2 px, float disp, float s) {
    vec2 ox = vec2(px.x, 0.0);
    vec2 oy = vec2(0.0, px.y);

    float r = refracted_field(fract(uv + ox), base_freq, px, disp, s);
    float l = refracted_field(fract(uv - ox), base_freq, px, disp, s);
    float u = refracted_field(fract(uv + oy), base_freq, px, disp, s);
    float d = refracted_field(fract(uv - oy), base_freq, px, disp, s);

    float dx = (r - l) * 0.5;
    float dy = (u - d) * 0.5;
    return clamp01(max(abs(dx), abs(dy)) * 4.0);
}

float exponential_noise(vec2 uv, vec2 freq, float s) {
    vec2 off = seed_offset(s + 7.0);
    return pow(clamp01(value_noise(uv * freq + off, s + 13.0)), 4.0);
}

float refracted_exponential(vec2 uv, vec2 freq, vec2 px, float disp, float s) {
    float base = exponential_noise(uv, freq, s);
    float ox = exponential_noise(uv, freq, s + 23.0);
    float oy = exponential_noise(fract(uv + 0.5), freq, s + 47.0);

    vec2 off_vec = vec2(
        (ox * 2.0 - 1.0) * disp * px.x,
        (oy * 2.0 - 1.0) * disp * px.y
    );
    float warped = exponential_noise(fract(uv + off_vec), freq, s + 59.0);
    return clamp01((base + warped) * 0.5);
}

void main() {
    vec2 tileSize = vec2(textureSize(inputTex, 0));
    vec2 globalCoord = v_texCoord * tileSize + tileOffset;
    vec2 globalUV = globalCoord / fullResolution;
    vec2 px = 1.0 / fullResolution;
    vec4 base_color = texture(inputTex, v_texCoord);

    float str = max(strength, 0.0);
    float s = seed;

    // Multi-octave noise mask, self-refracted
    vec2 freq_mask = freq_for_shape(5.0, fullResolution.x, fullResolution.y);
    float mask_refracted = refracted_field(globalUV, freq_mask, px, 1.0, s + 11.0);
    float mask_gradient = chebyshev_gradient(globalUV, freq_mask, px, 1.0, s + 11.0);
    float mask_value = clamp01(mix(mask_refracted, mask_gradient, 0.125));

    // Blend input with dark dust using squared mask
    float mask_power = clamp01(mask_value * mask_value * 0.4);
    vec3 dusty = mix(base_color.rgb, vec3(0.15), mask_power);

    // Speck overlay: dropout + exponential noise, refracted
    vec2 freq_specks = fullResolution * 0.1;
    float dropout = hash21(ivec2(floor(globalUV * fullResolution + vec2(s + 37.0, s * 1.37)))) < 0.4 ? 1.0 : 0.0;
    float specks_field = refracted_exponential(globalUV, freq_specks, px, 0.25, s + 71.0) * dropout;
    float trimmed = clamp01((specks_field - 0.3) / 0.7);
    float specks = 1.0 - sqrt(trimmed);

    // Sparse noise
    float sparse_mask = hash21(ivec2(floor(globalUV * fullResolution + vec2(s + 113.0, s + 171.0)))) < 0.25 ? 1.0 : 0.0;
    float sparse_noise = exponential_noise(globalUV, fullResolution, s + 131.0) * sparse_mask;

    // Combine
    dusty = mix(dusty, vec3(sparse_noise), 0.15);
    dusty *= specks;

    // Final blend: mix input toward dusty layer using mask * strength
    float blend_mask = clamp01(mask_value * str);
    vec3 final_rgb = mix(base_color.rgb, dusty, blend_mask);

    fragColor = vec4(clamp(final_rgb, 0.0, 1.0), base_color.a);
}`,wgsl:`/*
 * Grime - dusty speckles and grime overlay
 *
 * Multi-octave noise with self-refraction, Chebyshev derivative,
 * dropout specks, and sparse noise blended to dirty the input.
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

struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) uv: vec2<f32>,
}

@group(0) @binding(0) var u_sampler: sampler;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var<uniform> strength: f32;
@group(0) @binding(3) var<uniform> seed: f32;
@group(0) @binding(4) var<uniform> resolution: vec2<f32>;
@group(0) @binding(5) var<uniform> tileOffset: vec2<f32>;
@group(0) @binding(6) var<uniform> fullResolution: vec2<f32>;

fn clamp01(v: f32) -> f32 {
    return clamp(v, 0.0, 1.0);
}

fn freq_for_shape(freq: f32, w: f32, h: f32) -> vec2<f32> {
    if (w <= 0.0 || h <= 0.0) { return vec2<f32>(freq, freq); }
    if (abs(w - h) < 0.5) { return vec2<f32>(freq, freq); }
    if (h < w) { return vec2<f32>(freq, freq * w / h); }
    return vec2<f32>(freq * h / w, freq);
}

// PCG PRNG: lattice hashes take integer cell indices so WebGL2 and
// WebGPU agree bit-for-bit; the fold keeps negative cells unique and
// the seed enters as exact f32 bits.
fn lattice_fold(v: i32) -> u32 {
    return select(u32(-v) * 2u + 1u, u32(v) * 2u, v >= 0);
}

fn hash21(cell: vec2<i32>) -> f32 {
    let folded = vec3<u32>(lattice_fold(cell.x), lattice_fold(cell.y), 0u);
    return f32(nm_pcg3d(folded).x) / f32(0xffffffffu);
}

fn hash31(cell: vec2<i32>, seedBits: u32) -> f32 {
    let folded = vec3<u32>(lattice_fold(cell.x), lattice_fold(cell.y), seedBits);
    return f32(nm_pcg3d(folded).x) / f32(0xffffffffu);
}

fn fade(t: f32) -> f32 {
    return t * t * (3.0 - 2.0 * t);
}

fn value_noise(coord: vec2<f32>, s: f32) -> f32 {
    let cell = vec2<i32>(floor(coord));
    let f = fract(coord);
    let seedBits = bitcast<u32>(s);
    let tl = hash31(cell, seedBits);
    let tr = hash31(cell + vec2<i32>(1, 0), seedBits);
    let bl = hash31(cell + vec2<i32>(0, 1), seedBits);
    let br = hash31(cell + vec2<i32>(1, 1), seedBits);
    let st = vec2<f32>(fade(f.x), fade(f.y));
    return mix(mix(tl, tr, st.x), mix(bl, br, st.x), st.y);
}

fn seed_offset(s: f32) -> vec2<f32> {
    let angle = s * 0.1375;
    let radius = 0.35 * (0.25 + 0.75 * sin(s * 1.37));
    return vec2<f32>(cos(angle), sin(angle)) * radius;
}

fn simple_multires(uv: vec2<f32>, base_freq: vec2<f32>, s: f32) -> f32 {
    var freq = base_freq;
    var amp: f32 = 0.5;
    var total: f32 = 0.0;
    var accum: f32 = 0.0;

    for (var i: u32 = 0u; i < 8u; i = i + 1u) {
        let os = s + f32(i) * 37.11;
        let off = seed_offset(os) / freq;
        accum = accum + value_noise(uv * freq + off, os) * amp;
        total = total + amp;
        freq = freq * 2.0;
        amp = amp * 0.5;
    }

    return clamp01(accum / max(total, 0.001));
}

fn refracted_field(uv: vec2<f32>, base_freq: vec2<f32>, px: vec2<f32>, disp: f32, s: f32) -> f32 {
    let base_mask = simple_multires(uv, base_freq, s);
    let off_mask = simple_multires(fract(uv + vec2<f32>(0.5, 0.5)), base_freq, s + 19.0);

    let off_vec = vec2<f32>(
        (base_mask * 2.0 - 1.0) * disp * px.x,
        (off_mask * 2.0 - 1.0) * disp * px.y,
    );
    return simple_multires(fract(uv + off_vec), base_freq, s + 41.0);
}

fn chebyshev_gradient(uv: vec2<f32>, base_freq: vec2<f32>, px: vec2<f32>, disp: f32, s: f32) -> f32 {
    let ox = vec2<f32>(px.x, 0.0);
    let oy = vec2<f32>(0.0, px.y);

    let r = refracted_field(fract(uv + ox), base_freq, px, disp, s);
    let l = refracted_field(fract(uv - ox), base_freq, px, disp, s);
    let u = refracted_field(fract(uv + oy), base_freq, px, disp, s);
    let d = refracted_field(fract(uv - oy), base_freq, px, disp, s);

    let dx = (r - l) * 0.5;
    let dy = (u - d) * 0.5;
    return clamp01(max(abs(dx), abs(dy)) * 4.0);
}

fn exponential_noise(uv: vec2<f32>, freq: vec2<f32>, s: f32) -> f32 {
    let off = seed_offset(s + 7.0);
    return pow(clamp01(value_noise(uv * freq + off, s + 13.0)), 4.0);
}

fn refracted_exponential(uv: vec2<f32>, freq: vec2<f32>, px: vec2<f32>, disp: f32, s: f32) -> f32 {
    let base = exponential_noise(uv, freq, s);
    let ox = exponential_noise(uv, freq, s + 23.0);
    let oy = exponential_noise(fract(uv + vec2<f32>(0.5, 0.5)), freq, s + 47.0);

    let off_vec = vec2<f32>(
        (ox * 2.0 - 1.0) * disp * px.x,
        (oy * 2.0 - 1.0) * disp * px.y,
    );
    let warped = exponential_noise(fract(uv + off_vec), freq, s + 59.0);
    return clamp01((base + warped) * 0.5);
}

@fragment
fn main(input: VertexOutput) -> @location(0) vec4<f32> {
    let dims = max(resolution, vec2<f32>(1.0, 1.0));
    // Frame coordinates as the GLSL's gl_FragCoord / resolution; the default
    // vertex uv has a bottom-left origin, which flipped the output.
    let uv = input.position.xy / dims;
    let tileSize = vec2<f32>(textureDimensions(inputTex, 0));
    let globalCoord = uv * tileSize + tileOffset;
    let globalUV = globalCoord / fullResolution;
    let px = 1.0 / fullResolution;
    let base_color = textureSample(inputTex, u_sampler, uv);

    let str = max(strength, 0.0);
    let s = seed;

    // Multi-octave noise mask, self-refracted
    let freq_mask = freq_for_shape(5.0, fullResolution.x, fullResolution.y);
    let mask_refracted = refracted_field(globalUV, freq_mask, px, 1.0, s + 11.0);
    let mask_gradient = chebyshev_gradient(globalUV, freq_mask, px, 1.0, s + 11.0);
    let mask_value = clamp01(mix(mask_refracted, mask_gradient, 0.125));

    // Blend input with dark dust using squared mask
    let mask_power = clamp01(mask_value * mask_value * 0.4);
    var dusty = mix(base_color.rgb, vec3<f32>(0.15), mask_power);

    // Speck overlay: dropout + exponential noise, refracted
    let freq_specks = fullResolution * 0.1;
    let dropout = select(0.0, 1.0, hash21(vec2<i32>(floor(globalUV * fullResolution + vec2<f32>(s + 37.0, s * 1.37)))) < 0.4);
    let specks_field = refracted_exponential(globalUV, freq_specks, px, 0.25, s + 71.0) * dropout;
    let trimmed = clamp01((specks_field - 0.3) / 0.7);
    let specks = 1.0 - sqrt(trimmed);

    // Sparse noise
    let sparse_mask = select(0.0, 1.0, hash21(vec2<i32>(floor(globalUV * fullResolution + vec2<f32>(s + 113.0, s + 171.0)))) < 0.25);
    let sparse_noise = exponential_noise(globalUV, fullResolution, s + 131.0) * sparse_mask;

    // Combine
    dusty = mix(dusty, vec3<f32>(sparse_noise), 0.15);
    dusty = dusty * specks;

    // Final blend: mix input toward dusty layer using mask * strength
    let blend_mask = clamp01(mask_value * str);
    let final_rgb = mix(base_color.rgb, dusty, blend_mask);

    return vec4<f32>(clamp(final_rgb, vec3<f32>(0.0), vec3<f32>(1.0)), base_color.a);
}
`}},i=`# grime

Grunge/grime texture overlay

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| strength | float | 0.5 | 0-1 | Effect strength |
| seed | int | 1 | 1-100 | Random seed |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .grime()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(a))t.shaders[r]={...n}}t&&i&&(t.help=i);var c="filter/grime",d="filter",v="grime",p=t;export{p as default,c as effectId,v as effectName,i as help,d as namespace};
