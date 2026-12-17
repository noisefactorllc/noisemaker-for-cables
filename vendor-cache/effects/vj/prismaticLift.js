/* vj/prismaticLift */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Prismatic Lift",func:"prismaticLift",namespace:"vj",description:"An elevator shaft stretches into a star of light rails. The mids spiral the cables, bass widens their housings.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.723,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjPrismaticLift",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

prismaticLift(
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
`},vjPrismaticLift:{glsl:`#version 300 es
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

float box(vec2 v, vec2 extent) {
    vec2 q = abs(v) - extent;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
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

// Surface distance, inlay coordinate and material mask.
vec3 field(vec3 atPoint, float t) {
    float z = atPoint.z;
    vec2 railPlane = rot(atPoint.xy, z * (TAU / 18.0) + 0.29 * mid * sin(z * TAU / 9.0));
    vec2 s = fold(railPlane, 9.0);
    float r = length(railPlane);
    float dz = abs(cell(z));
    float rail = box(s - vec2(0.96, 0.0), vec2(0.069, 0.035)) - 0.018;
    vec2 cap = abs(s - vec2(0.94, 0.0));
    float crystal = max(cap.x, 0.52 * cap.x + 0.87 * cap.y);
    float clasp = max(crystal + 0.36 * dz - 0.17 - 0.07 * bass, dz - 0.27);
    float truss = max(abs(r - 1.16) - 0.16, dz - 0.034);
    float cable = length(s - vec2(1.377, 0.312)) - 0.026;
    float gantry = max(abs(r - 1.445) - 0.121, abs(dz - 0.461) - 0.024);
    truss = min(truss, min(cable, gantry));
    // Inset bearing rings narrow the passage at each landing.
    float bearingZ = abs(cell(z / 3.0 - 0.5)) * 3.0;
    float band = max(abs(r - 0.796) - 0.046, bearingZ - 0.027);
    float bolt = length(vec3(s.x - 0.742, s.y - 0.144, bearingZ)) - 0.056;
    truss = min(truss, min(band, bolt));
    float d = min(min(rail, clasp), truss) - 0.009;
    float mark = min(abs(s.y - 0.039), abs(dz - 0.086));
    float kind = smoothstep(-0.02, 0.02, rail - clasp);
    return vec3(d, mark, mix(kind, 2.0, smoothstep(-0.02, 0.02, min(rail, clasp) - truss)));
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    // Lean into the turn, with the car moving through a complete twist of the shaft.
    vec2 swing = vec2(cos(2.0 * t), sin(2.0 * t));
    vec3 origin = vec3(0.34 * swing, (18.0 * t + 1.15 * sin(3.0 * t)) / TAU);
    vec2 view = rot(p, 0.34 * sin(2.0 * t) + 0.16 * mid) - 0.24 * swing;
    vec3 rd = normalize(vec3(view, 1.16));
    float travel = 0.055;
    float haze = 0.0;
    float pixel = 0.0;
    vec3 pos = vec3(0.0);
    vec3 hit = vec3(1.0);
    for (int i = 0; i < 67; i++) {
        pos = origin + rd * travel;
        pixel = max(0.00078, 1.38 * travel / (resolution.y * zoom));
        hit = field(pos, t);
        if (hit.x < 0.49 * pixel || travel > 11.0) { break; }
        float stride = max(0.34 * pixel, hit.x * 0.63);
        // Haze is integrated over distance, independent of local step density.
        haze += stride * bell(hit.x * 18.0) / (0.41 + travel * 0.42);
        travel += stride;
    }
    float fog = exp(-0.26 * travel);
    float vanishing = length(view);
    float rays = ridge(cos(9.0 * angleOf(view) + 3.0 * t));
    col = pigment(-0.125) * (0.012 + haze * 0.53 * glow);
    col += (pigment(-0.19) + vec3(0.32)) * (0.24 + 0.94 * rays) * bell(vanishing * 6.8) * (1.0 - fog);
    if (travel < 11.0 && hit.x < 1.34 * pixel) {
        float coverage = 1.0 - smoothstep(0.49, 1.34, hit.x / pixel);
        pos += 0.68 * hit.x * rd;
        vec2 e = vec2(1.0, -1.0) * clamp(1.07 * pixel, 0.0019, 0.019);
        vec3 grad = e.xyy * field(pos + e.xyy, t).x + e.yyx * field(pos + e.yyx, t).x
            + e.yxy * field(pos + e.yxy, t).x + e.xxx * field(pos + e.xxx, t).x;
        vec3 normal = grad / max(0.000001, length(grad));
        float contact = clamp(field(pos + normal * 0.118, t).x / 0.089, 0.0, 1.0);
        vec3 key = normalize(vec3(-0.56 + 0.31 * sin(t), 0.67, -0.45));
        float diffuse = max(0.0, dot(normal, key));
        float facing = clamp(dot(normal, -rd), 0.0, 1.0);
        float rim = (1.0 - facing) * (1.0 - facing);
        vec3 reflection = reflect(rd, normal);
        float specular = ridge(dot(reflection, key));
        float sheen = bell(6.7 * (reflection.y - 0.51));
        float mark = hit.y;
        float material = hit.z;
        float tint = 0.174 * cos(3.0 * angleOf(pos.xy) + TAU * pos.z / 6.0);
        float span = 0.004 + 0.006 * treble;
        float width = span + pixel * 0.74 / max(0.3, facing);
        float trace = bell(mark / width) * span / width;
        float sleeve = 1.0 - abs(1.0 - material);
        float collar = max(0.0, material - 1.0);
        float glint = bell(19.0 * (reflection.x + 0.29 * reflection.z));
        float scan = ridge(cos(TAU * pos.z / 3.0 + 2.0 * t));
        vec3 jewel = pigment(tint) * (0.18 + 1.35 * diffuse + 0.94 * sheen);
        jewel += pigment(tint + 0.25) * (0.25 + 1.8 * rim + 0.6 * scan);
        vec3 surface = jewel * (0.38 + 0.75 * sleeve - 0.31 * collar);
        surface += (vec3(0.54) + pigment(tint - 0.125)) * (0.75 + 2.4 * scan) * trace;
        surface += vec3(1.3 * specular + (0.31 + sleeve) * glint);
        float outer = smoothstep(1.296, 1.358, length(pos.xy));
        vec3 ringLight = mix(pigment(0.34), pigment(-0.161), outer);
        surface += ringLight * collar * (0.24 + 2.3 * scan) * (1.0 - 0.38 * outer);

        // The reflected strip narrows across the polished face and broadens at grazing incidence.
        float bevelWidth = pixel / max(0.22, facing);
        float spreadLight = 0.014 + bevelWidth * 1.8;
        float stripPos = reflection.x + 0.23 * reflection.y - 0.24;
        float strip = 0.014 * (bell(stripPos / spreadLight) + 0.52 * bell((stripPos - 0.054) / spreadLight)) / spreadLight;
        float louvers = 0.54 + 0.46 * cos(23.0 * reflection.y) * (1.0 - smoothstep(0.006, 0.047, bevelWidth));
        surface += (pigment(-0.19) + vec3(0.65)) * strip * (0.47 + 1.62 * rim) * louvers;
        float gasket = abs(cell(pos.z * 2.0));
        float ladder = bell((gasket - 0.14) / (0.021 + 2.0 * bevelWidth));
        float notch = ridge(cos(32.0 * pos.x + 17.0 * pos.y));
        surface *= 1.0 - 0.36 * ladder * (1.0 - sleeve);
        surface += (vec3(0.31) + pigment(-0.215)) * ladder * (0.51 + scan) * (0.22 + notch);
        float internal = reflection.y - 0.293 * reflection.z + 0.33;
        vec3 split = vec3(internal) + vec3(-0.041, 0.0, 0.036) * (0.26 + rim);
        surface += exp(-abs(split) * (1.0 / spreadLight)) * (0.19 + 1.2 * sleeve);
        float r = length(pos.xy);
        float deck = abs(cell(pos.z / 3.0 - 0.5)) * 3.0;
        float ring = (1.0 - smoothstep(0.065, 0.119, deck)) * (1.0 - smoothstep(0.846, 0.907, r));
        float chase = angleOf(pos.xy) / TAU + t / TAU;
        float dial = bell(17.0 * cell(chase * 36.0));
        float sweep = ridge(cos(3.0 * TAU * chase));
        float foundation = smoothstep(1.09, 1.29, r);
        float facets = ridge(cos(69.0 * pos.x - 24.0 * pos.y + 4.0 * TAU * pos.z));
        surface *= (0.694 - 0.19 * foundation) * (1.0 - 0.82 * ring);
        surface += (pigment(-0.227) + vec3(0.63)) * ring * (0.038 + 0.58 * dial + 0.39 * sweep);
        surface += pigment(0.293) * sleeve * 0.43 * facets * (0.36 + scan);
        surface += vec3(0.23, 0.34, 0.49) * foundation * bell(37.0 * cell(pos.z * 8.0));
        col += coverage * (0.41 + 0.73 * contact) * (0.92 + 0.51 * glow) * fog * surface;
    }

    // Stable world-space motes cross the focal plane and vanish behind the first hit.
    vec3 dustTint = (pigment(-0.204) + vec3(0.42)) * (0.68 + 1.46 * treble);
    for (int j = 0; j < 5; j++) {
        float planeZ = floor(origin.z) + 1.0 + float(j);
        float depth = planeZ - origin.z;
        float layerIndex = floor(fract((planeZ + 0.25) / 18.0) * 18.0);
        float depthGate = smoothstep(0.17, 0.49, depth) * (1.0 - smoothstep(3.65, 5.0, depth));
        depthGate *= smoothstep(0.0, 0.15, travel * rd.z - depth);
        vec2 cloud = origin.xy + (depth / rd.z) * rd.xy;
        vec2 wind = vec2(cos(2.0 * t + layerIndex), sin(3.0 * t - layerIndex));
        vec2 dustGrid = cloud / 0.223 + 0.23 * wind;
        vec3 tile = vec3(floor(dustGrid), layerIndex);
        vec3 seed = fract(tile * vec3(0.173, 0.291, 0.443) + vec3(0.371, 0.83, 0.16));
        seed = fract((seed.xxy + seed.yzz) * (seed.zyx + vec3(7.15, 5.93, 12.4)));
        vec2 speck = (fract(dustGrid) - vec2(0.18) - 0.64 * seed.xy) * 0.223;
        float dustRadius = 0.0054 * (0.53 + 0.92 * seed.z);
        float spread = depth / (resolution.y * zoom) + 0.0044 * abs(depth - 1.58);
        float focus = dustRadius / (dustRadius + spread);
        float dist = (length(speck * vec2(0.73, 1.26))) / (dustRadius + spread);
        float mote = (1.0 - smoothstep(0.45, 1.25, dist)) * focus;
        float twinkle = 0.29 + 0.71 * ridge(cos(3.0 * t + 27.0 * seed.x));
        col += dustTint * depthGate * mote * twinkle * smoothstep(0.36, 0.968, seed.z) * 2.63;
    }
    col *= 0.46 + 0.7 * bell(0.61 * length(p));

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

fn box(v: vec2f, extent: vec2f) -> f32 {
    var q: vec2f = abs(v) - extent;
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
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

// Surface distance, inlay coordinate and material mask.
fn field(atPoint: vec3f, t: f32) -> vec3f {
    var z: f32 = atPoint.z;
    var railPlane: vec2f = rot(atPoint.xy, z * (TAU / 18.0) + 0.29 * mid * sin(z * TAU / 9.0));
    var s: vec2f = fold(railPlane, 9.0);
    var r: f32 = length(railPlane);
    var dz: f32 = abs(cell(z));
    var rail: f32 = box(s - vec2f(0.96, 0.0), vec2f(0.069, 0.035)) - 0.018;
    var cap: vec2f = abs(s - vec2f(0.94, 0.0));
    var crystal: f32 = max(cap.x, 0.52 * cap.x + 0.87 * cap.y);
    var clasp: f32 = max(crystal + 0.36 * dz - 0.17 - 0.07 * bass, dz - 0.27);
    var truss: f32 = max(abs(r - 1.16) - 0.16, dz - 0.034);
    var cable: f32 = length(s - vec2f(1.377, 0.312)) - 0.026;
    var gantry: f32 = max(abs(r - 1.445) - 0.121, abs(dz - 0.461) - 0.024);
    truss = min(truss, min(cable, gantry));
    // Inset bearing rings narrow the passage at each landing.
    var bearingZ: f32 = abs(cell(z / 3.0 - 0.5)) * 3.0;
    var band: f32 = max(abs(r - 0.796) - 0.046, bearingZ - 0.027);
    var bolt: f32 = length(vec3f(s.x - 0.742, s.y - 0.144, bearingZ)) - 0.056;
    truss = min(truss, min(band, bolt));
    var d: f32 = min(min(rail, clasp), truss) - 0.009;
    var mark: f32 = min(abs(s.y - 0.039), abs(dz - 0.086));
    var kind: f32 = smoothstep(-0.02, 0.02, rail - clasp);
    return vec3f(d, mark, mix(kind, 2.0, smoothstep(-0.02, 0.02, min(rail, clasp) - truss)));
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    // Lean into the turn, with the car moving through a complete twist of the shaft.
    var swing: vec2f = vec2f(cos(2.0 * t), sin(2.0 * t));
    var origin: vec3f = vec3f(0.34 * swing, (18.0 * t + 1.15 * sin(3.0 * t)) / TAU);
    var view: vec2f = rot(p, 0.34 * sin(2.0 * t) + 0.16 * mid) - 0.24 * swing;
    var rd: vec3f = normalize(vec3f(view, 1.16));
    var travel: f32 = 0.055;
    var haze: f32 = 0.0;
    var pixel: f32 = 0.0;
    var pos: vec3f = vec3f(0.0);
    var hit: vec3f = vec3f(1.0);
    for (var i: i32 = 0; i < 67; i++) {
        pos = origin + rd * travel;
        pixel = max(0.00078, 1.38 * travel / (resolution.y * zoom));
        hit = field(pos, t);
        if (hit.x < 0.49 * pixel || travel > 11.0) { break; }
        var stride: f32 = max(0.34 * pixel, hit.x * 0.63);
        // Haze is integrated over distance, independent of local step density.
        haze += stride * bell(hit.x * 18.0) / (0.41 + travel * 0.42);
        travel += stride;
    }
    var fog: f32 = exp(-0.26 * travel);
    var vanishing: f32 = length(view);
    var rays: f32 = ridge(cos(9.0 * angleOf(view) + 3.0 * t));
    col = pigment(-0.125) * (0.012 + haze * 0.53 * glow);
    col += (pigment(-0.19) + vec3f(0.32)) * (0.24 + 0.94 * rays) * bell(vanishing * 6.8) * (1.0 - fog);
    if (travel < 11.0 && hit.x < 1.34 * pixel) {
        var coverage: f32 = 1.0 - smoothstep(0.49, 1.34, hit.x / pixel);
        pos += 0.68 * hit.x * rd;
        var e: vec2f = vec2f(1.0, -1.0) * clamp(1.07 * pixel, 0.0019, 0.019);
        var grad: vec3f = e.xyy * field(pos + e.xyy, t).x + e.yyx * field(pos + e.yyx, t).x
            + e.yxy * field(pos + e.yxy, t).x + e.xxx * field(pos + e.xxx, t).x;
        var normal: vec3f = grad / max(0.000001, length(grad));
        var contact: f32 = clamp(field(pos + normal * 0.118, t).x / 0.089, 0.0, 1.0);
        var key: vec3f = normalize(vec3f(-0.56 + 0.31 * sin(t), 0.67, -0.45));
        var diffuse: f32 = max(0.0, dot(normal, key));
        var facing: f32 = clamp(dot(normal, -rd), 0.0, 1.0);
        var rim: f32 = (1.0 - facing) * (1.0 - facing);
        var reflection: vec3f = reflect(rd, normal);
        var specular: f32 = ridge(dot(reflection, key));
        var sheen: f32 = bell(6.7 * (reflection.y - 0.51));
        var mark: f32 = hit.y;
        var material: f32 = hit.z;
        var tint: f32 = 0.174 * cos(3.0 * angleOf(pos.xy) + TAU * pos.z / 6.0);
        var span: f32 = 0.004 + 0.006 * treble;
        var width: f32 = span + pixel * 0.74 / max(0.3, facing);
        var trace: f32 = bell(mark / width) * span / width;
        var sleeve: f32 = 1.0 - abs(1.0 - material);
        var collar: f32 = max(0.0, material - 1.0);
        var glint: f32 = bell(19.0 * (reflection.x + 0.29 * reflection.z));
        var scan: f32 = ridge(cos(TAU * pos.z / 3.0 + 2.0 * t));
        var jewel: vec3f = pigment(tint) * (0.18 + 1.35 * diffuse + 0.94 * sheen);
        jewel += pigment(tint + 0.25) * (0.25 + 1.8 * rim + 0.6 * scan);
        var surface: vec3f = jewel * (0.38 + 0.75 * sleeve - 0.31 * collar);
        surface += (vec3f(0.54) + pigment(tint - 0.125)) * (0.75 + 2.4 * scan) * trace;
        surface += vec3f(1.3 * specular + (0.31 + sleeve) * glint);
        var outer: f32 = smoothstep(1.296, 1.358, length(pos.xy));
        var ringLight: vec3f = mix(pigment(0.34), pigment(-0.161), outer);
        surface += ringLight * collar * (0.24 + 2.3 * scan) * (1.0 - 0.38 * outer);

        // The reflected strip narrows across the polished face and broadens at grazing incidence.
        var bevelWidth: f32 = pixel / max(0.22, facing);
        var spreadLight: f32 = 0.014 + bevelWidth * 1.8;
        var stripPos: f32 = reflection.x + 0.23 * reflection.y - 0.24;
        var strip: f32 = 0.014 * (bell(stripPos / spreadLight) + 0.52 * bell((stripPos - 0.054) / spreadLight)) / spreadLight;
        var louvers: f32 = 0.54 + 0.46 * cos(23.0 * reflection.y) * (1.0 - smoothstep(0.006, 0.047, bevelWidth));
        surface += (pigment(-0.19) + vec3f(0.65)) * strip * (0.47 + 1.62 * rim) * louvers;
        var gasket: f32 = abs(cell(pos.z * 2.0));
        var ladder: f32 = bell((gasket - 0.14) / (0.021 + 2.0 * bevelWidth));
        var notch: f32 = ridge(cos(32.0 * pos.x + 17.0 * pos.y));
        surface *= 1.0 - 0.36 * ladder * (1.0 - sleeve);
        surface += (vec3f(0.31) + pigment(-0.215)) * ladder * (0.51 + scan) * (0.22 + notch);
        var internal: f32 = reflection.y - 0.293 * reflection.z + 0.33;
        var split: vec3f = vec3f(internal) + vec3f(-0.041, 0.0, 0.036) * (0.26 + rim);
        surface += exp(-abs(split) * (1.0 / spreadLight)) * (0.19 + 1.2 * sleeve);
        var r: f32 = length(pos.xy);
        var deck: f32 = abs(cell(pos.z / 3.0 - 0.5)) * 3.0;
        var ring: f32 = (1.0 - smoothstep(0.065, 0.119, deck)) * (1.0 - smoothstep(0.846, 0.907, r));
        var chase: f32 = angleOf(pos.xy) / TAU + t / TAU;
        var dial: f32 = bell(17.0 * cell(chase * 36.0));
        var sweep: f32 = ridge(cos(3.0 * TAU * chase));
        var foundation: f32 = smoothstep(1.09, 1.29, r);
        var facets: f32 = ridge(cos(69.0 * pos.x - 24.0 * pos.y + 4.0 * TAU * pos.z));
        surface *= (0.694 - 0.19 * foundation) * (1.0 - 0.82 * ring);
        surface += (pigment(-0.227) + vec3f(0.63)) * ring * (0.038 + 0.58 * dial + 0.39 * sweep);
        surface += pigment(0.293) * sleeve * 0.43 * facets * (0.36 + scan);
        surface += vec3f(0.23, 0.34, 0.49) * foundation * bell(37.0 * cell(pos.z * 8.0));
        col += coverage * (0.41 + 0.73 * contact) * (0.92 + 0.51 * glow) * fog * surface;
    }

    // Stable world-space motes cross the focal plane and vanish behind the first hit.
    var dustTint: vec3f = (pigment(-0.204) + vec3f(0.42)) * (0.68 + 1.46 * treble);
    for (var j: i32 = 0; j < 5; j++) {
        var planeZ: f32 = floor(origin.z) + 1.0 + f32(j);
        var depth: f32 = planeZ - origin.z;
        var layerIndex: f32 = floor(fract((planeZ + 0.25) / 18.0) * 18.0);
        var depthGate: f32 = smoothstep(0.17, 0.49, depth) * (1.0 - smoothstep(3.65, 5.0, depth));
        depthGate *= smoothstep(0.0, 0.15, travel * rd.z - depth);
        var cloud: vec2f = origin.xy + (depth / rd.z) * rd.xy;
        var wind: vec2f = vec2f(cos(2.0 * t + layerIndex), sin(3.0 * t - layerIndex));
        var dustGrid: vec2f = cloud / 0.223 + 0.23 * wind;
        var tile: vec3f = vec3f(floor(dustGrid), layerIndex);
        var seed: vec3f = fract(tile * vec3f(0.173, 0.291, 0.443) + vec3f(0.371, 0.83, 0.16));
        seed = fract((seed.xxy + seed.yzz) * (seed.zyx + vec3f(7.15, 5.93, 12.4)));
        var speck: vec2f = (fract(dustGrid) - vec2f(0.18) - 0.64 * seed.xy) * 0.223;
        var dustRadius: f32 = 0.0054 * (0.53 + 0.92 * seed.z);
        var spread: f32 = depth / (resolution.y * zoom) + 0.0044 * abs(depth - 1.58);
        var focus: f32 = dustRadius / (dustRadius + spread);
        var dist: f32 = (length(speck * vec2f(0.73, 1.26))) / (dustRadius + spread);
        var mote: f32 = (1.0 - smoothstep(0.45, 1.25, dist)) * focus;
        var twinkle: f32 = 0.29 + 0.71 * ridge(cos(3.0 * t + 27.0 * seed.x));
        col += dustTint * depthGate * mote * twinkle * smoothstep(0.36, 0.968, seed.z) * 2.63;
    }
    col *= 0.46 + 0.7 * bell(0.61 * length(p));

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&o&&(t.help=o);var v="vj/prismaticLift",d="vj",p="prismaticLift",u=t;export{u as default,v as effectId,p as effectName,o as help,d as namespace};
