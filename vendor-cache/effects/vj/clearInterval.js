/* vj/clearInterval */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Clear Interval",func:"clearInterval",namespace:"vj",description:"A column of near-white light dissolves into two soft horizons. Mids widen the space between them.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.118,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjClearInterval",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

clearInterval(
    bass: audio(band: audioBand.low, min: 0, max: 1),
    mid: audio(band: audioBand.mid, min: 0, max: 1),
    treble: audio(band: audioBand.high, min: 0, max: 1)
).write(o0)
render(o0)`,loopLevel:"exact",tiling:"none",tilingReason:"The bloom and diffraction passes gather light from the entire frame."});var a={diffuse:{glsl:`#version 300 es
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
`},vjClearInterval:{glsl:`#version 300 es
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

float cell(float x) {
    return fract(x + 0.5) - 0.5;
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
}

float pulse(float t) {
    return 0.5 + 0.5 * cos(t);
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

// Smooth lattice field. Integer corner products stay inside exact float range.
float grit(vec2 p) {
    vec2 base = floor(p);
    vec2 f = fract(p);
    f = f * f * (vec2(3.0) - 2.0 * f);
    vec4 u = vec4(base.x) + vec4(0.0, 1.0, 0.0, 1.0);
    vec4 v = vec4(base.y) + vec4(0.0, 0.0, 1.0, 1.0);
    u -= 251.0 * floor(u / 251.0);
    v -= 241.0 * floor(v / 241.0);
    vec4 z = (u + vec4(57.0)) * (v + vec4(83.0)) + u * u + v * v;
    z -= 257.0 * floor(z / 257.0);
    z = fract(z * z / 263.0);
    return mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y);
}

float relief(vec2 p) {
    vec2 q = vec2(1.69 * p.x - 1.34 * p.y, 1.34 * p.x + 1.69 * p.y);
    return 0.56 * grit(p) + 0.29 * grit(q) + 0.15 * grit(5.17 * p);
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);
    vec2 moon = p - vec2(0.5 * sin(t), 0.054 + 0.071 * cos(3.0 * t));
    float r = length(moon);
    col = pigment(0.08) * (0.14 * bell(4.0 * r) + 0.21 * bell(3.0 * (p.y + 0.22)));
    vec2 stars = rot(p, 0.12 * sin(t)) * 13.0;
    vec2 center = floor(stars);
    vec2 seed = fract(center * vec2(0.1317, 0.0931));
    seed += vec2(dot(seed, seed.yx + vec2(19.19)));
    float flicker = 19.0 * fract((seed.x + seed.y) * seed.y);
    float star = length(fract(stars) - vec2(0.5) - 0.36 * sin(vec2(flicker, 3.1 * flicker)));
    col += vec3(bell(star * 23.0) * ridge(sin(13.0 * flicker - 3.0 * t)) * (0.27 + 0.72 * treble));

    float h = -p.y - 0.15 + 0.057 * bass;
    float z = 1.0 / (0.224 + max(0.0, h));
    float x = moon.x - 0.183 * sin(5.7 * p.y - 3.0 * t) - 0.042 * sin(p.y * 11.0 - 5.0 * t);
    float width = 0.077 + 0.087 * mid + 0.46 * p.y * p.y;
    float passage = 8.0 * p.y - 5.0 * t;
    col += pigment(0.117 * p.y) * bell(x / width) * (0.71 + 0.92 * bass);
    col += vec3(1.92 * bell(4.8 * x / width) * (0.57 + 0.78 * pulse(passage)));
    for (int i = 0; i < 4; i++) {
        float k = float(i);
        float ribbon = x + width * (1.0 + 0.36 * k) * sin(4.0 * p.y - 2.0 * t + 1.57 * k);
        col += neon(ribbon, 0.003 + 0.004 * treble, 0.108 * k) * (0.19 + 0.51 * pulse(passage + k));
    }
    // Wind shears the high cirrus across a slower band of luminous haze.
    vec2 windPos = p + vec2(0.38 * sin(t), 0.052 * cos(2.0 * t));
    vec2 stratus = vec2(3.16 * windPos.x - 0.56 * windPos.y, 8.2 * windPos.y + 0.49 * sin(3.3 * windPos.x + t));
    float vapour = relief(stratus + vec2(-0.56 * sin(t), 0.49 * cos(t)));
    float wisps = relief(stratus * vec2(3.76, 3.18) + vec2(vapour, 3.9 * vapour));
    float billows = 0.72 * vapour + 0.28 * wisps;
    float threadLight = bell(16.1 * (billows - 0.553)) * smoothstep(0.314, 0.75, vapour);
    float lightReach = bell(length(moon) * 1.33);
    float thinAir = bell(2.29 * (windPos.y - 0.186));
    vec3 coldSky = mix(pigment(0.384), vec3(0.96, 0.94, 0.93), 0.096);
    vec3 sunlit = mix(pigment(0.97), vec3(1.0, 0.94, 0.84), 0.13);
    col += coldSky * (0.061 + 0.41 * billows + 0.151 * wisps) * (0.19 + thinAir);
    col += sunlit * (0.13 + 0.831 * threadLight + 0.319 * wisps) * (0.37 + 1.38 * lightReach) * thinAir;
    if (h < 0.01 && h > -0.88) {
        // Follow a viewing ray over the basalt bed, retaining the closest grazing hit.
        float best = 1.0;
        float travel = 4.0;
        float prev = 0.24;
        float lastZ = 0.29;
        vec2 offset = vec2(0.69 * sin(t), 0.17 * sin(t));
        for (int k = 0; k < 14; k++) {
            float depth = 0.41 + 0.083 * float(k) + 0.0151 * float(k * k);
            vec2 footprint = vec2(p.x * depth, depth) + offset;
            float baseRock = grit(footprint * vec2(2.21, 1.44));
            float rough = abs(sin(12.0 * footprint.x + 9.4 * footprint.y + 6.0 * baseRock));
            float reliefY = (0.69 + smoothstep(0.17,1.42,abs(footprint.x)) * 0.36) * baseRock + 0.129 * rough - 0.531;
            float gap = ((-h) + 0.24) * depth - reliefY - 0.36 * smoothstep(0.5, 1.51, depth) + 0.21;
            if (gap < best) {
                best = gap;
                travel = mix(lastZ, depth, clamp(prev / max(0.0001,prev - gap), 0.0, 1.0));
            }
            if (gap < -0.005) { break; }
            lastZ = depth;
            prev = gap;
        }
        if (best < 0.03) {
            vec2 hit = vec2(p.x * travel,travel) + offset;
            vec2 mapUV = hit * vec2(2.21, 1.44);
            float base = grit(mapUV);
            float slopeX = grit(mapUV + vec2(0.047,0.0)) - base;
            float slopeZ = grit(mapUV + vec2(0.0,0.054)) - base;
            vec3 normal = normalize(vec3(-slopeX,0.02,-0.69 * slopeZ));
            float lit = max(0.0,dot(normal,vec3(0.75,0.33,0.57)));
            float strata = grit(hit * 11.2 + vec2(travel * 6.0,(-h) * travel * 39.0));
            float fade = smoothstep(0.47,4.9,travel);
            vec3 rock = coldSky * (0.059 + 0.14 * strata + 0.26 * fade);
            rock += sunlit * (0.13 + 0.93 * bell(1.7 * r)) * lit * (strata * 0.65 + 0.19);
            rock += sunlit * 0.35 * bell(91.0 * best) * strata;
            col = mix(col,rock,(1.0 - 0.56 * fade) * (1.0 - smoothstep(-0.006,0.005,best)));
        }
    }
    float wave = (0.012 + 0.023 * treble) * sin(17.0 * p.x * z + 7.0 * z + 3.0 * t) + 0.043 * sin(5.1 * p.x * z + 10.0 * z + 7.0 * t);
    float ripple = cell((z + wave) * 3.1 + 6.0 * t / TAU);
    float mask = bell((x + wave) * (2.1 + 0.66 * z));
    vec3 sea = (0.096 + mask * 0.637) * neon(ripple, 0.029 + 0.059 * treble, 0.16 + 0.052 * z);
    sea += pigment(0.043) * mask * 0.63 * bell(h * 2.0);
    float split = h + 0.118 + 0.174 * mid + 0.061 * sin(4.0 * t + p.x * 2.1);
    col += pigment(-0.07) * 0.97 * bell(split * 28.0) * bell(1.61 * p.x);
    col += vec3(0.86 * bell(19.0 * h) * bell(x * 2.8));
    sea += pigment(0.035) * 0.91 * bell((x + 1.4 * wave) * 14.0) * bell(h * 1.8);
    vec2 rippled = vec2(p.x * z, z * 2.51) + vec2(0.24 * cos(t), 0.72 * sin(t));
    float surface = relief(rippled * vec2(5.8, 9.1) + vec2(wave * 4.93));
    float foam = bell(17.21 * (surface - 0.621)) * bell(3.83 * ripple);
    sea *= 0.37 + 1.13 * surface;
    sea += mix(coldSky, sunlit, mask) * (surface * 0.24 + foam * (0.71 + 1.31 * mask));
    sea += sunlit * (0.53 + 0.67 * mask) * bell(11.38 * h) * (0.261 + 1.08 * wisps);
    col = mix(col, sea, smoothstep(-0.004, 0.005, h));
    col += neon(h, 0.003, 0.1) * 0.48;

    // Curved wave fronts gather into foam toward the viewer.
    float nearWater = smoothstep(0.03, 0.53, h);
    vec2 wake = vec2(p.x * z, z + 0.21 * wave);
    float spray = relief(wake * vec2(5.7, 17.1) + vec2(0.38 * sin(t), 0.32 * cos(t)));
    float ring = length(wake - vec2(0.76 * sin(t), 2.37));
    float swell = cos(31.3 * ring + 3.73 * surface + spray * 3.41 - 6.0 * t);
    float breaking = bell(9.17 * (spray + 0.19 * swell - 0.641));
    vec3 foamLight = mix(coldSky, sunlit, mask);
    col += nearWater * foamLight * (0.059 + 0.67 * mask + 0.23 * treble) * breaking * (0.36 + 0.61 * surface);
    col += nearWater * sunlit * ridge(swell) * (0.03 + 0.61 * mask) * bell(1.58 * (ring - 0.76));

    vec2 fireflies = p * 4.7 + vec2(0.41 * sin(2.0 * t + p.y), 0.33 * cos(t + p.x));
    float flash = grit(floor(fireflies));
    vec2 gnat = fract(fireflies) - vec2(0.5) + 0.21 * vec2(cos(11.4 * flash + t), sin(23.14 * flash + 2.0 * t));
    float radial = length(gnat);
    float firelight = bell(radial * 21.2) * (1.0 - smoothstep(0.17, 0.29, radial));
    col += sunlit * (1.17 + 0.81 * treble) * ridge(cos(4.0 * t + 19.4 * flash)) * firelight;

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

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
}

fn pulse(t: f32) -> f32 {
    return 0.5 + 0.5 * cos(t);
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

// Smooth lattice field. Integer corner products stay inside exact f32 range.
fn grit(p: vec2f) -> f32 {
    var base: vec2f = floor(p);
    var f: vec2f = fract(p);
    f = f * f * (vec2f(3.0) - 2.0 * f);
    var u: vec4f = vec4f(base.x) + vec4f(0.0, 1.0, 0.0, 1.0);
    var v: vec4f = vec4f(base.y) + vec4f(0.0, 0.0, 1.0, 1.0);
    u -= 251.0 * floor(u / 251.0);
    v -= 241.0 * floor(v / 241.0);
    var z: vec4f = (u + vec4f(57.0)) * (v + vec4f(83.0)) + u * u + v * v;
    z -= 257.0 * floor(z / 257.0);
    z = fract(z * z / 263.0);
    return mix(mix(z.x, z.y, f.x), mix(z.z, z.w, f.x), f.y);
}

fn relief(p: vec2f) -> f32 {
    var q: vec2f = vec2f(1.69 * p.x - 1.34 * p.y, 1.34 * p.x + 1.69 * p.y);
    return 0.56 * grit(p) + 0.29 * grit(q) + 0.15 * grit(5.17 * p);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);
    var moon: vec2f = p - vec2f(0.5 * sin(t), 0.054 + 0.071 * cos(3.0 * t));
    var r: f32 = length(moon);
    col = pigment(0.08) * (0.14 * bell(4.0 * r) + 0.21 * bell(3.0 * (p.y + 0.22)));
    var stars: vec2f = rot(p, 0.12 * sin(t)) * 13.0;
    var center: vec2f = floor(stars);
    var seed: vec2f = fract(center * vec2f(0.1317, 0.0931));
    seed += vec2f(dot(seed, seed.yx + vec2f(19.19)));
    var flicker: f32 = 19.0 * fract((seed.x + seed.y) * seed.y);
    var star: f32 = length(fract(stars) - vec2f(0.5) - 0.36 * sin(vec2f(flicker, 3.1 * flicker)));
    col += vec3f(bell(star * 23.0) * ridge(sin(13.0 * flicker - 3.0 * t)) * (0.27 + 0.72 * treble));

    var h: f32 = -p.y - 0.15 + 0.057 * bass;
    var z: f32 = 1.0 / (0.224 + max(0.0, h));
    var x: f32 = moon.x - 0.183 * sin(5.7 * p.y - 3.0 * t) - 0.042 * sin(p.y * 11.0 - 5.0 * t);
    var width: f32 = 0.077 + 0.087 * mid + 0.46 * p.y * p.y;
    var passage: f32 = 8.0 * p.y - 5.0 * t;
    col += pigment(0.117 * p.y) * bell(x / width) * (0.71 + 0.92 * bass);
    col += vec3f(1.92 * bell(4.8 * x / width) * (0.57 + 0.78 * pulse(passage)));
    for (var i: i32 = 0; i < 4; i++) {
        var k: f32 = f32(i);
        var ribbon: f32 = x + width * (1.0 + 0.36 * k) * sin(4.0 * p.y - 2.0 * t + 1.57 * k);
        col += neon(ribbon, 0.003 + 0.004 * treble, 0.108 * k) * (0.19 + 0.51 * pulse(passage + k));
    }
    // Wind shears the high cirrus across a slower band of luminous haze.
    var windPos: vec2f = p + vec2f(0.38 * sin(t), 0.052 * cos(2.0 * t));
    var stratus: vec2f = vec2f(3.16 * windPos.x - 0.56 * windPos.y, 8.2 * windPos.y + 0.49 * sin(3.3 * windPos.x + t));
    var vapour: f32 = relief(stratus + vec2f(-0.56 * sin(t), 0.49 * cos(t)));
    var wisps: f32 = relief(stratus * vec2f(3.76, 3.18) + vec2f(vapour, 3.9 * vapour));
    var billows: f32 = 0.72 * vapour + 0.28 * wisps;
    var threadLight: f32 = bell(16.1 * (billows - 0.553)) * smoothstep(0.314, 0.75, vapour);
    var lightReach: f32 = bell(length(moon) * 1.33);
    var thinAir: f32 = bell(2.29 * (windPos.y - 0.186));
    var coldSky: vec3f = mix(pigment(0.384), vec3f(0.96, 0.94, 0.93), 0.096);
    var sunlit: vec3f = mix(pigment(0.97), vec3f(1.0, 0.94, 0.84), 0.13);
    col += coldSky * (0.061 + 0.41 * billows + 0.151 * wisps) * (0.19 + thinAir);
    col += sunlit * (0.13 + 0.831 * threadLight + 0.319 * wisps) * (0.37 + 1.38 * lightReach) * thinAir;
    if (h < 0.01 && h > -0.88) {
        // Follow a viewing ray over the basalt bed, retaining the closest grazing hit.
        var best: f32 = 1.0;
        var travel: f32 = 4.0;
        var prev: f32 = 0.24;
        var lastZ: f32 = 0.29;
        var offset: vec2f = vec2f(0.69 * sin(t), 0.17 * sin(t));
        for (var k: i32 = 0; k < 14; k++) {
            var depth: f32 = 0.41 + 0.083 * f32(k) + 0.0151 * f32(k * k);
            var footprint: vec2f = vec2f(p.x * depth, depth) + offset;
            var baseRock: f32 = grit(footprint * vec2f(2.21, 1.44));
            var rough: f32 = abs(sin(12.0 * footprint.x + 9.4 * footprint.y + 6.0 * baseRock));
            var reliefY: f32 = (0.69 + smoothstep(0.17,1.42,abs(footprint.x)) * 0.36) * baseRock + 0.129 * rough - 0.531;
            var gap: f32 = ((-h) + 0.24) * depth - reliefY - 0.36 * smoothstep(0.5, 1.51, depth) + 0.21;
            if (gap < best) {
                best = gap;
                travel = mix(lastZ, depth, clamp(prev / max(0.0001,prev - gap), 0.0, 1.0));
            }
            if (gap < -0.005) { break; }
            lastZ = depth;
            prev = gap;
        }
        if (best < 0.03) {
            var hit: vec2f = vec2f(p.x * travel,travel) + offset;
            var mapUV: vec2f = hit * vec2f(2.21, 1.44);
            var base: f32 = grit(mapUV);
            var slopeX: f32 = grit(mapUV + vec2f(0.047,0.0)) - base;
            var slopeZ: f32 = grit(mapUV + vec2f(0.0,0.054)) - base;
            var normal: vec3f = normalize(vec3f(-slopeX,0.02,-0.69 * slopeZ));
            var lit: f32 = max(0.0,dot(normal,vec3f(0.75,0.33,0.57)));
            var strata: f32 = grit(hit * 11.2 + vec2f(travel * 6.0,(-h) * travel * 39.0));
            var fade: f32 = smoothstep(0.47,4.9,travel);
            var rock: vec3f = coldSky * (0.059 + 0.14 * strata + 0.26 * fade);
            rock += sunlit * (0.13 + 0.93 * bell(1.7 * r)) * lit * (strata * 0.65 + 0.19);
            rock += sunlit * 0.35 * bell(91.0 * best) * strata;
            col = mix(col,rock,(1.0 - 0.56 * fade) * (1.0 - smoothstep(-0.006,0.005,best)));
        }
    }
    var wave: f32 = (0.012 + 0.023 * treble) * sin(17.0 * p.x * z + 7.0 * z + 3.0 * t) + 0.043 * sin(5.1 * p.x * z + 10.0 * z + 7.0 * t);
    var ripple: f32 = cell((z + wave) * 3.1 + 6.0 * t / TAU);
    var mask: f32 = bell((x + wave) * (2.1 + 0.66 * z));
    var sea: vec3f = (0.096 + mask * 0.637) * neon(ripple, 0.029 + 0.059 * treble, 0.16 + 0.052 * z);
    sea += pigment(0.043) * mask * 0.63 * bell(h * 2.0);
    var split: f32 = h + 0.118 + 0.174 * mid + 0.061 * sin(4.0 * t + p.x * 2.1);
    col += pigment(-0.07) * 0.97 * bell(split * 28.0) * bell(1.61 * p.x);
    col += vec3f(0.86 * bell(19.0 * h) * bell(x * 2.8));
    sea += pigment(0.035) * 0.91 * bell((x + 1.4 * wave) * 14.0) * bell(h * 1.8);
    var rippled: vec2f = vec2f(p.x * z, z * 2.51) + vec2f(0.24 * cos(t), 0.72 * sin(t));
    var surface: f32 = relief(rippled * vec2f(5.8, 9.1) + vec2f(wave * 4.93));
    var foam: f32 = bell(17.21 * (surface - 0.621)) * bell(3.83 * ripple);
    sea *= 0.37 + 1.13 * surface;
    sea += mix(coldSky, sunlit, mask) * (surface * 0.24 + foam * (0.71 + 1.31 * mask));
    sea += sunlit * (0.53 + 0.67 * mask) * bell(11.38 * h) * (0.261 + 1.08 * wisps);
    col = mix(col, sea, smoothstep(-0.004, 0.005, h));
    col += neon(h, 0.003, 0.1) * 0.48;

    // Curved wave fronts gather into foam toward the viewer.
    var nearWater: f32 = smoothstep(0.03, 0.53, h);
    var wake: vec2f = vec2f(p.x * z, z + 0.21 * wave);
    var spray: f32 = relief(wake * vec2f(5.7, 17.1) + vec2f(0.38 * sin(t), 0.32 * cos(t)));
    var ring: f32 = length(wake - vec2f(0.76 * sin(t), 2.37));
    var swell: f32 = cos(31.3 * ring + 3.73 * surface + spray * 3.41 - 6.0 * t);
    var breaking: f32 = bell(9.17 * (spray + 0.19 * swell - 0.641));
    var foamLight: vec3f = mix(coldSky, sunlit, mask);
    col += nearWater * foamLight * (0.059 + 0.67 * mask + 0.23 * treble) * breaking * (0.36 + 0.61 * surface);
    col += nearWater * sunlit * ridge(swell) * (0.03 + 0.61 * mask) * bell(1.58 * (ring - 0.76));

    var fireflies: vec2f = p * 4.7 + vec2f(0.41 * sin(2.0 * t + p.y), 0.33 * cos(t + p.x));
    var flash: f32 = grit(floor(fireflies));
    var gnat: vec2f = fract(fireflies) - vec2f(0.5) + 0.21 * vec2f(cos(11.4 * flash + t), sin(23.14 * flash + 2.0 * t));
    var radial: f32 = length(gnat);
    var firelight: f32 = bell(radial * 21.2) * (1.0 - smoothstep(0.17, 0.29, radial));
    col += sunlit * (1.17 + 0.81 * treble) * ridge(cos(4.0 * t + 19.4 * flash)) * firelight;

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(a))t.shaders[r]={...n}}t&&o&&(t.help=o);var v="vj/clearInterval",p="vj",h="clearInterval",u=t;export{u as default,v as effectId,h as effectName,o as help,p as namespace};
