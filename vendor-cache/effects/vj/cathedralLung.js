/* vj/cathedralLung */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Cathedral Lung",func:"cathedralLung",namespace:"vj",description:"Vaults with glass rosettes sway overhead. Bass widens the nave, mids rock the arches and treble brightens the glass.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.57,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjCathedralLung",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

cathedralLung(
    bass: audio(band: audioBand.low, min: 0, max: 1),
    mid: audio(band: audioBand.mid, min: 0, max: 1),
    treble: audio(band: audioBand.high, min: 0, max: 1)
).write(o0)
render(o0)`,loopLevel:"exact",tiling:"none",tilingReason:"The bloom and diffraction passes gather light from the entire frame."});var i={diffuse:{glsl:`#version 300 es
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
`},vjCathedralLung:{glsl:`#version 300 es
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

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    // Slip beneath the hanging vaults. The aisle moves with the foot of each pier.
    float advance = (10.0 * t + 1.4 * sin(3.0 * t)) / TAU;
    vec2 drift = vec2(0.156 * sin(2.0 * t), 0.091 * sin(3.0 * t) + 0.066);
    vec2 eye = rot(p - drift, 0.081 * cos(2.0 * t));
    float aisle = bell(2.9 * eye.x) * bell(13.0 * eye.y);
    col = pigment(0.083) * (0.038 + 0.74 * aisle);
    col += (pigment(-0.448) + vec3(0.47)) * bell(28.0 * eye.x) * bell(7.4 * eye.y);
    for (int i = 0; i < 7; i++) {
        float z = (6.0 - float(i) + fract(-advance)) / 7.0;
        float gate = smoothstep(0.0, 0.129, z) * (1.0 - smoothstep(0.79, 1.0, z));
        float hinge = 1.0 + 0.089 * sin(3.0 * t - 7.0 * z) + 0.125 * bass;
        vec2 ray = rot(eye, (0.107 + 0.221 * mid) * sin(2.0 * t + 5.7 * z));
        vec2 pitch = vec2(0.24 * sin(t + z * 4.1),0.13 * cos(2.0 * t - z * 4.7));
        float denom = max(0.54,1.0 + dot(pitch,ray));
        vec2 plane = ray * exp(4.45 * z - 1.51) / denom;
        vec2 sway = vec2(0.201 * sin(2.0 * t + 6.7 * z), 0.077 * sin(t - 7.0 * z));
        vec2 q = vec2(abs(plane.x + sway.x) / hinge, plane.y + sway.y);
        float spring = 0.142 + 0.066 * cos(3.0 * t - 4.0 * z);
        float arch = length(vec2(q.x + 0.31, max(0.0, q.y + spring))) - 0.973;
        float lit = 6.0 * q.y + 7.0 * q.x - 3.0 * t;
        float rib = abs(arch) - 0.067;
        float shade = 0.23 + 0.77 * ridge(cos(lit));
        vec3 frame = enamel(rib, 0.019, -0.466, lit);
        vec2 rear = plane + (pitch + ray) * 0.316 / denom + sway;
        float deep = length(vec2(abs(rear.x) / hinge + 0.31,max(0.0,rear.y + spring))) - 0.973;
        float bound = max(min(arch,deep) - 0.1,-max(arch,deep) - 0.089);
        float depth = clamp((abs(arch) - 0.089) / max(abs(deep - arch),0.00001),0.0,1.0);
        float side = 1.0 - smoothstep(-0.015,0.006,bound);
        vec2 hit = mix(q,vec2(abs(rear.x) / hinge,rear.y),depth);
        float grout = smoothstep(0.37,0.5,abs(cell(5.83 * (hit.x - hit.y))));
        float trim = bell(16.0 * (depth - 0.74));
        float facing = sqrt(max(0.0,1.0 - 107.0 * arch * arch));
        vec3 marble = pigment(-0.387) * (0.11 + 0.37 * facing + 0.28 * shade) * (1.0 - 0.69 * depth) * (1.0 - 0.8 * grout);
        marble += pigment(0.078) * (0.49 + shade) * trim;
        frame += side * marble + pigment(0.078) * bell(13.0 * arch) * (0.31 + 1.1 * shade);
        frame += neon(arch, 0.004 + 0.006 * treble, 0.16) * (0.41 + shade);
        float stud = length(vec2(arch, cell((q.y + 0.79 * q.x) * 9.0) * 0.131));
        frame += neon(stud, 0.011, -0.421) * shade;
        vec2 rosette = q - vec2(0.71, -spring - 0.122);
        vec3 gemN = vec3(rosette,sqrt(max(0.0,0.0256 - dot(rosette,rosette)))) / 0.16;
        rosette *= 0.98 + 0.64 * gemN.z;
        float rose = length(gemN.xy) * 0.16;
        float spoke = cos(8.0 * angleOf(rosette) + 2.0 * t - 6.0 * z);
        float glass = 1.0 - smoothstep(0.131, 0.174, rose);
        vec3 jewel = pigment(0.26 + 0.094 * spoke + 0.051 * gemN.z) * (0.084 + 0.48 * gemN.z + 0.47 * spoke * spoke);
        jewel += vec3(2.48 * ridge(dot(gemN,vec3(-0.464,0.577,0.67))));
        frame = mix(frame,jewel,glass);
        frame += neon(rose - 0.15, 0.006, -0.477) + neon(rose - 0.079 - 0.043 * spoke, 0.005, -0.113);
        frame += (pigment(-0.447) + vec3(0.45)) * bell(rose * 36.0) * (1.49 + treble);
        // Inset lancets in the spandrels and divide the glass with crossing lead.
        vec2 pane = vec2(abs(q.x - 0.842), q.y - 0.227);
        float lancet = max(length(vec2(pane.x + 0.086, max(0.0, pane.y))) - 0.193, -pane.y - 0.193);
        float fill = 1.0 - smoothstep(-0.019, 0.0, lancet);
        float lead = cos(41.0 * pane.x) * cos(33.0 * pane.y);
        vec3 glassLight = pigment(0.26 + 0.166 * lead) * (0.35 + 0.43 * shade + 0.29 * lead);
        frame += glass * pigment(0.15) * bell(17.0 * (rose - 0.118)) * ridge(spoke) * 1.82;
        frame += fill * glassLight * smoothstep(0.05, 0.39, abs(lead));
        frame += 0.46 * neon(lancet, 0.006, -0.478);
        float foot = max(abs(q.x - 0.674) - 0.139, abs(q.y + 0.589) - 0.047);
        frame += neon(foot, 0.006, -0.431) * (0.18 + shade);
        float cutoff = smoothstep(-0.724, -0.651, q.y);
        float slab = max(abs(q.y + 0.677) - 0.029, q.x - 0.77);
        float path = max(abs(q.x - 0.376) - 0.013, abs(q.y + 0.766) - 0.135);
        vec3 floorLight = neon(slab, 0.006, 0.082) * (0.26 + 0.65 * bell(5.1 * q.x));
        floorLight += neon(path, 0.004, -0.476) * 0.7;
        float spandrel = max(max(pane.x - 0.146,abs(pane.y) - 0.227),-arch + 0.066);
        float cornice = 1.0 - smoothstep(-0.011,0.002,spandrel);
        frame += cornice * (1.0 - fill) * (0.091 + 0.64 * bell(81.0 * (lancet - 0.016))) * pigment(-0.443);
        float floorStep = max(max(min(q.y,rear.y) + 0.641,-max(q.y,rear.y) - 0.702),q.x - 0.77);
        float stone = 1.0 - smoothstep(-0.006,0.007,floorStep);
        floorLight += pigment(0.071) * stone * (0.067 + 0.27 * ridge(cos(q.x * 37.0)));
        float housing = max(stone,max(cornice,max(glass,side)) * cutoff);
        col *= 1.0 - gate * 0.93 * housing;
        col += gate * (1.17 - z) * (frame * cutoff + floorLight);
        if (z < 0.76) {
            // Keep the same glint on each passing layer when the stack recycles.
            float layerNo = floor(fract((7.0 * z + advance + 0.25) / 10.0) * 10.0);
            vec2 dustGrid = plane * 6.4 + 0.18 * vec2(cos(t + layerNo), sin(2.0 * t - layerNo));
            vec3 tileSeed = vec3(floor(dustGrid), layerNo);
            vec3 flicker = fract(tileSeed * vec3(0.195, 0.287, 0.417) + vec3(0.359, 0.73, 0.26));
            flicker = fract((flicker.xxy + flicker.yzz) * (flicker.zyx + vec3(8.17, 5.9, 12.4)));
            vec2 speck = fract(dustGrid) - vec2(0.18) - 0.64 * flicker.xy;
            float radiusDust = 0.034 * (0.43 + 0.86 * flicker.z);
            float blur = length(fwidth(dustGrid)) * 0.48 + 0.027 * bell(9.0 * (z - 0.13));
            float profile = (length(speck)) / (radiusDust + blur);
            float coverDust = (1.0 - smoothstep(0.43, 1.25, profile)) * radiusDust / (radiusDust + blur);
            float twinkle = smoothstep(0.55, 0.969, flicker.z) * (0.32 + 0.68 * ridge(cos(3.0 * t + 8.0 * flicker.x)));
            col += (pigment(-0.46) + vec3(0.39)) * gate * coverDust * twinkle * (0.65 + treble) * (1.0 - smoothstep(0.46, 0.76, z));
        }
    }
    col += pigment(-0.049) * bell(3.5 * eye.x) * bell(3.8 * eye.y) * 0.15;

    // A vanishing point shared with the nave keeps the incandescent tiles under the piers.
    float run = 0.57 / max(0.063, -eye.y);
    vec2 tiles = vec2(eye.x * run, 1.31 * run + advance);
    float blurFloor = 1.0 - smoothstep(0.11, 0.63, length(fwidth(tiles)));
    vec2 edging = abs(fract(tiles * vec2(2.47, 1.0)) - vec2(0.5));
    float marble = densityAt(vec2(tiles.x * 2.02, 0.9301 * run + 0.5 * cos(2.0 * t)));
    float reflection = bell(3.64 * (abs(tiles.x) - 0.69 + 0.083 * sin(43.0 * marble + t)));
    float gilding = bell(42.0 * (max(edging.x, edging.y) - 0.42));
    float beam = bell(6.9 * tiles.x) * (0.29 + 0.29 * cos(14.0 * marble - 3.0 * t));
    vec3 glassFloor = pigment(-0.45) * (0.039 + 0.56 * reflection + 0.48 * gilding * blurFloor);
    glassFloor += pigment(0.083) * (beam + 0.26 * marble + (0.09 + 0.2 * treble) * gilding * blurFloor);
    float pavement = smoothstep(0.065, 0.28, -eye.y) * (1.0 - smoothstep(0.49, 0.82, abs(tiles.x)));
    col = mix(col, glassFloor * (0.52 + marble), 0.75 * pavement);
    float incense = vaporAt(eye * vec2(2.0, 1.4) + vec2(sin(t), 0.41 * cos(2.0 * t)));
    col += pigment(0.16) * bell(14.0 * (abs(eye.x + 0.092 * sin(t)) + eye.y * 0.4 - 0.41)) * incense * 0.29;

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

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    // Slip beneath the hanging vaults. The aisle moves with the foot of each pier.
    var advance: f32 = (10.0 * t + 1.4 * sin(3.0 * t)) / TAU;
    var drift: vec2f = vec2f(0.156 * sin(2.0 * t), 0.091 * sin(3.0 * t) + 0.066);
    var eye: vec2f = rot(p - drift, 0.081 * cos(2.0 * t));
    var aisle: f32 = bell(2.9 * eye.x) * bell(13.0 * eye.y);
    col = pigment(0.083) * (0.038 + 0.74 * aisle);
    col += (pigment(-0.448) + vec3f(0.47)) * bell(28.0 * eye.x) * bell(7.4 * eye.y);
    for (var i: i32 = 0; i < 7; i++) {
        var z: f32 = (6.0 - f32(i) + fract(-advance)) / 7.0;
        var gate: f32 = smoothstep(0.0, 0.129, z) * (1.0 - smoothstep(0.79, 1.0, z));
        var hinge: f32 = 1.0 + 0.089 * sin(3.0 * t - 7.0 * z) + 0.125 * bass;
        var ray: vec2f = rot(eye, (0.107 + 0.221 * mid) * sin(2.0 * t + 5.7 * z));
        var pitch: vec2f = vec2f(0.24 * sin(t + z * 4.1),0.13 * cos(2.0 * t - z * 4.7));
        var denom: f32 = max(0.54,1.0 + dot(pitch,ray));
        var plane: vec2f = ray * exp(4.45 * z - 1.51) / denom;
        var sway: vec2f = vec2f(0.201 * sin(2.0 * t + 6.7 * z), 0.077 * sin(t - 7.0 * z));
        var q: vec2f = vec2f(abs(plane.x + sway.x) / hinge, plane.y + sway.y);
        var spring: f32 = 0.142 + 0.066 * cos(3.0 * t - 4.0 * z);
        var arch: f32 = length(vec2f(q.x + 0.31, max(0.0, q.y + spring))) - 0.973;
        var lit: f32 = 6.0 * q.y + 7.0 * q.x - 3.0 * t;
        var rib: f32 = abs(arch) - 0.067;
        var shade: f32 = 0.23 + 0.77 * ridge(cos(lit));
        var frame: vec3f = enamel(rib, 0.019, -0.466, lit);
        var rear: vec2f = plane + (pitch + ray) * 0.316 / denom + sway;
        var deep: f32 = length(vec2f(abs(rear.x) / hinge + 0.31,max(0.0,rear.y + spring))) - 0.973;
        var bound: f32 = max(min(arch,deep) - 0.1,-max(arch,deep) - 0.089);
        var depth: f32 = clamp((abs(arch) - 0.089) / max(abs(deep - arch),0.00001),0.0,1.0);
        var side: f32 = 1.0 - smoothstep(-0.015,0.006,bound);
        var hit: vec2f = mix(q,vec2f(abs(rear.x) / hinge,rear.y),depth);
        var grout: f32 = smoothstep(0.37,0.5,abs(cell(5.83 * (hit.x - hit.y))));
        var trim: f32 = bell(16.0 * (depth - 0.74));
        var facing: f32 = sqrt(max(0.0,1.0 - 107.0 * arch * arch));
        var marble: vec3f = pigment(-0.387) * (0.11 + 0.37 * facing + 0.28 * shade) * (1.0 - 0.69 * depth) * (1.0 - 0.8 * grout);
        marble += pigment(0.078) * (0.49 + shade) * trim;
        frame += side * marble + pigment(0.078) * bell(13.0 * arch) * (0.31 + 1.1 * shade);
        frame += neon(arch, 0.004 + 0.006 * treble, 0.16) * (0.41 + shade);
        var stud: f32 = length(vec2f(arch, cell((q.y + 0.79 * q.x) * 9.0) * 0.131));
        frame += neon(stud, 0.011, -0.421) * shade;
        var rosette: vec2f = q - vec2f(0.71, -spring - 0.122);
        var gemN: vec3f = vec3f(rosette,sqrt(max(0.0,0.0256 - dot(rosette,rosette)))) / 0.16;
        rosette *= 0.98 + 0.64 * gemN.z;
        var rose: f32 = length(gemN.xy) * 0.16;
        var spoke: f32 = cos(8.0 * angleOf(rosette) + 2.0 * t - 6.0 * z);
        var glass: f32 = 1.0 - smoothstep(0.131, 0.174, rose);
        var jewel: vec3f = pigment(0.26 + 0.094 * spoke + 0.051 * gemN.z) * (0.084 + 0.48 * gemN.z + 0.47 * spoke * spoke);
        jewel += vec3f(2.48 * ridge(dot(gemN,vec3f(-0.464,0.577,0.67))));
        frame = mix(frame,jewel,glass);
        frame += neon(rose - 0.15, 0.006, -0.477) + neon(rose - 0.079 - 0.043 * spoke, 0.005, -0.113);
        frame += (pigment(-0.447) + vec3f(0.45)) * bell(rose * 36.0) * (1.49 + treble);
        // Inset lancets in the spandrels and divide the glass with crossing lead.
        var pane: vec2f = vec2f(abs(q.x - 0.842), q.y - 0.227);
        var lancet: f32 = max(length(vec2f(pane.x + 0.086, max(0.0, pane.y))) - 0.193, -pane.y - 0.193);
        var fill: f32 = 1.0 - smoothstep(-0.019, 0.0, lancet);
        var lead: f32 = cos(41.0 * pane.x) * cos(33.0 * pane.y);
        var glassLight: vec3f = pigment(0.26 + 0.166 * lead) * (0.35 + 0.43 * shade + 0.29 * lead);
        frame += glass * pigment(0.15) * bell(17.0 * (rose - 0.118)) * ridge(spoke) * 1.82;
        frame += fill * glassLight * smoothstep(0.05, 0.39, abs(lead));
        frame += 0.46 * neon(lancet, 0.006, -0.478);
        var foot: f32 = max(abs(q.x - 0.674) - 0.139, abs(q.y + 0.589) - 0.047);
        frame += neon(foot, 0.006, -0.431) * (0.18 + shade);
        var cutoff: f32 = smoothstep(-0.724, -0.651, q.y);
        var slab: f32 = max(abs(q.y + 0.677) - 0.029, q.x - 0.77);
        var path: f32 = max(abs(q.x - 0.376) - 0.013, abs(q.y + 0.766) - 0.135);
        var floorLight: vec3f = neon(slab, 0.006, 0.082) * (0.26 + 0.65 * bell(5.1 * q.x));
        floorLight += neon(path, 0.004, -0.476) * 0.7;
        var spandrel: f32 = max(max(pane.x - 0.146,abs(pane.y) - 0.227),-arch + 0.066);
        var cornice: f32 = 1.0 - smoothstep(-0.011,0.002,spandrel);
        frame += cornice * (1.0 - fill) * (0.091 + 0.64 * bell(81.0 * (lancet - 0.016))) * pigment(-0.443);
        var floorStep: f32 = max(max(min(q.y,rear.y) + 0.641,-max(q.y,rear.y) - 0.702),q.x - 0.77);
        var stone: f32 = 1.0 - smoothstep(-0.006,0.007,floorStep);
        floorLight += pigment(0.071) * stone * (0.067 + 0.27 * ridge(cos(q.x * 37.0)));
        var housing: f32 = max(stone,max(cornice,max(glass,side)) * cutoff);
        col *= 1.0 - gate * 0.93 * housing;
        col += gate * (1.17 - z) * (frame * cutoff + floorLight);
        if (z < 0.76) {
            // Keep the same glint on each passing layer when the stack recycles.
            var layerNo: f32 = floor(fract((7.0 * z + advance + 0.25) / 10.0) * 10.0);
            var dustGrid: vec2f = plane * 6.4 + 0.18 * vec2f(cos(t + layerNo), sin(2.0 * t - layerNo));
            var tileSeed: vec3f = vec3f(floor(dustGrid), layerNo);
            var flicker: vec3f = fract(tileSeed * vec3f(0.195, 0.287, 0.417) + vec3f(0.359, 0.73, 0.26));
            flicker = fract((flicker.xxy + flicker.yzz) * (flicker.zyx + vec3f(8.17, 5.9, 12.4)));
            var speck: vec2f = fract(dustGrid) - vec2f(0.18) - 0.64 * flicker.xy;
            var radiusDust: f32 = 0.034 * (0.43 + 0.86 * flicker.z);
            var blur: f32 = length(fwidth(dustGrid)) * 0.48 + 0.027 * bell(9.0 * (z - 0.13));
            var profile: f32 = (length(speck)) / (radiusDust + blur);
            var coverDust: f32 = (1.0 - smoothstep(0.43, 1.25, profile)) * radiusDust / (radiusDust + blur);
            var twinkle: f32 = smoothstep(0.55, 0.969, flicker.z) * (0.32 + 0.68 * ridge(cos(3.0 * t + 8.0 * flicker.x)));
            col += (pigment(-0.46) + vec3f(0.39)) * gate * coverDust * twinkle * (0.65 + treble) * (1.0 - smoothstep(0.46, 0.76, z));
        }
    }
    col += pigment(-0.049) * bell(3.5 * eye.x) * bell(3.8 * eye.y) * 0.15;

    // A vanishing point shared with the nave keeps the incandescent tiles under the piers.
    var run: f32 = 0.57 / max(0.063, -eye.y);
    var tiles: vec2f = vec2f(eye.x * run, 1.31 * run + advance);
    var blurFloor: f32 = 1.0 - smoothstep(0.11, 0.63, length(fwidth(tiles)));
    var edging: vec2f = abs(fract(tiles * vec2f(2.47, 1.0)) - vec2f(0.5));
    var marble: f32 = densityAt(vec2f(tiles.x * 2.02, 0.9301 * run + 0.5 * cos(2.0 * t)));
    var reflection: f32 = bell(3.64 * (abs(tiles.x) - 0.69 + 0.083 * sin(43.0 * marble + t)));
    var gilding: f32 = bell(42.0 * (max(edging.x, edging.y) - 0.42));
    var beam: f32 = bell(6.9 * tiles.x) * (0.29 + 0.29 * cos(14.0 * marble - 3.0 * t));
    var glassFloor: vec3f = pigment(-0.45) * (0.039 + 0.56 * reflection + 0.48 * gilding * blurFloor);
    glassFloor += pigment(0.083) * (beam + 0.26 * marble + (0.09 + 0.2 * treble) * gilding * blurFloor);
    var pavement: f32 = smoothstep(0.065, 0.28, -eye.y) * (1.0 - smoothstep(0.49, 0.82, abs(tiles.x)));
    col = mix(col, glassFloor * (0.52 + marble), 0.75 * pavement);
    var incense: f32 = vaporAt(eye * vec2f(2.0, 1.4) + vec2f(sin(t), 0.41 * cos(2.0 * t)));
    col += pigment(0.16) * bell(14.0 * (abs(eye.x + 0.092 * sin(t)) + eye.y * 0.4 - 0.41)) * incense * 0.29;

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(i))t.shaders[r]={...n}}t&&o&&(t.help=o);var v="vj/cathedralLung",d="vj",m="cathedralLung",h=t;export{h as default,v as effectId,m as effectName,o as help,d as namespace};
