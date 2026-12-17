/* vj/crystalEngine */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Crystal Engine",func:"crystalEngine",namespace:"vj",description:"Slotted crystal beams twist around a central axle. Bass pushes the beams outward and mids tilt the axle.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.56,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba32f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjCrystalEngine",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

crystalEngine(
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
`},vjCrystalEngine:{glsl:`#version 300 es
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

float box(vec2 v, vec2 extent) {
    vec2 q = abs(v) - extent;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
}

// Map each sextant to its nearest beam by reflecting about a thirty-degree plane.
vec2 fold(vec2 v) {
    vec2 u = abs(v);
    if (u.y <= u.x * 0.57735026919) { return u; }
    return vec2(0.5 * u.x + 0.86602540378 * u.y, abs(0.5 * u.y - 0.86602540378 * u.x));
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
    vec3 q = vec3(rot(point.xy, mid * 0.34 - 0.6 * cos(t)), point.z);
    // Use the untwisted radius for the shaft and the inlay.
    float shaftRadius = length(q.yz);
    q = vec3(q.x, rot(q.yz, t + 0.44 * sin(3.0 * q.x - 2.0 * t)));
    vec2 v = fold(q.yz);
    float lift = 0.56 + 0.17 * bass + 0.19 * cos(q.x * 4.0 - 3.0 * t);
    float beam = box(v - vec2(lift, 0.0), vec2(0.11, 0.135));
    float d = max(max(beam, abs(q.x) - 1.09), 0.049 - abs(cell(q.x * 2.0)) * 0.5) - 0.032;
    d = min(d * 0.58, max(shaftRadius - 0.157, abs(q.x) - 1.16));
    float stripe = q.x + shaftRadius;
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

// The city obscures the distant terrain. Only the sunset and haze reach its skyline.
vec3 basin(vec2 uv, float t, float tint, float horizon) {
    float path = 0.67 * sin(t + 5.85) + 0.14 * cos(2.0 * t);
    vec2 sky = vec2(uv.x + 0.14 * path, uv.y - horizon);
    vec2 lamp = sky - vec2(0.77 + 0.34 * sin(t), 0.41 + 0.09 * cos(2.0 * t));
    float ray = length(lamp);
    float wisps = vaporAt(sky * vec2(1.81, 8.14) + vec2(0.32 * cos(t), 0.24 * sin(t)));
    float sun = 1.0 - smoothstep(0.146, 0.155, ray);
    vec3 glowColor = pigment(tint + 0.33) + vec3(0.23, 0.12, 0.09);
    vec3 air = pigment(tint) * (0.028 + 0.52 * bell(2.76 * sky.y) * (0.38 + wisps));
    air += glowColor * (2.77 * sun + 1.4 * bell(3.3 * ray) + 0.31 * bell(24.0 * lamp.y)) * (0.15 + 1.19 * wisps);
    air += pinlights(sky, 13.0, t, tint, 0.0) * smoothstep(0.13, 0.92, sky.y);
    return air;
}

// Tilt the pinion axis and intersect the front and back tooth profiles.
vec3 cog(vec3 sky, vec2 uv, float t, float tint, float sides) {
    float tilt = 0.51 + 0.375 * sin(t + 0.38);
    float yaw = 0.21 * sin(2.0 * t) + t;
    float inv = 1.0 / max(0.41, cos(tilt) + uv.x * 0.19 * sin(tilt));
    vec2 atFront = vec2(uv.x, uv.y * cos(tilt)) * inv;
    vec2 gear = rot(atFront, yaw);
    float r = length(gear);
    if (abs(r - 1.0) > 0.49) { return sky; }
    vec2 atRear = atFront * 1.055 + vec2(0.148 * sin(tilt) * inv, 0.0);
    vec2 rear = rot(atRear, yaw);
    float backR = length(rear);
    float backU = abs(fract(atan(rear.y, rear.x + 0.000001) * sides / TAU + 0.5) - 0.5);
    float backD = min(max(abs(backR - 1.0) - 0.116, (backU - 0.41) * TAU / sides), abs(backR - 0.928) - 0.023);
    float a = atan(gear.y, gear.x + 0.000001);
    float u = abs(fract(a * sides / TAU + 0.5) - 0.5);
    float d = max(abs(r - 1.0) - 0.116, (u - 0.41) * TAU / sides);
    d = min(d, abs(r - 0.928) - 0.023);
    float ridgeLine = 0.43 * bell(105.0 * d) + 0.54 * bell(155.0 * (d + 0.026));
    float lamp = bell(53.0 * length(vec2(0.36 * u, r - 1.042)));
    float shine = ridge(cos(3.0 * a - 5.0 * t));
    float key = smoothstep(-0.45, 0.53, gear.y + 0.413 * gear.x);
    vec3 plate = pigment(tint - 0.084) * (0.027 + 0.073 * key + 0.21 * shine);
    plate += pigment(tint + 0.05) * (0.11 + 1.73 * key) * ridgeLine;
    float axial = abs(r - 1.0) - 0.116;
    float band = abs(backR - 1.0) - 0.116;
    float castD = min(backD, max(max(min(r,backR) - 1.06, 0.904 - max(r,backR)), min(axial,band)));
    float glint = bell(13.0 * (atRear.y - 0.53)) + 0.6 * bell(12.0 * (atFront.y + 0.53));
    vec3 edge = pigment(tint - 0.031) * (0.102 + 0.21 * key + 1.39 * glint) * (0.73 + 0.24 * cos(161.0 * backR));
    vec3 result = mix(sky, edge, 1.0 - smoothstep(-0.008, 0.004, castD));
    result = mix(result, plate, 1.0 - smoothstep(-0.008, 0.004, d));
    result += (pigment(tint + 0.092) + vec3(0.34)) * (0.27 + 2.63 * shine) * lamp;
    result += pigment(tint) * 0.44 * bell((r - 0.834) * 119.0);
    return result;
}

// Intersect three rows of box towers. Each street has its own facade depth.
vec3 district(vec3 sky, vec2 view, float t, float tint, float columns, float size) {
    vec3 scene = sky;
    float truck = 0.187 * sin(t) + 0.041 * cos(2.0 * t);
    for (int k = 0; k < 3; k++) {
        float row = float(k);
        float depth = 1.0 - 0.269 * row;
        float scale = columns * depth / (1.0 + row * 0.37);
        float longitude = (view.x * depth + truck) * scale + 17.2 * row;
        float id = floor(longitude);
        float u = longitude - id - 0.5;
        float r = seedAt(vec2(id, row + 37.0));
        float q = seedAt(vec2(id, row + 65.0));
        float h = size * (0.13 + r * r) * (0.45 + 0.77 * smoothstep(0.55, 1.5, abs((id + 0.5 - 17.2 * row) / scale)));
        float slope = view.x * 0.76;
        float side = 0.254 + 0.076 * q;
        float reach = (0.088 + 0.051 * q) / (1.0 + abs(slope));
        float depthIn = clamp((abs(u) - side) / max(0.003, -slope * sign(u)), 0.0, reach);
        float hitX = u + slope * depthIn;
        float hitY = (view.y + 0.481) * (depth + 0.76 * depthIn / scale) - 0.481 + 0.04 * q;
        float edge = max(hitY - h, (abs(hitX) - side) / scale);
        float roof = max(hitY - h - 0.046 - 0.034 * q, (abs(hitX) - side * 0.61) / scale);
        float mast = max(hitY - h - 0.131 * r, (abs(hitX + 0.047) - 0.039) / scale);
        float wall = min(edge, min(roof, mast));
        float facing = step(side, abs(u)) * step(0.0, -u * slope);
        float faceU = mix(hitX, depthIn * 2.9, facing);
        vec2 cells = vec2(faceU * 5.6 + id * 7.0, hitY * 26.0);
        vec2 slots = abs(fract(cells) - vec2(0.5));
        float lit = smoothstep(0.43, 0.88, seedAt(floor(cells))) * (1.0 - smoothstep(0.171, 0.44, max(slots.x, slots.y)));
        vec3 normal = vec3(sign(u) * facing, 0.0, facing - 1.0);
        float rake = max(0.0, dot(normal, normalize(vec3(0.81, 0.261, -0.27))));
        vec3 stone = pigment(tint - 0.11) * (0.061 + 0.56 * rake * q + 0.13 * bell(11.0 * (abs(hitX) - side))) * (1.0 - 0.27 * row);
        stone += pigment(tint + 0.096) * (0.39 + 0.81 * r) * lit;
        float cover = 1.0 - smoothstep(-0.0027, 0.0027, wall);
        float flank = smoothstep(0.0, 0.026, reach - depthIn) * step(0.0, -u * slope);
        cover = max(cover, flank * (1.0 - smoothstep(-0.0027, 0.0027, hitY - h)));
        scene = mix(scene, stone + sky * (0.32 - 0.134 * row), cover);
        scene += pigment(tint + 0.11) * bell(113.0 * (hitY - h)) * cover * (0.57 + treble);
    }
    return scene;
}

// Fractures in the obsidian pavement catch glancing light from above.
vec3 tessellate(vec3 sky, vec2 uv, float t, float tint, float lamp) {
    if (uv.y >= 0.0) { return sky; }
    float z = 1.0 / (max(-uv.y, 0.0) + 0.17);
    vec2 p = vec2(uv.x * z + 0.61 * sin(t), 1.52 * z + 0.45 * cos(2.0 * t));
    vec2 id = floor(p);
    float v = seedAt(id);
    vec2 gap = fract(p) - vec2(0.5);
    float cut = abs(gap.y - (v * 1.36 - 0.68) * gap.x - 0.17 * v);
    float d = min(0.5 - max(abs(gap.x), abs(gap.y)), cut);
    float aa = max(0.013, 1.32 * z * z / (resolution.y * zoom));
    float groove = bell(d / aa) * min(1.0, 0.037 / aa);
    float spec = bell(4.3 * (uv.x - lamp + 0.28 * (v - 0.5)));
    float wave = ridge(cos(3.56 * length(p) - 5.0 * t));
    float shine = 0.04 + 0.47 * spec + 0.37 * wave;
    vec3 glass = pigment(tint - 0.162 + 0.12 * v) * (0.035 + 0.4 * spec + 0.18 * v * v);
    glass += pigment(tint) * (0.28 + 2.01 * shine) * groove;
    glass += (vec3(0.18) + pigment(tint + 0.09)) * shine * bell(47.0 * (d - 0.056));
    return mix(sky, glass, smoothstep(0.0, 0.127, -uv.y));
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);
    vec2 vista = p;
    vec2 windowUV = p;
    windowUV.x = windowUV.x * -1.14;
    p = (p - vec2(0.0, 0.052)) * 1.33;

    // Orbit the axle so each row of prisms can occlude the next.
    float yaw = 0.96 * sin(t);
    vec3 view = normalize(vec3(p, -2.86));
    vec2 direction = rot(view.xz, yaw);
    vec3 ray = vec3(direction.x, view.y, direction.y);
    vec3 origin = vec3(-sin(yaw), 0.0, cos(yaw)) * 3.55;
    float aim = -dot(origin, ray);
    float entry = aim * aim + 1.63 * 1.63 - dot(origin, origin);
    float radiusAlongRay = sqrt(max(0.0, entry));
    float travel = aim - radiusAlongRay;
    float farSide = aim + radiusAlongRay;
    float cone = 1.0 / (2.86 * zoom * resolution.y);
    float closest = 1.0;
    float gapPixels = 1.55;
    float surfaceTravel = travel;
    vec2 surfaceHit = vec2(1.0);
    vec3 pos = origin;
    vec2 hit = vec2(1.0);
    for (int i = 0; i < 66; i++) {
        if (entry < 0.0 || travel > farSide) { break; }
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
        if (hit.x < max(0.00045, 0.56 * cone * travel)) { break; }
        travel += hit.x * 0.74;
    }
    travel = surfaceTravel;
    pos = origin + travel * ray;
    hit = surfaceHit;
    float pixel = max(0.0005, cone * travel);
    float radius = length(pos);
    float coverage = 1.0 - smoothstep(0.34, 1.55, gapPixels);
    // The opaque part of a hit replaces the environment completely.
    if (coverage < 1.0) {
        col = pigment(0.07) * (0.046 + 0.29 * glow) * bell(closest * 13.0) * smoothstep(0.0, 0.16, entry);
        col += pigment(0.22) * (0.037 + 0.045 * glow) * bell(2.2 * (length(p) - 0.74));
        vec2 track = rot(p, 0.6 * cos(t));
        float rail = cell(track.y * 3.5 + 0.31 * sin(4.0 * track.x - 2.0 * t));
        float flash = ridge(cos(4.0 * track.x - 6.0 * t));
        col += pigment(0.38) * (0.04 + 0.34 * flash) * bell(7.0 * rail) * bell(1.5 * track.y);
        col += pigment(0.05) * (0.13 + 0.62 * flash) * bell(4.0 * track.y);
        col = 0.52 * col + 0.79 * basin(windowUV, t, 0.08, -0.51);
        vec2 dock = vista + vec2(0.11 * sin(t), 0.64);
        col += pigment(0.46) * 0.69 * bell(1.87 * (dock.y - 0.18));
        col = district(col, dock, t, 0.45, 9.63, 1.35);
        col = tessellate(col, dock, t, 0.48, 0.15);
        vec2 cradle = vec2(abs(dock.x) - 0.861, dock.y - 0.372);
        float strut = max(abs(cradle.x - cradle.y * 0.37) - 0.091, abs(cradle.y + 0.19) - 0.43);
        float tubeX = (cradle.x - cradle.y * 0.37) / 0.091;
        float tubeZ = sqrt(max(0.0,1.0 - tubeX * tubeX));
        vec3 nickel = pigment(0.41) * (0.064 + 0.28 * tubeZ + 1.19 * bell(9.7 * (tubeX + 0.53 * tubeZ)));
        col = mix(col, nickel, 1.0 - smoothstep(-0.003, 0.003, strut));
        col = cog(col, 2.21 * cradle, t, 0.41, 21.0);
        float spindle = max(abs(cradle.y) - 0.076, cradle.x - 0.023);
        float pinion = length(cradle);
        float shaft = sqrt(max(0.0,0.005776 - cradle.y * cradle.y));
        float spiral = cos(144.0 * cradle.x + 3.0 * atan(cradle.y,shaft + 0.0001) + t * 6.0);
        vec3 pipe = pigment(0.43) * (0.048 + 4.37 * shaft + 1.18 * bell(154.0 * (cradle.y - shaft * 0.67))) * (0.77 + 0.22 * spiral);
        col = mix(col, pipe, 1.0 - smoothstep(-0.003, 0.003, spindle));
        vec3 hub = vec3(cradle, sqrt(max(0.0,0.0121 - pinion * pinion))) / 0.11;
        col = mix(col, pigment(0.49) * (0.078 + 2.57 * ridge(dot(hub,vec3(-0.38,0.58,0.706))) + 0.24 * hub.z), 1.0 - smoothstep(0.101, 0.114, pinion));
        col += pigment(-0.093) * 1.2 * bell(96.0 * (pinion - 0.14));
    }
    vec3 haze = col;
    if (coverage > 0.0) {
        // Resolve the front surface before shading the bevel.
        pos += 0.55 * hit.x * ray;
        hit = field(pos, t);
        vec2 e = vec2(1.0, -1.0) * clamp(1.44 * pixel, 0.0021, 0.012);
        // Pair opposite signs before scaling the tetrahedral gradient.
        float sample0 = field(pos + e.xyy, t).x;
        float sample1 = field(pos + e.yyx, t).x;
        float sample2 = field(pos + e.yxy, t).x;
        float sample3 = field(pos + e.xxx, t).x;
        vec3 grad = e.x * vec3(
            (sample3 - sample1) + (sample0 - sample2),
            (sample3 - sample0) + (sample2 - sample1),
            (sample3 - sample2) + (sample1 - sample0));
        vec3 n = grad / max(length(grad), 0.000001);
        vec3 v = reflect(ray, n);
        float rim = 1.0 - clamp(dot(-ray, n), 0.0, 1.0);
        float s = v.z - v.x;
        float contact = clamp(0.6 * field(pos + 0.06 * n, t).x / 0.06
            + 0.4 * field(pos + 0.19 * n, t).x / 0.19, 0.0, 1.0);
        vec3 key = normalize(vec3(-0.48 + 0.21 * cos(t), 0.71, 0.67));
        float diffuse = clamp(dot(n, key), 0.0, 1.0);
        float sheen = bell(5.5 * (s - 0.44)) + 0.49 * bell(7.0 * (v.y + 0.36));
        float specular = ridge(max(dot(v, key), 0.0));
        float cut = cell(hit.y * 2.0 - 4.0 * t / TAU);
        float line = bell(cut / (0.038 + 0.048 * treble + pixel * 3.0));
        float shade = smoothstep(-1.18, 0.66, pos.z);
        col = pigment(0.19 * hit.y + 0.061 * s) * (0.27 + 0.83 * diffuse + 1.85 * sheen);
        col += pigment(0.39 + 0.1 * s) * (1.7 * rim * rim + (1.06 + treble) * line);
        col += vec3(1.16 * specular * specular + 0.33 * sheen * sheen + 0.31 * line * line);
        col += pigment(0.2) * (0.32 + 0.73 * treble) * ridge(cos(11.0 * hit.y - 3.0 * t));
        col *= (0.2 + 0.88 * shade) * (0.32 + 0.9 * contact) * (0.8 + 0.56 * glow);
        float seamLight = cos(24.0 * pos.x + 11.0 * pos.z - t * 4.0);
        col += pigment(0.48) * (0.15 + 1.31 * rim) * ridge(seamLight) * smoothstep(0.02, 0.62, -v.y);
        col = mix(haze, col * 0.72, coverage);
    }

    col = cog(col, (vista + vec2(-1.54, 1.34)) * 1.33, -t, 0.42, 30.0);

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

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
}

fn box(v: vec2f, extent: vec2f) -> f32 {
    var q: vec2f = abs(v) - extent;
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
}

// Map each sextant to its nearest beam by reflecting about a thirty-degree plane.
fn fold(v: vec2f) -> vec2f {
    var u: vec2f = abs(v);
    if (u.y <= u.x * 0.57735026919) { return u; }
    return vec2f(0.5 * u.x + 0.86602540378 * u.y, abs(0.5 * u.y - 0.86602540378 * u.x));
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
    var q: vec3f = vec3f(rot(point.xy, mid * 0.34 - 0.6 * cos(t)), point.z);
    // Use the untwisted radius for the shaft and the inlay.
    let shaftRadius: f32 = length(q.yz);
    q = vec3f(q.x, rot(q.yz, t + 0.44 * sin(3.0 * q.x - 2.0 * t)));
    var v: vec2f = fold(q.yz);
    var lift: f32 = 0.56 + 0.17 * bass + 0.19 * cos(q.x * 4.0 - 3.0 * t);
    var beam: f32 = box(v - vec2f(lift, 0.0), vec2f(0.11, 0.135));
    var d: f32 = max(max(beam, abs(q.x) - 1.09), 0.049 - abs(cell(q.x * 2.0)) * 0.5) - 0.032;
    d = min(d * 0.58, max(shaftRadius - 0.157, abs(q.x) - 1.16));
    var stripe: f32 = q.x + shaftRadius;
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

// The city obscures the distant terrain. Only the sunset and haze reach its skyline.
fn basin(uv: vec2f, t: f32, tint: f32, horizon: f32) -> vec3f {
    var path: f32 = 0.67 * sin(t + 5.85) + 0.14 * cos(2.0 * t);
    var sky: vec2f = vec2f(uv.x + 0.14 * path, uv.y - horizon);
    var lamp: vec2f = sky - vec2f(0.77 + 0.34 * sin(t), 0.41 + 0.09 * cos(2.0 * t));
    var ray: f32 = length(lamp);
    var wisps: f32 = vaporAt(sky * vec2f(1.81, 8.14) + vec2f(0.32 * cos(t), 0.24 * sin(t)));
    var sun: f32 = 1.0 - smoothstep(0.146, 0.155, ray);
    var glowColor: vec3f = pigment(tint + 0.33) + vec3f(0.23, 0.12, 0.09);
    var air: vec3f = pigment(tint) * (0.028 + 0.52 * bell(2.76 * sky.y) * (0.38 + wisps));
    air += glowColor * (2.77 * sun + 1.4 * bell(3.3 * ray) + 0.31 * bell(24.0 * lamp.y)) * (0.15 + 1.19 * wisps);
    air += pinlights(sky, 13.0, t, tint, 0.0) * smoothstep(0.13, 0.92, sky.y);
    return air;
}

// Tilt the pinion axis and intersect the front and back tooth profiles.
fn cog(sky: vec3f, uv: vec2f, t: f32, tint: f32, sides: f32) -> vec3f {
    var tilt: f32 = 0.51 + 0.375 * sin(t + 0.38);
    var yaw: f32 = 0.21 * sin(2.0 * t) + t;
    var inv: f32 = 1.0 / max(0.41, cos(tilt) + uv.x * 0.19 * sin(tilt));
    var atFront: vec2f = vec2f(uv.x, uv.y * cos(tilt)) * inv;
    var gear: vec2f = rot(atFront, yaw);
    var r: f32 = length(gear);
    if (abs(r - 1.0) > 0.49) { return sky; }
    var atRear: vec2f = atFront * 1.055 + vec2f(0.148 * sin(tilt) * inv, 0.0);
    var rear: vec2f = rot(atRear, yaw);
    var backR: f32 = length(rear);
    var backU: f32 = abs(fract(atan2(rear.y, rear.x + 0.000001) * sides / TAU + 0.5) - 0.5);
    var backD: f32 = min(max(abs(backR - 1.0) - 0.116, (backU - 0.41) * TAU / sides), abs(backR - 0.928) - 0.023);
    var a: f32 = atan2(gear.y, gear.x + 0.000001);
    var u: f32 = abs(fract(a * sides / TAU + 0.5) - 0.5);
    var d: f32 = max(abs(r - 1.0) - 0.116, (u - 0.41) * TAU / sides);
    d = min(d, abs(r - 0.928) - 0.023);
    var ridgeLine: f32 = 0.43 * bell(105.0 * d) + 0.54 * bell(155.0 * (d + 0.026));
    var lamp: f32 = bell(53.0 * length(vec2f(0.36 * u, r - 1.042)));
    var shine: f32 = ridge(cos(3.0 * a - 5.0 * t));
    var key: f32 = smoothstep(-0.45, 0.53, gear.y + 0.413 * gear.x);
    var plate: vec3f = pigment(tint - 0.084) * (0.027 + 0.073 * key + 0.21 * shine);
    plate += pigment(tint + 0.05) * (0.11 + 1.73 * key) * ridgeLine;
    var axial: f32 = abs(r - 1.0) - 0.116;
    var band: f32 = abs(backR - 1.0) - 0.116;
    var castD: f32 = min(backD, max(max(min(r,backR) - 1.06, 0.904 - max(r,backR)), min(axial,band)));
    var glint: f32 = bell(13.0 * (atRear.y - 0.53)) + 0.6 * bell(12.0 * (atFront.y + 0.53));
    var edge: vec3f = pigment(tint - 0.031) * (0.102 + 0.21 * key + 1.39 * glint) * (0.73 + 0.24 * cos(161.0 * backR));
    var result: vec3f = mix(sky, edge, 1.0 - smoothstep(-0.008, 0.004, castD));
    result = mix(result, plate, 1.0 - smoothstep(-0.008, 0.004, d));
    result += (pigment(tint + 0.092) + vec3f(0.34)) * (0.27 + 2.63 * shine) * lamp;
    result += pigment(tint) * 0.44 * bell((r - 0.834) * 119.0);
    return result;
}

// Intersect three rows of box towers. Each street has its own facade depth.
fn district(sky: vec3f, view: vec2f, t: f32, tint: f32, columns: f32, size: f32) -> vec3f {
    var scene: vec3f = sky;
    var truck: f32 = 0.187 * sin(t) + 0.041 * cos(2.0 * t);
    for (var k: i32 = 0; k < 3; k++) {
        var row: f32 = f32(k);
        var depth: f32 = 1.0 - 0.269 * row;
        var scale: f32 = columns * depth / (1.0 + row * 0.37);
        var longitude: f32 = (view.x * depth + truck) * scale + 17.2 * row;
        var id: f32 = floor(longitude);
        var u: f32 = longitude - id - 0.5;
        var r: f32 = seedAt(vec2f(id, row + 37.0));
        var q: f32 = seedAt(vec2f(id, row + 65.0));
        var h: f32 = size * (0.13 + r * r) * (0.45 + 0.77 * smoothstep(0.55, 1.5, abs((id + 0.5 - 17.2 * row) / scale)));
        var slope: f32 = view.x * 0.76;
        var side: f32 = 0.254 + 0.076 * q;
        var reach: f32 = (0.088 + 0.051 * q) / (1.0 + abs(slope));
        var depthIn: f32 = clamp((abs(u) - side) / max(0.003, -slope * sign(u)), 0.0, reach);
        var hitX: f32 = u + slope * depthIn;
        var hitY: f32 = (view.y + 0.481) * (depth + 0.76 * depthIn / scale) - 0.481 + 0.04 * q;
        var edge: f32 = max(hitY - h, (abs(hitX) - side) / scale);
        var roof: f32 = max(hitY - h - 0.046 - 0.034 * q, (abs(hitX) - side * 0.61) / scale);
        var mast: f32 = max(hitY - h - 0.131 * r, (abs(hitX + 0.047) - 0.039) / scale);
        var wall: f32 = min(edge, min(roof, mast));
        var facing: f32 = step(side, abs(u)) * step(0.0, -u * slope);
        var faceU: f32 = mix(hitX, depthIn * 2.9, facing);
        var cells: vec2f = vec2f(faceU * 5.6 + id * 7.0, hitY * 26.0);
        var slots: vec2f = abs(fract(cells) - vec2f(0.5));
        var lit: f32 = smoothstep(0.43, 0.88, seedAt(floor(cells))) * (1.0 - smoothstep(0.171, 0.44, max(slots.x, slots.y)));
        var normal: vec3f = vec3f(sign(u) * facing, 0.0, facing - 1.0);
        var rake: f32 = max(0.0, dot(normal, normalize(vec3f(0.81, 0.261, -0.27))));
        var stone: vec3f = pigment(tint - 0.11) * (0.061 + 0.56 * rake * q + 0.13 * bell(11.0 * (abs(hitX) - side))) * (1.0 - 0.27 * row);
        stone += pigment(tint + 0.096) * (0.39 + 0.81 * r) * lit;
        var cover: f32 = 1.0 - smoothstep(-0.0027, 0.0027, wall);
        var flank: f32 = smoothstep(0.0, 0.026, reach - depthIn) * step(0.0, -u * slope);
        cover = max(cover, flank * (1.0 - smoothstep(-0.0027, 0.0027, hitY - h)));
        scene = mix(scene, stone + sky * (0.32 - 0.134 * row), cover);
        scene += pigment(tint + 0.11) * bell(113.0 * (hitY - h)) * cover * (0.57 + treble);
    }
    return scene;
}

// Fractures in the obsidian pavement catch glancing light from above.
fn tessellate(sky: vec3f, uv: vec2f, t: f32, tint: f32, lamp: f32) -> vec3f {
    if (uv.y >= 0.0) { return sky; }
    var z: f32 = 1.0 / (max(-uv.y, 0.0) + 0.17);
    var p: vec2f = vec2f(uv.x * z + 0.61 * sin(t), 1.52 * z + 0.45 * cos(2.0 * t));
    var id: vec2f = floor(p);
    var v: f32 = seedAt(id);
    var gap: vec2f = fract(p) - vec2f(0.5);
    var cut: f32 = abs(gap.y - (v * 1.36 - 0.68) * gap.x - 0.17 * v);
    var d: f32 = min(0.5 - max(abs(gap.x), abs(gap.y)), cut);
    var aa: f32 = max(0.013, 1.32 * z * z / (resolution.y * zoom));
    var groove: f32 = bell(d / aa) * min(1.0, 0.037 / aa);
    var spec: f32 = bell(4.3 * (uv.x - lamp + 0.28 * (v - 0.5)));
    var wave: f32 = ridge(cos(3.56 * length(p) - 5.0 * t));
    var shine: f32 = 0.04 + 0.47 * spec + 0.37 * wave;
    var glass: vec3f = pigment(tint - 0.162 + 0.12 * v) * (0.035 + 0.4 * spec + 0.18 * v * v);
    glass += pigment(tint) * (0.28 + 2.01 * shine) * groove;
    glass += (vec3f(0.18) + pigment(tint + 0.09)) * shine * bell(47.0 * (d - 0.056));
    return mix(sky, glass, smoothstep(0.0, 0.127, -uv.y));
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);
    var vista: vec2f = p;
    var windowUV: vec2f = p;
    windowUV.x = windowUV.x * -1.14;
    p = (p - vec2f(0.0, 0.052)) * 1.33;

    // Orbit the axle so each row of prisms can occlude the next.
    var yaw: f32 = 0.96 * sin(t);
    var view: vec3f = normalize(vec3f(p, -2.86));
    var direction: vec2f = rot(view.xz, yaw);
    var ray: vec3f = vec3f(direction.x, view.y, direction.y);
    var origin: vec3f = vec3f(-sin(yaw), 0.0, cos(yaw)) * 3.55;
    var aim: f32 = -dot(origin, ray);
    var entry: f32 = aim * aim + 1.63 * 1.63 - dot(origin, origin);
    var radiusAlongRay: f32 = sqrt(max(0.0, entry));
    var travel: f32 = aim - radiusAlongRay;
    var farSide: f32 = aim + radiusAlongRay;
    var cone: f32 = 1.0 / (2.86 * zoom * resolution.y);
    var closest: f32 = 1.0;
    var gapPixels: f32 = 1.55;
    var surfaceTravel: f32 = travel;
    var surfaceHit: vec2f = vec2f(1.0);
    var pos: vec3f = origin;
    var hit: vec2f = vec2f(1.0);
    for (var i: i32 = 0; i < 66; i++) {
        if (entry < 0.0 || travel > farSide) { break; }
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
        if (hit.x < max(0.00045, 0.56 * cone * travel)) { break; }
        travel += hit.x * 0.74;
    }
    travel = surfaceTravel;
    pos = origin + travel * ray;
    hit = surfaceHit;
    var pixel: f32 = max(0.0005, cone * travel);
    var radius: f32 = length(pos);
    var coverage: f32 = 1.0 - smoothstep(0.34, 1.55, gapPixels);
    // The opaque part of a hit replaces the environment completely.
    if (coverage < 1.0) {
        col = pigment(0.07) * (0.046 + 0.29 * glow) * bell(closest * 13.0) * smoothstep(0.0, 0.16, entry);
        col += pigment(0.22) * (0.037 + 0.045 * glow) * bell(2.2 * (length(p) - 0.74));
        var track: vec2f = rot(p, 0.6 * cos(t));
        var rail: f32 = cell(track.y * 3.5 + 0.31 * sin(4.0 * track.x - 2.0 * t));
        var flash: f32 = ridge(cos(4.0 * track.x - 6.0 * t));
        col += pigment(0.38) * (0.04 + 0.34 * flash) * bell(7.0 * rail) * bell(1.5 * track.y);
        col += pigment(0.05) * (0.13 + 0.62 * flash) * bell(4.0 * track.y);
        col = 0.52 * col + 0.79 * basin(windowUV, t, 0.08, -0.51);
        var dock: vec2f = vista + vec2f(0.11 * sin(t), 0.64);
        col += pigment(0.46) * 0.69 * bell(1.87 * (dock.y - 0.18));
        col = district(col, dock, t, 0.45, 9.63, 1.35);
        col = tessellate(col, dock, t, 0.48, 0.15);
        var cradle: vec2f = vec2f(abs(dock.x) - 0.861, dock.y - 0.372);
        var strut: f32 = max(abs(cradle.x - cradle.y * 0.37) - 0.091, abs(cradle.y + 0.19) - 0.43);
        var tubeX: f32 = (cradle.x - cradle.y * 0.37) / 0.091;
        var tubeZ: f32 = sqrt(max(0.0,1.0 - tubeX * tubeX));
        var nickel: vec3f = pigment(0.41) * (0.064 + 0.28 * tubeZ + 1.19 * bell(9.7 * (tubeX + 0.53 * tubeZ)));
        col = mix(col, nickel, 1.0 - smoothstep(-0.003, 0.003, strut));
        col = cog(col, 2.21 * cradle, t, 0.41, 21.0);
        var spindle: f32 = max(abs(cradle.y) - 0.076, cradle.x - 0.023);
        var pinion: f32 = length(cradle);
        var shaft: f32 = sqrt(max(0.0,0.005776 - cradle.y * cradle.y));
        var spiral: f32 = cos(144.0 * cradle.x + 3.0 * atan2(cradle.y,shaft + 0.0001) + t * 6.0);
        var pipe: vec3f = pigment(0.43) * (0.048 + 4.37 * shaft + 1.18 * bell(154.0 * (cradle.y - shaft * 0.67))) * (0.77 + 0.22 * spiral);
        col = mix(col, pipe, 1.0 - smoothstep(-0.003, 0.003, spindle));
        var hub: vec3f = vec3f(cradle, sqrt(max(0.0,0.0121 - pinion * pinion))) / 0.11;
        col = mix(col, pigment(0.49) * (0.078 + 2.57 * ridge(dot(hub,vec3f(-0.38,0.58,0.706))) + 0.24 * hub.z), 1.0 - smoothstep(0.101, 0.114, pinion));
        col += pigment(-0.093) * 1.2 * bell(96.0 * (pinion - 0.14));
    }
    var haze: vec3f = col;
    if (coverage > 0.0) {
        // Resolve the front surface before shading the bevel.
        pos += 0.55 * hit.x * ray;
        hit = field(pos, t);
        var e: vec2f = vec2f(1.0, -1.0) * clamp(1.44 * pixel, 0.0021, 0.012);
        // Pair opposite signs before scaling the tetrahedral gradient.
        let sample0: f32 = field(pos + e.xyy, t).x;
        let sample1: f32 = field(pos + e.yyx, t).x;
        let sample2: f32 = field(pos + e.yxy, t).x;
        let sample3: f32 = field(pos + e.xxx, t).x;
        let grad: vec3f = e.x * vec3f(
            (sample3 - sample1) + (sample0 - sample2),
            (sample3 - sample0) + (sample2 - sample1),
            (sample3 - sample2) + (sample1 - sample0));
        var n: vec3f = grad / max(length(grad), 0.000001);
        var v: vec3f = reflect(ray, n);
        var rim: f32 = 1.0 - clamp(dot(-ray, n), 0.0, 1.0);
        var s: f32 = v.z - v.x;
        var contact: f32 = clamp(0.6 * field(pos + 0.06 * n, t).x / 0.06
            + 0.4 * field(pos + 0.19 * n, t).x / 0.19, 0.0, 1.0);
        var key: vec3f = normalize(vec3f(-0.48 + 0.21 * cos(t), 0.71, 0.67));
        var diffuse: f32 = clamp(dot(n, key), 0.0, 1.0);
        var sheen: f32 = bell(5.5 * (s - 0.44)) + 0.49 * bell(7.0 * (v.y + 0.36));
        var specular: f32 = ridge(max(dot(v, key), 0.0));
        var cut: f32 = cell(hit.y * 2.0 - 4.0 * t / TAU);
        var line: f32 = bell(cut / (0.038 + 0.048 * treble + pixel * 3.0));
        var shade: f32 = smoothstep(-1.18, 0.66, pos.z);
        col = pigment(0.19 * hit.y + 0.061 * s) * (0.27 + 0.83 * diffuse + 1.85 * sheen);
        col += pigment(0.39 + 0.1 * s) * (1.7 * rim * rim + (1.06 + treble) * line);
        col += vec3f(1.16 * specular * specular + 0.33 * sheen * sheen + 0.31 * line * line);
        col += pigment(0.2) * (0.32 + 0.73 * treble) * ridge(cos(11.0 * hit.y - 3.0 * t));
        col *= (0.2 + 0.88 * shade) * (0.32 + 0.9 * contact) * (0.8 + 0.56 * glow);
        var seamLight: f32 = cos(24.0 * pos.x + 11.0 * pos.z - t * 4.0);
        col += pigment(0.48) * (0.15 + 1.31 * rim) * ridge(seamLight) * smoothstep(0.02, 0.62, -v.y);
        col = mix(haze, col * 0.72, coverage);
    }

    col = cog(col, (vista + vec2f(-1.54, 1.34)) * 1.33, -t, 0.42, 30.0);

    // Defocus increases as the nearest motes sweep across the focal plane.
    var flowUV: vec2f = windowUV + vec2f(0.57 * sin(t), 0.26 * cos(t));
    var motes: f32 = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&o&&(t.help=o);var v="vj/crystalEngine",d="vj",p="crystalEngine",m=t;export{m as default,v as effectId,p as effectName,o as help,d as namespace};
