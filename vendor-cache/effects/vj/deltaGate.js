/* vj/deltaGate */
var a=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new a({name:"Delta Gate",func:"deltaGate",namespace:"vj",description:"Nested triangles spiral around a deep triangular portal. Bass widens the portal and mids rotate the repeating pattern.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.882,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjDeltaGate",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

deltaGate(
    bass: audio(band: audioBand.low, min: 0, max: 1),
    mid: audio(band: audioBand.mid, min: 0, max: 1),
    treble: audio(band: audioBand.high, min: 0, max: 1)
).write(o0)
render(o0)`,loopLevel:"exact",tiling:"none",tilingReason:"The bloom and diffraction passes gather light from the entire frame."});var o={diffuse:{glsl:`#version 300 es
precision highp float;
precision highp sampler2D;
uniform sampler2D hotTex;
out vec4 fragColor;

vec4 fetchPixel(highp sampler2D tex, vec2 p, vec2 dims) {
    return texelFetch(tex, ivec2(clamp(p, vec2(0.0), dims - vec2(1.0))), 0);
}

void main() {
    // Two scales of veiling light and a narrow diffraction streak.
    vec2 dims = vec2(textureSize(hotTex, 0));
    vec2 center = floor(gl_FragCoord.xy);
    vec3 light = vec3(0.0);
    float mass = 0.0;
    for (int j = -2; j <= 2; j++) {
        for (int i = -2; i <= 2; i++) {
            vec2 v = vec2(float(i), float(j));
            float weight = 1.0 / (1.0 + dot(v, v));
            light += fetchPixel(hotTex, center + v, dims).rgb * weight;
            mass += weight;
        }
    }
    vec3 streak = vec3(0.0);
    for (int i = 1; i <= 6; i++) {
        float d = float(i);
        vec2 offset = vec2(floor(0.5 + d * (0.62 + d * 0.36)), 0.0);
        vec3 pair = fetchPixel(hotTex, center + offset, dims).rgb
            + fetchPixel(hotTex, center - offset, dims).rgb;
        streak += pair / (1.0 + d);
    }
    fragColor = vec4(0.83 * light / mass + 0.054 * streak, 1.0);
}
`,wgsl:`@group(0) @binding(0) var hotTex: texture_2d<f32>;

fn fetchPixel(tex: texture_2d<f32>, p: vec2f, dims: vec2f) -> vec4f {
    return textureLoad(tex, vec2i(clamp(p, vec2f(0.0), dims - vec2f(1.0))), 0);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    // Two scales of veiling light and a narrow diffraction streak.
    var dims: vec2f = vec2f(textureDimensions(hotTex, 0));
    var center: vec2f = floor(position.xy);
    var light: vec3f = vec3f(0.0);
    var mass: f32 = 0.0;
    for (var j: i32 = -2; j <= 2; j++) {
        for (var i: i32 = -2; i <= 2; i++) {
            var v: vec2f = vec2f(f32(i), f32(j));
            var weight: f32 = 1.0 / (1.0 + dot(v, v));
            light += fetchPixel(hotTex, center + v, dims).rgb * weight;
            mass += weight;
        }
    }
    var streak: vec3f = vec3f(0.0);
    for (var i: i32 = 1; i <= 6; i++) {
        var d: f32 = f32(i);
        var offset: vec2f = vec2f(floor(0.5 + d * (0.62 + d * 0.36)), 0.0);
        var pair: vec3f = fetchPixel(hotTex, center + offset, dims).rgb
            + fetchPixel(hotTex, center - offset, dims).rgb;
        streak += pair / (1.0 + d);
    }
    return vec4f(0.83 * light / mass + 0.054 * streak, 1.0);
}
`},isolate:{glsl:`#version 300 es
precision highp float;
precision highp int;
precision highp sampler2D;
uniform sampler2D sceneTex;
out vec4 fragColor;

vec4 emitter(vec4 hit) {
    float energy = max(hit.r, max(hit.g, hit.b));
    float bright = smoothstep(0.58, 2.15, energy);
    return vec4(hit.rgb * bright, 1.0);
}

void main() {
    // Equal emitter areas must contribute equally at opposite edges.
    vec2 dims = vec2(textureSize(sceneTex, 0));
    vec2 extent = max(vec2(1.0), floor(dims * 0.125));
    vec2 bin = floor(gl_FragCoord.xy);
    vec4 sum = vec4(0.0);
    if (all(equal(dims, extent * 8.0))) {
        for (int j = 0; j < 8; j++) {
            for (int i = 0; i < 8; i++) {
                vec4 hit = texelFetch(sceneTex, ivec2(bin) * 8 + ivec2(i, j), 0);
                sum += emitter(hit);
            }
        }
        sum *= 0.015625;
    } else {
        vec2 start = bin * dims;
        vec2 end = start + dims;
        vec2 first = floor(start / extent);
        vec2 last = ceil(end / extent);
        // Work in integer multiples of the output extent until normalization.
        for (int j = int(first.y); j < int(last.y); j++) {
            float y = float(j) * extent.y;
            float dy = min(end.y, y + extent.y) - max(start.y, y);
            for (int i = int(first.x); i < int(last.x); i++) {
                float x = float(i) * extent.x;
                float dx = min(end.x, x + extent.x) - max(start.x, x);
                vec4 hit = texelFetch(sceneTex, ivec2(i, j), 0);
                sum += emitter(hit) * (dx * dy);
            }
        }
        sum /= dims.x * dims.y;
    }
    fragColor = sum;
}
`,wgsl:`@group(0) @binding(0) var sceneTex: texture_2d<f32>;

fn emitter(hit: vec4f) -> vec4f {
    var energy: f32 = max(hit.r, max(hit.g, hit.b));
    var bright: f32 = smoothstep(0.58, 2.15, energy);
    return vec4f(hit.rgb * bright, 1.0);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    // Equal emitter areas must contribute equally at opposite edges.
    var dims: vec2f = vec2f(textureDimensions(sceneTex, 0));
    var extent: vec2f = max(vec2f(1.0), floor(dims * 0.125));
    var bin: vec2f = floor(position.xy);
    var sum: vec4f = vec4f(0.0);
    if (all(dims == extent * 8.0)) {
        for (var j: i32 = 0; j < 8; j++) {
            for (var i: i32 = 0; i < 8; i++) {
                var hit: vec4f = textureLoad(sceneTex, vec2i(bin) * 8 + vec2i(i, j), 0);
                sum += emitter(hit);
            }
        }
        sum *= 0.015625;
    } else {
        var start: vec2f = bin * dims;
        var end: vec2f = start + dims;
        var first: vec2f = floor(start / extent);
        var last: vec2f = ceil(end / extent);
        // Work in integer multiples of the output extent until normalization.
        for (var j: i32 = i32(first.y); j < i32(last.y); j++) {
            var y: f32 = f32(j) * extent.y;
            var dy: f32 = min(end.y, y + extent.y) - max(start.y, y);
            for (var i: i32 = i32(first.x); i < i32(last.x); i++) {
                var x: f32 = f32(i) * extent.x;
                var dx: f32 = min(end.x, x + extent.x) - max(start.x, x);
                var hit: vec4f = textureLoad(sceneTex, vec2i(i, j), 0);
                sum += emitter(hit) * (dx * dy);
            }
        }
        sum /= dims.x * dims.y;
    }
    return sum;
}
`},resolve:{glsl:`#version 300 es
precision highp float;
precision highp sampler2D;
uniform float glow;
uniform float backdrop;
uniform sampler2D sceneTex;
uniform sampler2D veilTex;
out vec4 fragColor;

vec4 fetchPixel(highp sampler2D tex, vec2 p, vec2 dims) {
    return texelFetch(tex, ivec2(clamp(p, vec2(0.0), dims - vec2(1.0))), 0);
}

void main() {
    vec2 screen = vec2(textureSize(sceneTex, 0));
    vec2 uv = gl_FragCoord.xy / screen;
    vec4 surface = fetchPixel(sceneTex, floor(gl_FragCoord.xy), screen);
    // Reconstruct the scattered light continuously across the reduced buffer.
    vec2 dims = vec2(textureSize(veilTex, 0));
    vec2 coords = uv * dims - vec2(0.5);
    vec2 base = floor(coords);
    vec2 weight = fract(coords);
    vec3 a = mix(fetchPixel(veilTex, base, dims).rgb, fetchPixel(veilTex, base + vec2(1.0, 0.0), dims).rgb, weight.x);
    vec3 b = mix(fetchPixel(veilTex, base + vec2(0.0, 1.0), dims).rgb, fetchPixel(veilTex, base + vec2(1.0), dims).rgb, weight.x);
    vec3 haze = mix(a, b, weight.y);
    vec3 source = surface.rgb;
    vec2 fieldUV = uv * 2.0 - vec2(1.0);
    float vignette = 1.0 - 0.22 * smoothstep(0.41, 1.91, dot(fieldUV, fieldUV));
    // An isolated specular glint carries farther than an evenly lit panel.
    float head = max(source.r, max(source.g, source.b));
    float ambient = max(haze.r, max(haze.g, haze.b));
    float glint = head / (0.35 + head + 5.0 * ambient);
    vec3 col = vignette * (source * (0.9 + 0.69 * glint) + glow * haze * (0.93 + 0.58 * glint));
    // Keep shadow separation and reserve the white shoulder for the brightest emitters.
    float level = max(col.r, max(col.g, col.b));
    vec3 rgb = vec3(1.0) - exp(-1.12 * col);
    rgb = mix(rgb, vec3(1.0 - exp(-0.82 * level)), 0.29 * smoothstep(1.3, 6.2, level));
    float peak = max(rgb.r, max(rgb.g, rgb.b));
    float alpha = mix(peak, 1.0, backdrop);
    fragColor = vec4(rgb, alpha) * surface.a;
}
`,wgsl:`@group(0) @binding(0) var<uniform> glow: f32;
@group(0) @binding(1) var<uniform> backdrop: f32;
@group(0) @binding(2) var sceneTex: texture_2d<f32>;
@group(0) @binding(3) var veilTex: texture_2d<f32>;

fn fetchPixel(tex: texture_2d<f32>, p: vec2f, dims: vec2f) -> vec4f {
    return textureLoad(tex, vec2i(clamp(p, vec2f(0.0), dims - vec2f(1.0))), 0);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var screen: vec2f = vec2f(textureDimensions(sceneTex, 0));
    var uv: vec2f = position.xy / screen;
    var surface: vec4f = fetchPixel(sceneTex, floor(position.xy), screen);
    // Reconstruct the scattered light continuously across the reduced buffer.
    var dims: vec2f = vec2f(textureDimensions(veilTex, 0));
    var coords: vec2f = uv * dims - vec2f(0.5);
    var base: vec2f = floor(coords);
    var weight: vec2f = fract(coords);
    var a: vec3f = mix(fetchPixel(veilTex, base, dims).rgb, fetchPixel(veilTex, base + vec2f(1.0, 0.0), dims).rgb, weight.x);
    var b: vec3f = mix(fetchPixel(veilTex, base + vec2f(0.0, 1.0), dims).rgb, fetchPixel(veilTex, base + vec2f(1.0), dims).rgb, weight.x);
    var haze: vec3f = mix(a, b, weight.y);
    var source: vec3f = surface.rgb;
    var fieldUV: vec2f = uv * 2.0 - vec2f(1.0);
    var vignette: f32 = 1.0 - 0.22 * smoothstep(0.41, 1.91, dot(fieldUV, fieldUV));
    // An isolated specular glint carries farther than an evenly lit panel.
    var head: f32 = max(source.r, max(source.g, source.b));
    var ambient: f32 = max(haze.r, max(haze.g, haze.b));
    var glint: f32 = head / (0.35 + head + 5.0 * ambient);
    var col: vec3f = vignette * (source * (0.9 + 0.69 * glint) + glow * haze * (0.93 + 0.58 * glint));
    // Keep shadow separation and reserve the white shoulder for the brightest emitters.
    var level: f32 = max(col.r, max(col.g, col.b));
    var rgb: vec3f = vec3f(1.0) - exp(-1.12 * col);
    rgb = mix(rgb, vec3f(1.0 - exp(-0.82 * level)), 0.29 * smoothstep(1.3, 6.2, level));
    var peak: f32 = max(rgb.r, max(rgb.g, rgb.b));
    var alpha: f32 = mix(peak, 1.0, backdrop);
    return vec4f(rgb, alpha) * surface.a;
}
`},vjDeltaGate:{glsl:`#version 300 es
precision highp float;

uniform vec2 resolution;
uniform float time;
uniform float zoom;
uniform float phase;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float hue;
uniform float glow;
out vec4 fragColor;

const float TAU = 6.28318530718;

vec2 rot(vec2 v, float a) {
    return cos(a) * v + sin(a) * vec2(-v.y, v.x);
}

float angleOf(vec2 v) {
    return atan(v.y, v.x + 0.000001);
}

float cell(float x) {
    return fract(x + 0.5) - 0.5;
}

vec2 fold(vec2 v, float count) {
    float a = cell(angleOf(v) * count / TAU) * TAU / count;
    return length(v) * vec2(cos(a), abs(sin(a)));
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
}

float ridge(float x) {
    float v = max(0.0, x);
    float v2 = v * v;
    return v2 * v2 * v2;
}

vec3 pigment(float tint) {
    vec3 dye = vec3(0.5) + 0.5 * cos(TAU * (vec3(hue + tint) + vec3(0.0, 0.67, 0.33)));
    return dye * dye + vec3(0.016, 0.008, 0.028);
}

// Pixel footprint controls the core. The wider optical halo stays in field units.
vec3 neon(float d, float width, float tint) {
    float span = max(width, 0.55 * fwidth(d));
    float core = bell(d / span) * (width / span);
    float halo = bell(d / (span + 4.0 * width)) * (width / span);
    return pigment(tint) * (1.95 * core + 0.55 * glow * halo) + vec3(0.55 * core * core);
}

// Signed profile of a rounded band with a moving reflection and two cut edges.
vec3 enamel(float d, float width, float tint, float light) {
    float v = d / width;
    float aa = max(fwidth(v), 0.001);
    float cover = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(v));
    float sheen = ridge(cos(3.6 * v + light)) + 0.22 * ridge(cos(11.0 * v - light));
    vec3 metal = pigment(tint + 0.1 * v) * (0.14 + 0.96 * sheen);
    return cover * (metal + vec3(0.34 * sheen * sheen)) + 0.64 * neon(abs(d) - width, width * 0.065, tint + 0.14);
}

// Integer cell IDs keep the same lights in view when the camera reverses.
float seedAt(vec2 id) {
    uint x = uint(int(id.x)) * 1597334677u + uint(int(id.y)) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

float densityAt(vec2 p) {
    vec2 a = floor(p);
    vec2 uv = fract(p);
    vec2 u = uv * uv * (vec2(3.0) - 2.0 * uv);
    float b = mix(seedAt(a), seedAt(a + vec2(1.0, 0.0)), u.x);
    float c = mix(seedAt(a + vec2(0.0, 1.0)), seedAt(a + vec2(1.0)), u.x);
    return mix(b, c, u.y);
}

float vaporAt(vec2 p) {
    vec2 q = p;
    float density = 0.0;
    float scale = 0.53;
    for (int j = 0; j < 4; j++) {
        density += scale * densityAt(q);
        q = vec2(q.x * 1.72 + q.y * 1.15, q.y * 1.72 - q.x * 1.15) + vec2(17.87, 8.21);
        scale *= 0.51;
    }
    return density;
}

// Glints remain inside their cells. The two planes share a camera and drift at different depths.
vec3 pinlights(vec2 uv, float scale, float t, float tint, float defocus) {
    vec2 q = uv * scale;
    vec2 id = floor(q);
    float depth = seedAt(id);
    float orbit = TAU * seedAt(id + vec2(11.0, 27.0));
    vec2 center = vec2(0.17) + 0.66 * vec2(seedAt(id + vec2(97.0, 0.0)), seedAt(id - vec2(23.0, 79.0)));
    vec2 wind = vec2(cos(orbit + t), sin(orbit + 2.0 * t));
    vec2 delta = fract(q) - center - 0.076 * wind;
    float d = length(delta);
    float dotSize = 0.013 + 0.012 * depth;
    float aperture = max(dotSize + defocus * depth, 1.23 * scale / (resolution.y * zoom));
    float normalized = d / aperture;
    float transmission = dotSize / aperture;
    float glint = 0.36 + 0.64 * ridge(cos(orbit - 2.0 * t));
    float brightness = 8.0 * depth * depth * depth * glint * transmission * transmission;
    float light = bell(normalized) * (1.0 - smoothstep(0.035, 0.092, d));
    float rays = bell(110.0 * delta.x) + bell(110.0 * delta.y);
    light += 0.092 * rays * bell(21.0 * d) * smoothstep(0.8, 1.0, depth);
    return (pigment(tint + 0.21 * depth) + vec3(0.32)) * light * brightness;
}

// Project a series of ridges through moving haze. Near spires cross the distant light.
vec3 basin(vec2 uv, float t, float tint, float horizon, float spires) {
    float path = 0.67 * sin(t + 1.17) + 0.14 * cos(2.0 * t);
    vec2 sky = vec2(uv.x + 0.14 * path, uv.y - horizon);
    vec2 lamp = sky - vec2(0.77 + 0.34 * sin(t), 0.41 + 0.09 * cos(2.0 * t));
    float ray = length(lamp);
    float wisps = vaporAt(sky * vec2(1.81, 8.14) + vec2(0.32 * cos(t), 0.24 * sin(t)));
    float sun = 1.0 - smoothstep(0.146, 0.155, ray);
    vec3 glowColor = pigment(tint + 0.33) + vec3(0.23, 0.12, 0.09);
    vec3 air = pigment(tint) * (0.028 + 0.52 * bell(2.76 * sky.y) * (0.38 + wisps));
    air += glowColor * (2.77 * sun + 1.4 * bell(3.3 * ray) + 0.31 * bell(24.0 * lamp.y)) * (0.15 + 1.19 * wisps);
    air += pinlights(sky, 13.0, t, tint, 0.0) * smoothstep(0.13, 0.92, sky.y);
    if (sky.y > 0.77) { return air; }
    // Follow a viewing ray over the basalt bed, retaining the closest grazing hit.
    float best = 1.0;
    float travel = 4.0;
    float prev = 0.24;
    float lastZ = 0.29;
    vec2 offset = vec2(0.69 * path, 0.17 * sin(t));
    for (int k = 0; k < 14; k++) {
        float depth = 0.41 + 0.083 * float(k) + 0.0151 * float(k * k);
        vec2 footprint = vec2(uv.x * depth, depth) + offset;
        float baseRock = densityAt(footprint * vec2(2.21, 1.44));
        float rough = abs(sin(12.0 * footprint.x + 9.4 * footprint.y + 6.0 * baseRock));
        float reliefY = (0.69 + spires * 0.36) * baseRock + 0.129 * rough - 0.531;
        float gap = (sky.y + 0.24) * depth - reliefY - 0.36 * smoothstep(0.5, 1.51, depth) + 0.21;
        if (gap < best) {
            best = gap;
            travel = mix(lastZ, depth, clamp(prev / max(0.0001,prev - gap), 0.0, 1.0));
        }
        if (gap < -0.005) { break; }
        lastZ = depth;
        prev = gap;
    }
    if (best < 0.03) {
        vec2 hit = vec2(uv.x * travel,travel) + offset;
        vec2 mapUV = hit * vec2(2.21, 1.44);
        float base = densityAt(mapUV);
        float slopeX = densityAt(mapUV + vec2(0.047,0.0)) - base;
        float slopeZ = densityAt(mapUV + vec2(0.0,0.054)) - base;
        vec3 normal = normalize(vec3(-slopeX,0.02,-0.69 * slopeZ));
        float lit = max(0.0,dot(normal,vec3(0.75,0.33,0.57)));
        float strata = densityAt(hit * 11.2 + vec2(travel * 6.0,sky.y * travel * 39.0));
        float fade = smoothstep(0.47,4.9,travel);
        vec3 rock = pigment(tint + 0.073) * (0.059 + 0.14 * strata + 0.26 * fade);
        rock += glowColor * (0.13 + 0.93 * bell(2.3 * ray)) * lit * (strata * 0.65 + 0.19);
        rock += glowColor * 0.35 * bell(91.0 * best) * strata;
        air = mix(air,rock,(1.0 - 0.56 * fade) * (1.0 - smoothstep(-0.006,0.005,best)));
    }
    return air;
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);
    vec2 windowUV = p;
    windowUV.x = windowUV.x * -1.2;
    p *= 1.13;

    float tilt = 0.54 * sin(t + 0.27);
    vec2 slope = vec2(0.51 * p.x,0.51 * p.y);
    float turn = -t + 0.21 * sin(2.0 * t);
    float scale = 0.9 + 0.23 * sin(2.0 * t);
    float skew = 1.0 / max(0.45,cos(tilt) + slope.x * sin(tilt));
    vec2 face = vec2(p.x,p.y * cos(tilt)) * skew;
    vec2 q = rot(face, turn) * scale;
    vec2 gate = fold(q, 3.0);
    vec2 depthGate = fold(rot(1.19 * face + vec2(0.32 * sin(tilt) * skew,0.0),turn) * scale,3.0);
    float weight = 1.0;
    for (int i = 0; i < 8; i++) {
        float k = float(i);
        q = fold(q, 3.0) * 1.91 - vec2(0.94 + 0.12 * bass, 0.0);
        q = rot(q, 0.21 * mid + 0.31 * sin(2.0 * t - 0.45 * k));
        float d = fold(q, 3.0).x - 0.47;
        float s = q.x - 0.88 * q.y;
        float tint = k * 0.118 + 0.107 * cos(s);
        float spark = ridge(cos(5.0 * s - t + k));
        // Stop fine recursive detail at the pixel footprint.
        weight *= 1.0 - smoothstep(0.12, 0.66, length(fwidth(q)));
        col += weight * (0.69 + spark + 0.37 * treble) * neon(d, 0.017 + 0.012 * treble, tint);
        col += weight * pigment(tint + 0.11) * bell(8.0 * d) * (0.095 + 0.31 * spark);
        col += weight * neon(length(q), 0.035, tint + 0.23);
        weight *= 0.792 * (0.46 + 0.54 * smoothstep(0.009, 0.062, abs(d)));
    }
    float throat = gate.x - 0.194 + 0.098 * sin(3.0 * t) - 0.045 * bass;
    col *= smoothstep(0.0, 0.066, throat) * (1.0 - smoothstep(1.22, 1.52, length(gate)));
    col += enamel(throat, 0.046, 0.09, 4.0 * gate.y + t);

    // Receding triangular portals flow out of the central aperture.
    float tunnel = log(max(gate.x, 0.004));
    float lamp = ridge(cos(7.0 * gate.y / (gate.x + 0.003) - 3.0 * t));
    float beam = cell(tunnel * 1.36 - 4.0 * t / TAU);
    col += pigment(0.55) * (0.081 + 0.76 * lamp) * bell(6.0 * beam) * smoothstep(0.02, 0.06, gate.x);
    col += pigment(0.47) * 0.58 * bell(11.0 * throat);

    float transmission = bell(4.5 * dot(col, vec3(0.28, 0.55, 0.17)));
    col += basin(windowUV, t, 0.1, -0.44, 0.69) * transmission;

    // Defocus increases as the nearest motes sweep across the focal plane.
    vec2 flowUV = windowUV + vec2(0.57 * sin(t), 0.26 * cos(t));
    float motes = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);
    col *= 0.66;

    float jamb = abs(throat - 0.073) - 0.044;
    float channel = abs(cell(gate.y * 10.0)) - 0.23;
    float nick = max(abs(throat - 0.071) - 0.026, channel * 0.08);
    float chase = ridge(cos(13.0 * gate.y + 4.0 * t));
    float deep = throat - gate.x + depthGate.x;
    float sideWall = max(min(throat,deep) - 0.117,0.029 - max(throat,deep));
    float facet = smoothstep(-0.08,0.12,deep - throat);
    float wallZ = clamp((mix(0.117,0.029,facet) - throat) / (abs(deep - throat) + 0.0001) * sign(deep - throat),0.0,1.0);
    float ribs = bell(14.0 * cell(wallZ * 4.0));
    vec3 wallLight = pigment(0.177 + 0.23 * facet) * (0.12 + 0.74 * ribs + 0.65 * chase) * (1.0 - 0.74 * wallZ);
    col = mix(col,wallLight,1.0 - smoothstep(-0.004,0.004,sideWall));
    col *= 0.081 + 0.919 * smoothstep(-0.013, 0.018, jamb);
    col += pigment(0.26) * bell(137.0 * jamb) * (0.58 + 1.6 * chase);
    col += pigment(-0.08) * bell(209.0 * nick) * (0.57 + 2.41 * chase);
    float distant = 0.41 * bell(16.0 * beam) * (1.0 - smoothstep(-0.05, -0.01, throat));
    col += (pigment(0.164) + vec3(0.37)) * distant * smoothstep(0.006, 0.06, gate.x);

    // Carry linear light and coverage separately until the final resolve.
    fragColor = vec4(clamp(col, vec3(0.0), vec3(128.0)), 1.0);
}
`,wgsl:`@group(0) @binding(0) var<uniform> resolution: vec2f;
@group(0) @binding(1) var<uniform> time: f32;
@group(0) @binding(2) var<uniform> zoom: f32;
@group(0) @binding(3) var<uniform> phase: f32;
@group(0) @binding(4) var<uniform> bass: f32;
@group(0) @binding(5) var<uniform> mid: f32;
@group(0) @binding(6) var<uniform> treble: f32;
@group(0) @binding(7) var<uniform> hue: f32;
@group(0) @binding(8) var<uniform> glow: f32;

const TAU: f32 = 6.28318530718;

fn rot(v: vec2f, a: f32) -> vec2f {
    return cos(a) * v + sin(a) * vec2f(-v.y, v.x);
}

fn angleOf(v: vec2f) -> f32 {
    return atan2(v.y, v.x + 0.000001);
}

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
}

fn fold(v: vec2f, count: f32) -> vec2f {
    var a: f32 = cell(angleOf(v) * count / TAU) * TAU / count;
    return length(v) * vec2f(cos(a), abs(sin(a)));
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
}

fn ridge(x: f32) -> f32 {
    var v: f32 = max(0.0, x);
    var v2: f32 = v * v;
    return v2 * v2 * v2;
}

fn pigment(tint: f32) -> vec3f {
    var dye: vec3f = vec3f(0.5) + 0.5 * cos(TAU * (vec3f(hue + tint) + vec3f(0.0, 0.67, 0.33)));
    return dye * dye + vec3f(0.016, 0.008, 0.028);
}

// Pixel footprint controls the core. The wider optical halo stays in field units.
fn neon(d: f32, width: f32, tint: f32) -> vec3f {
    var span: f32 = max(width, 0.55 * fwidth(d));
    var core: f32 = bell(d / span) * (width / span);
    var halo: f32 = bell(d / (span + 4.0 * width)) * (width / span);
    return pigment(tint) * (1.95 * core + 0.55 * glow * halo) + vec3f(0.55 * core * core);
}

// Signed profile of a rounded band with a moving reflection and two cut edges.
fn enamel(d: f32, width: f32, tint: f32, light: f32) -> vec3f {
    var v: f32 = d / width;
    var aa: f32 = max(fwidth(v), 0.001);
    var cover: f32 = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(v));
    var sheen: f32 = ridge(cos(3.6 * v + light)) + 0.22 * ridge(cos(11.0 * v - light));
    var metal: vec3f = pigment(tint + 0.1 * v) * (0.14 + 0.96 * sheen);
    return cover * (metal + vec3f(0.34 * sheen * sheen)) + 0.64 * neon(abs(d) - width, width * 0.065, tint + 0.14);
}

// Integer cell IDs keep the same lights in view when the camera reverses.
fn seedAt(id: vec2f) -> f32 {
    var x: u32 = u32(i32(id.x)) * 1597334677u + u32(i32(id.y)) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return f32((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

fn densityAt(p: vec2f) -> f32 {
    var a: vec2f = floor(p);
    var uv: vec2f = fract(p);
    var u: vec2f = uv * uv * (vec2f(3.0) - 2.0 * uv);
    var b: f32 = mix(seedAt(a), seedAt(a + vec2f(1.0, 0.0)), u.x);
    var c: f32 = mix(seedAt(a + vec2f(0.0, 1.0)), seedAt(a + vec2f(1.0)), u.x);
    return mix(b, c, u.y);
}

fn vaporAt(p: vec2f) -> f32 {
    var q: vec2f = p;
    var density: f32 = 0.0;
    var scale: f32 = 0.53;
    for (var j: i32 = 0; j < 4; j++) {
        density += scale * densityAt(q);
        q = vec2f(q.x * 1.72 + q.y * 1.15, q.y * 1.72 - q.x * 1.15) + vec2f(17.87, 8.21);
        scale *= 0.51;
    }
    return density;
}

// Glints remain inside their cells. The two planes share a camera and drift at different depths.
fn pinlights(uv: vec2f, scale: f32, t: f32, tint: f32, defocus: f32) -> vec3f {
    var q: vec2f = uv * scale;
    var id: vec2f = floor(q);
    var depth: f32 = seedAt(id);
    var orbit: f32 = TAU * seedAt(id + vec2f(11.0, 27.0));
    var center: vec2f = vec2f(0.17) + 0.66 * vec2f(seedAt(id + vec2f(97.0, 0.0)), seedAt(id - vec2f(23.0, 79.0)));
    var wind: vec2f = vec2f(cos(orbit + t), sin(orbit + 2.0 * t));
    var delta: vec2f = fract(q) - center - 0.076 * wind;
    var d: f32 = length(delta);
    var dotSize: f32 = 0.013 + 0.012 * depth;
    var aperture: f32 = max(dotSize + defocus * depth, 1.23 * scale / (resolution.y * zoom));
    var normalized: f32 = d / aperture;
    var transmission: f32 = dotSize / aperture;
    var glint: f32 = 0.36 + 0.64 * ridge(cos(orbit - 2.0 * t));
    var brightness: f32 = 8.0 * depth * depth * depth * glint * transmission * transmission;
    var light: f32 = bell(normalized) * (1.0 - smoothstep(0.035, 0.092, d));
    var rays: f32 = bell(110.0 * delta.x) + bell(110.0 * delta.y);
    light += 0.092 * rays * bell(21.0 * d) * smoothstep(0.8, 1.0, depth);
    return (pigment(tint + 0.21 * depth) + vec3f(0.32)) * light * brightness;
}

// Project a series of ridges through moving haze. Near spires cross the distant light.
fn basin(uv: vec2f, t: f32, tint: f32, horizon: f32, spires: f32) -> vec3f {
    var path: f32 = 0.67 * sin(t + 1.17) + 0.14 * cos(2.0 * t);
    var sky: vec2f = vec2f(uv.x + 0.14 * path, uv.y - horizon);
    var lamp: vec2f = sky - vec2f(0.77 + 0.34 * sin(t), 0.41 + 0.09 * cos(2.0 * t));
    var ray: f32 = length(lamp);
    var wisps: f32 = vaporAt(sky * vec2f(1.81, 8.14) + vec2f(0.32 * cos(t), 0.24 * sin(t)));
    var sun: f32 = 1.0 - smoothstep(0.146, 0.155, ray);
    var glowColor: vec3f = pigment(tint + 0.33) + vec3f(0.23, 0.12, 0.09);
    var air: vec3f = pigment(tint) * (0.028 + 0.52 * bell(2.76 * sky.y) * (0.38 + wisps));
    air += glowColor * (2.77 * sun + 1.4 * bell(3.3 * ray) + 0.31 * bell(24.0 * lamp.y)) * (0.15 + 1.19 * wisps);
    air += pinlights(sky, 13.0, t, tint, 0.0) * smoothstep(0.13, 0.92, sky.y);
    if (sky.y > 0.77) { return air; }
    // Follow a viewing ray over the basalt bed, retaining the closest grazing hit.
    var best: f32 = 1.0;
    var travel: f32 = 4.0;
    var prev: f32 = 0.24;
    var lastZ: f32 = 0.29;
    var offset: vec2f = vec2f(0.69 * path, 0.17 * sin(t));
    for (var k: i32 = 0; k < 14; k++) {
        var depth: f32 = 0.41 + 0.083 * f32(k) + 0.0151 * f32(k * k);
        var footprint: vec2f = vec2f(uv.x * depth, depth) + offset;
        var baseRock: f32 = densityAt(footprint * vec2f(2.21, 1.44));
        var rough: f32 = abs(sin(12.0 * footprint.x + 9.4 * footprint.y + 6.0 * baseRock));
        var reliefY: f32 = (0.69 + spires * 0.36) * baseRock + 0.129 * rough - 0.531;
        var gap: f32 = (sky.y + 0.24) * depth - reliefY - 0.36 * smoothstep(0.5, 1.51, depth) + 0.21;
        if (gap < best) {
            best = gap;
            travel = mix(lastZ, depth, clamp(prev / max(0.0001,prev - gap), 0.0, 1.0));
        }
        if (gap < -0.005) { break; }
        lastZ = depth;
        prev = gap;
    }
    if (best < 0.03) {
        var hit: vec2f = vec2f(uv.x * travel,travel) + offset;
        var mapUV: vec2f = hit * vec2f(2.21, 1.44);
        var base: f32 = densityAt(mapUV);
        var slopeX: f32 = densityAt(mapUV + vec2f(0.047,0.0)) - base;
        var slopeZ: f32 = densityAt(mapUV + vec2f(0.0,0.054)) - base;
        var normal: vec3f = normalize(vec3f(-slopeX,0.02,-0.69 * slopeZ));
        var lit: f32 = max(0.0,dot(normal,vec3f(0.75,0.33,0.57)));
        var strata: f32 = densityAt(hit * 11.2 + vec2f(travel * 6.0,sky.y * travel * 39.0));
        var fade: f32 = smoothstep(0.47,4.9,travel);
        var rock: vec3f = pigment(tint + 0.073) * (0.059 + 0.14 * strata + 0.26 * fade);
        rock += glowColor * (0.13 + 0.93 * bell(2.3 * ray)) * lit * (strata * 0.65 + 0.19);
        rock += glowColor * 0.35 * bell(91.0 * best) * strata;
        air = mix(air,rock,(1.0 - 0.56 * fade) * (1.0 - smoothstep(-0.006,0.005,best)));
    }
    return air;
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);
    var windowUV: vec2f = p;
    windowUV.x = windowUV.x * -1.2;
    p *= 1.13;

    var tilt: f32 = 0.54 * sin(t + 0.27);
    var slope: vec2f = vec2f(0.51 * p.x,0.51 * p.y);
    var turn: f32 = -t + 0.21 * sin(2.0 * t);
    var scale: f32 = 0.9 + 0.23 * sin(2.0 * t);
    var skew: f32 = 1.0 / max(0.45,cos(tilt) + slope.x * sin(tilt));
    var face: vec2f = vec2f(p.x,p.y * cos(tilt)) * skew;
    var q: vec2f = rot(face, turn) * scale;
    var gate: vec2f = fold(q, 3.0);
    var depthGate: vec2f = fold(rot(1.19 * face + vec2f(0.32 * sin(tilt) * skew,0.0),turn) * scale,3.0);
    var weight: f32 = 1.0;
    for (var i: i32 = 0; i < 8; i++) {
        var k: f32 = f32(i);
        q = fold(q, 3.0) * 1.91 - vec2f(0.94 + 0.12 * bass, 0.0);
        q = rot(q, 0.21 * mid + 0.31 * sin(2.0 * t - 0.45 * k));
        var d: f32 = fold(q, 3.0).x - 0.47;
        var s: f32 = q.x - 0.88 * q.y;
        var tint: f32 = k * 0.118 + 0.107 * cos(s);
        var spark: f32 = ridge(cos(5.0 * s - t + k));
        // Stop fine recursive detail at the pixel footprint.
        weight *= 1.0 - smoothstep(0.12, 0.66, length(fwidth(q)));
        col += weight * (0.69 + spark + 0.37 * treble) * neon(d, 0.017 + 0.012 * treble, tint);
        col += weight * pigment(tint + 0.11) * bell(8.0 * d) * (0.095 + 0.31 * spark);
        col += weight * neon(length(q), 0.035, tint + 0.23);
        weight *= 0.792 * (0.46 + 0.54 * smoothstep(0.009, 0.062, abs(d)));
    }
    var throat: f32 = gate.x - 0.194 + 0.098 * sin(3.0 * t) - 0.045 * bass;
    col *= smoothstep(0.0, 0.066, throat) * (1.0 - smoothstep(1.22, 1.52, length(gate)));
    col += enamel(throat, 0.046, 0.09, 4.0 * gate.y + t);

    // Receding triangular portals flow out of the central aperture.
    var tunnel: f32 = log(max(gate.x, 0.004));
    var lamp: f32 = ridge(cos(7.0 * gate.y / (gate.x + 0.003) - 3.0 * t));
    var beam: f32 = cell(tunnel * 1.36 - 4.0 * t / TAU);
    col += pigment(0.55) * (0.081 + 0.76 * lamp) * bell(6.0 * beam) * smoothstep(0.02, 0.06, gate.x);
    col += pigment(0.47) * 0.58 * bell(11.0 * throat);

    var transmission: f32 = bell(4.5 * dot(col, vec3f(0.28, 0.55, 0.17)));
    col += basin(windowUV, t, 0.1, -0.44, 0.69) * transmission;

    // Defocus increases as the nearest motes sweep across the focal plane.
    var flowUV: vec2f = windowUV + vec2f(0.57 * sin(t), 0.26 * cos(t));
    var motes: f32 = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);
    col *= 0.66;

    var jamb: f32 = abs(throat - 0.073) - 0.044;
    var channel: f32 = abs(cell(gate.y * 10.0)) - 0.23;
    var nick: f32 = max(abs(throat - 0.071) - 0.026, channel * 0.08);
    var chase: f32 = ridge(cos(13.0 * gate.y + 4.0 * t));
    var deep: f32 = throat - gate.x + depthGate.x;
    var sideWall: f32 = max(min(throat,deep) - 0.117,0.029 - max(throat,deep));
    var facet: f32 = smoothstep(-0.08,0.12,deep - throat);
    var wallZ: f32 = clamp((mix(0.117,0.029,facet) - throat) / (abs(deep - throat) + 0.0001) * sign(deep - throat),0.0,1.0);
    var ribs: f32 = bell(14.0 * cell(wallZ * 4.0));
    var wallLight: vec3f = pigment(0.177 + 0.23 * facet) * (0.12 + 0.74 * ribs + 0.65 * chase) * (1.0 - 0.74 * wallZ);
    col = mix(col,wallLight,1.0 - smoothstep(-0.004,0.004,sideWall));
    col *= 0.081 + 0.919 * smoothstep(-0.013, 0.018, jamb);
    col += pigment(0.26) * bell(137.0 * jamb) * (0.58 + 1.6 * chase);
    col += pigment(-0.08) * bell(209.0 * nick) * (0.57 + 2.41 * chase);
    var distant: f32 = 0.41 * bell(16.0 * beam) * (1.0 - smoothstep(-0.05, -0.01, throat));
    col += (pigment(0.164) + vec3f(0.37)) * distant * smoothstep(0.006, 0.06, gate.x);

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},r=null;if(n&&Object.keys(o).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(o))n.shaders[i]={...t}}n&&r&&(n.help=r);var v="vj/deltaGate",d="vj",h="deltaGate",p=n;export{p as default,v as effectId,h as effectName,r as help,d as namespace};
