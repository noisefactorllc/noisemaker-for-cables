/* vj/dreamRay */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Dream Ray",func:"dreamRay",namespace:"vj",description:"A manta banks through shafts of light. Bass broadens its fins and mids deepen the wave that travels to each wingtip.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.45,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjDreamRay",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

dreamRay(
    bass: audio(band: audioBand.low, min: 0, max: 1),
    mid: audio(band: audioBand.mid, min: 0, max: 1),
    treble: audio(band: audioBand.high, min: 0, max: 1)
).write(o0)
render(o0)`,loopLevel:"exact",tiling:"none",tilingReason:"The bloom and diffraction passes gather light from the entire frame."});var s={diffuse:{glsl:`#version 300 es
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
`},vjDreamRay:{glsl:`#version 300 es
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

float segment(vec2 v, vec2 a, vec2 b) {
    vec2 axis = b - a;
    float h = clamp(dot(v - a, axis) / max(0.000001, dot(axis, axis)), 0.0, 1.0);
    return length(v - a - h * axis);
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

// Signed profile of a rounded band with a moving reflection and two cut edges.
vec3 enamel(float d, float width, float tint, float light) {
    float v = d / width;
    float aa = max(fwidth(v), 0.001);
    float cover = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(v));
    float sheen = ridge(cos(3.6 * v + light)) + 0.22 * ridge(cos(11.0 * v - light));
    vec3 metal = pigment(tint + 0.1 * v) * (0.14 + 0.96 * sheen);
    return cover * (metal + vec3(0.34 * sheen * sheen)) + 0.64 * neon(abs(d) - width, width * 0.065, tint + 0.14);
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

    // Refracted light and suspended motes behind the ray.
    float veil = p.x - 0.46 * p.y + 0.21 * sin(3.7 * p.y + 2.0 * t);
    float ray = 8.0 * veil + 1.1 * sin(4.5 * veil - t) - 2.0 * t;
    float shaft = ridge(cos(ray)) + 0.49 * ridge(cos(13.0 * veil + 1.76 * sin(4.5 * veil - t) - 3.0 * t + 0.6 * sin(17.0 * veil + t)));
    vec2 dust = p * 3.0 + vec2(0.34 * sin(2.0 * t + p.y), 8.0 * t / TAU);
    vec2 tile = floor(dust);
    vec2 grain = fract(vec2(tile.x, fract(tile.y * 0.125) * 8.0) * vec2(0.1977, 0.1643));
    grain += vec2(dot(grain, grain.yx + vec2(15.19)));
    float scatter = 18.0 * fract((grain.x + grain.y) * grain.y);
    vec2 mote = fract(dust) - vec2(0.5) - 0.26 * sin(vec2(scatter, 2.3 * scatter));
    float sparks = (1.0 - smoothstep(0.08, 0.237, length(mote))) * bell(length(mote) * (17.0 + 10.0 * sin(scatter))) * ridge(cos(4.0 * scatter - 2.0 * t));
    col = pigment(0.043) * (0.168 + 0.14 * shaft) * bell(1.6 * (p.y - 0.76));
    col += pigment(0.24) * (0.16 * bell(1.57 * length(p)) + (0.34 + 0.37 * treble) * sparks);

    // Sun shafts spread from a moving lens on the surface of the water.
    vec2 driftUV = p + vec2(0.21 * sin(t), -0.073 * cos(2.0 * t));
    float depthUV = max(0.15, 1.47 - p.y);
    float beamUV = (p.x - 0.36 + 0.28 * cos(t)) / depthUV;
    float mist = relief(3.7 * driftUV + 0.47 * vec2(cos(t), sin(t)));
    float shaftField = relief(vec2(6.3 * beamUV, 9.87 + 0.89 * sin(t)));
    float lensLight = smoothstep(0.472, 0.97, shaftField + 0.25 * mist) * bell(0.63 * beamUV);
    vec2 surface = vec2(4.1 * beamUV + 0.46 * cos(t), 7.24 / depthUV + 0.57 * sin(2.0 * t));
    float caustics = relief(surface + vec2(mist, shaftField));
    float laceLight = bell(16.4 * (caustics - 0.528));
    vec3 sunlight = mix(pigment(0.215), vec3(0.89, 0.95, 1.0), 0.233);
    col += sunlight * (0.09 + 1.07 * lensLight + 0.4 * mist) * bell(1.23 * depthUV);
    col += sunlight * (0.26 + 1.42 * lensLight) * laceLight * smoothstep(0.31, 1.16, p.y);
    col += pigment(0.043) * (0.26 + lensLight) * bell((mist - 0.58) * 9.2) * bell(1.8 * p.y);

    // View from above. Project travelling sand ripples through the refracted light.
    float seafloorZ = 1.47 / max(0.64,0.97 - p.y);
    vec2 bottom = vec2(p.x * seafloorZ + 0.21 * cos(t),seafloorZ + 0.21 * sin(t));
    float trench = length(vec2(bottom.x + 0.46 * sin(3.01 * bottom.y - t), 0.46 * bottom.y));
    float swell = 8.1 * bottom.y + 2.0 * sin(1.73 * bottom.x + t) + 4.0 * t;
    vec2 sandUV = vec2(cos(swell), sin(swell)) + vec2(bottom.x * 2.16, 0.34 * sin(3.77 * p.x));
    float gritSand = relief(sandUV);
    float sand = bell(2.87 * (p.y + 0.633 - 0.21 * mist));
    float furrows = smoothstep(-0.77, 0.63, sin(4.0 * swell + 3.24 * gritSand + 2.78 * bottom.x));
    float web = bell(16.7 * (relief(bottom * 4.83 + sandUV * 0.41) - 0.57));
    vec3 dunes = mix(pigment(0.132), pigment(0.038), furrows * 0.77) * (0.171 + 0.79 * gritSand);
    dunes += sunlight * (0.79 * web + 0.47 * lensLight + 0.36 * laceLight) * (0.33 + 0.84 * furrows);
    col = mix(col, dunes, smoothstep(-0.17, 0.72, -p.y) * (0.47 + 0.43 * sand));
    float bank = smoothstep(0.91, 1.61, trench + gritSand * 0.47 - 0.73 * p.y);
    col *= 1.0 - 0.44 * bank;

    // A shoal of silversides crosses the sunbeams behind the ray.
    for (int shoal = 0; shoal < 2; shoal++) {
        float layer = float(shoal);
        float course = p.x * (2.61 + 0.87 * layer) - 9.0 * t / TAU + layer;
        float phaseFish = floor(course + 0.5) * 4.0 * TAU / 9.0;
        float schoolY = p.y - 0.41 - 0.27 * sin(2.11 * p.x - 2.0 * t + 0.47 * layer);
        float spacing = 0.19 * cos(phaseFish * 2.0) + 0.071 * layer;
        vec2 fish = vec2(cell(course), 4.61 * (schoolY - spacing) + 0.17 * sin(phaseFish + 3.0 * t));
        fish = rot(fish, 0.27 * sin(phaseFish + 5.0 * t));
        float tailBeat = cos(phaseFish + 11.0 * t);
        float finY = fish.y + 0.31 * fish.x * tailBeat;
        vec2 ell = fish * vec2(4.51 + 0.62 * sin(phaseFish + t),11.1);
        float fishBody = 0.099 * (length(ell) - 1.0);
        float fork = max(abs(finY) + 0.77 * (fish.x + 0.143), -fish.x - 0.281 + 0.043 * tailBeat * tailBeat);
        float fishD = min(fishBody, fork);
        float fishZ = sqrt(max(0.0,1.0 - dot(ell,ell)));
        float band = ridge(dot(vec3(ell,fishZ),vec3(-0.36,0.66,0.65))) * fishZ;
        vec3 scales = pigment(0.064) * (0.072 + 0.19 * fishZ) + sunlight * (1.46 * band + 0.37 * bell(34.0 * (fish.y - 0.021 * fishZ)));
        col = mix(col, scales, (1.0 - smoothstep(-0.026, 0.023, fishD)) * (0.61 + 0.19 * layer));
    }

    // A travelling bend propagates from the shoulder out to each wing tip.
    float stroke = 4.0 * t + 0.31 * sin(2.0 * t);
    vec2 rayPos = vec2(0.26 * sin(t), 0.081 + 0.097 * cos(stroke) + 0.096 * sin(2.0 * t));
    float bankAngle = 0.49 * sin(t - 0.46);
    vec2 view = rot(p - rayPos,-0.19 * cos(t) + 0.084 * sin(3.0 * t));
    vec2 uv = view * (0.98 + 0.11 * cos(t + 0.41)) / max(0.51,1.0 + 0.43 * view.x * sin(bankAngle));
    vec2 q = vec2(abs(uv.x) / cos(bankAngle), uv.y);
    float x = q.x / (0.934 + 0.091 * sin(stroke - 0.8));
    float fin = stroke - 2.81 * x - 0.41 * mid;
    float flight = (0.31 + 0.057 * mid) * x * sin(fin);
    float bend = 0.364 * x * cos(fin);
    float pitch = 0.41 * cos(stroke) + 0.29 * x * sin(fin);
    float dy = q.y - flight - 0.198 * cos(3.1 * x) + 0.198 - 0.257 * bend;
    float down = -q.y - 0.17;
    float tail = uv.x - 0.26 * down * sin(5.8 * down - stroke) - 0.081 * down * cos(2.0 * t);
    float tailRadius = 0.006 + 0.034 * bell(3.0 * down);
    float tailZ = sqrt(max(0.0,1.0 - tail * tail / (tailRadius * tailRadius)));
    float tailMask = smoothstep(-0.026,0.04,down) * (1.0 - smoothstep(0.67,1.03,down));
    col = mix(col,pigment(0.096) * (0.1 + 0.46 * tailZ + bell(148.0 * (tail + tailRadius * tailZ * 0.49))),tailMask * smoothstep(0.01,0.44,tailZ));
    col += neon(tail,0.003 + 0.009 * bell(3.0 * down),0.16) * tailMask * 0.47;
    float chord = max(0.021,0.353 - 0.222 * x + 0.058 * bass + 0.023 * cos(8.0 * x));
    float halfWidth = max(0.016,chord * cos(pitch));
    float edgeV = clamp(dy / halfWidth,-1.0,1.0);
    float shell = max(abs(dy) - halfWidth, x - 1.469 + 0.86 * abs(dy));
    float inside = 1.0 - smoothstep(-0.008,0.004,shell);
    float camber = sqrt(max(0.0,1.0 - edgeV * edgeV));
    float thickness = 0.37 + 0.47 * bell(3.9 * x);
    float rollSlope = 0.364 * (cos(fin) + 2.81 * x * sin(fin));
    float wingSlope = (0.31 + 0.057 * mid) * (sin(fin) - 2.81 * x * cos(fin)) - 0.614 * sin(3.1 * x);
    float slopeY = -thickness * edgeV + sin(pitch) * camber;
    float slopeX = rollSlope * camber - wingSlope * slopeY - 0.36 * thickness * x * camber;
    float wingSide = uv.x / sqrt(uv.x * uv.x + 0.004);
    float spine = wingSide * slopeX + 0.37 * sin(bankAngle) * camber;
    vec3 normal = normalize(vec3(-spine,-slopeY,camber + 0.001));
    vec3 light = normalize(vec3(-0.49 + 0.31 * cos(t),0.74,0.51));
    float spec = ridge(dot(normal,light));
    float penumbra = max(abs(dy + 0.251 + 0.14 * bend + 0.08 * uv.x * sin(bankAngle)) - halfWidth, x - 1.47);
    col *= 0.31 + 0.69 * smoothstep(-0.158,0.17,penumbra);
    float ribs = cell(6.1 * x + 3.42 * dy + 0.52 * cos(6.0 * dy + 2.8 * x));
    float gill = cell(10.3 * dy + 1.88 * x);
    float shine = ridge(cos(6.0 * x - stroke + 2.8 * dy));
    vec3 skin = pigment(0.14 * cos(fin) + 0.074 * sin(9.0 * dy)) * (0.162 + 0.77 * shine + 0.119 * pulse(66.0 * x + 19.0 * dy));
    skin += neon(ribs, 0.031, 0.13) * (0.23 + 0.51 * treble) * smoothstep(0.35, 0.86, x);
    skin += pigment(-0.071) * bell(15.0 * gill) * bell(5.7 * (x - 0.33));
    // The patterned skin stretches around the shoulders as the fins flex.
    vec2 hideUV = vec2(x,0.79 * atan(edgeV,camber + 0.0001) + 0.12 * sin(pitch));
    float hide = relief(hideUV * vec2(14.0, 5.1));
    float flecks = smoothstep(0.581, 0.81, hide);
    float dorsal = bell(6.6 * (x - 0.3 + 0.26 * dy)) + bell(7.7 * (hideUV.y - 0.62));
    float chevron = cell(7.3 * dy - 3.69 * x + hide * 0.21);
    skin *= (0.38 + 0.69 * hide) * (0.62 + 0.64 * dorsal);
    skin += sunlight * (1.51 * flecks + 0.37 * bell(18.0 * chevron)) * (0.44 + dorsal);
    skin += pigment(0.55) * ridge(cos(10.1 * x - 4.0 * t + 3.1 * dy)) * bell(16.3 * (hideUV.y - 0.784));
    float rayEdge = dy / max(0.082, chord);
    float stipple = bell(22.37 * (hide - 0.621)) * bell(4.1 * (rayEdge + 0.63));
    float dots = cell(10.8 * x + 0.17 * sin(7.01 * rayEdge));
    float ocelli = length(vec2(dots, 1.49 * (rayEdge - 0.53)));
    skin += sunlight * (0.68 * stipple + 1.11 * bell(8.19 * (ocelli - 0.186))) * smoothstep(0.27, 0.43, x);
    skin += pigment(0.36) * bell(17.6 * (rayEdge + 0.79)) * (0.33 + shine);
    skin += pigment(0.149) * (0.16 + 0.59 * web) * (0.31 + 0.74 * hide);
    skin *= (0.24 + 0.77 * max(0.0,dot(normal,light))) * (0.66 + 0.49 * camber);
    skin += sunlight * (1.28 * spec * spec + 0.47 * (1.0 - camber) + 0.19 * ridge(cos(18.0 * bend + 4.0 * edgeV + stroke)));
    col = mix(col,skin,inside);
    col += 0.29 * enamel(shell,0.011,0.061,fin + 13.0 * x) + sunlight * 0.27 * bell(121.47 * shell);
    float nose = segment(vec2(q.x + 0.43 * q.y * q.y,q.y), vec2(0.226,0.177),vec2(0.201,0.465 + 0.04 * sin(stroke)));
    float curl = sqrt(max(0.0,1.0 - nose * nose * 793.0));
    col = mix(col,pigment(0.07) * (0.093 + 0.39 * curl + 0.71 * bell(126.0 * (nose - 0.022))),smoothstep(0.0,0.49,curl));
    vec2 lens = vec2(x - 0.247,dy - 0.073) / 0.063;
    float iris = length(lens);
    vec3 lensN = vec3(lens.x * sign(uv.x),lens.y,sqrt(max(0.0,1.0 - iris * iris)));
    vec3 eye = pigment(0.52) * (0.081 + bell(9.8 * (iris - 0.74))) + vec3(2.84 * ridge(dot(lensN,light)));
    col = mix(eye,col,smoothstep(0.93,1.06,iris));

    // Close sea fans sway across the drifting edge of the reef.
    float fanUV = p.x * (0.89 - 0.191 * p.y) + 0.29 * sin(t) + 0.078 * sin(p.y * 6.6 - 2.0 * t);
    float fanEdge = smoothstep(0.81, 1.86, abs(p.x));
    for (int fanIndex = 0; fanIndex < 2; fanIndex++) {
        float zFan = float(fanIndex);
        float fanGrid = fanUV * (4.16 + zFan * 3.1) + 0.08 * sin(5.0 * p.y + 3.0 * t + zFan * 3.2);
        float fanSeed = sin(29.83 * floor(fanGrid + 0.5) + 3.14 * zFan);
        float fanHeight = (p.y + 1.18) / (0.27 + fanEdge * (0.72 + 0.36 * fanSeed) + 0.124 * fanSeed + 0.094 * zFan);
        float u = cell(fanGrid);
        float torsion = 1.19 * sin(4.61 * fanHeight + fanSeed + t * 2.0);
        float blade = u / max(0.037,0.31 * cos(torsion) * (1.0 - fanHeight * fanHeight));
        float bladeZ = sqrt(max(0.0,1.0 - blade * blade));
        float glint = bell(7.8 * (blade - 0.47 * sin(torsion) * bladeZ));
        float vein = bell(14.7 * cell(11.3 * fanHeight - 0.63 * abs(blade)));
        float fanCover = (1.0 - smoothstep(0.84,1.12,abs(blade))) * (1.0 - smoothstep(0.91,1.0,fanHeight));
        vec3 fanColor = pigment(0.215) * (0.051 + 0.06 * zFan + 0.17 * bladeZ + 0.22 * glint);
        fanColor += sunlight * (0.091 + 0.36 * glint) * vein * (0.46 + treble);
        col = mix(col,fanColor,fanCover * (1.0 - 0.87 * inside));
    }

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

fn segment(v: vec2f, a: vec2f, b: vec2f) -> f32 {
    var axis: vec2f = b - a;
    var h: f32 = clamp(dot(v - a, axis) / max(0.000001, dot(axis, axis)), 0.0, 1.0);
    return length(v - a - h * axis);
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

// Signed profile of a rounded band with a moving reflection and two cut edges.
fn enamel(d: f32, width: f32, tint: f32, light: f32) -> vec3f {
    var v: f32 = d / width;
    var aa: f32 = max(fwidth(v), 0.001);
    var cover: f32 = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, abs(v));
    var sheen: f32 = ridge(cos(3.6 * v + light)) + 0.22 * ridge(cos(11.0 * v - light));
    var metal: vec3f = pigment(tint + 0.1 * v) * (0.14 + 0.96 * sheen);
    return cover * (metal + vec3f(0.34 * sheen * sheen)) + 0.64 * neon(abs(d) - width, width * 0.065, tint + 0.14);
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

    // Refracted light and suspended motes behind the ray.
    var veil: f32 = p.x - 0.46 * p.y + 0.21 * sin(3.7 * p.y + 2.0 * t);
    var ray: f32 = 8.0 * veil + 1.1 * sin(4.5 * veil - t) - 2.0 * t;
    var shaft: f32 = ridge(cos(ray)) + 0.49 * ridge(cos(13.0 * veil + 1.76 * sin(4.5 * veil - t) - 3.0 * t + 0.6 * sin(17.0 * veil + t)));
    var dust: vec2f = p * 3.0 + vec2f(0.34 * sin(2.0 * t + p.y), 8.0 * t / TAU);
    var tile: vec2f = floor(dust);
    var grain: vec2f = fract(vec2f(tile.x, fract(tile.y * 0.125) * 8.0) * vec2f(0.1977, 0.1643));
    grain += vec2f(dot(grain, grain.yx + vec2f(15.19)));
    var scatter: f32 = 18.0 * fract((grain.x + grain.y) * grain.y);
    var mote: vec2f = fract(dust) - vec2f(0.5) - 0.26 * sin(vec2f(scatter, 2.3 * scatter));
    var sparks: f32 = (1.0 - smoothstep(0.08, 0.237, length(mote))) * bell(length(mote) * (17.0 + 10.0 * sin(scatter))) * ridge(cos(4.0 * scatter - 2.0 * t));
    col = pigment(0.043) * (0.168 + 0.14 * shaft) * bell(1.6 * (p.y - 0.76));
    col += pigment(0.24) * (0.16 * bell(1.57 * length(p)) + (0.34 + 0.37 * treble) * sparks);

    // Sun shafts spread from a moving lens on the surface of the water.
    var driftUV: vec2f = p + vec2f(0.21 * sin(t), -0.073 * cos(2.0 * t));
    var depthUV: f32 = max(0.15, 1.47 - p.y);
    var beamUV: f32 = (p.x - 0.36 + 0.28 * cos(t)) / depthUV;
    var mist: f32 = relief(3.7 * driftUV + 0.47 * vec2f(cos(t), sin(t)));
    var shaftField: f32 = relief(vec2f(6.3 * beamUV, 9.87 + 0.89 * sin(t)));
    var lensLight: f32 = smoothstep(0.472, 0.97, shaftField + 0.25 * mist) * bell(0.63 * beamUV);
    var surface: vec2f = vec2f(4.1 * beamUV + 0.46 * cos(t), 7.24 / depthUV + 0.57 * sin(2.0 * t));
    var caustics: f32 = relief(surface + vec2f(mist, shaftField));
    var laceLight: f32 = bell(16.4 * (caustics - 0.528));
    var sunlight: vec3f = mix(pigment(0.215), vec3f(0.89, 0.95, 1.0), 0.233);
    col += sunlight * (0.09 + 1.07 * lensLight + 0.4 * mist) * bell(1.23 * depthUV);
    col += sunlight * (0.26 + 1.42 * lensLight) * laceLight * smoothstep(0.31, 1.16, p.y);
    col += pigment(0.043) * (0.26 + lensLight) * bell((mist - 0.58) * 9.2) * bell(1.8 * p.y);

    // View from above. Project travelling sand ripples through the refracted light.
    var seafloorZ: f32 = 1.47 / max(0.64,0.97 - p.y);
    var bottom: vec2f = vec2f(p.x * seafloorZ + 0.21 * cos(t),seafloorZ + 0.21 * sin(t));
    var trench: f32 = length(vec2f(bottom.x + 0.46 * sin(3.01 * bottom.y - t), 0.46 * bottom.y));
    var swell: f32 = 8.1 * bottom.y + 2.0 * sin(1.73 * bottom.x + t) + 4.0 * t;
    var sandUV: vec2f = vec2f(cos(swell), sin(swell)) + vec2f(bottom.x * 2.16, 0.34 * sin(3.77 * p.x));
    var gritSand: f32 = relief(sandUV);
    var sand: f32 = bell(2.87 * (p.y + 0.633 - 0.21 * mist));
    var furrows: f32 = smoothstep(-0.77, 0.63, sin(4.0 * swell + 3.24 * gritSand + 2.78 * bottom.x));
    var web: f32 = bell(16.7 * (relief(bottom * 4.83 + sandUV * 0.41) - 0.57));
    var dunes: vec3f = mix(pigment(0.132), pigment(0.038), furrows * 0.77) * (0.171 + 0.79 * gritSand);
    dunes += sunlight * (0.79 * web + 0.47 * lensLight + 0.36 * laceLight) * (0.33 + 0.84 * furrows);
    col = mix(col, dunes, smoothstep(-0.17, 0.72, -p.y) * (0.47 + 0.43 * sand));
    var bank: f32 = smoothstep(0.91, 1.61, trench + gritSand * 0.47 - 0.73 * p.y);
    col *= 1.0 - 0.44 * bank;

    // A shoal of silversides crosses the sunbeams behind the ray.
    for (var shoal: i32 = 0; shoal < 2; shoal++) {
        var layer: f32 = f32(shoal);
        var course: f32 = p.x * (2.61 + 0.87 * layer) - 9.0 * t / TAU + layer;
        var phaseFish: f32 = floor(course + 0.5) * 4.0 * TAU / 9.0;
        var schoolY: f32 = p.y - 0.41 - 0.27 * sin(2.11 * p.x - 2.0 * t + 0.47 * layer);
        var spacing: f32 = 0.19 * cos(phaseFish * 2.0) + 0.071 * layer;
        var fish: vec2f = vec2f(cell(course), 4.61 * (schoolY - spacing) + 0.17 * sin(phaseFish + 3.0 * t));
        fish = rot(fish, 0.27 * sin(phaseFish + 5.0 * t));
        var tailBeat: f32 = cos(phaseFish + 11.0 * t);
        var finY: f32 = fish.y + 0.31 * fish.x * tailBeat;
        var ell: vec2f = fish * vec2f(4.51 + 0.62 * sin(phaseFish + t),11.1);
        var fishBody: f32 = 0.099 * (length(ell) - 1.0);
        var fork: f32 = max(abs(finY) + 0.77 * (fish.x + 0.143), -fish.x - 0.281 + 0.043 * tailBeat * tailBeat);
        var fishD: f32 = min(fishBody, fork);
        var fishZ: f32 = sqrt(max(0.0,1.0 - dot(ell,ell)));
        var band: f32 = ridge(dot(vec3f(ell,fishZ),vec3f(-0.36,0.66,0.65))) * fishZ;
        var scales: vec3f = pigment(0.064) * (0.072 + 0.19 * fishZ) + sunlight * (1.46 * band + 0.37 * bell(34.0 * (fish.y - 0.021 * fishZ)));
        col = mix(col, scales, (1.0 - smoothstep(-0.026, 0.023, fishD)) * (0.61 + 0.19 * layer));
    }

    // A travelling bend propagates from the shoulder out to each wing tip.
    var stroke: f32 = 4.0 * t + 0.31 * sin(2.0 * t);
    var rayPos: vec2f = vec2f(0.26 * sin(t), 0.081 + 0.097 * cos(stroke) + 0.096 * sin(2.0 * t));
    var bankAngle: f32 = 0.49 * sin(t - 0.46);
    var view: vec2f = rot(p - rayPos,-0.19 * cos(t) + 0.084 * sin(3.0 * t));
    var uv: vec2f = view * (0.98 + 0.11 * cos(t + 0.41)) / max(0.51,1.0 + 0.43 * view.x * sin(bankAngle));
    var q: vec2f = vec2f(abs(uv.x) / cos(bankAngle), uv.y);
    var x: f32 = q.x / (0.934 + 0.091 * sin(stroke - 0.8));
    var fin: f32 = stroke - 2.81 * x - 0.41 * mid;
    var flight: f32 = (0.31 + 0.057 * mid) * x * sin(fin);
    var bend: f32 = 0.364 * x * cos(fin);
    var pitch: f32 = 0.41 * cos(stroke) + 0.29 * x * sin(fin);
    var dy: f32 = q.y - flight - 0.198 * cos(3.1 * x) + 0.198 - 0.257 * bend;
    var down: f32 = -q.y - 0.17;
    var tail: f32 = uv.x - 0.26 * down * sin(5.8 * down - stroke) - 0.081 * down * cos(2.0 * t);
    var tailRadius: f32 = 0.006 + 0.034 * bell(3.0 * down);
    var tailZ: f32 = sqrt(max(0.0,1.0 - tail * tail / (tailRadius * tailRadius)));
    var tailMask: f32 = smoothstep(-0.026,0.04,down) * (1.0 - smoothstep(0.67,1.03,down));
    col = mix(col,pigment(0.096) * (0.1 + 0.46 * tailZ + bell(148.0 * (tail + tailRadius * tailZ * 0.49))),tailMask * smoothstep(0.01,0.44,tailZ));
    col += neon(tail,0.003 + 0.009 * bell(3.0 * down),0.16) * tailMask * 0.47;
    var chord: f32 = max(0.021,0.353 - 0.222 * x + 0.058 * bass + 0.023 * cos(8.0 * x));
    var halfWidth: f32 = max(0.016,chord * cos(pitch));
    var edgeV: f32 = clamp(dy / halfWidth,-1.0,1.0);
    var shell: f32 = max(abs(dy) - halfWidth, x - 1.469 + 0.86 * abs(dy));
    var inside: f32 = 1.0 - smoothstep(-0.008,0.004,shell);
    var camber: f32 = sqrt(max(0.0,1.0 - edgeV * edgeV));
    var thickness: f32 = 0.37 + 0.47 * bell(3.9 * x);
    var rollSlope: f32 = 0.364 * (cos(fin) + 2.81 * x * sin(fin));
    var wingSlope: f32 = (0.31 + 0.057 * mid) * (sin(fin) - 2.81 * x * cos(fin)) - 0.614 * sin(3.1 * x);
    var slopeY: f32 = -thickness * edgeV + sin(pitch) * camber;
    var slopeX: f32 = rollSlope * camber - wingSlope * slopeY - 0.36 * thickness * x * camber;
    var wingSide: f32 = uv.x / sqrt(uv.x * uv.x + 0.004);
    var spine: f32 = wingSide * slopeX + 0.37 * sin(bankAngle) * camber;
    var normal: vec3f = normalize(vec3f(-spine,-slopeY,camber + 0.001));
    var light: vec3f = normalize(vec3f(-0.49 + 0.31 * cos(t),0.74,0.51));
    var spec: f32 = ridge(dot(normal,light));
    var penumbra: f32 = max(abs(dy + 0.251 + 0.14 * bend + 0.08 * uv.x * sin(bankAngle)) - halfWidth, x - 1.47);
    col *= 0.31 + 0.69 * smoothstep(-0.158,0.17,penumbra);
    var ribs: f32 = cell(6.1 * x + 3.42 * dy + 0.52 * cos(6.0 * dy + 2.8 * x));
    var gill: f32 = cell(10.3 * dy + 1.88 * x);
    var shine: f32 = ridge(cos(6.0 * x - stroke + 2.8 * dy));
    var skin: vec3f = pigment(0.14 * cos(fin) + 0.074 * sin(9.0 * dy)) * (0.162 + 0.77 * shine + 0.119 * pulse(66.0 * x + 19.0 * dy));
    skin += neon(ribs, 0.031, 0.13) * (0.23 + 0.51 * treble) * smoothstep(0.35, 0.86, x);
    skin += pigment(-0.071) * bell(15.0 * gill) * bell(5.7 * (x - 0.33));
    // The patterned skin stretches around the shoulders as the fins flex.
    var hideUV: vec2f = vec2f(x,0.79 * atan2(edgeV,camber + 0.0001) + 0.12 * sin(pitch));
    var hide: f32 = relief(hideUV * vec2f(14.0, 5.1));
    var flecks: f32 = smoothstep(0.581, 0.81, hide);
    var dorsal: f32 = bell(6.6 * (x - 0.3 + 0.26 * dy)) + bell(7.7 * (hideUV.y - 0.62));
    var chevron: f32 = cell(7.3 * dy - 3.69 * x + hide * 0.21);
    skin *= (0.38 + 0.69 * hide) * (0.62 + 0.64 * dorsal);
    skin += sunlight * (1.51 * flecks + 0.37 * bell(18.0 * chevron)) * (0.44 + dorsal);
    skin += pigment(0.55) * ridge(cos(10.1 * x - 4.0 * t + 3.1 * dy)) * bell(16.3 * (hideUV.y - 0.784));
    var rayEdge: f32 = dy / max(0.082, chord);
    var stipple: f32 = bell(22.37 * (hide - 0.621)) * bell(4.1 * (rayEdge + 0.63));
    var dots: f32 = cell(10.8 * x + 0.17 * sin(7.01 * rayEdge));
    var ocelli: f32 = length(vec2f(dots, 1.49 * (rayEdge - 0.53)));
    skin += sunlight * (0.68 * stipple + 1.11 * bell(8.19 * (ocelli - 0.186))) * smoothstep(0.27, 0.43, x);
    skin += pigment(0.36) * bell(17.6 * (rayEdge + 0.79)) * (0.33 + shine);
    skin += pigment(0.149) * (0.16 + 0.59 * web) * (0.31 + 0.74 * hide);
    skin *= (0.24 + 0.77 * max(0.0,dot(normal,light))) * (0.66 + 0.49 * camber);
    skin += sunlight * (1.28 * spec * spec + 0.47 * (1.0 - camber) + 0.19 * ridge(cos(18.0 * bend + 4.0 * edgeV + stroke)));
    col = mix(col,skin,inside);
    col += 0.29 * enamel(shell,0.011,0.061,fin + 13.0 * x) + sunlight * 0.27 * bell(121.47 * shell);
    var nose: f32 = segment(vec2f(q.x + 0.43 * q.y * q.y,q.y), vec2f(0.226,0.177),vec2f(0.201,0.465 + 0.04 * sin(stroke)));
    var curl: f32 = sqrt(max(0.0,1.0 - nose * nose * 793.0));
    col = mix(col,pigment(0.07) * (0.093 + 0.39 * curl + 0.71 * bell(126.0 * (nose - 0.022))),smoothstep(0.0,0.49,curl));
    var lens: vec2f = vec2f(x - 0.247,dy - 0.073) / 0.063;
    var iris: f32 = length(lens);
    var lensN: vec3f = vec3f(lens.x * sign(uv.x),lens.y,sqrt(max(0.0,1.0 - iris * iris)));
    var eye: vec3f = pigment(0.52) * (0.081 + bell(9.8 * (iris - 0.74))) + vec3f(2.84 * ridge(dot(lensN,light)));
    col = mix(eye,col,smoothstep(0.93,1.06,iris));

    // Close sea fans sway across the drifting edge of the reef.
    var fanUV: f32 = p.x * (0.89 - 0.191 * p.y) + 0.29 * sin(t) + 0.078 * sin(p.y * 6.6 - 2.0 * t);
    var fanEdge: f32 = smoothstep(0.81, 1.86, abs(p.x));
    for (var fanIndex: i32 = 0; fanIndex < 2; fanIndex++) {
        var zFan: f32 = f32(fanIndex);
        var fanGrid: f32 = fanUV * (4.16 + zFan * 3.1) + 0.08 * sin(5.0 * p.y + 3.0 * t + zFan * 3.2);
        var fanSeed: f32 = sin(29.83 * floor(fanGrid + 0.5) + 3.14 * zFan);
        var fanHeight: f32 = (p.y + 1.18) / (0.27 + fanEdge * (0.72 + 0.36 * fanSeed) + 0.124 * fanSeed + 0.094 * zFan);
        var u: f32 = cell(fanGrid);
        var torsion: f32 = 1.19 * sin(4.61 * fanHeight + fanSeed + t * 2.0);
        var blade: f32 = u / max(0.037,0.31 * cos(torsion) * (1.0 - fanHeight * fanHeight));
        var bladeZ: f32 = sqrt(max(0.0,1.0 - blade * blade));
        var glint: f32 = bell(7.8 * (blade - 0.47 * sin(torsion) * bladeZ));
        var vein: f32 = bell(14.7 * cell(11.3 * fanHeight - 0.63 * abs(blade)));
        var fanCover: f32 = (1.0 - smoothstep(0.84,1.12,abs(blade))) * (1.0 - smoothstep(0.91,1.0,fanHeight));
        var fanColor: vec3f = pigment(0.215) * (0.051 + 0.06 * zFan + 0.17 * bladeZ + 0.22 * glint);
        fanColor += sunlight * (0.091 + 0.36 * glint) * vein * (0.46 + treble);
        col = mix(col,fanColor,fanCover * (1.0 - 0.87 * inside));
    }

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(s).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(s))t.shaders[a]={...n}}t&&o&&(t.help=o);var v="vj/dreamRay",d="vj",h="dreamRay",m=t;export{m as default,v as effectId,h as effectName,o as help,d as namespace};
