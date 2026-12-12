/* points/hydraulic */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Hydraulic",namespace:"points",func:"hydraulic",description:"Hydraulic erosion flow simulation (gradient descent)",tags:["sim"],globals:{heightTex:{type:"surface",default:"none",colorModeUniform:"fieldActive",unset:"chain",ui:{label:"height map",category:"input",control:"surface"}},diffuseTex:{type:"surface",default:"none",colorModeUniform:"diffuseActive",unset:"own",ui:{label:"diffuse map",category:"input",control:"surface"}},stride:{type:"int",default:10,uniform:"stride",min:1,max:1e3,step:1,ui:{label:"stride",control:"slider",category:"agents"}},quantize:{type:"boolean",default:!1,uniform:"quantize",ui:{label:"quantize",control:"checkbox",category:"agents"}},inverse:{type:"boolean",default:!1,uniform:"inverse",ui:{label:"inverse",control:"checkbox",category:"agents"}},inputWeight:{type:"int",default:100,uniform:"inputWeight",min:0,max:100,step:1,ui:{label:"input weight",control:"slider",category:"agents"}},stateSize:{type:"int",default:256,uniform:"stateSize",ui:{control:!1}}},passes:[{name:"agent",program:"agent",drawBuffers:4,inputs:{xyzTex:"global_xyz",velTex:"global_vel",rgbaTex:"global_rgba",inputTex:"inputTex",heightTex:"heightTex",diffuseTex:"diffuseTex",baseColorTex:"global_hydraulic_base_color"},uniforms:{diffuseActive:"diffuseActive",fieldActive:"fieldActive",stride:"stride",quantize:"quantize",inverse:"inverse",inputWeight:"inputWeight"},outputs:{outXYZ:"global_xyz",outVel:"global_vel",outRGBA:"global_rgba",outBaseColor:"global_hydraulic_base_color"}},{name:"passthrough",program:"passthrough",inputs:{inputTex:"inputTex"},outputs:{fragColor:"outputTex"}}],textures:{global_hydraulic_base_color:{width:{param:"stateSize",default:256},height:{param:"stateSize",default:256},format:"rgba8"}},outputXyz:"global_xyz",outputVel:"global_vel",outputRgba:"global_rgba",tiling:"none",tilingReason:"reads and writes shared particle state buffers",cooperatingGroups:[{group:"particles",role:"reader-writer",resources:{global_xyz:"read-write",global_vel:"read-write",global_rgba:"read-write"}}]});var o={agent:{glsl:`#version 300 es
precision highp float;
precision highp int;

// Standard uniforms
uniform vec2 resolution;
uniform float time;

// Hflow parameters
uniform float stride;
uniform float quantize;
uniform float inverse;
uniform float inputWeight;
uniform float fieldActive;

// Input state from pipeline (from pointsEmit)
uniform sampler2D heightTex;
uniform sampler2D inputTex;  // Source texture for gradient descent
uniform sampler2D xyzTex;    // [x, y, z, alive]
uniform sampler2D velTex;    // [x_dir, y_dir, inertia, 0]
uniform sampler2D rgbaTex;   // [r, g, b, a]

// Output state (MRT)
layout(location = 0) out vec4 outXYZ;
layout(location = 1) out vec4 outVel;
layout(location = 2) out vec4 outRGBA;

uniform sampler2D diffuseTex;
uniform float diffuseActive;

vec4 selectedDiffuse(vec2 uv) {
    ivec2 size = textureSize(diffuseTex, 0);
    ivec2 pixel = clamp(ivec2(clamp(uv, vec2(0.0), vec2(0.999999)) * vec2(size)), ivec2(0), size - 1);
    return texelFetch(diffuseTex, pixel, 0);
}

uniform sampler2D baseColorTex;  // Agent color kept while a diffuse map is active
layout(location = 3) out vec4 outBaseColor;

// The agent's color without a diffuse map. baseColorTex keeps it (alpha > 0)
// while a diffuse map is active and is cleared otherwise. pointsEmit marks a
// freshly spawned agent with xyz.w > 1.5 so respawns take the new birth color
// without comparing rgba against inputTex.
vec4 baseColor(ivec2 coord, vec4 rgba, float alive) {
    if (alive > 1.5) return rgba;
    vec4 kept = texelFetch(baseColorTex, coord, 0);
    return kept.a == 0.0 ? rgba : kept;
}

vec4 keptBaseColor(vec4 base) {
    return diffuseActive > 0.5 ? vec4(base.rgb, max(base.a, 1.0 / 255.0)) : vec4(0.0);
}

// === ORIGINAL HFLOW HELPER FUNCTIONS (PRESERVED EXACTLY) ===

vec2 hash2(uint seed) {
    uint state = seed * 747796405u + 2891336453u;
    uint word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    uint x_bits = (word >> 22u) ^ word;
    state = x_bits * 747796405u + 2891336453u;
    word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    uint y_bits = (word >> 22u) ^ word;
    return vec2(float(x_bits) / 4294967295.0, float(y_bits) / 4294967295.0);
}

float wrap_float(float value, float size) {
    if (size <= 0.0) return 0.0;
    float scaled = floor(value / size);
    float wrapped = value - scaled * size;
    if (wrapped < 0.0) wrapped += size;
    return wrapped;
}

int wrap_int(int value, int size) {
    if (size <= 0) return 0;
    int result = value % size;
    if (result < 0) result += size;
    return result;
}

float srgb_to_linear(float value) {
    if (value <= 0.04045) return value / 12.92;
    return pow((value + 0.055) / 1.055, 2.4);
}

float cube_root(float value) {
    if (value == 0.0) return 0.0;
    float sign_value = value >= 0.0 ? 1.0 : -1.0;
    return sign_value * pow(abs(value), 1.0 / 3.0);
}

float oklab_l(vec3 rgb) {
    float r_lin = srgb_to_linear(clamp(rgb.x, 0.0, 1.0));
    float g_lin = srgb_to_linear(clamp(rgb.y, 0.0, 1.0));
    float b_lin = srgb_to_linear(clamp(rgb.z, 0.0, 1.0));
    float l = 0.4121656120 * r_lin + 0.5362752080 * g_lin + 0.0514575653 * b_lin;
    float m = 0.2118591070 * r_lin + 0.6807189584 * g_lin + 0.1074065790 * b_lin;
    float s = 0.0883097947 * r_lin + 0.2818474174 * g_lin + 0.6302613616 * b_lin;
    return 0.2104542553 * cube_root(l) + 0.7936177850 * cube_root(m) - 0.0040720468 * cube_root(s);
}

vec4 fetch_texel(int x, int y, int width, int height) {
    int wrapped_x = wrap_int(x, width);
    int wrapped_y = wrap_int(y, height);
    return fieldActive > 0.5 ? texelFetch(heightTex, ivec2(wrapped_x, wrapped_y), 0) : texelFetch(inputTex, ivec2(wrapped_x, wrapped_y), 0);
}

float luminance_at(int x, int y, int width, int height) {
    vec4 texel = fetch_texel(x, y, width, height);
    return oklab_l(texel.xyz);
}

// === END ORIGINAL HELPER FUNCTIONS ===

void main() {
    ivec2 coord = ivec2(gl_FragCoord.xy);
    ivec2 stateSize = textureSize(xyzTex, 0);
    
    // Read input state from pipeline
    vec4 xyz = texelFetch(xyzTex, coord, 0);
    vec4 vel = texelFetch(velTex, coord, 0);
    vec4 rgba = texelFetch(rgbaTex, coord, 0);
    vec4 base = baseColor(coord, rgba, xyz.w);
    
    // Extract components
    // xyz stores normalized coords [0,1], convert to pixel coords for algorithm
    float px = xyz.x;  // normalized x
    float py = xyz.y;  // normalized y
    float alive = xyz.w;
    
    // vel stores: [vx, vy, vz, seed] - standard velocity format
    // Compatible with physical() and other particle effects
    float vx = vel.x;
    float vy = vel.y;
    float vz = vel.z;
    float seed_f = vel.w;
    
    int width = int(resolution.x);
    int height = int(resolution.y);
    
    uint agent_id = uint(coord.x + coord.y * stateSize.x);
    
    // Convert normalized to pixel coords for the algorithm
    float x = px * resolution.x;
    float y = py * resolution.y;
    
    // If not alive, pass through unchanged
    if (alive < 0.5) {
        outXYZ = xyz;
        outVel = vel;
        outRGBA = rgba;
        outBaseColor = keptBaseColor(base);
        return;
    }
    
    // Initialize seed on first spawn (when seed is 0)
    if (seed_f == 0.0) {
        seed_f = hash2(agent_id + 99999u).x;
    }
    
    // Per-agent inertia derived from seed (for gradient blending)
    float inertia = 0.7 + seed_f * 0.3;
    
    // Attrition is now handled by pointsEmit

    // === GRADIENT DESCENT ALGORITHM ===
    
    int xi = wrap_int(int(floor(x)), width);
    int yi = wrap_int(int(floor(y)), height);
    int x1i = wrap_int(xi + 1, width);
    int y1i = wrap_int(yi + 1, height);
    
    float u = x - floor(x);
    float v = y - floor(y);
    
    float c00 = luminance_at(xi, yi, width, height);
    float c10 = luminance_at(x1i, yi, width, height);
    float c01 = luminance_at(xi, y1i, width, height);
    float c11 = luminance_at(x1i, y1i, width, height);
    
    float gx = mix(c01 - c00, c11 - c10, u);
    float gy = mix(c10 - c00, c11 - c01, v);
    
    // Apply inverse if requested
    if (inverse > 0.5) {
        gx = -gx;
        gy = -gy;
    }
    
    if (quantize > 0.5) {
        gx = floor(gx);
        gy = floor(gy);
    }
    
    // Convert gradient to velocity contribution
    // Stride controls the speed (in 1/10th pixels per frame)
    float glen = length(vec2(gx, gy));
    float targetVx = 0.0;
    float targetVy = 0.0;
    if (glen > 1e-6) {
        float scale = (stride * 0.1) / glen;
        targetVx = gx * scale;
        targetVy = gy * scale;
    }
    
    // inputWeight controls how much gradient influences velocity
    // 0 = keep current velocity, 100 = fully gradient-driven
    float weightBlend = clamp(inputWeight * 0.01, 0.0, 1.0);
    float blendFactor = inertia * weightBlend;
    
    // Blend current velocity with gradient-derived target velocity
    vx = mix(vx, targetVx, blendFactor);
    vy = mix(vy, targetVy, blendFactor);
    
    // === END GRADIENT ALGORITHM ===
    
    // Integrate position with velocity (in pixel space)
    x = wrap_float(x + vx, resolution.x);
    y = wrap_float(y + vy, resolution.y);
    
    // Convert back to normalized coords [0,1]
    float newPx = x / resolution.x;
    float newPy = y / resolution.y;
    
    // Output: position updated, velocity in normalized space for compatibility
    float normVx = vx / resolution.x;
    float normVy = vy / resolution.y;
    
    outXYZ = vec4(newPx, newPy, xyz.z, alive);
    outVel = vec4(normVx, normVy, vz, seed_f);
    outRGBA = diffuseActive > 0.5 ? selectedDiffuse(outXYZ.xy) : base;
    outBaseColor = keptBaseColor(base);
}
`,wgsl:`// Hflow agent pass - Common Agent Architecture middleware
// Reads from global_xyz/vel/rgba, applies gradient descent, writes back
// State format: xyz=[x, y, z, alive] vel=[vx, vy, vz, seed] rgba=[r, g, b, a]
// Positions in normalized coords [0,1], velocities in pixel-space

struct Uniforms {
    diffuseActive: f32,
    resolution: vec2f,
    time: f32,
    stride: f32,
    quantize: f32,
    inverse: f32,
    inputWeight: f32,
    fieldActive: f32,
}

struct Outputs {
    @location(0) xyz: vec4f,
    @location(1) vel: vec4f,
    @location(2) rgba: vec4f,
    @location(3) baseColor: vec4f,
}

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(7) var heightTex: texture_2d<f32>;
@group(0) @binding(3) var xyzTex: texture_2d<f32>;
@group(0) @binding(4) var velTex: texture_2d<f32>;
@group(0) @binding(5) var rgbaTex: texture_2d<f32>;
@group(0) @binding(6) var diffuseTex: texture_2d<f32>;
@group(0) @binding(8) var baseColorTex: texture_2d<f32>;

fn selectedDiffuse(uv: vec2f) -> vec4f {
    let size = textureDimensions(diffuseTex, 0);
    let pixel = clamp(vec2i(clamp(uv, vec2f(0.0), vec2f(0.999999)) * vec2f(size)), vec2i(0), vec2i(size) - vec2i(1));
    return textureLoad(diffuseTex, pixel, 0);
}

// The agent's color without a diffuse map. baseColorTex keeps it (alpha > 0)
// while a diffuse map is active and is cleared otherwise. pointsEmit marks a
// freshly spawned agent with xyz.w > 1.5 so respawns take the new birth color
// without comparing rgba against inputTex.
fn baseColor(coord: vec2i, rgba: vec4f, alive: f32) -> vec4f {
    if (alive > 1.5) { return rgba; }
    let kept = textureLoad(baseColorTex, coord, 0);
    return select(kept, rgba, kept.a == 0.0);
}

fn keptBaseColor(base: vec4f) -> vec4f {
    return select(vec4f(0.0), vec4f(base.rgb, max(base.a, 1.0 / 255.0)), u.diffuseActive > 0.5);
}


// === ORIGINAL HFLOW HELPER FUNCTIONS (PRESERVED EXACTLY) ===

fn hash2(seed: u32) -> vec2f {
    var state = seed * 747796405u + 2891336453u;
    var word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    let x_bits = (word >> 22u) ^ word;
    state = x_bits * 747796405u + 2891336453u;
    word = ((state >> ((state >> 28u) + 4u)) ^ state) * 277803737u;
    let y_bits = (word >> 22u) ^ word;
    return vec2f(f32(x_bits) / 4294967295.0, f32(y_bits) / 4294967295.0);
}

fn wrap_float(value: f32, size: f32) -> f32 {
    if (size <= 0.0) { return 0.0; }
    let scaled = floor(value / size);
    var wrapped = value - scaled * size;
    if (wrapped < 0.0) { wrapped += size; }
    return wrapped;
}

fn wrap_int(value: i32, size: i32) -> i32 {
    if (size <= 0) { return 0; }
    var result = value % size;
    if (result < 0) { result += size; }
    return result;
}

fn srgb_to_linear(value: f32) -> f32 {
    if (value <= 0.04045) { return value / 12.92; }
    return pow((value + 0.055) / 1.055, 2.4);
}

fn cube_root(value: f32) -> f32 {
    if (value == 0.0) { return 0.0; }
    let sign_value = select(-1.0, 1.0, value >= 0.0);
    return sign_value * pow(abs(value), 1.0 / 3.0);
}

fn oklab_l(rgb: vec3f) -> f32 {
    let r_lin = srgb_to_linear(clamp(rgb.x, 0.0, 1.0));
    let g_lin = srgb_to_linear(clamp(rgb.y, 0.0, 1.0));
    let b_lin = srgb_to_linear(clamp(rgb.z, 0.0, 1.0));
    let l = 0.4121656120 * r_lin + 0.5362752080 * g_lin + 0.0514575653 * b_lin;
    let m = 0.2118591070 * r_lin + 0.6807189584 * g_lin + 0.1074065790 * b_lin;
    let s = 0.0883097947 * r_lin + 0.2818474174 * g_lin + 0.6302613616 * b_lin;
    return 0.2104542553 * cube_root(l) + 0.7936177850 * cube_root(m) - 0.0040720468 * cube_root(s);
}

fn fetch_texel(x: i32, y: i32, width: i32, height: i32) -> vec4f {
    let wrapped_x = wrap_int(x, width);
    let wrapped_y = wrap_int(y, height);
    return select(textureLoad(inputTex, vec2i(wrapped_x, wrapped_y), 0), textureLoad(heightTex, vec2i(wrapped_x, wrapped_y), 0), u.fieldActive > 0.5);
}

fn luminance_at(x: i32, y: i32, width: i32, height: i32) -> f32 {
    let texel = fetch_texel(x, y, width, height);
    return oklab_l(texel.xyz);
}

// === END ORIGINAL HELPER FUNCTIONS ===

@fragment
fn main(@builtin(position) fragCoord: vec4f) -> Outputs {
    let coord = vec2i(fragCoord.xy);
    let stateSize = textureDimensions(xyzTex, 0);
    
    // Read input state from pipeline
    let xyz = textureLoad(xyzTex, coord, 0);
    let vel = textureLoad(velTex, coord, 0);
    let rgba = textureLoad(rgbaTex, coord, 0);
    let base = baseColor(coord, rgba, xyz.w);
    
    // Extract components
    // xyz stores normalized coords [0,1], convert to pixel coords for algorithm
    let px = xyz.x;  // normalized x
    let py = xyz.y;  // normalized y
    let alive = xyz.w;
    
    // vel stores: [vx, vy, vz, seed] - standard velocity format
    // Compatible with physical() and other particle effects
    var vx = vel.x;
    var vy = vel.y;
    let vz = vel.z;
    var seed_f = vel.w;
    
    let width = i32(u.resolution.x);
    let height = i32(u.resolution.y);
    
    let agent_id = u32(coord.x) + u32(coord.y) * u32(stateSize.x);
    
    // Convert normalized to pixel coords for the algorithm
    var x = px * u.resolution.x;
    var y = py * u.resolution.y;
    
    // If not alive, pass through unchanged
    if (alive < 0.5) {
        return Outputs(xyz, vel, rgba, keptBaseColor(base));
    }
    
    // Initialize seed on first spawn (when seed is 0)
    if (seed_f == 0.0) {
        seed_f = hash2(agent_id + 99999u).x;
    }
    
    // Per-agent inertia derived from seed (for gradient blending)
    let inertia = 0.7 + seed_f * 0.3;
    
    // Attrition is now handled by pointsEmit

    // === GRADIENT DESCENT ALGORITHM ===
    
    let xi = wrap_int(i32(floor(x)), width);
    let yi = wrap_int(i32(floor(y)), height);
    let x1i = wrap_int(xi + 1, width);
    let y1i = wrap_int(yi + 1, height);
    
    let uu = x - floor(x);
    let vv = y - floor(y);
    
    let c00 = luminance_at(xi, yi, width, height);
    let c10 = luminance_at(x1i, yi, width, height);
    let c01 = luminance_at(xi, y1i, width, height);
    let c11 = luminance_at(x1i, y1i, width, height);
    
    var gx = mix(c01 - c00, c11 - c10, uu);
    var gy = mix(c10 - c00, c11 - c01, vv);
    
    // Apply inverse if requested
    if (u.inverse > 0.5) {
        gx = -gx;
        gy = -gy;
    }
    
    if (u.quantize > 0.5) {
        gx = floor(gx);
        gy = floor(gy);
    }
    
    // Convert gradient to velocity contribution
    // Stride controls the speed (in 1/10th pixels per frame)
    let glen = length(vec2f(gx, gy));
    var targetVx = 0.0;
    var targetVy = 0.0;
    if (glen > 1e-6) {
        let scale = (u.stride * 0.1) / glen;
        targetVx = gx * scale;
        targetVy = gy * scale;
    }
    
    // inputWeight controls how much gradient influences velocity
    // 0 = keep current velocity, 100 = fully gradient-driven
    let weightBlend = clamp(u.inputWeight * 0.01, 0.0, 1.0);
    let blendFactor = inertia * weightBlend;
    
    // Blend current velocity with gradient-derived target velocity
    vx = mix(vx, targetVx, blendFactor);
    vy = mix(vy, targetVy, blendFactor);
    
    // === END GRADIENT ALGORITHM ===
    
    // Integrate position with velocity (in pixel space)
    x = wrap_float(x + vx, u.resolution.x);
    y = wrap_float(y + vy, u.resolution.y);
    
    // Convert back to normalized coords [0,1]
    let newPx = x / u.resolution.x;
    let newPy = y / u.resolution.y;
    
    // Output: position updated, velocity in normalized space for compatibility
    let normVx = vx / u.resolution.x;
    let normVy = vy / u.resolution.y;
    
    return Outputs(
        vec4f(newPx, newPy, xyz.z, alive),
        vec4f(normVx, normVy, vz, seed_f),
        select(base, selectedDiffuse(vec2f(newPx, newPy)), u.diffuseActive > 0.5),
        keptBaseColor(base)
    );
}
`},passthrough:{glsl:`#version 300 es
precision highp float;

uniform sampler2D inputTex;
uniform vec2 resolution;

out vec4 fragColor;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    fragColor = texture(inputTex, uv);
}
`,wgsl:`struct Uniforms {
    resolution: vec2f,
}

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var inputTex: texture_2d<f32>;
@group(0) @binding(2) var inputTexSampler: sampler;

@fragment
fn main(@builtin(position) fragCoord: vec4f) -> @location(0) vec4f {
    let uv = fragCoord.xy / u.resolution;
    return textureSample(inputTex, inputTexSampler, uv);
}
`}},a=`# hydraulic

Hydraulic erosion flow simulation (gradient descent)

## Description

Agents flow downhill following the steepest descent of the input texture brightness, simulating water flowing over terrain. Use \`inverse: true\` for uphill flow (gradient ascent).

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| heightTex | surface | none | - | Height field; defaults to the chained input |
| diffuseTex | surface | none | - | Particle color map; none preserves the existing particle color |
| stride | int | 10 | 1-1000 | Stride |
| quantize | boolean | false | - | Quantize |
| inverse | boolean | false | - | Inverse |
| inputWeight | int | 100 | 0-100 | Input weight |
| stateSize | int | 256 | - | Particle state texture size, inherited from upstream pointsEmit (no UI control) |

## Usage

\`\`\`
search points, synth, render

noise()
  .pointsEmit()
  .hydraulic()
  .pointsRender()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(o).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(o))t.shaders[r]={...n}}t&&a&&(t.help=a);var c="points/hydraulic",d="points",p="hydraulic",g=t;export{g as default,c as effectId,p as effectName,a as help,d as namespace};
