/* vj/chrysalisPassage */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Chrysalis Passage",func:"chrysalisPassage",namespace:"vj",description:"An opening in woven silk contracts and releases. Bass widens the opening and mids turn the folds and shift the weave.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.736,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjChrysalisPassage",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

chrysalisPassage(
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
`},vjChrysalisPassage:{glsl:`#version 300 es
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

    float advance = (10.0 * t + 1.6 * sin(3.0 * t)) / TAU;
    vec2 wander = vec2(0.17 * cos(2.0 * t), 0.16 * sin(2.0 * t));
    vec2 eye = p - wander;
    col = pigment(-0.133) * (0.029 + 0.46 * bell(5.1 * length(eye)));
    col += (pigment(0.348) + vec3(0.25)) * 1.76 * bell(21.0 * length(eye * vec2(0.71, 1.4)));
    for (int i = 0; i < 8; i++) {
        float z = (7.0 - float(i) + fract(-advance)) / 8.0;
        float gate = smoothstep(0.0, 0.129, z) * (1.0 - smoothstep(0.78, 1.0, z));
        float curl = 0.46 * sin(2.0 * t - 6.0 * z) + 0.64 * z;
        float breath = 0.5 + 0.5 * cos(3.0 * t + 10.0 * z);
        vec2 drift = vec2(0.207 * cos(2.0 * t + 5.8 * z), 0.104 * sin(3.0 * t + 7.0 * z));
        vec2 view = rot(eye, curl + 0.29 * mid);
        vec2 incline = vec2(0.227 * cos(t - 6.0 * z),0.169 * sin(t + 9.0 * z));
        float denom = max(0.46,1.0 + dot(incline,view));
        vec2 q = view * exp(4.37 * z - 1.49) / denom + drift;
        float rise = q.y + 0.14 * sin(3.2 * q.x + 3.0 * t - 6.0 * z);
        float opening = 0.43 + 0.29 * breath + 0.106 * bass;
        float r = length(vec2(q.x * 0.88, rise / opening));
        float d = r - 0.97 + 0.092 * cos(4.0 * q.x - 2.0 * t + z * 5.2);
        float weave = 34.0 * q.x + 5.2 * sin(4.1 * q.y + 6.0 * z - 2.0 * t) + 3.8 * mid;
        float warp = cos(weave + 4.6 * d);
        float weft = cos(weave - 7.2 * d + 2.0 * t);
        float skin = d - 0.027 * warp;
        float light = 6.3 * q.x - 3.9 * q.y + 3.0 * t + 7.0 * z;
        float glint = ridge(cos(light));
        float silk = 0.43 + 0.31 * warp + 0.21 * weft;
        float membrane = bell(4.6 * (skin - 0.052));
        float tint = 0.089 + 0.103 * sin(light + 2.4 * skin);
        float across = clamp((skin - 0.038) * 5.31,-1.0,1.0);
        float thickness = sqrt(max(0.0,1.0 - across * across));
        vec2 radial = vec2(0.77 * q.x,rise / (opening * opening));
        vec3 norm = normalize(vec3(across * radial / max(0.04,length(radial)) + incline * thickness,thickness + 0.001));
        float spec = ridge(dot(norm,vec3(-0.57,0.489,0.656)));
        vec3 shell = pigment(tint) * membrane * (0.12 + silk * 0.62 + 0.71 * glint) * (0.54 + 0.56 * thickness);
        shell += (vec3(0.35) + pigment(tint + 0.134)) * spec * spec * (1.39 + 1.46 * silk) * thickness;
        shell += pigment(-0.179) * (0.31 + 0.66 * ridge(weft)) * membrane;
        shell += enamel(skin, 0.023 + 0.011 * bass, 0.163, light) * (0.39 + 0.41 * silk);
        shell += neon(d + 0.118 + 0.055 * weft, 0.007, 0.31) * (0.15 + 0.83 * glint);
        float pearl = length(vec2(skin - 0.113, 0.154 * sin(weave * 0.5)));
        shell += neon(pearl, 0.012 + 0.009 * treble, 0.389) * (0.31 + glint);
        shell += vec3(0.66 * membrane * silk * glint);
        float thread = skin - 0.172 - 0.027 * cos(weave - 3.0 * t);
        shell += neon(thread, 0.004, -0.227) * silk * 0.44;
        float feather = 0.22 * cos(3.17 * q.x - 2.0 * t) + d;
        float stitch = ridge(cos(17.0 * feather + 1.4 * weft));
        shell += pigment(0.316) * stitch * membrane * (0.13 + 0.37 * glint);
        shell += pigment(0.12) * bell(31.0 * (feather + 0.25)) * ridge(warp) * 0.57;
        float sac = length(vec2(5.7 * (skin - 0.082), 1.87 * sin(weave * 0.5 + 0.4 * warp)));
        float pore = bell(13.0 * (sac - 0.57));
        float fibres = ridge(cos(65.0 * skin + 6.0 * silk));
        shell *= 0.37 + 0.68 * fibres;
        shell += pigment(0.14) * membrane * (0.17 * fibres + 0.87 * pore);
        shell += (pigment(-0.058) + vec3(0.24)) * bell(4.68 * sac) * (0.86 + 1.52 * glint);
        float foldDepth = abs(skin + 0.038) - 0.072;
        float ridgeLight = bell(106.0 * (foldDepth + 0.017));
        float tendril = length(vec2(1.47 * skin, 0.12 * sin(weave * 0.24 + 1.1 * breath))) - 0.048;
        float grove = 1.0 - smoothstep(-0.022, 0.021, foldDepth);
        shell *= 1.0 - grove * 0.94;
        shell += (pigment(0.19) + vec3(0.16)) * (0.17 + 1.76 * glint + 0.39 * silk) * ridgeLight;
        shell += pigment(-0.091) * (0.58 + 1.28 * breath + 0.64 * treble) * bell(119.0 * tendril);
        shell += pigment(0.46) * bell(41.0 * (sac - 0.45)) * (1.22 + 0.91 * glint);
        col *= 1.0 - gate * max(grove, (0.82 + 0.15 * silk) * membrane);
        col += gate * (1.07 - 0.944 * z) * shell;
        if (z < 0.76) {
            // Keep the same glint on each passing layer when the stack recycles.
            float layerNo = floor(fract((8.0 * z + advance + 0.25) / 10.0) * 10.0);
            vec2 dustGrid = q * 5.9 + 0.18 * vec2(cos(t + layerNo), sin(2.0 * t - layerNo));
            vec3 tileSeed = vec3(floor(dustGrid), layerNo);
            vec3 flicker = fract(tileSeed * vec3(0.195, 0.287, 0.417) + vec3(0.359, 0.73, 0.26));
            flicker = fract((flicker.xxy + flicker.yzz) * (flicker.zyx + vec3(8.17, 5.9, 12.4)));
            vec2 speck = fract(dustGrid) - vec2(0.18) - 0.64 * flicker.xy;
            float radiusDust = 0.042 * (0.43 + 0.86 * flicker.z);
            float blur = length(fwidth(dustGrid)) * 0.48 + 0.027 * bell(9.0 * (z - 0.13));
            float profile = (length(speck * vec2(1.32, 0.58))) / (radiusDust + blur);
            float coverDust = (1.0 - smoothstep(0.43, 1.25, profile)) * radiusDust / (radiusDust + blur);
            float twinkle = smoothstep(0.53, 0.969, flicker.z) * (0.32 + 0.68 * ridge(cos(3.0 * t + 8.0 * flicker.x)));
            col += (pigment(0.354) + vec3(0.39)) * gate * coverDust * twinkle * (0.65 + treble) * (1.0 - smoothstep(0.46, 0.76, z));
        }
    }

    float tissue = vaporAt(eye * 5.1 + vec2(cos(2.0 * t), sin(t)));
    col *= 0.78 + 0.96 * tissue;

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

    var advance: f32 = (10.0 * t + 1.6 * sin(3.0 * t)) / TAU;
    var wander: vec2f = vec2f(0.17 * cos(2.0 * t), 0.16 * sin(2.0 * t));
    var eye: vec2f = p - wander;
    col = pigment(-0.133) * (0.029 + 0.46 * bell(5.1 * length(eye)));
    col += (pigment(0.348) + vec3f(0.25)) * 1.76 * bell(21.0 * length(eye * vec2f(0.71, 1.4)));
    for (var i: i32 = 0; i < 8; i++) {
        var z: f32 = (7.0 - f32(i) + fract(-advance)) / 8.0;
        var gate: f32 = smoothstep(0.0, 0.129, z) * (1.0 - smoothstep(0.78, 1.0, z));
        var curl: f32 = 0.46 * sin(2.0 * t - 6.0 * z) + 0.64 * z;
        var breath: f32 = 0.5 + 0.5 * cos(3.0 * t + 10.0 * z);
        var drift: vec2f = vec2f(0.207 * cos(2.0 * t + 5.8 * z), 0.104 * sin(3.0 * t + 7.0 * z));
        var view: vec2f = rot(eye, curl + 0.29 * mid);
        var incline: vec2f = vec2f(0.227 * cos(t - 6.0 * z),0.169 * sin(t + 9.0 * z));
        var denom: f32 = max(0.46,1.0 + dot(incline,view));
        var q: vec2f = view * exp(4.37 * z - 1.49) / denom + drift;
        var rise: f32 = q.y + 0.14 * sin(3.2 * q.x + 3.0 * t - 6.0 * z);
        var opening: f32 = 0.43 + 0.29 * breath + 0.106 * bass;
        var r: f32 = length(vec2f(q.x * 0.88, rise / opening));
        var d: f32 = r - 0.97 + 0.092 * cos(4.0 * q.x - 2.0 * t + z * 5.2);
        var weave: f32 = 34.0 * q.x + 5.2 * sin(4.1 * q.y + 6.0 * z - 2.0 * t) + 3.8 * mid;
        var warp: f32 = cos(weave + 4.6 * d);
        var weft: f32 = cos(weave - 7.2 * d + 2.0 * t);
        var skin: f32 = d - 0.027 * warp;
        var light: f32 = 6.3 * q.x - 3.9 * q.y + 3.0 * t + 7.0 * z;
        var glint: f32 = ridge(cos(light));
        var silk: f32 = 0.43 + 0.31 * warp + 0.21 * weft;
        var membrane: f32 = bell(4.6 * (skin - 0.052));
        var tint: f32 = 0.089 + 0.103 * sin(light + 2.4 * skin);
        var across: f32 = clamp((skin - 0.038) * 5.31,-1.0,1.0);
        var thickness: f32 = sqrt(max(0.0,1.0 - across * across));
        var radial: vec2f = vec2f(0.77 * q.x,rise / (opening * opening));
        var norm: vec3f = normalize(vec3f(across * radial / max(0.04,length(radial)) + incline * thickness,thickness + 0.001));
        var spec: f32 = ridge(dot(norm,vec3f(-0.57,0.489,0.656)));
        var shell: vec3f = pigment(tint) * membrane * (0.12 + silk * 0.62 + 0.71 * glint) * (0.54 + 0.56 * thickness);
        shell += (vec3f(0.35) + pigment(tint + 0.134)) * spec * spec * (1.39 + 1.46 * silk) * thickness;
        shell += pigment(-0.179) * (0.31 + 0.66 * ridge(weft)) * membrane;
        shell += enamel(skin, 0.023 + 0.011 * bass, 0.163, light) * (0.39 + 0.41 * silk);
        shell += neon(d + 0.118 + 0.055 * weft, 0.007, 0.31) * (0.15 + 0.83 * glint);
        var pearl: f32 = length(vec2f(skin - 0.113, 0.154 * sin(weave * 0.5)));
        shell += neon(pearl, 0.012 + 0.009 * treble, 0.389) * (0.31 + glint);
        shell += vec3f(0.66 * membrane * silk * glint);
        var thread: f32 = skin - 0.172 - 0.027 * cos(weave - 3.0 * t);
        shell += neon(thread, 0.004, -0.227) * silk * 0.44;
        var feather: f32 = 0.22 * cos(3.17 * q.x - 2.0 * t) + d;
        var stitch: f32 = ridge(cos(17.0 * feather + 1.4 * weft));
        shell += pigment(0.316) * stitch * membrane * (0.13 + 0.37 * glint);
        shell += pigment(0.12) * bell(31.0 * (feather + 0.25)) * ridge(warp) * 0.57;
        var sac: f32 = length(vec2f(5.7 * (skin - 0.082), 1.87 * sin(weave * 0.5 + 0.4 * warp)));
        var pore: f32 = bell(13.0 * (sac - 0.57));
        var fibres: f32 = ridge(cos(65.0 * skin + 6.0 * silk));
        shell *= 0.37 + 0.68 * fibres;
        shell += pigment(0.14) * membrane * (0.17 * fibres + 0.87 * pore);
        shell += (pigment(-0.058) + vec3f(0.24)) * bell(4.68 * sac) * (0.86 + 1.52 * glint);
        var foldDepth: f32 = abs(skin + 0.038) - 0.072;
        var ridgeLight: f32 = bell(106.0 * (foldDepth + 0.017));
        var tendril: f32 = length(vec2f(1.47 * skin, 0.12 * sin(weave * 0.24 + 1.1 * breath))) - 0.048;
        var grove: f32 = 1.0 - smoothstep(-0.022, 0.021, foldDepth);
        shell *= 1.0 - grove * 0.94;
        shell += (pigment(0.19) + vec3f(0.16)) * (0.17 + 1.76 * glint + 0.39 * silk) * ridgeLight;
        shell += pigment(-0.091) * (0.58 + 1.28 * breath + 0.64 * treble) * bell(119.0 * tendril);
        shell += pigment(0.46) * bell(41.0 * (sac - 0.45)) * (1.22 + 0.91 * glint);
        col *= 1.0 - gate * max(grove, (0.82 + 0.15 * silk) * membrane);
        col += gate * (1.07 - 0.944 * z) * shell;
        if (z < 0.76) {
            // Keep the same glint on each passing layer when the stack recycles.
            var layerNo: f32 = floor(fract((8.0 * z + advance + 0.25) / 10.0) * 10.0);
            var dustGrid: vec2f = q * 5.9 + 0.18 * vec2f(cos(t + layerNo), sin(2.0 * t - layerNo));
            var tileSeed: vec3f = vec3f(floor(dustGrid), layerNo);
            var flicker: vec3f = fract(tileSeed * vec3f(0.195, 0.287, 0.417) + vec3f(0.359, 0.73, 0.26));
            flicker = fract((flicker.xxy + flicker.yzz) * (flicker.zyx + vec3f(8.17, 5.9, 12.4)));
            var speck: vec2f = fract(dustGrid) - vec2f(0.18) - 0.64 * flicker.xy;
            var radiusDust: f32 = 0.042 * (0.43 + 0.86 * flicker.z);
            var blur: f32 = length(fwidth(dustGrid)) * 0.48 + 0.027 * bell(9.0 * (z - 0.13));
            var profile: f32 = (length(speck * vec2f(1.32, 0.58))) / (radiusDust + blur);
            var coverDust: f32 = (1.0 - smoothstep(0.43, 1.25, profile)) * radiusDust / (radiusDust + blur);
            var twinkle: f32 = smoothstep(0.53, 0.969, flicker.z) * (0.32 + 0.68 * ridge(cos(3.0 * t + 8.0 * flicker.x)));
            col += (pigment(0.354) + vec3f(0.39)) * gate * coverDust * twinkle * (0.65 + treble) * (1.0 - smoothstep(0.46, 0.76, z));
        }
    }

    var tissue: f32 = vaporAt(eye * 5.1 + vec2f(cos(2.0 * t), sin(t)));
    col *= 0.78 + 0.96 * tissue;

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},s=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(a))t.shaders[r]={...n}}t&&s&&(t.help=s);var v="vj/chrysalisPassage",d="vj",h="chrysalisPassage",u=t;export{u as default,v as effectId,h as effectName,s as help,d as namespace};
