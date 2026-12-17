/* vj/orbitScript */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Orbit Script",func:"orbitScript",namespace:"vj",description:"An orbital pen draws a shifting calligraphic signature through three harmonic cycles.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.718,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"},pathSamples:{width:109,height:1,format:"rgba32f"}},passes:[{name:"projectPath",program:"vjOrbitScriptPath",inputs:{},outputs:{fragColor:"pathSamples"},blend:!1},{name:"render",program:"vjOrbitScript",inputs:{pathTex:"pathSamples"},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

orbitScript(
    bass: audio(band: audioBand.low, min: 0, max: 1),
    mid: audio(band: audioBand.mid, min: 0, max: 1),
    treble: audio(band: audioBand.high, min: 0, max: 1)
).write(o0)
render(o0)`,loopLevel:"exact",tiling:"none",tilingReason:"The bloom and diffraction passes gather light from the entire frame."});var r={diffuse:{glsl:`#version 300 es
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
`},vjOrbitScript:{glsl:`#version 300 es
precision highp float;
precision highp sampler2D;

uniform vec2 resolution;
uniform float time;
uniform float zoom;
uniform float phase;
uniform float bass;
uniform float mid;
uniform float treble;
uniform float hue;
uniform float glow;
uniform sampler2D pathTex;
out vec4 fragColor;

const float TAU = 6.28318530718;

vec2 rot(vec2 v, float a) {
    return cos(a) * v + sin(a) * vec2(-v.y, v.x);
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
    for (int j = 0; j < 5; j++) {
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

// Traverse the city grid in front-to-back order. The first slab hit
// gives both the visible face and its floor coordinates.
vec3 district(vec3 sky, vec2 view, float t, float tint) {
    vec3 ro = vec3(1.41 * sin(t), 3.61 + 0.13 * cos(t), -1.63 + 0.62 * cos(t));
    vec3 d = normalize(vec3(view.x, view.y - 0.127, 1.49));
    vec3 inv = vec3(1.0) / (mix(vec3(-1.0), vec3(1.0), step(vec3(0.0), d)) * max(abs(d), vec3(0.00001)));
    float z = 0.01;
    for (int i = 0; i < 32; i++) {
        vec2 id = floor(ro.xz + z * d.xz);
        float seed = seedAt(id);
        float h = 0.86 + 3.97 * seed;
        vec3 centre = vec3(id.x + 0.5, h - 3.0, id.y + 0.5);
        vec3 extent = vec3(0.241 + 0.178 * seed, 3.0, 0.329);
        vec3 m = (centre - ro) * inv;
        vec3 f = extent * abs(inv);
        vec3 enter = m - f;
        vec3 leave = m + f;
        float start = max(enter.x, max(enter.y, enter.z));
        float end = min(leave.x, min(leave.y, leave.z));
        if (start < end && start > 0.0 && id.y > 1.0) {
            vec3 v = ro + d * start - centre;
            float side = step(enter.z, enter.x);
            vec2 panel = vec2(mix(v.x, v.z, side), v.y);
            float shade = 0.071 + 0.166 * seed + 0.158 * side;
            vec2 window = panel * vec2(9.0, 5.0);
            float lit = seedAt(floor(window) + id * 17.0);
            vec2 hole = abs(fract(window) - vec2(0.5));
            float glowLine = 1.0 - smoothstep(0.217, 0.321, max(hole.x, hole.y));
            vec3 surface = pigment(tint + 0.482 + 0.1 * seed) * shade;
            surface += pigment(0.059 + 0.519 * lit) * glowLine * lit * lit * 1.51;
            surface += pigment(0.92) * (0.39 + treble) * bell(31.0 * (v.y - 3.0));
            return mix(sky, surface, exp(-0.041 * start));
        }
        vec2 exits = (id + step(vec2(0.0), d.xz) - ro.xz) * inv.xz;
        z = min(exits.x, exits.y) + 0.0004;
        if (z > 29.0 || ro.y + d.y * z > 5.0) { break; }
    }
    return sky;
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);
    vec2 vista = p;
    vec2 windowUV = p;
    windowUV.x = windowUV.x * -1.31;

    // Violet ink and the tapering splash of a moving nib.
    p = rot(p - vec2(0.113 * cos(t), 0.038 * sin(4.0 * t)), 0.094 * sin(2.0 * t));
    vec2 tip = texelFetch(pathTex, ivec2(102, 0), 0).xy;
    vec2 grainPos = rot(p + 0.072 * tip, 0.37);
    float pool = grainPos.y + 0.148 * sin(4.6 * grainPos.x + 2.0 * t) + 0.071 * cos(7.1 * grainPos.x - 3.0 * t);
    float marbling = cos(18.0 * pool + 2.0 * sin(5.41 * pool + 2.0 * t));
    float varnish = ridge(cos(1.81 * grainPos.x + 3.0 * t));
    col = pigment(-0.133 + 0.082 * pool) * (0.073 + 0.26 * bell(1.31 * pool));
    col += pigment(0.1) * (0.053 + 0.35 * varnish) * bell(2.1 * marbling);
    col += pigment(0.295) * 1.71 * bell(8.0 * length(p - tip));
    for (int j = 1; j < 7; j++) {
        float age = float(j) / 7.0;
        vec2 drop = texelFetch(pathTex, ivec2(102 + j, 0), 0).xy;
        col += pigment(0.31) * (1.0 - age) * bell(length(p - drop) * (33.0 + 33.0 * age));
    }
    // The traveling nib illuminates the nearest rooftops.
    vec2 city = vista + vec2(0.11 * sin(t), 0.61);
    float halo = length(p - tip);
    float trace = bell(34.0 * (p.x - tip.x)) * bell(3.48 * halo);
    float spray = vaporAt(city * vec2(1.62, 4.63) + vec2(cos(t), 0.71 * sin(t)));
    vec3 inkSky = pigment(-0.12 + 0.29 * spray) * (0.42 + 0.67 * spray) * bell(city.y);
    inkSky += pigment(0.25) * (1.27 * trace + 0.52 * bell(2.81 * halo));
    col = district(inkSky, city, t, 0.32) + col * 0.81;

    // Resolve the projected tube once per pixel. Depth breaks ties at crossings.
    float aura = 0.0;
    float nearest = 1000.0;
    float radial = 10.0;
    float span = 1.0;
    float z = 0.0;
    float flow = 0.0;
    vec2 local = vec2(0.0);
    vec2 tangent = vec2(1.0, 0.0);
    vec3 prev = texelFetch(pathTex, ivec2(0, 0), 0).xyz;
    for (int i = 1; i <= 101; i++) {
        float u = float(i) / 101.0;
        vec3 next = texelFetch(pathTex, ivec2(i, 0), 0).xyz;
        vec2 axis = next.xy - prev.xy;
        // Skip spans outside the support of the widest halo.
        vec2 gapToBox = abs(p - 0.5 * (next.xy + prev.xy)) - 0.5 * abs(axis);
        if (max(gapToBox.x, gapToBox.y) < 0.313) {
            float along = clamp(dot(p - prev.xy, axis) / max(dot(axis, axis), 0.000001), 0.0, 1.0);
            vec3 samplePos = mix(prev, next, along);
            vec2 offset = p - samplePos.xy;
            float d = length(offset);
            float f = (float(i - 1) + along) / 101.0;
            float width = 1.19 * (0.072 + 0.017 * bass) * (1.0 + 0.39 * samplePos.z) * (0.136 + 0.86 * pulse(TAU * f - t));
            float gap = d - width;
            float falloff = 1.0 / (1.0 + 75.0 * dot(offset, offset));
            aura += max(0.0, falloff * falloff - 0.0144) * length(axis);
            float score = gap - 0.071 * (1.0 - smoothstep(-0.014, 0.0, gap)) * max(0.0, 1.11 + samplePos.z);
            // Make a shared endpoint choose the same tangent on both backends.
            if (score + 0.000001 < nearest) {
                nearest = score;
                radial = d / width;
                span = width;
                z = samplePos.z;
                flow = f;
                local = offset / width;
                tangent = axis;
            }
        }
        prev = next;
    }
    float pixel = 2.0 / (resolution.y * zoom);
    float aa = max(0.018, 0.68 * pixel / span);
    float cover = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, radial);
    float front = sqrt(max(0.0, 1.0 - radial * radial));
    float key = max(0.0, 0.76 * front + dot(local, vec2(-0.35 + 0.146 * sin(3.0 * t), 0.51)));
    float specular = ridge(min(1.0, key));
    float pulseLight = ridge(cos(TAU * flow - t));
    float tint = 0.147 * sin(TAU * flow + 3.0 * t) + 0.19 * z - 0.031;
    float weight = 0.21 + 0.83 * smoothstep(-0.62, 0.46, z);
    float grain = bell(17.0 * (local.y + 0.25 * local.x + 0.36));
    float edge = bell((radial - 0.9) / max(aa, 0.086));
    vec3 tube = pigment(tint) * (0.31 + 0.73 * front + 1.07 * specular);
    tube += pigment(tint + 0.18) * (0.47 + 1.4 * treble) * pulseLight;
    tube += vec3(1.38 * specular * specular + 0.74 * pulseLight * front);
    tube += pigment(0.313) * grain * (0.34 + 1.61 * pulseLight);
    tube += vec3(2.07 * ridge(pulseLight) * front);
    float bank = dot(local, vec2(-tangent.y, tangent.x)) / max(length(tangent), 0.0001);
    float polish = max(0.058, 0.74 * pixel / span);
    float ribbon = bell((bank + 0.46 + 0.18 * sin(4.0 * t + 3.0 * z)) / polish);
    float lip = bell((bank - 0.71) / (0.67 * polish));
    tube *= 0.33 + 0.36 * front + 0.16 * specular;
    tube += vec3(1.45 * ribbon * (0.27 + 0.94 * specular) + 0.46 * lip);
    tube += pigment(tint + 0.147) * (0.77 * lip + 0.37 * edge);
    float quill = cos(8.0 * bank + 1.27 * sin(TAU * flow * 6.0 - 2.0 * t));
    float filament = bell(quill / (0.18 + polish));
    tube += pigment(0.47) * filament * (0.31 + 1.13 * pulseLight);
    tube += vec3(0.58 * filament * ribbon);
    tube *= 0.31 + 0.41 * filament + 0.38 * pulseLight;
    tube += pigment(0.17) * grain * (0.4 + pulseLight);
    col = mix(col, weight * tube, cover);
    col += weight * pigment(tint + 0.061) * (0.35 + 0.68 * glow) * edge * (1.0 - smoothstep(1.0, 1.92, radial));
    // The halo integrates over arc length, so it remains continuous across joints.
    col += pigment(0.14 + 0.086 * sin(3.0 * t + 3.0 * p.x)) * (0.13 + 0.69 * glow) * aura;
    col += pigment(tint) * (0.12 + 0.29 * glow) * (0.17 + 0.89 * pulseLight) * (1.0 - smoothstep(0.93, 1.84, radial));

    // Defocus increases as the nearest motes sweep across the focal plane.
    vec2 flowUV = windowUV + vec2(0.57 * sin(t), 0.26 * cos(t));
    float motes = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);
    col *= 0.66;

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

@group(0) @binding(10) var pathTex: texture_2d<f32>;

const TAU: f32 = 6.28318530718;

fn rot(v: vec2f, a: f32) -> vec2f {
    return cos(a) * v + sin(a) * vec2f(-v.y, v.x);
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
    for (var j: i32 = 0; j < 5; j++) {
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

// Traverse the city grid in front-to-back order. The first slab hit
// gives both the visible face and its floor coordinates.
fn district(sky: vec3f, view: vec2f, t: f32, tint: f32) -> vec3f {
    var ro: vec3f = vec3f(1.41 * sin(t), 3.61 + 0.13 * cos(t), -1.63 + 0.62 * cos(t));
    var d: vec3f = normalize(vec3f(view.x, view.y - 0.127, 1.49));
    var inv: vec3f = vec3f(1.0) / (mix(vec3f(-1.0), vec3f(1.0), step(vec3f(0.0), d)) * max(abs(d), vec3f(0.00001)));
    var z: f32 = 0.01;
    for (var i: i32 = 0; i < 32; i++) {
        var id: vec2f = floor(ro.xz + z * d.xz);
        var seed: f32 = seedAt(id);
        var h: f32 = 0.86 + 3.97 * seed;
        var centre: vec3f = vec3f(id.x + 0.5, h - 3.0, id.y + 0.5);
        var extent: vec3f = vec3f(0.241 + 0.178 * seed, 3.0, 0.329);
        var m: vec3f = (centre - ro) * inv;
        var f: vec3f = extent * abs(inv);
        var enter: vec3f = m - f;
        var leave: vec3f = m + f;
        var start: f32 = max(enter.x, max(enter.y, enter.z));
        var end: f32 = min(leave.x, min(leave.y, leave.z));
        if (start < end && start > 0.0 && id.y > 1.0) {
            var v: vec3f = ro + d * start - centre;
            var side: f32 = step(enter.z, enter.x);
            var panel: vec2f = vec2f(mix(v.x, v.z, side), v.y);
            var shade: f32 = 0.071 + 0.166 * seed + 0.158 * side;
            var window: vec2f = panel * vec2f(9.0, 5.0);
            var lit: f32 = seedAt(floor(window) + id * 17.0);
            var hole: vec2f = abs(fract(window) - vec2f(0.5));
            var glowLine: f32 = 1.0 - smoothstep(0.217, 0.321, max(hole.x, hole.y));
            var surface: vec3f = pigment(tint + 0.482 + 0.1 * seed) * shade;
            surface += pigment(0.059 + 0.519 * lit) * glowLine * lit * lit * 1.51;
            surface += pigment(0.92) * (0.39 + treble) * bell(31.0 * (v.y - 3.0));
            return mix(sky, surface, exp(-0.041 * start));
        }
        var exits: vec2f = (id + step(vec2f(0.0), d.xz) - ro.xz) * inv.xz;
        z = min(exits.x, exits.y) + 0.0004;
        if (z > 29.0 || ro.y + d.y * z > 5.0) { break; }
    }
    return sky;
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);
    var vista: vec2f = p;
    var windowUV: vec2f = p;
    windowUV.x = windowUV.x * -1.31;

    // Violet ink and the tapering splash of a moving nib.
    p = rot(p - vec2f(0.113 * cos(t), 0.038 * sin(4.0 * t)), 0.094 * sin(2.0 * t));
    var tip: vec2f = textureLoad(pathTex, vec2i(102, 0), 0).xy;
    var grainPos: vec2f = rot(p + 0.072 * tip, 0.37);
    var pool: f32 = grainPos.y + 0.148 * sin(4.6 * grainPos.x + 2.0 * t) + 0.071 * cos(7.1 * grainPos.x - 3.0 * t);
    var marbling: f32 = cos(18.0 * pool + 2.0 * sin(5.41 * pool + 2.0 * t));
    var varnish: f32 = ridge(cos(1.81 * grainPos.x + 3.0 * t));
    col = pigment(-0.133 + 0.082 * pool) * (0.073 + 0.26 * bell(1.31 * pool));
    col += pigment(0.1) * (0.053 + 0.35 * varnish) * bell(2.1 * marbling);
    col += pigment(0.295) * 1.71 * bell(8.0 * length(p - tip));
    for (var j: i32 = 1; j < 7; j++) {
        var age: f32 = f32(j) / 7.0;
        var drop: vec2f = textureLoad(pathTex, vec2i(102 + j, 0), 0).xy;
        col += pigment(0.31) * (1.0 - age) * bell(length(p - drop) * (33.0 + 33.0 * age));
    }
    // The traveling nib illuminates the nearest rooftops.
    var city: vec2f = vista + vec2f(0.11 * sin(t), 0.61);
    var halo: f32 = length(p - tip);
    var trace: f32 = bell(34.0 * (p.x - tip.x)) * bell(3.48 * halo);
    var spray: f32 = vaporAt(city * vec2f(1.62, 4.63) + vec2f(cos(t), 0.71 * sin(t)));
    var inkSky: vec3f = pigment(-0.12 + 0.29 * spray) * (0.42 + 0.67 * spray) * bell(city.y);
    inkSky += pigment(0.25) * (1.27 * trace + 0.52 * bell(2.81 * halo));
    col = district(inkSky, city, t, 0.32) + col * 0.81;

    // Resolve the projected tube once per pixel. Depth breaks ties at crossings.
    var aura: f32 = 0.0;
    var nearest: f32 = 1000.0;
    var radial: f32 = 10.0;
    var span: f32 = 1.0;
    var z: f32 = 0.0;
    var flow: f32 = 0.0;
    var local: vec2f = vec2f(0.0);
    var tangent: vec2f = vec2f(1.0, 0.0);
    var prev: vec3f = textureLoad(pathTex, vec2i(0, 0), 0).xyz;
    for (var i: i32 = 1; i <= 101; i++) {
        var u: f32 = f32(i) / 101.0;
        var next: vec3f = textureLoad(pathTex, vec2i(i, 0), 0).xyz;
        var axis: vec2f = next.xy - prev.xy;
        // Skip spans outside the support of the widest halo.
        var gapToBox: vec2f = abs(p - 0.5 * (next.xy + prev.xy)) - 0.5 * abs(axis);
        if (max(gapToBox.x, gapToBox.y) < 0.313) {
            var along: f32 = clamp(dot(p - prev.xy, axis) / max(dot(axis, axis), 0.000001), 0.0, 1.0);
            var samplePos: vec3f = mix(prev, next, along);
            var offset: vec2f = p - samplePos.xy;
            var d: f32 = length(offset);
            var f: f32 = (f32(i - 1) + along) / 101.0;
            var width: f32 = 1.19 * (0.072 + 0.017 * bass) * (1.0 + 0.39 * samplePos.z) * (0.136 + 0.86 * pulse(TAU * f - t));
            var gap: f32 = d - width;
            var falloff: f32 = 1.0 / (1.0 + 75.0 * dot(offset, offset));
            aura += max(0.0, falloff * falloff - 0.0144) * length(axis);
            var score: f32 = gap - 0.071 * (1.0 - smoothstep(-0.014, 0.0, gap)) * max(0.0, 1.11 + samplePos.z);
            // Make a shared endpoint choose the same tangent on both backends.
            if (score + 0.000001 < nearest) {
                nearest = score;
                radial = d / width;
                span = width;
                z = samplePos.z;
                flow = f;
                local = offset / width;
                tangent = axis;
            }
        }
        prev = next;
    }
    var pixel: f32 = 2.0 / (resolution.y * zoom);
    var aa: f32 = max(0.018, 0.68 * pixel / span);
    var cover: f32 = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, radial);
    var front: f32 = sqrt(max(0.0, 1.0 - radial * radial));
    var key: f32 = max(0.0, 0.76 * front + dot(local, vec2f(-0.35 + 0.146 * sin(3.0 * t), 0.51)));
    var specular: f32 = ridge(min(1.0, key));
    var pulseLight: f32 = ridge(cos(TAU * flow - t));
    var tint: f32 = 0.147 * sin(TAU * flow + 3.0 * t) + 0.19 * z - 0.031;
    var weight: f32 = 0.21 + 0.83 * smoothstep(-0.62, 0.46, z);
    var grain: f32 = bell(17.0 * (local.y + 0.25 * local.x + 0.36));
    var edge: f32 = bell((radial - 0.9) / max(aa, 0.086));
    var tube: vec3f = pigment(tint) * (0.31 + 0.73 * front + 1.07 * specular);
    tube += pigment(tint + 0.18) * (0.47 + 1.4 * treble) * pulseLight;
    tube += vec3f(1.38 * specular * specular + 0.74 * pulseLight * front);
    tube += pigment(0.313) * grain * (0.34 + 1.61 * pulseLight);
    tube += vec3f(2.07 * ridge(pulseLight) * front);
    var bank: f32 = dot(local, vec2f(-tangent.y, tangent.x)) / max(length(tangent), 0.0001);
    var polish: f32 = max(0.058, 0.74 * pixel / span);
    var ribbon: f32 = bell((bank + 0.46 + 0.18 * sin(4.0 * t + 3.0 * z)) / polish);
    var lip: f32 = bell((bank - 0.71) / (0.67 * polish));
    tube *= 0.33 + 0.36 * front + 0.16 * specular;
    tube += vec3f(1.45 * ribbon * (0.27 + 0.94 * specular) + 0.46 * lip);
    tube += pigment(tint + 0.147) * (0.77 * lip + 0.37 * edge);
    var quill: f32 = cos(8.0 * bank + 1.27 * sin(TAU * flow * 6.0 - 2.0 * t));
    var filament: f32 = bell(quill / (0.18 + polish));
    tube += pigment(0.47) * filament * (0.31 + 1.13 * pulseLight);
    tube += vec3f(0.58 * filament * ribbon);
    tube *= 0.31 + 0.41 * filament + 0.38 * pulseLight;
    tube += pigment(0.17) * grain * (0.4 + pulseLight);
    col = mix(col, weight * tube, cover);
    col += weight * pigment(tint + 0.061) * (0.35 + 0.68 * glow) * edge * (1.0 - smoothstep(1.0, 1.92, radial));
    // The halo integrates over arc length, so it remains continuous across joints.
    col += pigment(0.14 + 0.086 * sin(3.0 * t + 3.0 * p.x)) * (0.13 + 0.69 * glow) * aura;
    col += pigment(tint) * (0.12 + 0.29 * glow) * (0.17 + 0.89 * pulseLight) * (1.0 - smoothstep(0.93, 1.84, radial));

    // Defocus increases as the nearest motes sweep across the focal plane.
    var flowUV: vec2f = windowUV + vec2f(0.57 * sin(t), 0.26 * cos(t));
    var motes: f32 = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);
    col *= 0.66;

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`},vjOrbitScriptPath:{glsl:`#version 300 es
precision highp float;

uniform float time;
uniform float phase;
uniform float bass;
uniform float mid;
out vec4 fragColor;

const float TAU = 6.28318530718;

vec2 rot(vec2 v, float a) {
    return cos(a) * v + sin(a) * vec2(-v.y, v.x);
}

vec3 pathPoint(float a, float t) {
    float sweep = 1.124 + 0.121 * cos(3.0 * t);
    vec3 q = vec3(sweep * sin(3.0 * a + 2.0 * t), (0.51 + bass * 0.138) * sin(4.0 * a + 0.41 * sin(3.0 * t)), 0.47 * cos(5.0 * a - mid * 1.4 + 3.0 * t));
    q = vec3(q.x, rot(q.yz, 0.358 + 0.412 * cos(3.0 * t)));
    float perspective = 3.3 / (3.3 - q.z);
    return vec3(q.xy * perspective, q.z);
}

void main() {
    float t = TAU * fract(time + phase);
    vec2 coord = floor(gl_FragCoord.xy);
    float intervals = 101.0;
    float u = min(coord.x, intervals) / intervals;
    float angle = TAU * u;
    if (coord.x >= 102.0) {
        float age = (coord.x - 102.0) / 7.0;
        t = t - 0.076 * age;
        angle = t;
    }
    fragColor = vec4(pathPoint(angle, t), 1.0);
}
`,wgsl:`@group(0) @binding(0) var<uniform> time: f32;
@group(0) @binding(1) var<uniform> phase: f32;
@group(0) @binding(2) var<uniform> bass: f32;
@group(0) @binding(3) var<uniform> mid: f32;

const TAU: f32 = 6.28318530718;

fn rot(v: vec2f, a: f32) -> vec2f {
    return cos(a) * v + sin(a) * vec2f(-v.y, v.x);
}

fn pathPoint(a: f32, t: f32) -> vec3f {
    var sweep: f32 = 1.124 + 0.121 * cos(3.0 * t);
    var q: vec3f = vec3f(sweep * sin(3.0 * a + 2.0 * t), (0.51 + bass * 0.138) * sin(4.0 * a + 0.41 * sin(3.0 * t)), 0.47 * cos(5.0 * a - mid * 1.4 + 3.0 * t));
    q = vec3f(q.x, rot(q.yz, 0.358 + 0.412 * cos(3.0 * t)));
    var perspective: f32 = 3.3 / (3.3 - q.z);
    return vec3f(q.xy * perspective, q.z);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var t: f32 = TAU * fract(time + phase);
    var coord: vec2f = floor(position.xy);
    var intervals: f32 = 101.0;
    var u: f32 = min(coord.x, intervals) / intervals;
    var angle: f32 = TAU * u;
    if (coord.x >= 102.0) {
        var age: f32 = (coord.x - 102.0) / 7.0;
        t = t - 0.076 * age;
        angle = t;
    }
    return vec4f(pathPoint(angle, t), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(r))t.shaders[a]={...n}}t&&o&&(t.help=o);var v="vj/orbitScript",p="vj",d="orbitScript",u=t;export{u as default,v as effectId,d as effectName,o as help,p as namespace};
