/* filter/crt */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"CRT",namespace:"filter",func:"crt",includes:["shared/hash.glsl","shared/hash.wgsl"],description:"CRT monitor simulation",tags:["distort"],globals:{alpha:{type:"float",default:.5,uniform:"alpha",min:0,max:1,step:.01,zero:0,ui:{label:"alpha",control:"slider"}},speed:{type:"float",default:1,uniform:"speed",min:0,max:5,step:.1,ui:{label:"speed",control:"slider"}},seed:{type:"int",default:1,min:1,max:100,step:1,uniform:"seed",ui:{label:"seed",control:"slider"}}},passes:[{name:"main",program:"crt",inputs:{inputTex:"inputTex"},uniforms:{alpha:"alpha",speed:"speed",seed:"seed"},outputs:{fragColor:"outputTex"}}],tiling:"none",tilingReason:"applies resolution-proportional horizontal aberration across the full frame"});var s={crt:{glsl:`#version 300 es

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

// CRT effect - faithful port of Python implementation
// Applies scanlines, lens warp, chromatic aberration, hue shift, saturation boost, and vignette

const float PI = 3.14159265358979323846;
const float TAU = 6.28318530717958647692;
const float INV_THREE = 0.3333333333333333;


uniform sampler2D inputTex;
uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float time;
uniform float speed;
uniform int seed;
uniform float alpha;
uniform float renderScale;

uint as_u32(float value) {
    return uint(max(value, 0.0));
}

float clamp01(float value) {
    return clamp(value, 0.0, 1.0);
}

vec2 freq_for_shape(float base_freq, float width, float height) {
    float freq = max(base_freq, 1.0);
    float width_safe = max(width, 1.0);
    float height_safe = max(height, 1.0);

    if (abs(width_safe - height_safe) < 1e-5) {
        return vec2(freq, freq);
    }

    if (height_safe < width_safe) {
        float scaled = floor(freq * width_safe / height_safe);
        return vec2(freq, max(scaled, 1.0));
    }

    float scaled = floor(freq * height_safe / width_safe);
    return vec2(max(scaled, 1.0), freq);
}

float normalized_sine(float value) {
    return sin(value) * 0.5 + 0.5;
}

float periodic_value(float time, float value) {
    return normalized_sine((time - value) * TAU);
}

vec3 mod289_vec3(vec3 x) {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 mod289_vec4(vec4 x) {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
}

vec4 permute(vec4 x) {
    return mod289_vec4(((x * 34.0) + 1.0) * x);
}

vec4 taylor_inv_sqrt(vec4 r) {
    return 1.79284291400159 - 0.85373472095314 * r;
}

float simplex_noise(vec3 v) {
    vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    vec4 D = vec4(0.0, 0.5, 1.0, 2.0);

    vec3 i0 = floor(v + dot(v, vec3(C.y)));
    vec3 x0 = v - i0 + dot(i0, vec3(C.x));

    vec3 step1 = step(vec3(x0.y, x0.z, x0.x), x0);
    vec3 l = vec3(1.0) - step1;
    vec3 i1 = min(step1, vec3(l.z, l.x, l.y));
    vec3 i2 = max(step1, vec3(l.z, l.x, l.y));

    vec3 x1 = x0 - i1 + vec3(C.x);
    vec3 x2 = x0 - i2 + vec3(C.y);
    vec3 x3 = x0 - vec3(D.y);

    vec3 i = mod289_vec3(i0);
    vec4 p = permute(
        permute(
            permute(i.z + vec4(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4(0.0, i1.y, i2.y, 1.0)
        )
        + i.x + vec4(0.0, i1.x, i2.x, 1.0)
    );

    float n_ = 0.14285714285714285;
    vec3 ns = n_ * vec3(D.w, D.y, D.z) - vec3(D.x, D.z, D.x);

    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);

    vec4 x = x_ * ns.x + ns.y;
    vec4 y = y_ * ns.x + ns.y;
    vec4 h = 1.0 - abs(x) - abs(y);

    vec4 b0 = vec4(x.x, x.y, y.x, y.y);
    vec4 b1 = vec4(x.z, x.w, y.z, y.w);

    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));

    vec4 a0 = vec4(b0.x, b0.z, b0.y, b0.w)
        + vec4(s0.x, s0.z, s0.y, s0.w) * vec4(sh.x, sh.x, sh.y, sh.y);
    vec4 a1 = vec4(b1.x, b1.z, b1.y, b1.w)
        + vec4(s1.x, s1.z, s1.y, s1.w) * vec4(sh.z, sh.z, sh.w, sh.w);

    vec3 g0 = vec3(a0.x, a0.y, h.x);
    vec3 g1 = vec3(a0.z, a0.w, h.y);
    vec3 g2 = vec3(a1.x, a1.y, h.z);
    vec3 g3 = vec3(a1.z, a1.w, h.w);

    vec4 norm = taylor_inv_sqrt(vec4(
        dot(g0, g0),
        dot(g1, g1),
        dot(g2, g2),
        dot(g3, g3)
    ));

    vec3 g0n = g0 * norm.x;
    vec3 g1n = g1 * norm.y;
    vec3 g2n = g2 * norm.z;
    vec3 g3n = g3 * norm.w;

    float m0 = max(0.6 - dot(x0, x0), 0.0);
    float m1 = max(0.6 - dot(x1, x1), 0.0);
    float m2 = max(0.6 - dot(x2, x2), 0.0);
    float m3 = max(0.6 - dot(x3, x3), 0.0);

    float m0sq = m0 * m0;
    float m1sq = m1 * m1;
    float m2sq = m2 * m2;
    float m3sq = m3 * m3;

    return 42.0 * (
        m0sq * m0sq * dot(g0n, x0)
        + m1sq * m1sq * dot(g1n, x1)
        + m2sq * m2sq * dot(g2n, x2)
        + m3sq * m3sq * dot(g3n, x3)
    );
}

float wrap_float(float value, float limit) {
    if (limit <= 0.0) {
        return 0.0;
    }
    float result = value - floor(value / limit) * limit;
    if (result < 0.0) {
        result = result + limit;
    }
    return result;
}

float singularity_mask(vec2 uv, float width, float height) {
    if (width <= 0.0 || height <= 0.0) {
        return 0.0;
    }

    vec2 delta = abs(uv - vec2(0.5, 0.5));
    float aspect = width / height;
    vec2 scaled = vec2(delta.x * aspect, delta.y);
    float max_radius = length(vec2(aspect * 0.5, 0.5));
    if (max_radius <= 0.0) {
        return 0.0;
    }

    float normalized = clamp(length(scaled) / max_radius, 0.0, 1.0);
    float masked = sqrt(normalized);
    return pow(masked, 5.0);
}

float animated_simplex_value(vec2 uv, float time, float speed) {
    float angle = time * TAU;
    float z_base = cos(angle) * speed;
    float s = float(seed) * 73.0;
    vec3 base_seed = vec3(17.0 + s, 29.0 + s * 1.1, 47.0 + s * 0.7);
    float base_noise = simplex_noise(vec3(
        uv.x + base_seed.x,
        uv.y + base_seed.y,
        z_base + base_seed.z
    ));
    float value = clamp(base_noise * 0.5 + 0.5, 0.0, 1.0);

    if (speed != 0.0) {
        vec3 time_seed = vec3(
            base_seed.x + 54.0,
            base_seed.y + 82.0,
            base_seed.z + 124.0
        );
        float time_noise = simplex_noise(vec3(
            uv.x + time_seed.x,
            uv.y + time_seed.y,
            time_seed.z
        ));
        float time_value = clamp(time_noise * 0.5 + 0.5, 0.0, 1.0);
        float scaled_time = periodic_value(time, time_value) * speed;
        float warped = clamp01(periodic_value(scaled_time, value));
        float anchor_s = sin(angle * 0.5);
        float anchor = anchor_s * anchor_s;
        value = value + (warped - value) * anchor;
    }

    return clamp01(value);
}

vec2 compute_lens_offsets(
    vec2 sample_pos,
    float width,
    float height,
    vec2 freq,
    float time,
    float speed,
    float displacement
) {
    float width_safe = max(width, 1.0);
    float height_safe = max(height, 1.0);
    float freq_x = max(freq.y, 1.0);
    float freq_y = max(freq.x, 1.0);

    vec2 wrapped_pos = vec2(
        wrap_float(sample_pos.x, width_safe),
        wrap_float(sample_pos.y, height_safe)
    );
    vec2 uv = vec2(
        (wrapped_pos.x / width_safe) * freq_x,
        (wrapped_pos.y / height_safe) * freq_y
    );

    float noise_value = animated_simplex_value(uv, time, speed);

    vec2 uv_centered = (wrapped_pos + vec2(0.5, 0.5)) / vec2(width_safe, height_safe);
    float mask = singularity_mask(uv_centered, width_safe, height_safe);
    float distortion = (noise_value * 2.0 - 1.0) * mask;
    float angle = distortion * TAU;

    vec2 offsets = vec2(cos(angle), sin(angle))
        * displacement * vec2(width_safe, height_safe);
    return offsets;
}

// Value noise implementation
float fade(float value) {
    return value * value * (3.0 - 2.0 * value);
}

vec3 fade_vec3(vec3 v) {
    return vec3(fade(v.x), fade(v.y), fade(v.z));
}

float lerp(float a, float b, float t) {
    return a + (b - a) * t;
}

float hash3(ivec3 coord, uint seedU) {
    return nm_hash_to_unorm(nm_cell_hash3(coord, seedU));
}

float value_noise_3d(vec3 coord, uint seedU) {
    ivec3 cell_i = nm_lattice_ivec3(coord);
    vec3 local = fract(coord);
    vec3 smooth_t = fade_vec3(local);

    float c000 = hash3(cell_i, seedU);
    float c100 = hash3(cell_i + ivec3(1, 0, 0), seedU);
    float c010 = hash3(cell_i + ivec3(0, 1, 0), seedU);
    float c110 = hash3(cell_i + ivec3(1, 1, 0), seedU);
    float c001 = hash3(cell_i + ivec3(0, 0, 1), seedU);
    float c101 = hash3(cell_i + ivec3(1, 0, 1), seedU);
    float c011 = hash3(cell_i + ivec3(0, 1, 1), seedU);
    float c111 = hash3(cell_i + ivec3(1, 1, 1), seedU);

    float x00 = lerp(c000, c100, smooth_t.x);
    float x10 = lerp(c010, c110, smooth_t.x);
    float x01 = lerp(c001, c101, smooth_t.x);
    float x11 = lerp(c011, c111, smooth_t.x);
    float y0 = lerp(x00, x10, smooth_t.y);
    float y1 = lerp(x01, x11, smooth_t.y);
    return lerp(y0, y1, smooth_t.z);
}

// Singularity (radial distance from center)
float compute_singularity(float x, float y, float width, float height) {
    float center_x = width * 0.5;
    float center_y = height * 0.5;
    float dx = (x - center_x) / width;
    float dy = (y - center_y) / height;
    return length(vec2(dx, dy));
}

// Helper functions for color space conversion and adjustments
float wrap_unit(float value) {
    float wrapped = value - floor(value);
    if (wrapped < 0.0) {
        wrapped = wrapped + 1.0;
    }
    return wrapped;
}

float blend_linear(float a, float b, float t) {
    return mix(a, b, clamp(t, 0.0, 1.0));
}

float blend_cosine(float a, float b, float value) {
    float clamped = clamp(value, 0.0, 1.0);
    float weight = (1.0 - cos(clamped * PI)) * 0.5;
    return mix(a, b, weight);
}

uint clamp_index(float value, float max_index) {
    if (max_index <= 0.0) {
        return 0u;
    }
    float clamped = clamp(value, 0.0, max_index);
    return uint(clamped);
}

vec3 rgb_to_hsv(vec3 rgb) {
    float c_max = max(max(rgb.x, rgb.y), rgb.z);
    float c_min = min(min(rgb.x, rgb.y), rgb.z);
    float delta = c_max - c_min;

    float hue = 0.0;
    if (delta > 0.0) {
        if (c_max == rgb.x) {
            float segment = (rgb.y - rgb.z) / delta;
            if (segment < 0.0) {
                segment = segment + 6.0;
            }
            hue = segment;
        } else if (c_max == rgb.y) {
            hue = ((rgb.z - rgb.x) / delta) + 2.0;
        } else {
            hue = ((rgb.x - rgb.y) / delta) + 4.0;
        }
        hue = wrap_unit(hue / 6.0);
    }

    float saturation = (c_max != 0.0) ? (delta / c_max) : 0.0;
    return vec3(hue, saturation, c_max);
}

vec3 hsv_to_rgb(vec3 hsv) {
    float h = hsv.x;
    float s = hsv.y;
    float v = hsv.z;

    float dh = h * 6.0;
    float r_comp = clamp01(abs(dh - 3.0) - 1.0);
    float g_comp = clamp01(-abs(dh - 2.0) + 2.0);
    float b_comp = clamp01(-abs(dh - 4.0) + 2.0);

    float one_minus_s = 1.0 - s;
    float sr = s * r_comp;
    float sg = s * g_comp;
    float sb = s * b_comp;

    float r = clamp01((one_minus_s + sr) * v);
    float g = clamp01((one_minus_s + sg) * v);
    float b = clamp01((one_minus_s + sb) * v);

    return vec3(r, g, b);
}

vec3 adjust_hue(vec3 color, float amount) {
    vec3 hsv = rgb_to_hsv(color);
    hsv.x = wrap_unit(hsv.x + amount);
    hsv.y = clamp01(hsv.y);
    hsv.z = clamp01(hsv.z);
    return clamp(vec3(hsv_to_rgb(hsv)), vec3(0.0), vec3(1.0));
}

vec3 adjust_saturation(vec3 color, float amount) {
    vec3 hsv = rgb_to_hsv(color);
    hsv.y = clamp01(hsv.y * amount);
    hsv.z = clamp01(hsv.z);
    return clamp(vec3(hsv_to_rgb(hsv)), vec3(0.0), vec3(1.0));
}

float apply_vignette(float value, float brightness, float mask, float alpha) {
    float edge_mix = mix(value, brightness, mask);
    return mix(value, edge_mix, clamp(alpha, 0.0, 1.0));
}

// Generate base scanline values (2x1 noise pattern), 1-periodic in time
vec2 get_scanline_base_values(float loop_time, float speed, uint seedU) {
    float angle = loop_time * TAU;
    float radius = speed * 0.1;
    float y_off = (cos(angle) - 1.0) * radius;
    float z_off = sin(angle) * radius;
    uint scan_seed = seedU ^ 0x517cc1b7u;
    float noise0 = value_noise_3d(vec3(0.0, y_off, z_off), scan_seed);
    float noise1 = value_noise_3d(vec3(1.0, y_off, z_off), scan_seed);
    return vec2(noise0, noise1);
}

// Get interpolated scanline value for a given y coordinate
// The scanline pattern is based on Y position to create horizontal lines
float get_scanline_value_interpolated(float y, float height, vec2 base_values, float pixels_per_bar) {
    float y_scaled = y / pixels_per_bar;
    int scanline_index = int(floor(y_scaled)) % 2;
    
    return (scanline_index == 0 ? base_values.x : base_values.y);
}

// Sample scanline with bilinear interpolation at fractional coordinates
float sample_scanline_bilinear(float sample_x, float sample_y, float width, float height, vec2 base_values, float pixels_per_bar) {
    // Wrap coordinates
    float wrapped_x = sample_x - floor(sample_x / width) * width;
    float wrapped_y = sample_y - floor(sample_y / height) * height;
    
    if (wrapped_x < 0.0) { wrapped_x = wrapped_x + width; }
    if (wrapped_y < 0.0) { wrapped_y = wrapped_y + height; }
    
    wrapped_x = clamp(wrapped_x, 0.0, width - 1.0);
    wrapped_y = clamp(wrapped_y, 0.0, height - 1.0);
    
    // Bilinear interpolation
    float x0 = floor(wrapped_x);
    float y0 = floor(wrapped_y);
    float x1 = min(x0 + 1.0, width - 1.0);
    float y1 = min(y0 + 1.0, height - 1.0);
    
    float x_fract = clamp(wrapped_x - x0, 0.0, 1.0);
    float y_fract = clamp(wrapped_y - y0, 0.0, 1.0);
    
    // Get scanline values at the 4 corners
    float val_x0_y0 = get_scanline_value_interpolated(y0, height, base_values, pixels_per_bar);
    float val_x1_y0 = get_scanline_value_interpolated(y0, height, base_values, pixels_per_bar);
    float val_x0_y1 = get_scanline_value_interpolated(y1, height, base_values, pixels_per_bar);
    float val_x1_y1 = get_scanline_value_interpolated(y1, height, base_values, pixels_per_bar);
    
    // Bilinear blend
    float val_y0 = mix(val_x0_y0, val_x1_y0, x_fract);
    float val_y1 = mix(val_x0_y1, val_x1_y1, x_fract);
    
    return mix(val_y0, val_y1, y_fract);
}


out vec4 fragColor;

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    uvec3 global_id = uvec3(uint(gl_FragCoord.x), uint(gl_FragCoord.y), 0u);

    uint width = as_u32(resolution.x);
    uint height = as_u32(resolution.y);
    if (global_id.x >= width || global_id.y >= height) {
        return;
    }

    float alphaVal = clamp(alpha, 0.0, 1.0);
    if (alphaVal == 0.0) {
        fragColor = texelFetch(inputTex, ivec2(int(global_id.x), int(global_id.y)), 0);
        return;
    }

    // Scale pixel-space dimensions so CRT patterns maintain visual size
    float rs = max(renderScale, 1.0);
    vec2 fullRes = fullResolution.x > 0.0 ? fullResolution : resolution;
    float width_f = max(fullRes.x / rs, 1.0);
    float height_f = max(fullRes.y / rs, 1.0);
    float loop_time = fract(time);
    float speed_val = speed;
    uint seedU = nm_seed_u32(seed);
    float x = (float(global_id.x) + tileOffset.x) / rs;
    float y = (float(global_id.y) + tileOffset.y) / rs;

    float displacement = 0.0625;
    vec2 freq = freq_for_shape(2.0, width_f, height_f);
    vec2 base_offsets = compute_lens_offsets(
        vec2(x, y),
        width_f,
        height_f,
        freq,
        loop_time,
        speed_val,
        displacement
    );

    // Step 2: Sample the procedural scanline texture at the WARPED coordinates.
    // This correctly applies the lens warp to the scanlines.
    vec2 scanline_base = get_scanline_base_values(loop_time, speed_val, seedU);
    float ppb = 2.5; // ~500 bars for 1000px, scanline spacing in scaled pixels
    float scan_value = sample_scanline_bilinear(x + base_offsets.x, y + base_offsets.y, width_f, height_f, scanline_base, ppb);

    // Step 3: Sample the input texture at the ORIGINAL, un-warped coordinates.
    vec4 base_sample = texelFetch(inputTex, ivec2(global_id.xy), 0);
    vec3 base_color = base_sample.xyz;
    float alpha = base_sample.w;

    // Step 4: Blend the original input color with the warped scanlines.
    vec3 color = mix(
        base_color,
        (base_color + scan_value) * scan_value,
        0.5
    );
    color = clamp(color, vec3(0.0), vec3(1.0));
    
    // Step 5: Chromatic aberration, hue shift, saturation, and vignette
    if (4.0 >= 2.5) { // channels == 3
        float displacement_base = 0.0125 + nm_rand_f32(seedU, 0u) * 0.00625;
        float simplex_value = nm_rand_f32(seedU, 1u);
        float displacement_pixels = displacement_base * width_f * simplex_value;
        
        float singularity = compute_singularity(x, y, width_f, height_f);
        float aber_mask = pow(singularity, 3.0);
        float gradient = clamp(x / (width_f - 1.0), 0.0, 1.0);
        
        float hue_shift = nm_rand_f32(seedU, 2u) * 0.25 - 0.125;
        
        // Red channel sample point (aberration shift)
        float red_x = min(x + displacement_pixels, width_f - 1.0);
        red_x = blend_linear(red_x, x, gradient);
        float red_sample_x = blend_cosine(x, red_x, aber_mask);
        
        float red_sample_global_x = red_sample_x * renderScale;
        float red_sample_local_x = red_sample_global_x - tileOffset.x;
        vec3 red_base_col = texelFetch(inputTex, ivec2(int(red_sample_local_x), int(global_id.y)), 0).xyz;
        vec2 red_offsets = compute_lens_offsets(
            vec2(red_sample_x, y),
            width_f,
            height_f,
            freq,
            loop_time,
            speed_val,
            displacement
        );
        float red_scan_val = sample_scanline_bilinear(red_sample_x + red_offsets.x, y + red_offsets.y, width_f, height_f, scanline_base, ppb);
        vec3 red_blended = mix(red_base_col, (red_base_col + red_scan_val) * red_scan_val, 0.5);

        // Green channel is the original computed color for this pixel
        vec3 green_blended = color;

        // Blue channel sample point (aberration shift)
        float blue_x = max(x - displacement_pixels, 0.0);
        blue_x = blend_linear(x, blue_x, gradient);
        float blue_sample_x = blend_cosine(x, blue_x, aber_mask);

        float blue_sample_global_x = blue_sample_x * renderScale;
        float blue_sample_local_x = blue_sample_global_x - tileOffset.x;
        vec3 blue_base_col = texelFetch(inputTex, ivec2(int(blue_sample_local_x), int(global_id.y)), 0).xyz;
        vec2 blue_offsets = compute_lens_offsets(
            vec2(blue_sample_x, y),
            width_f,
            height_f,
            freq,
            loop_time,
            speed_val,
            displacement
        );
        float blue_scan_val = sample_scanline_bilinear(blue_sample_x + blue_offsets.x, y + blue_offsets.y, width_f, height_f, scanline_base, ppb);
        vec3 blue_blended = mix(blue_base_col, (blue_base_col + blue_scan_val) * blue_scan_val, 0.5);

        // Combine, applying hue shift to each component before assembling
        color = vec3(
            adjust_hue(red_blended, hue_shift).r,
            adjust_hue(green_blended, hue_shift).g,
            adjust_hue(blue_blended, hue_shift).b
        );
        
        // Restore original hue
        color = adjust_hue(color, -hue_shift);
        
        // Step 6: Saturation boost
        color = adjust_saturation(color, 1.125);
        
        // Step 7: Vignette
        float vignette_alpha = nm_rand_f32(seedU, 3u) * 0.175;
        float vignette_mask = singularity;
        color.x = apply_vignette(color.x, 0.0, vignette_mask, vignette_alpha);
        color.y = apply_vignette(color.y, 0.0, vignette_mask, vignette_alpha);
        color.z = apply_vignette(color.z, 0.0, vignette_mask, vignette_alpha);
    }
    
    // Step 8: Normalize (contrast adjustment around mean)
    float local_mean = (color.x + color.y + color.z) * INV_THREE;
    color = clamp((color - local_mean) * 1.25 + local_mean, vec3(0.0), vec3(1.0));
    
    // Write output
    vec3 effectColor8 = floor(clamp(color, 0.0, 1.0) * 255.0 + 0.5) / 255.0;
    color = mix(base_color, effectColor8, alphaVal);
    fragColor = vec4(color, base_sample.w);
}`,wgsl:`// CRT effect - faithful port of Python implementation
// Applies scanlines, lens warp, chromatic aberration, hue shift, saturation boost, and vignette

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

const PI : f32 = 3.14159265358979323846;
const TAU : f32 = 6.28318530717958647692;
const INV_THREE : f32 = 0.3333333333333333;

struct CRTParams {
    size : vec4<f32>,    // (width, height, channels, unused)
    motion : vec4<f32>,  // (time, speed, seed, unused)
    extra : vec4<f32>,   // (alpha, unused, unused, unused)
};

@group(0) @binding(0) var inputTex : texture_2d<f32>;
@group(0) @binding(1) var<storage, read_write> output_buffer : array<f32>;
@group(0) @binding(2) var<uniform> params : CRTParams;
@group(0) @binding(3) var<uniform> tileOffset : vec2<f32>;
@group(0) @binding(4) var<uniform> fullResolution : vec2<f32>;
@group(0) @binding(5) var<uniform> renderScale : f32;

fn as_u32(value : f32) -> u32 {
    return u32(max(value, 0.0));
}

fn clamp01(value : f32) -> f32 {
    return clamp(value, 0.0, 1.0);
}

fn freq_for_shape(base_freq : f32, width : f32, height : f32) -> vec2<f32> {
    let freq : f32 = max(base_freq, 1.0);
    let width_safe : f32 = max(width, 1.0);
    let height_safe : f32 = max(height, 1.0);

    if (abs(width_safe - height_safe) < 1e-5) {
        return vec2<f32>(freq, freq);
    }

    if (height_safe < width_safe) {
        let scaled : f32 = floor(freq * width_safe / height_safe);
        return vec2<f32>(freq, max(scaled, 1.0));
    }

    let scaled : f32 = floor(freq * height_safe / width_safe);
    return vec2<f32>(max(scaled, 1.0), freq);
}

fn normalized_sine(value : f32) -> f32 {
    return sin(value) * 0.5 + 0.5;
}

fn periodic_value(time : f32, value : f32) -> f32 {
    return normalized_sine((time - value) * TAU);
}

fn mod289_vec3(x : vec3<f32>) -> vec3<f32> {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
}

fn mod289_vec4(x : vec4<f32>) -> vec4<f32> {
    return x - floor(x * (1.0 / 289.0)) * 289.0;
}

fn permute(x : vec4<f32>) -> vec4<f32> {
    return mod289_vec4(((x * 34.0) + 1.0) * x);
}

fn taylor_inv_sqrt(r : vec4<f32>) -> vec4<f32> {
    return 1.79284291400159 - 0.85373472095314 * r;
}

fn simplex_noise(v : vec3<f32>) -> f32 {
    let C : vec2<f32> = vec2<f32>(1.0 / 6.0, 1.0 / 3.0);
    let D : vec4<f32> = vec4<f32>(0.0, 0.5, 1.0, 2.0);

    let i0 : vec3<f32> = floor(v + dot(v, vec3<f32>(C.y)));
    let x0 : vec3<f32> = v - i0 + dot(i0, vec3<f32>(C.x));

    let step1 : vec3<f32> = step(vec3<f32>(x0.y, x0.z, x0.x), x0);
    let l : vec3<f32> = vec3<f32>(1.0) - step1;
    let i1 : vec3<f32> = min(step1, vec3<f32>(l.z, l.x, l.y));
    let i2 : vec3<f32> = max(step1, vec3<f32>(l.z, l.x, l.y));

    let x1 : vec3<f32> = x0 - i1 + vec3<f32>(C.x);
    let x2 : vec3<f32> = x0 - i2 + vec3<f32>(C.y);
    let x3 : vec3<f32> = x0 - vec3<f32>(D.y);

    let i = mod289_vec3(i0);
    let p = permute(
        permute(
            permute(i.z + vec4<f32>(0.0, i1.z, i2.z, 1.0))
            + i.y + vec4<f32>(0.0, i1.y, i2.y, 1.0)
        )
        + i.x + vec4<f32>(0.0, i1.x, i2.x, 1.0)
    );

    let n_ : f32 = 0.14285714285714285;
    let ns : vec3<f32> = n_ * vec3<f32>(D.w, D.y, D.z) - vec3<f32>(D.x, D.z, D.x);

    let j : vec4<f32> = p - 49.0 * floor(p * ns.z * ns.z);
    let x_ : vec4<f32> = floor(j * ns.z);
    let y_ : vec4<f32> = floor(j - 7.0 * x_);

    let x = x_ * ns.x + ns.y;
    let y = y_ * ns.x + ns.y;
    let h = 1.0 - abs(x) - abs(y);

    let b0 : vec4<f32> = vec4<f32>(x.x, x.y, y.x, y.y);
    let b1 : vec4<f32> = vec4<f32>(x.z, x.w, y.z, y.w);

    let s0 : vec4<f32> = floor(b0) * 2.0 + 1.0;
    let s1 : vec4<f32> = floor(b1) * 2.0 + 1.0;
    let sh : vec4<f32> = -step(h, vec4<f32>(0.0));

    let a0 : vec4<f32> = vec4<f32>(b0.x, b0.z, b0.y, b0.w)
        + vec4<f32>(s0.x, s0.z, s0.y, s0.w) * vec4<f32>(sh.x, sh.x, sh.y, sh.y);
    let a1 : vec4<f32> = vec4<f32>(b1.x, b1.z, b1.y, b1.w)
        + vec4<f32>(s1.x, s1.z, s1.y, s1.w) * vec4<f32>(sh.z, sh.z, sh.w, sh.w);

    let g0 : vec3<f32> = vec3<f32>(a0.x, a0.y, h.x);
    let g1 : vec3<f32> = vec3<f32>(a0.z, a0.w, h.y);
    let g2 : vec3<f32> = vec3<f32>(a1.x, a1.y, h.z);
    let g3 : vec3<f32> = vec3<f32>(a1.z, a1.w, h.w);

    let norm : vec4<f32> = taylor_inv_sqrt(vec4<f32>(
        dot(g0, g0),
        dot(g1, g1),
        dot(g2, g2),
        dot(g3, g3)
    ));

    let g0n : vec3<f32> = g0 * norm.x;
    let g1n : vec3<f32> = g1 * norm.y;
    let g2n : vec3<f32> = g2 * norm.z;
    let g3n : vec3<f32> = g3 * norm.w;

    let m0 : f32 = max(0.6 - dot(x0, x0), 0.0);
    let m1 : f32 = max(0.6 - dot(x1, x1), 0.0);
    let m2 : f32 = max(0.6 - dot(x2, x2), 0.0);
    let m3 : f32 = max(0.6 - dot(x3, x3), 0.0);

    let m0sq : f32 = m0 * m0;
    let m1sq : f32 = m1 * m1;
    let m2sq : f32 = m2 * m2;
    let m3sq : f32 = m3 * m3;

    return 42.0 * (
        m0sq * m0sq * dot(g0n, x0)
        + m1sq * m1sq * dot(g1n, x1)
        + m2sq * m2sq * dot(g2n, x2)
        + m3sq * m3sq * dot(g3n, x3)
    );
}

fn wrap_float(value : f32, limit : f32) -> f32 {
    if (limit <= 0.0) {
        return 0.0;
    }
    var result : f32 = value - floor(value / limit) * limit;
    if (result < 0.0) {
        result = result + limit;
    }
    return result;
}

fn singularity_mask(uv : vec2<f32>, width : f32, height : f32) -> f32 {
    if (width <= 0.0 || height <= 0.0) {
        return 0.0;
    }

    let delta : vec2<f32> = abs(uv - vec2<f32>(0.5, 0.5));
    let aspect : f32 = width / height;
    let scaled : vec2<f32> = vec2<f32>(delta.x * aspect, delta.y);
    let max_radius : f32 = length(vec2<f32>(aspect * 0.5, 0.5));
    if (max_radius <= 0.0) {
        return 0.0;
    }

    let normalized : f32 = clamp(length(scaled) / max_radius, 0.0, 1.0);
    let masked : f32 = sqrt(normalized);
    return pow(masked, 5.0);
}

fn animated_simplex_value(uv : vec2<f32>, time : f32, speed : f32, seedI : i32) -> f32 {
    let angle : f32 = time * TAU;
    let z_base : f32 = cos(angle) * speed;
    let s : f32 = f32(seedI) * 73.0;
    let base_seed : vec3<f32> = vec3<f32>(17.0 + s, 29.0 + s * 1.1, 47.0 + s * 0.7);
    let base_noise : f32 = simplex_noise(vec3<f32>(
        uv.x + base_seed.x,
        uv.y + base_seed.y,
        z_base + base_seed.z
    ));
    var value : f32 = clamp(base_noise * 0.5 + 0.5, 0.0, 1.0);

    if (speed != 0.0) {
        let time_seed : vec3<f32> = vec3<f32>(
            base_seed.x + 54.0,
            base_seed.y + 82.0,
            base_seed.z + 124.0
        );
        let time_noise : f32 = simplex_noise(vec3<f32>(
            uv.x + time_seed.x,
            uv.y + time_seed.y,
            time_seed.z
        ));
        let time_value : f32 = clamp(time_noise * 0.5 + 0.5, 0.0, 1.0);
        let scaled_time : f32 = periodic_value(time, time_value) * speed;
        let warped : f32 = clamp01(periodic_value(scaled_time, value));
        let anchor_s : f32 = sin(angle * 0.5);
        let anchor : f32 = anchor_s * anchor_s;
        value = value + (warped - value) * anchor;
    }

    return clamp01(value);
}

fn compute_lens_offsets(
    sample_pos : vec2<f32>,
    width : f32,
    height : f32,
    freq : vec2<f32>,
    time : f32,
    speed : f32,
    displacement : f32,
    seedI : i32
) -> vec2<f32> {
    let width_safe : f32 = max(width, 1.0);
    let height_safe : f32 = max(height, 1.0);
    let freq_x : f32 = max(freq.y, 1.0);
    let freq_y : f32 = max(freq.x, 1.0);

    let wrapped_pos : vec2<f32> = vec2<f32>(
        wrap_float(sample_pos.x, width_safe),
        wrap_float(sample_pos.y, height_safe)
    );
    let uv : vec2<f32> = vec2<f32>(
        (wrapped_pos.x / width_safe) * freq_x,
        (wrapped_pos.y / height_safe) * freq_y
    );

    let noise_value : f32 = animated_simplex_value(uv, time, speed, seedI);

    let uv_centered : vec2<f32> = (wrapped_pos + vec2<f32>(0.5, 0.5)) / vec2<f32>(width_safe, height_safe);
    let mask : f32 = singularity_mask(uv_centered, width_safe, height_safe);
    let distortion : f32 = (noise_value * 2.0 - 1.0) * mask;
    let angle : f32 = distortion * TAU;

    let offsets : vec2<f32> = vec2<f32>(cos(angle), sin(angle))
        * displacement * vec2<f32>(width_safe, height_safe);
    return offsets;
}

// Value noise implementation
fn fade(value : f32) -> f32 {
    return value * value * (3.0 - 2.0 * value);
}

fn fade_vec3(v : vec3<f32>) -> vec3<f32> {
    return vec3<f32>(fade(v.x), fade(v.y), fade(v.z));
}

fn lerp(a : f32, b : f32, t : f32) -> f32 {
    return a + (b - a) * t;
}

fn hash3(coord : vec3<i32>, seedU : u32) -> f32 {
    return nm_hash_to_unorm(nm_cell_hash3(coord, seedU));
}

fn value_noise_3d(coord : vec3<f32>, seedU : u32) -> f32 {
    let cell : vec3<i32> = nm_lattice_ivec3(coord);
    let local : vec3<f32> = fract(coord);
    let smooth_t : vec3<f32> = fade_vec3(local);

    let c000 : f32 = hash3(cell, seedU);
    let c100 : f32 = hash3(cell + vec3<i32>(1, 0, 0), seedU);
    let c010 : f32 = hash3(cell + vec3<i32>(0, 1, 0), seedU);
    let c110 : f32 = hash3(cell + vec3<i32>(1, 1, 0), seedU);
    let c001 : f32 = hash3(cell + vec3<i32>(0, 0, 1), seedU);
    let c101 : f32 = hash3(cell + vec3<i32>(1, 0, 1), seedU);
    let c011 : f32 = hash3(cell + vec3<i32>(0, 1, 1), seedU);
    let c111 : f32 = hash3(cell + vec3<i32>(1, 1, 1), seedU);

    let x00 : f32 = lerp(c000, c100, smooth_t.x);
    let x10 : f32 = lerp(c010, c110, smooth_t.x);
    let x01 : f32 = lerp(c001, c101, smooth_t.x);
    let x11 : f32 = lerp(c011, c111, smooth_t.x);
    let y0 : f32 = lerp(x00, x10, smooth_t.y);
    let y1 : f32 = lerp(x01, x11, smooth_t.y);
    return lerp(y0, y1, smooth_t.z);
}

// Singularity (radial distance from center)
fn compute_singularity(x : f32, y : f32, width : f32, height : f32) -> f32 {
    let center_x : f32 = width * 0.5;
    let center_y : f32 = height * 0.5;
    let dx : f32 = (x - center_x) / width;
    let dy : f32 = (y - center_y) / height;
    return length(vec2<f32>(dx, dy));
}

// Helper functions for color space conversion and adjustments
fn wrap_unit(value : f32) -> f32 {
    var wrapped : f32 = value - floor(value);
    if (wrapped < 0.0) {
        wrapped = wrapped + 1.0;
    }
    return wrapped;
}

fn blend_linear(a : f32, b : f32, t : f32) -> f32 {
    return mix(a, b, clamp(t, 0.0, 1.0));
}

fn blend_cosine(a : f32, b : f32, value : f32) -> f32 {
    let clamped : f32 = clamp(value, 0.0, 1.0);
    let weight : f32 = (1.0 - cos(clamped * PI)) * 0.5;
    return mix(a, b, weight);
}

fn clamp_index(value : f32, max_index : f32) -> u32 {
    if (max_index <= 0.0) {
        return 0u;
    }
    let clamped : f32 = clamp(value, 0.0, max_index);
    return u32(clamped);
}

fn rgb_to_hsv(rgb : vec3<f32>) -> vec3<f32> {
    let c_max : f32 = max(max(rgb.x, rgb.y), rgb.z);
    let c_min : f32 = min(min(rgb.x, rgb.y), rgb.z);
    let delta : f32 = c_max - c_min;

    var hue : f32 = 0.0;
    if (delta > 0.0) {
        if (c_max == rgb.x) {
            var segment : f32 = (rgb.y - rgb.z) / delta;
            if (segment < 0.0) {
                segment = segment + 6.0;
            }
            hue = segment;
        } else if (c_max == rgb.y) {
            hue = ((rgb.z - rgb.x) / delta) + 2.0;
        } else {
            hue = ((rgb.x - rgb.y) / delta) + 4.0;
        }
        hue = wrap_unit(hue / 6.0);
    }

    let saturation : f32 = select(0.0, delta / c_max, c_max != 0.0);
    return vec3<f32>(hue, saturation, c_max);
}

fn hsv_to_rgb(hsv : vec3<f32>) -> vec3<f32> {
    let h : f32 = hsv.x;
    let s : f32 = hsv.y;
    let v : f32 = hsv.z;

    let dh : f32 = h * 6.0;
    let r_comp : f32 = clamp01(abs(dh - 3.0) - 1.0);
    let g_comp : f32 = clamp01(-abs(dh - 2.0) + 2.0);
    let b_comp : f32 = clamp01(-abs(dh - 4.0) + 2.0);

    let one_minus_s : f32 = 1.0 - s;
    let sr : f32 = s * r_comp;
    let sg : f32 = s * g_comp;
    let sb : f32 = s * b_comp;

    let r : f32 = clamp01((one_minus_s + sr) * v);
    let g : f32 = clamp01((one_minus_s + sg) * v);
    let b : f32 = clamp01((one_minus_s + sb) * v);

    return vec3<f32>(r, g, b);
}

fn adjust_hue(color : vec3<f32>, amount : f32) -> vec3<f32> {
    var hsv : vec3<f32> = rgb_to_hsv(color);
    hsv.x = wrap_unit(hsv.x + amount);
    hsv.y = clamp01(hsv.y);
    hsv.z = clamp01(hsv.z);
    return clamp(vec3<f32>(hsv_to_rgb(hsv)), vec3<f32>(0.0), vec3<f32>(1.0));
}

fn adjust_saturation(color : vec3<f32>, amount : f32) -> vec3<f32> {
    var hsv : vec3<f32> = rgb_to_hsv(color);
    hsv.y = clamp01(hsv.y * amount);
    hsv.z = clamp01(hsv.z);
    return clamp(vec3<f32>(hsv_to_rgb(hsv)), vec3<f32>(0.0), vec3<f32>(1.0));
}

fn apply_vignette(value : f32, brightness : f32, mask : f32, alpha : f32) -> f32 {
    let edge_mix : f32 = mix(value, brightness, mask);
    return mix(value, edge_mix, clamp(alpha, 0.0, 1.0));
}

// Generate base scanline values (2x1 noise pattern), 1-periodic in time
fn get_scanline_base_values(loop_time : f32, speed : f32, seedU : u32) -> vec2<f32> {
    let angle : f32 = loop_time * TAU;
    let radius : f32 = speed * 0.1;
    let y_off : f32 = (cos(angle) - 1.0) * radius;
    let z_off : f32 = sin(angle) * radius;
    let scan_seed : u32 = seedU ^ 0x517cc1b7u;
    let noise0 : f32 = value_noise_3d(vec3<f32>(0.0, y_off, z_off), scan_seed);
    let noise1 : f32 = value_noise_3d(vec3<f32>(1.0, y_off, z_off), scan_seed);
    return vec2<f32>(noise0, noise1);
}

// Get interpolated scanline value for a given y coordinate
// The scanline pattern is based on Y position to create horizontal lines
fn get_scanline_value_interpolated(y : f32, height : f32, base_values : vec2<f32>) -> f32 {
    // Goal: ~500 bars for 1000px image = ~2px per bar, increased by 25% = 2.5px per bar
    // Each bar alternates between the 2 base values
    let pixels_per_bar : f32 = 2.5;
    let y_scaled : f32 = y / pixels_per_bar;
    let scanline_index : i32 = i32(floor(y_scaled)) % 2;
    
    return select(base_values.y, base_values.x, scanline_index == 0);
}

// Sample scanline with bilinear interpolation at fractional coordinates
fn sample_scanline_bilinear(sample_x : f32, sample_y : f32, width : f32, height : f32, base_values : vec2<f32>) -> f32 {
    // Wrap coordinates
    var wrapped_x : f32 = sample_x - floor(sample_x / width) * width;
    var wrapped_y : f32 = sample_y - floor(sample_y / height) * height;
    
    if (wrapped_x < 0.0) { wrapped_x = wrapped_x + width; }
    if (wrapped_y < 0.0) { wrapped_y = wrapped_y + height; }
    
    wrapped_x = clamp(wrapped_x, 0.0, width - 1.0);
    wrapped_y = clamp(wrapped_y, 0.0, height - 1.0);
    
    // Bilinear interpolation
    let x0 : f32 = floor(wrapped_x);
    let y0 : f32 = floor(wrapped_y);
    let x1 : f32 = min(x0 + 1.0, width - 1.0);
    let y1 : f32 = min(y0 + 1.0, height - 1.0);
    
    let x_fract : f32 = clamp(wrapped_x - x0, 0.0, 1.0);
    let y_fract : f32 = clamp(wrapped_y - y0, 0.0, 1.0);
    
    // Get scanline values at the 4 corners
    let val_x0_y0 : f32 = get_scanline_value_interpolated(y0, height, base_values);
    let val_x1_y0 : f32 = get_scanline_value_interpolated(y0, height, base_values);
    let val_x0_y1 : f32 = get_scanline_value_interpolated(y1, height, base_values);
    let val_x1_y1 : f32 = get_scanline_value_interpolated(y1, height, base_values);
    
    // Bilinear blend
    let val_y0 : f32 = mix(val_x0_y0, val_x1_y0, x_fract);
    let val_y1 : f32 = mix(val_x0_y1, val_x1_y1, x_fract);
    
    return mix(val_y0, val_y1, y_fract);
}

@compute @workgroup_size(8, 8, 1)
fn main(@builtin(global_invocation_id) gid : vec3<u32>) {
    let width : u32 = as_u32(params.size.x);
    let height : u32 = as_u32(params.size.y);
    if (gid.x >= width || gid.y >= height) {
        return;
    }

    let alphaVal : f32 = clamp(params.extra.x, 0.0, 1.0);
    if (alphaVal == 0.0) {
        let passthrough : vec4<f32> = textureLoad(inputTex, vec2<i32>(i32(gid.x), i32(gid.y)), 0);
        let pi : u32 = gid.y * width + gid.x;
        let bi : u32 = pi * 4u;
        output_buffer[bi + 0u] = passthrough.x;
        output_buffer[bi + 1u] = passthrough.y;
        output_buffer[bi + 2u] = passthrough.z;
        output_buffer[bi + 3u] = passthrough.w;
        return;
    }

    // Scale pixel-space dimensions so CRT patterns maintain visual size
    let rs : f32 = max(renderScale, 1.0);
    let fullRes : vec2<f32> = select(params.size.xy, fullResolution, fullResolution.x > 0.0);
    let width_f : f32 = max(fullRes.x / rs, 1.0);
    let height_f : f32 = max(fullRes.y / rs, 1.0);
    let loop_time : f32 = fract(params.motion.x);
    let speed : f32 = params.motion.y;
    let seedI : i32 = i32(round(params.motion.z));
    let seedU : u32 = nm_seed_u32(seedI);
    let x : f32 = (f32(gid.x) + tileOffset.x) / rs;
    let y : f32 = (f32(gid.y) + tileOffset.y) / rs;

    let displacement : f32 = 0.0625;
    let freq : vec2<f32> = freq_for_shape(2.0, width_f, height_f);
    let base_offsets : vec2<f32> = compute_lens_offsets(
        vec2<f32>(x, y),
        width_f,
        height_f,
        freq,
        loop_time,
        speed,
        displacement,
        seedI
    );

    // Step 2: Sample the procedural scanline texture at the WARPED coordinates.
    // This correctly applies the lens warp to the scanlines.
    let scanline_base : vec2<f32> = get_scanline_base_values(loop_time, speed, seedU);
    let scan_value : f32 = sample_scanline_bilinear(x + base_offsets.x, y + base_offsets.y, width_f, height_f, scanline_base);

    // Step 3: Sample the input texture at the ORIGINAL, un-warped coordinates.
    let base_sample : vec4<f32> = textureLoad(inputTex, vec2<i32>(i32(gid.x), i32(gid.y)), 0);
    let base_color : vec3<f32> = base_sample.xyz;
    let alpha : f32 = base_sample.w;

    // Step 4: Blend the original input color with the warped scanlines.
    var color : vec3<f32> = mix(
        base_color,
        (base_color + scan_value) * scan_value,
        0.5
    );
    color = clamp(color, vec3<f32>(0.0), vec3<f32>(1.0));
    
    // Step 5: Chromatic aberration, hue shift, saturation, and vignette
    if (params.size.z >= 2.5) { // channels == 3
        let displacement_base : f32 = 0.0125 + nm_rand_f32(seedU, 0u) * 0.00625;
        let simplex_value : f32 = nm_rand_f32(seedU, 1u);
        let displacement_pixels : f32 = displacement_base * width_f * simplex_value;
        
        let singularity : f32 = compute_singularity(x, y, width_f, height_f);
        let aber_mask : f32 = pow(singularity, 3.0);
        let gradient : f32 = clamp(x / (width_f - 1.0), 0.0, 1.0);
        
        let hue_shift : f32 = nm_rand_f32(seedU, 2u) * 0.25 - 0.125;
        
        // Red channel sample point (aberration shift)
        var red_x : f32 = min(x + displacement_pixels, width_f - 1.0);
        red_x = blend_linear(red_x, x, gradient);
        let red_sample_x : f32 = blend_cosine(x, red_x, aber_mask);
        
        let red_sample_global_x : f32 = red_sample_x * renderScale;
        let red_sample_local_x : f32 = red_sample_global_x - tileOffset.x;
        let red_base_col : vec3<f32> = textureLoad(inputTex, vec2<i32>(i32(red_sample_local_x), i32(gid.y)), 0).xyz;
        let red_offsets : vec2<f32> = compute_lens_offsets(
            vec2<f32>(red_sample_x, y),
            width_f,
            height_f,
            freq,
            loop_time,
            speed,
            displacement,
            seedI
        );
        let red_scan_val : f32 = sample_scanline_bilinear(red_sample_x + red_offsets.x, y + red_offsets.y, width_f, height_f, scanline_base);
        let red_blended : vec3<f32> = mix(red_base_col, (red_base_col + red_scan_val) * red_scan_val, 0.5);

        // Green channel is the original computed color for this pixel
        let green_blended : vec3<f32> = color;

        // Blue channel sample point (aberration shift)
        var blue_x : f32 = max(x - displacement_pixels, 0.0);
        blue_x = blend_linear(x, blue_x, gradient);
        let blue_sample_x : f32 = blend_cosine(x, blue_x, aber_mask);

        let blue_sample_global_x : f32 = blue_sample_x * renderScale;
        let blue_sample_local_x : f32 = blue_sample_global_x - tileOffset.x;
        let blue_base_col : vec3<f32> = textureLoad(inputTex, vec2<i32>(i32(blue_sample_local_x), i32(gid.y)), 0).xyz;
        let blue_offsets : vec2<f32> = compute_lens_offsets(
            vec2<f32>(blue_sample_x, y),
            width_f,
            height_f,
            freq,
            loop_time,
            speed,
            displacement,
            seedI
        );
        let blue_scan_val : f32 = sample_scanline_bilinear(blue_sample_x + blue_offsets.x, y + blue_offsets.y, width_f, height_f, scanline_base);
        let blue_blended : vec3<f32> = mix(blue_base_col, (blue_base_col + blue_scan_val) * blue_scan_val, 0.5);

        // Combine, applying hue shift to each component before assembling
        color = vec3<f32>(
            adjust_hue(red_blended, hue_shift).r,
            adjust_hue(green_blended, hue_shift).g,
            adjust_hue(blue_blended, hue_shift).b
        );
        
        // Restore original hue
        color = adjust_hue(color, -hue_shift);
        
        // Step 6: Saturation boost
        color = adjust_saturation(color, 1.125);
        
        // Step 7: Vignette
        let vignette_alpha : f32 = nm_rand_f32(seedU, 3u) * 0.175;
        let vignette_mask : f32 = singularity;
        color.x = apply_vignette(color.x, 0.0, vignette_mask, vignette_alpha);
        color.y = apply_vignette(color.y, 0.0, vignette_mask, vignette_alpha);
        color.z = apply_vignette(color.z, 0.0, vignette_mask, vignette_alpha);
    }
    
    // Step 8: Normalize (contrast adjustment around mean)
    let local_mean : f32 = (color.x + color.y + color.z) * INV_THREE;
    color = clamp((color - local_mean) * 1.25 + local_mean, vec3<f32>(0.0), vec3<f32>(1.0));
    
    // Write output
    let effectColor8 = floor(clamp(color, vec3<f32>(0.0), vec3<f32>(1.0)) * 255.0 + vec3<f32>(0.5)) / 255.0;
    color = mix(base_color, effectColor8, alphaVal);
    let pixel_index : u32 = gid.y * width + gid.x;
    let base_index : u32 = pixel_index * 4u;
    output_buffer[base_index + 0u] = color.x;
    output_buffer[base_index + 1u] = color.y;
    output_buffer[base_index + 2u] = color.z;
    output_buffer[base_index + 3u] = base_sample.w;
}
`}},i=`# crt

CRT monitor simulation

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| alpha | float | 0.5 | 0-1 | Opacity |
| speed | float | 1 | 0-5 | Speed |
| seed | int | 1 | 1-100 | Random seed |

## Usage

\`\`\`
search filter, synth

noise(seed: 1, ridges: true)
  .crt()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(s).length>0){t.shaders||(t.shaders={});for(let[l,n]of Object.entries(s))t.shaders[l]={...n}}t&&i&&(t.help=i);var c="filter/crt",u="filter",v="crt",d=t;export{d as default,c as effectId,v as effectName,i as help,u as namespace};
