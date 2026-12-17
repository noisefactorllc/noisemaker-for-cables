/* vj/eventHorizon */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Event Horizon",func:"eventHorizon",namespace:"vj",description:"A collapsed black pearl bends a heavy ring of light into two opposing lips.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.02,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjEventHorizon",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

eventHorizon(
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
`},vjEventHorizon:{glsl:`#version 300 es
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

// Return the conservative step and the surface coordinate used by the moving inlay.
vec2 field(vec3 point, float t) {
    vec3 q = vec3(rot(point.xy, t + 0.31 * sin(2.0 * t) + mid * 0.48), point.z);
    q = vec3(q.x, rot(q.yz, 1.04 * cos(2.0 * t) + 0.42));
    q.z -= 0.108 * cos(3.0 * angleOf(q.xy) - 4.0 * t);
    float tube = length(vec2(length(q.xy) - 0.78, q.z * 1.8)) - 0.13 - bass * 0.12;
    float cut = 0.11 + 0.065 * sin(3.0 * t) - abs(q.x + q.y * 0.4);
    float d = min(max(tube * 0.48, cut), length(point) - 0.417);
    float stripe = 2.0 * q.z + length(q.xy) + 3.0 * angleOf(q.xy) / TAU;
    return vec2(d, stripe);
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

// Fold a glowing dust lane back into shadow before adding the nearer stars.
vec3 nebula(vec2 uv, float t, float tint) {
    vec2 lane = rot(uv, 0.33 + 0.19 * cos(t)) + vec2(0.13 * sin(t), 0.06 * cos(t));
    float folds = vaporAt(lane * vec2(1.6, 2.7) + vec2(cos(t), sin(t)) * 0.47);
    float strand = lane.y + 1.31 * (folds - 0.48) - 0.21 * sin(2.5 * lane.x + t);
    float gas = vaporAt(lane * vec2(4.7, 8.1) + vec2(3.0 * folds, strand));
    float rim = bell(8.1 * strand) * smoothstep(0.27, 0.83, gas);
    vec3 light = pigment(tint + 0.27 * folds) * (0.093 + 1.38 * rim) * gas;
    light += pigment(tint - 0.28) * bell(14.0 * (strand + 0.12)) * (0.18 + gas * gas);
    light += pinlights(lane, 27.0, t, tint, 0.0) * (0.81 - 0.6 * gas);
    light *= 0.16 + 0.84 * smoothstep(0.18, 0.55, gas);
    light += pinlights(uv + vec2(0.34 * cos(t), 0.12 * sin(t)), 8.0, t, tint + 0.31, 0.007);
    return light;
}

// Oblique light exposes only a sliver of the marbled satellite.
vec3 satellite(vec3 sky, vec2 uv, float t, float tint) {
    float r = length(uv);
    float z = sqrt(max(0.0, 1.0 - r * r));
    vec3 n = vec3(uv, z);
    float sun = dot(n, vec3(-0.77, 0.53, -0.27));
    float light = smoothstep(-0.11, 0.74, sun);
    float lat = uv.y + 0.28 * uv.x + 0.059 * cos(4.75 * uv.x + 6.28 * z + t);
    float grain = 0.5 + 0.5 * cos(24.0 * lat + 2.5 * sin(11.0 * lat + sin(1.7 * uv.x + t)));
    vec3 rock = pigment(tint - 0.11 + 0.18 * grain) * (0.021 + light * (0.37 + 0.64 * grain));
    float air = bell(18.0 * (r - 1.0)) + 0.37 * bell(5.1 * (r - 1.0));
    float glare = 0.14 + 1.82 * smoothstep(-0.6, 1.0, sun);
    return mix(sky, rock, 1.0 - smoothstep(0.984, 1.006, r)) + pigment(tint + 0.086) * air * glare;
}




void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);
    vec2 vista = p;
    vec2 windowUV = p;

    p = (p - vec2(0.37 * sin(t), 0.11 * sin(2.0 * t))) * (1.12 + 0.113 * cos(2.0 * t));

    vec3 ray = normalize(vec3(p, -2.96));
    vec3 origin = vec3(0.0, 0.0, 3.55);
    float travel = 1.94;
    float cone = 1.0 / (2.96 * zoom * resolution.y);
    float closest = 1.0;
    float gapPixels = 1.55;
    float surfaceTravel = travel;
    vec2 surfaceHit = vec2(1.0);
    vec3 pos = origin;
    vec2 hit = vec2(1.0);
    for (int i = 0; i < 66; i++) {
        pos = origin + travel * ray;
        hit = field(pos, t);
        closest = min(closest, hit.x);
        // A grazing ray can enter the antialiasing band and leave it again.
        // Keep the field and depth of the same sample in screen space.
        float separation = hit.x / max(0.0005, cone * travel);
        if (separation < gapPixels) {
            gapPixels = separation;
            surfaceTravel = travel;
            surfaceHit = hit;
        }
        if (hit.x < max(0.00045, 0.56 * cone * travel) || travel > 5.5) { break; }
        travel += hit.x * 0.74;
    }
    travel = surfaceTravel;
    pos = origin + travel * ray;
    hit = surfaceHit;
    float pixel = max(0.0005, cone * travel);
    float radius = length(pos);
    float coverage = 1.0 - smoothstep(0.34, 1.55, gapPixels);
    col = pigment(0.07) * (0.046 + 0.29 * glow) * bell(closest * 13.0);
    col += pigment(0.22) * (0.037 + 0.045 * glow) * bell(2.2 * (length(p) - 0.74));
    // A bent azimuth and logarithmic radius carry debris through the disk.
    vec2 sky = rot(p, 0.29 * cos(t));
    sky.y *= 1.42 + 0.63 * sin(2.0 * t);
    float ring = length(sky);
    float theta = angleOf(sky);
    float fall = log(max(ring, 0.045)) * 2.1;
    float orbit = theta + 1.62 / (ring + 0.47) + t;
    float clouds = 0.5 + 0.5 * sin(5.0 * orbit + 3.0 * fall + cos(9.0 * theta - t));
    float filaments = ridge(cos(21.0 * orbit + 13.0 * fall + 4.0 * clouds));
    float dust = vaporAt(3.1 * sky + vec2(2.0 * sin(t), 2.0 * cos(t))) * filaments;
    float disk = bell((ring - 0.96) * 2.8) * smoothstep(0.28, 0.66, ring);
    col += pigment(0.57 - 0.13 * clouds) * (0.07 + 0.64 * clouds + 0.42 * filaments) * disk;
    col += pigment(0.04) * (0.16 * filaments + dust * (0.78 + 2.0 * treble)) * disk;
    col = 0.79 * col + 1.04 * nebula(rot(windowUV, 0.0), t, 0.41);
    vec2 warped = rot(vista, 0.41 / (0.19 + dot(vista, vista)));
    vec2 eclipse = warped + vec2(1.45 + 0.14 * sin(t), -0.24 + 0.16 * cos(t));
    col = satellite(col, eclipse * 1.78, t, 0.11);
    float incline = 1.09 + 0.246 * cos(2.0 * t);
    vec2 disc = vec2(warped.x, warped.y / cos(incline));
    float dustArc = length(disc) - 1.39;
    float orbitA = angleOf(disc) - 2.0 * t;
    vec3 pos3 = vec3(disc.x, warped.y, disc.y * sin(incline));
    float driftZ = pos3.z + 1.4;
    float burn = vaporAt(3.17 * rot(disc, t) + vec2(0.41 * sin(t), cos(t)));
    float lane = bell(9.6 * dustArc) * (0.49 + burn);
    col += pigment(0.053 + 0.171 * burn) * lane * (0.51 + 0.22 * driftZ);
    float id = floor(orbitA * 53.0 / TAU + 0.5);
    float size = 0.031 + 0.032 * sin(id * 5.0 * TAU / 53.0);
    float spread = 0.135 * cos(id * 9.0 * TAU / 53.0 + t);
    vec2 st = vec2(0.164 * cell(orbitA * 53.0 / TAU), dustArc - spread) / max(0.019, size);
    float zRock = sqrt(max(0.0, 1.0 - dot(st,st)));
    float hot = max(0.0, dot(vec3(st,zRock),vec3(-0.41,-0.61,0.68)));
    col += (vec3(0.16) + pigment(0.147)) * (0.48 + 2.09 * hot) * zRock;
    vec3 haze = col;
    if (coverage > 0.0) {
        // Resolve the front surface before shading the bevel.
        pos += 0.55 * hit.x * ray;
        hit = field(pos, t);
        vec2 e = vec2(1.0, -1.0) * clamp(1.44 * pixel, 0.0021, 0.012);
        vec3 grad = e.xyy * field(pos + e.xyy, t).x + e.yyx * field(pos + e.yyx, t).x
            + e.yxy * field(pos + e.yxy, t).x + e.xxx * field(pos + e.xxx, t).x;
        vec3 n = grad / max(length(grad), 0.000001);
        vec3 v = reflect(ray, n);
        float rim = 1.0 - clamp(dot(-ray, n), 0.0, 1.0);
        float s = v.x + 0.42 * v.z;
        float contact = clamp(0.6 * field(pos + 0.06 * n, t).x / 0.06
            + 0.4 * field(pos + 0.19 * n, t).x / 0.19, 0.0, 1.0);
        vec3 key = normalize(vec3(-0.48 + 0.21 * cos(t), 0.71, 0.67));
        float diffuse = clamp(dot(n, key), 0.0, 1.0);
        float sheen = bell(5.5 * (s - 0.44)) + 0.49 * bell(7.0 * (v.y + 0.36));
        float specular = ridge(max(dot(v, key), 0.0));
        float cut = cell(hit.y * 2.0 - t / TAU);
        float line = bell(cut / (0.038 + 0.048 * treble + pixel * 3.0));
        float shade = smoothstep(-1.18, 0.66, pos.z);
        col = pigment(0.031 * sin(TAU * hit.y) + 0.061 * s) * (0.27 + 0.83 * diffuse + 1.85 * sheen);
        col += pigment(0.51 + 0.1 * s) * (1.7 * rim * rim + (1.06 + treble) * line);
        col += vec3(1.16 * specular * specular + 0.33 * sheen * sheen + 0.31 * line * line);
        if (radius < 0.45) { col = pigment(0.17) * (3.6 * rim * rim * rim + 0.01 * sheen) + vec3(0.47 * ridge(v.y) * diffuse); }
        col *= (0.2 + 0.88 * shade) * (0.32 + 0.9 * contact) * (0.8 + 0.56 * glow);
        if (radius > 0.45) {
            col *= 0.56 + 0.31 * diffuse;
            col += pigment(0.11) * (0.24 + rim) * ridge(cos(hit.y * TAU * 14.0 - 6.0 * t));
        }
        col = mix(haze, col * 0.72, coverage);
    }

    col += pigment(0.08) * bell(124.0 * (ring - 0.87)) * 0.37 * filaments;

    // Defocus increases as the nearest motes sweep across the focal plane.
    vec2 flowUV = windowUV + vec2(0.57 * sin(t), 0.26 * cos(t));
    float motes = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);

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

// Return the conservative step and the surface coordinate used by the moving inlay.
fn field(point: vec3f, t: f32) -> vec2f {
    var q: vec3f = vec3f(rot(point.xy, t + 0.31 * sin(2.0 * t) + mid * 0.48), point.z);
    q = vec3f(q.x, rot(q.yz, 1.04 * cos(2.0 * t) + 0.42));
    q.z -= 0.108 * cos(3.0 * angleOf(q.xy) - 4.0 * t);
    var tube: f32 = length(vec2f(length(q.xy) - 0.78, q.z * 1.8)) - 0.13 - bass * 0.12;
    var cut: f32 = 0.11 + 0.065 * sin(3.0 * t) - abs(q.x + q.y * 0.4);
    var d: f32 = min(max(tube * 0.48, cut), length(point) - 0.417);
    var stripe: f32 = 2.0 * q.z + length(q.xy) + 3.0 * angleOf(q.xy) / TAU;
    return vec2f(d, stripe);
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

// Fold a glowing dust lane back into shadow before adding the nearer stars.
fn nebula(uv: vec2f, t: f32, tint: f32) -> vec3f {
    var lane: vec2f = rot(uv, 0.33 + 0.19 * cos(t)) + vec2f(0.13 * sin(t), 0.06 * cos(t));
    var folds: f32 = vaporAt(lane * vec2f(1.6, 2.7) + vec2f(cos(t), sin(t)) * 0.47);
    var strand: f32 = lane.y + 1.31 * (folds - 0.48) - 0.21 * sin(2.5 * lane.x + t);
    var gas: f32 = vaporAt(lane * vec2f(4.7, 8.1) + vec2f(3.0 * folds, strand));
    var rim: f32 = bell(8.1 * strand) * smoothstep(0.27, 0.83, gas);
    var light: vec3f = pigment(tint + 0.27 * folds) * (0.093 + 1.38 * rim) * gas;
    light += pigment(tint - 0.28) * bell(14.0 * (strand + 0.12)) * (0.18 + gas * gas);
    light += pinlights(lane, 27.0, t, tint, 0.0) * (0.81 - 0.6 * gas);
    light *= 0.16 + 0.84 * smoothstep(0.18, 0.55, gas);
    light += pinlights(uv + vec2f(0.34 * cos(t), 0.12 * sin(t)), 8.0, t, tint + 0.31, 0.007);
    return light;
}

// Oblique light exposes only a sliver of the marbled satellite.
fn satellite(sky: vec3f, uv: vec2f, t: f32, tint: f32) -> vec3f {
    var r: f32 = length(uv);
    var z: f32 = sqrt(max(0.0, 1.0 - r * r));
    var n: vec3f = vec3f(uv, z);
    var sun: f32 = dot(n, vec3f(-0.77, 0.53, -0.27));
    var light: f32 = smoothstep(-0.11, 0.74, sun);
    var lat: f32 = uv.y + 0.28 * uv.x + 0.059 * cos(4.75 * uv.x + 6.28 * z + t);
    var grain: f32 = 0.5 + 0.5 * cos(24.0 * lat + 2.5 * sin(11.0 * lat + sin(1.7 * uv.x + t)));
    var rock: vec3f = pigment(tint - 0.11 + 0.18 * grain) * (0.021 + light * (0.37 + 0.64 * grain));
    var air: f32 = bell(18.0 * (r - 1.0)) + 0.37 * bell(5.1 * (r - 1.0));
    var glare: f32 = 0.14 + 1.82 * smoothstep(-0.6, 1.0, sun);
    return mix(sky, rock, 1.0 - smoothstep(0.984, 1.006, r)) + pigment(tint + 0.086) * air * glare;
}




@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);
    var vista: vec2f = p;
    var windowUV: vec2f = p;

    p = (p - vec2f(0.37 * sin(t), 0.11 * sin(2.0 * t))) * (1.12 + 0.113 * cos(2.0 * t));

    var ray: vec3f = normalize(vec3f(p, -2.96));
    var origin: vec3f = vec3f(0.0, 0.0, 3.55);
    var travel: f32 = 1.94;
    var cone: f32 = 1.0 / (2.96 * zoom * resolution.y);
    var closest: f32 = 1.0;
    var gapPixels: f32 = 1.55;
    var surfaceTravel: f32 = travel;
    var surfaceHit: vec2f = vec2f(1.0);
    var pos: vec3f = origin;
    var hit: vec2f = vec2f(1.0);
    for (var i: i32 = 0; i < 66; i++) {
        pos = origin + travel * ray;
        hit = field(pos, t);
        closest = min(closest, hit.x);
        // A grazing ray can enter the antialiasing band and leave it again.
        // Keep the field and depth of the same sample in screen space.
        var separation: f32 = hit.x / max(0.0005, cone * travel);
        if (separation < gapPixels) {
            gapPixels = separation;
            surfaceTravel = travel;
            surfaceHit = hit;
        }
        if (hit.x < max(0.00045, 0.56 * cone * travel) || travel > 5.5) { break; }
        travel += hit.x * 0.74;
    }
    travel = surfaceTravel;
    pos = origin + travel * ray;
    hit = surfaceHit;
    var pixel: f32 = max(0.0005, cone * travel);
    var radius: f32 = length(pos);
    var coverage: f32 = 1.0 - smoothstep(0.34, 1.55, gapPixels);
    col = pigment(0.07) * (0.046 + 0.29 * glow) * bell(closest * 13.0);
    col += pigment(0.22) * (0.037 + 0.045 * glow) * bell(2.2 * (length(p) - 0.74));
    // A bent azimuth and logarithmic radius carry debris through the disk.
    var sky: vec2f = rot(p, 0.29 * cos(t));
    sky.y *= 1.42 + 0.63 * sin(2.0 * t);
    var ring: f32 = length(sky);
    var theta: f32 = angleOf(sky);
    var fall: f32 = log(max(ring, 0.045)) * 2.1;
    var orbit: f32 = theta + 1.62 / (ring + 0.47) + t;
    var clouds: f32 = 0.5 + 0.5 * sin(5.0 * orbit + 3.0 * fall + cos(9.0 * theta - t));
    var filaments: f32 = ridge(cos(21.0 * orbit + 13.0 * fall + 4.0 * clouds));
    var dust: f32 = vaporAt(3.1 * sky + vec2f(2.0 * sin(t), 2.0 * cos(t))) * filaments;
    var disk: f32 = bell((ring - 0.96) * 2.8) * smoothstep(0.28, 0.66, ring);
    col += pigment(0.57 - 0.13 * clouds) * (0.07 + 0.64 * clouds + 0.42 * filaments) * disk;
    col += pigment(0.04) * (0.16 * filaments + dust * (0.78 + 2.0 * treble)) * disk;
    col = 0.79 * col + 1.04 * nebula(rot(windowUV, 0.0), t, 0.41);
    var warped: vec2f = rot(vista, 0.41 / (0.19 + dot(vista, vista)));
    var eclipse: vec2f = warped + vec2f(1.45 + 0.14 * sin(t), -0.24 + 0.16 * cos(t));
    col = satellite(col, eclipse * 1.78, t, 0.11);
    var incline: f32 = 1.09 + 0.246 * cos(2.0 * t);
    var disc: vec2f = vec2f(warped.x, warped.y / cos(incline));
    var dustArc: f32 = length(disc) - 1.39;
    var orbitA: f32 = angleOf(disc) - 2.0 * t;
    var pos3: vec3f = vec3f(disc.x, warped.y, disc.y * sin(incline));
    var driftZ: f32 = pos3.z + 1.4;
    var burn: f32 = vaporAt(3.17 * rot(disc, t) + vec2f(0.41 * sin(t), cos(t)));
    var lane: f32 = bell(9.6 * dustArc) * (0.49 + burn);
    col += pigment(0.053 + 0.171 * burn) * lane * (0.51 + 0.22 * driftZ);
    var id: f32 = floor(orbitA * 53.0 / TAU + 0.5);
    var size: f32 = 0.031 + 0.032 * sin(id * 5.0 * TAU / 53.0);
    var spread: f32 = 0.135 * cos(id * 9.0 * TAU / 53.0 + t);
    var st: vec2f = vec2f(0.164 * cell(orbitA * 53.0 / TAU), dustArc - spread) / max(0.019, size);
    var zRock: f32 = sqrt(max(0.0, 1.0 - dot(st,st)));
    var hot: f32 = max(0.0, dot(vec3f(st,zRock),vec3f(-0.41,-0.61,0.68)));
    col += (vec3f(0.16) + pigment(0.147)) * (0.48 + 2.09 * hot) * zRock;
    var haze: vec3f = col;
    if (coverage > 0.0) {
        // Resolve the front surface before shading the bevel.
        pos += 0.55 * hit.x * ray;
        hit = field(pos, t);
        var e: vec2f = vec2f(1.0, -1.0) * clamp(1.44 * pixel, 0.0021, 0.012);
        var grad: vec3f = e.xyy * field(pos + e.xyy, t).x + e.yyx * field(pos + e.yyx, t).x
            + e.yxy * field(pos + e.yxy, t).x + e.xxx * field(pos + e.xxx, t).x;
        var n: vec3f = grad / max(length(grad), 0.000001);
        var v: vec3f = reflect(ray, n);
        var rim: f32 = 1.0 - clamp(dot(-ray, n), 0.0, 1.0);
        var s: f32 = v.x + 0.42 * v.z;
        var contact: f32 = clamp(0.6 * field(pos + 0.06 * n, t).x / 0.06
            + 0.4 * field(pos + 0.19 * n, t).x / 0.19, 0.0, 1.0);
        var key: vec3f = normalize(vec3f(-0.48 + 0.21 * cos(t), 0.71, 0.67));
        var diffuse: f32 = clamp(dot(n, key), 0.0, 1.0);
        var sheen: f32 = bell(5.5 * (s - 0.44)) + 0.49 * bell(7.0 * (v.y + 0.36));
        var specular: f32 = ridge(max(dot(v, key), 0.0));
        var cut: f32 = cell(hit.y * 2.0 - t / TAU);
        var line: f32 = bell(cut / (0.038 + 0.048 * treble + pixel * 3.0));
        var shade: f32 = smoothstep(-1.18, 0.66, pos.z);
        col = pigment(0.031 * sin(TAU * hit.y) + 0.061 * s) * (0.27 + 0.83 * diffuse + 1.85 * sheen);
        col += pigment(0.51 + 0.1 * s) * (1.7 * rim * rim + (1.06 + treble) * line);
        col += vec3f(1.16 * specular * specular + 0.33 * sheen * sheen + 0.31 * line * line);
        if (radius < 0.45) { col = pigment(0.17) * (3.6 * rim * rim * rim + 0.01 * sheen) + vec3f(0.47 * ridge(v.y) * diffuse); }
        col *= (0.2 + 0.88 * shade) * (0.32 + 0.9 * contact) * (0.8 + 0.56 * glow);
        if (radius > 0.45) {
            col *= 0.56 + 0.31 * diffuse;
            col += pigment(0.11) * (0.24 + rim) * ridge(cos(hit.y * TAU * 14.0 - 6.0 * t));
        }
        col = mix(haze, col * 0.72, coverage);
    }

    col += pigment(0.08) * bell(124.0 * (ring - 0.87)) * 0.37 * filaments;

    // Defocus increases as the nearest motes sweep across the focal plane.
    var flowUV: vec2f = windowUV + vec2f(0.57 * sin(t), 0.26 * cos(t));
    var motes: f32 = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(r))t.shaders[a]={...n}}t&&o&&(t.help=o);var v="vj/eventHorizon",d="vj",u="eventHorizon",g=t;export{g as default,v as effectId,u as effectName,o as help,d as namespace};
