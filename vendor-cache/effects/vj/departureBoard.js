/* vj/departureBoard */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Departure Board",func:"departureBoard",namespace:"vj",description:"A station clock bends a row of luminous bars above the tracks. Bass lifts the platform and mids stretch the bars.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.456,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjDepartureBoard",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

departureBoard(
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
`},vjDepartureBoard:{glsl:`#version 300 es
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

float box(vec2 v, vec2 extent) {
    vec2 q = abs(v) - extent;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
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
    vec2 centerUV = p - vec2(0.312 * sin(2.0 * t),0.259 + 0.081 * sin(3.0 * t));
    float yaw = 0.58 * sin(t - 0.29);
    float denom = max(0.43,cos(yaw) + 0.41 * centerUV.x * sin(yaw));
    vec2 moon = vec2(centerUV.x,centerUV.y * cos(yaw)) / denom;
    vec2 axial = (vec2(sin(yaw),0.0) + 0.41 * centerUV) / denom;
    float r = length(moon);
    float radius = 0.27 + 0.066 * bass;
    float a = angleOf(moon);
    col = pigment(0.08) * (0.14 * bell(4.0 * r) + 0.21 * bell(3.0 * (p.y + 0.22)));
    vec2 stars = rot(p, 0.12 * sin(t)) * 13.0;
    vec2 center = floor(stars);
    vec2 seed = fract(center * vec2(0.1317, 0.0931));
    seed += vec2(dot(seed, seed.yx + vec2(19.19)));
    float flicker = 19.0 * fract((seed.x + seed.y) * seed.y);
    float star = length(fract(stars) - vec2(0.5) - 0.36 * sin(vec2(flicker, 3.1 * flicker)));
    col += vec3(bell(star * 23.0) * ridge(sin(13.0 * flicker - 3.0 * t)) * (0.27 + 0.72 * treble));

    // Wind shears the high cirrus across a slower band of luminous haze.
    vec2 windPos = p + vec2(0.38 * sin(t), 0.052 * cos(2.0 * t));
    vec2 stratus = vec2(4.6 * windPos.x + 0.76 * windPos.y, 2.1 * windPos.y + 0.6 * sin(5.08 * windPos.x + t));
    float vapour = relief(stratus + vec2(0.76 * sin(t), 0.6 * cos(t)));
    float wisps = relief(stratus * vec2(3.76, 3.18) + vec2(vapour, 3.9 * vapour));
    float billows = 0.72 * vapour + 0.28 * wisps;
    float threadLight = bell(16.1 * (billows - 0.553)) * smoothstep(0.314, 0.75, vapour);
    float lightReach = bell(length(moon) * 1.51);
    float thinAir = bell(2.29 * (windPos.y - 0.186));
    vec3 coldSky = mix(pigment(0.094), vec3(0.96, 0.94, 0.93), 0.096);
    vec3 sunlit = mix(pigment(0.657), vec3(1.0, 0.94, 0.84), 0.13);
    col += coldSky * (0.061 + 0.41 * billows + 0.151 * wisps) * (0.19 + thinAir);
    col += sunlit * (0.13 + 0.831 * threadLight + 0.319 * wisps) * (0.37 + 1.38 * lightReach) * thinAir;

    // The concourse roof and distant departure gantries move in parallax.
    vec2 view = vec2(p.x,p.y + 0.243 - 0.142 * bass);
    for (int bay = 0; bay < 3; bay++) {
        float rank = float(bay);
        float dist = 1.71 - rank * 0.53;
        vec2 concourse = view * dist + vec2(-0.21 * sin(t),-0.289);
        float span = abs(concourse.x);
        float xBay = span - 0.941;
        float support = abs(xBay + 0.223 * concourse.y) - 0.041;
        float roof = concourse.y - 0.361 + 0.208 * span;
        float backRoof = roof + (view.y + 0.208 * abs(view.x)) * 0.137;
        float backSupport = xBay + 0.223 * concourse.y + (abs(view.x) + 0.223 * view.y) * 0.137;
        float wall = min(support, abs(roof) - 0.04);
        float brace = abs(xBay + 0.751 * roof - 0.041) - 0.019;
        float girder = min(wall, max(brace, abs(roof) - 0.137));
        float steel = grit(vec2(19.41 * xBay, 26.1 * roof));
        float strip = ridge(cos(32.71 * concourse.x - 4.0 * t + rank));
        vec3 metal = coldSky * (0.071 + 0.33 * steel) / (0.51 + rank);
        metal += sunlit * (0.32 + strip * 2.97) * bell(94.0 * (roof + 0.031));
        metal += coldSky * (0.77 + 0.49 * steel) * bell(138.31 * girder);
        float side = min(max(roof - 0.04,-backRoof - 0.04),max(xBay + 0.223 * concourse.y - 0.041,-backSupport - 0.041));
        float bevelD = min(abs(backRoof + 0.026),abs(backSupport + 0.017));
        vec3 shadow = coldSky * (0.074 + 0.11 * steel) + sunlit * (0.19 + strip) * bell(79.0 * bevelD);
        col = mix(col,shadow,1.0 - smoothstep(-0.004,0.004,side));
        col = mix(col,metal,1.0 - smoothstep(-0.004,0.005,girder));
    }
    // Steel trusses taper into the dark roof above the board.
    float roofZ = 0.87 / max(0.139,view.y);
    float beams = abs(p.x * roofZ - 0.21 * sin(t));
    float ceilingY = 0.763 - roofZ + 0.17 * beams;
    float beamX = cell(2.7 * beams + 0.71 * ceilingY);
    float braceUV = abs(abs(beamX) + 3.21 * ceilingY - 0.401) - 0.047;
    float roofline = min(abs(ceilingY) - 0.017, max(braceUV, -ceilingY));
    vec3 roofMetal = coldSky * (0.074 + 0.368 * wisps) * (0.39 + 0.71 * beamX);
    roofMetal += sunlit * (0.26 + 0.63 * lightReach) * bell(81.9 * beamX) * bell(61.3 * ceilingY);
    float truss = sqrt(max(0.0,1.0 - 3.91 * beamX * beamX));
    roofMetal += sunlit * (0.29 + lightReach) * truss * bell(18.0 * (beamX - 0.31 * truss));
    col = mix(col,roofMetal,1.0 - smoothstep(-0.003,0.006,roofline));
    // A wave train folds around the central glass and is refracted inside it.
    float b = radius + 0.038 * cos(5.0 * t);
    float lens = 1.0 - smoothstep(-0.009, 0.0, r - b);
    float barrel = length(moon + 0.174 * axial) - b;
    float wall = min(r - b,barrel) - 0.027;
    float zCase = clamp((r - b - 0.027) / max(0.001,r - b - barrel),0.0,1.0);
    float lips = bell(14.0 * (zCase - 0.137)) + bell(13.0 * (zCase - 0.91));
    vec3 casing = coldSky * (0.037 + 0.241 * lips + 0.14 * cos(14.0 * a) * cos(14.0 * a));
    casing += sunlit * (0.22 + 0.97 * lips) * ridge(cos(3.0 * a + t));
    col = mix(col,casing,1.0 - smoothstep(-0.005,0.005,wall));
    vec2 displaced = moon * (1.0 - 0.61 * bell(3.1 * (r - b)));
    displaced = mix(displaced, rot(moon, 2.0 * t + 4.0 * r) * 1.274, lens);
    float slot = floor(22.0 * displaced.x + 0.5);
    float y = 0.101 * sin(0.271 * slot - 6.0 * t) + 0.084 * cos(0.157 * slot + 4.0 * t);
    float drive = pulse(0.32 * slot - 5.0 * t + 1.49 * sin(0.64 * slot + 3.0 * t));
    float height = 0.068 + (0.278 + 0.226 * mid) * drive;
    float d = box(vec2(cell(displaced.x * 22.0) / 22.0, displaced.y - y), vec2(0.012, height));
    float tint = 0.181 * sin(0.118 * slot + 2.0 * t) + 0.36 * lens;
    float bands = cell((displaced.y - y) * 24.0 - 3.0 * t / TAU);
    float pillar = cell(displaced.x * 22.0) / 0.264;
    float drum = sqrt(max(0.0,1.0 - pillar * pillar));
    col += pigment(tint) * (0.47 + 0.86 * pulse(bands * TAU)) * (1.0 - smoothstep(-0.005,0.002,d)) * (0.18 + 0.77 * drum + 0.57 * bell(11.0 * (pillar - 0.47 * drum)));
    col += neon(d, 0.003 + treble * 0.003, tint);
    col *= 0.261 + 0.739 * smoothstep(b - 0.04, b + 0.047, r);
    col += pigment(0.193) * (0.61 + 0.8 * bass) * bell(12.0 * r);
    col += enamel(r - b, 0.024, 0.49, 5.0 * t + 4.0 * a);
    float glass = sqrt(max(0.0, 1.0 - r * r / (b * b)));
    float glint = 0.81 * bell(35.1 * (r - b + 0.066)) * ridge(cos(a - 2.14 + 0.44 * cos(2.0 * t)));
    col += (coldSky * 0.31 * glass + vec3(1.71 * glint)) * lens;
    // Illuminated minute marks and steel hands behind the clock crystal.
    float link = abs(abs(moon.x) - 0.57 * b);
    float cable = max(link - 0.0067, b * 0.71 - moon.y);
    float chain = bell(7.14 * cell(24.18 * moon.y));
    col = mix(col, coldSky * (0.156 + 0.421 * chain), 1.0 - smoothstep(-0.004, 0.003, cable));
    float bevel = abs(r - b - 0.012) - 0.01;
    col += sunlit * (0.41 + 0.81 * ridge(cos(3.0 * a + t))) * bell(137.0 * bevel);
    float minute = a * 36.0 / TAU;
    float hour = a * 12.0 / TAU;
    float tick = max(abs(cell(minute)) * 0.179 - 0.017, abs(r - 0.878 * b) - 0.013);
    float bold = max(abs(cell(hour)) * 0.173 - 0.011, abs(r - 0.784 * b) - 0.024);
    col *= 1.0 - 0.46 * lens;
    col += sunlit * (0.941 + pulse(t + a)) * bell(157.41 * min(tick, bold)) * lens;
    vec2 shortArm = rot(moon - 0.021 * axial,t);
    vec2 longArm = rot(moon - 0.032 * axial,6.0 * t);
    float hand = box(shortArm - vec2(0.0, 0.21 * b), vec2(0.009, 0.32 * b));
    float seconds = box(longArm - vec2(0.0, 0.33 * b), vec2(0.005, 0.419 * b));
    col += vec3(1.61, 1.69, 1.83) * bell(181.0 * hand) + pigment(0.557) * 2.71 * bell(144.0 * seconds);
    vec2 hub = (moon - 0.033 * axial) / 0.034;
    float hubZ = sqrt(max(0.0,1.0 - dot(hub,hub)));
    col = mix(col,sunlit * (0.21 + 0.46 * hubZ + 1.61 * bell(7.4 * length(hub - vec2(-0.27,0.47)))),smoothstep(0.0,0.38,hubZ));
    vec3 normal = normalize(vec3(moon / b + vec2(yaw,0.0),glass + 0.001));
    float highlight = ridge(dot(normal,vec3(-0.61,0.59,0.523)));
    col += vec3(1.79 * highlight * highlight) * lens;
    float h = -p.y - 0.243 + 0.142 * bass;
    float z = 1.0 / (0.097 + max(0.0, h));
    float x = p.x * z + 0.36 * sin(3.0 * t);
    float groove = cell(0.92 * z + 7.0 * t / TAU);
    vec3 road = neon(groove, 0.013 + 0.023 * treble, 0.22) * (0.3 + pulse(6.0 * x + 5.0 * t));
    road += neon(abs(x) - 1.32, 0.032, 0.492);
    road += pigment(tint) * bell(6.31 * h) * (0.23 + 0.63 * drive);
    road += neon(abs(x) - 0.69, 0.016, 0.12) * (0.53 + 2.0 * ridge(cos(z * 3.6 + 8.0 * t)));
    float deck = relief(vec2(8.3 * x, 26.81 * z + 1.61 * cos(2.0 * t)));
    float tile = min(abs(cell(0.86 * z + 6.0 * t / TAU)), abs(cell(1.62 * x)));
    float lamp = bell(24.11 * (abs(x) - 1.81)) * bell(7.3 * groove);
    road += coldSky * (0.051 + 0.26 * deck) * (0.33 + 1.11 * drive);
    road += sunlit * (0.139 * bell(13.0 * tile) + 3.71 * lamp) * (0.31 + deck);
    road += pigment(tint) * (0.16 + 0.53 * deck) * bell(4.1 * h) * pulse(67.3 * p.x + 1.18 * deck);
    float stepY = cell(1.07 * z + 8.0 * t / TAU);
    float tracks = abs(abs(x) - 0.497);
    float sleeper = max(abs(stepY) - 0.111, abs(x) - 0.733);
    road = mix(road, coldSky * (0.067 + 0.27 * deck), 1.0 - smoothstep(-0.007, 0.008, sleeper));
    road += sunlit * (0.19 + 0.91 * deck) * bell(76.17 * tracks) * smoothstep(0.0, 0.174, h);
    col = mix(col, road, smoothstep(-0.003, 0.015, h));
    col += pigment(0.114) * 0.32 * bell(h * 25.0);
    // The near platform projects past the signal gantries.
    float rail = max(abs(p.x), 0.071);
    float ledge = (p.y + 0.241 - 0.142 * bass) / rail + 0.44;
    float railUV = 1.67 / rail + 6.0 * t / TAU;
    float platform = max(abs(ledge) - 0.061, 0.17 - rail);
    float post = max(abs(cell(railUV)) - 0.059, abs(ledge - 0.374) - 0.374);
    float signal = max(abs(cell(railUV)) - 0.093, abs(ledge - 0.714) - 0.143);
    float guard = min(platform, min(post, signal));
    float warning = bell(11.2 * cell(railUV * 5.0 + 4.14 * ledge - 2.0 * t / TAU));
    vec3 steel = coldSky * (0.027 + 0.171 * deck) + sunlit * 0.73 * warning * bell(14.9 * ledge);
    float postU = cell(railUV) / 0.061;
    float postZ = sqrt(max(0.0,1.0 - postU * postU));
    steel += coldSky * (0.37 * postZ + 0.38 * bell(6.1 * (postU + 0.51 * postZ)));
    vec2 signalUV = vec2(cell(railUV),ledge - 0.743) / 0.063;
    float signalZ = sqrt(max(0.0,1.0 - dot(signalUV,signalUV)));
    steel += pigment(0.49 + 0.16 * drive) * (1.43 + 1.27 * drive) * signalZ;
    steel += vec3(1.86 * bell(7.4 * length(signalUV - vec2(-0.33,0.45))));
    float lightBox = length(vec2(cell(railUV), ledge - 0.743));
    steel += sunlit * 0.47 * bell(71.18 * (lightBox - 0.063));
    steel += coldSky * (0.26 + deck) * bell(126.71 * guard);
    steel += coldSky * 0.23 * bell(21.31 * (cell(railUV) + 0.037));
    col = mix(col, steel, smoothstep(0.18, 0.63, rail) * (1.0 - smoothstep(-0.009, 0.007, guard)));

    col *= 0.73;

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

fn box(v: vec2f, extent: vec2f) -> f32 {
    var q: vec2f = abs(v) - extent;
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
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
    var centerUV: vec2f = p - vec2f(0.312 * sin(2.0 * t),0.259 + 0.081 * sin(3.0 * t));
    var yaw: f32 = 0.58 * sin(t - 0.29);
    var denom: f32 = max(0.43,cos(yaw) + 0.41 * centerUV.x * sin(yaw));
    var moon: vec2f = vec2f(centerUV.x,centerUV.y * cos(yaw)) / denom;
    var axial: vec2f = (vec2f(sin(yaw),0.0) + 0.41 * centerUV) / denom;
    var r: f32 = length(moon);
    var radius: f32 = 0.27 + 0.066 * bass;
    var a: f32 = angleOf(moon);
    col = pigment(0.08) * (0.14 * bell(4.0 * r) + 0.21 * bell(3.0 * (p.y + 0.22)));
    var stars: vec2f = rot(p, 0.12 * sin(t)) * 13.0;
    var center: vec2f = floor(stars);
    var seed: vec2f = fract(center * vec2f(0.1317, 0.0931));
    seed += vec2f(dot(seed, seed.yx + vec2f(19.19)));
    var flicker: f32 = 19.0 * fract((seed.x + seed.y) * seed.y);
    var star: f32 = length(fract(stars) - vec2f(0.5) - 0.36 * sin(vec2f(flicker, 3.1 * flicker)));
    col += vec3f(bell(star * 23.0) * ridge(sin(13.0 * flicker - 3.0 * t)) * (0.27 + 0.72 * treble));

    // Wind shears the high cirrus across a slower band of luminous haze.
    var windPos: vec2f = p + vec2f(0.38 * sin(t), 0.052 * cos(2.0 * t));
    var stratus: vec2f = vec2f(4.6 * windPos.x + 0.76 * windPos.y, 2.1 * windPos.y + 0.6 * sin(5.08 * windPos.x + t));
    var vapour: f32 = relief(stratus + vec2f(0.76 * sin(t), 0.6 * cos(t)));
    var wisps: f32 = relief(stratus * vec2f(3.76, 3.18) + vec2f(vapour, 3.9 * vapour));
    var billows: f32 = 0.72 * vapour + 0.28 * wisps;
    var threadLight: f32 = bell(16.1 * (billows - 0.553)) * smoothstep(0.314, 0.75, vapour);
    var lightReach: f32 = bell(length(moon) * 1.51);
    var thinAir: f32 = bell(2.29 * (windPos.y - 0.186));
    var coldSky: vec3f = mix(pigment(0.094), vec3f(0.96, 0.94, 0.93), 0.096);
    var sunlit: vec3f = mix(pigment(0.657), vec3f(1.0, 0.94, 0.84), 0.13);
    col += coldSky * (0.061 + 0.41 * billows + 0.151 * wisps) * (0.19 + thinAir);
    col += sunlit * (0.13 + 0.831 * threadLight + 0.319 * wisps) * (0.37 + 1.38 * lightReach) * thinAir;

    // The concourse roof and distant departure gantries move in parallax.
    var view: vec2f = vec2f(p.x,p.y + 0.243 - 0.142 * bass);
    for (var bay: i32 = 0; bay < 3; bay++) {
        var rank: f32 = f32(bay);
        var dist: f32 = 1.71 - rank * 0.53;
        var concourse: vec2f = view * dist + vec2f(-0.21 * sin(t),-0.289);
        var span: f32 = abs(concourse.x);
        var xBay: f32 = span - 0.941;
        var support: f32 = abs(xBay + 0.223 * concourse.y) - 0.041;
        var roof: f32 = concourse.y - 0.361 + 0.208 * span;
        var backRoof: f32 = roof + (view.y + 0.208 * abs(view.x)) * 0.137;
        var backSupport: f32 = xBay + 0.223 * concourse.y + (abs(view.x) + 0.223 * view.y) * 0.137;
        var wall: f32 = min(support, abs(roof) - 0.04);
        var brace: f32 = abs(xBay + 0.751 * roof - 0.041) - 0.019;
        var girder: f32 = min(wall, max(brace, abs(roof) - 0.137));
        var steel: f32 = grit(vec2f(19.41 * xBay, 26.1 * roof));
        var strip: f32 = ridge(cos(32.71 * concourse.x - 4.0 * t + rank));
        var metal: vec3f = coldSky * (0.071 + 0.33 * steel) / (0.51 + rank);
        metal += sunlit * (0.32 + strip * 2.97) * bell(94.0 * (roof + 0.031));
        metal += coldSky * (0.77 + 0.49 * steel) * bell(138.31 * girder);
        var side: f32 = min(max(roof - 0.04,-backRoof - 0.04),max(xBay + 0.223 * concourse.y - 0.041,-backSupport - 0.041));
        var bevelD: f32 = min(abs(backRoof + 0.026),abs(backSupport + 0.017));
        var shadow: vec3f = coldSky * (0.074 + 0.11 * steel) + sunlit * (0.19 + strip) * bell(79.0 * bevelD);
        col = mix(col,shadow,1.0 - smoothstep(-0.004,0.004,side));
        col = mix(col,metal,1.0 - smoothstep(-0.004,0.005,girder));
    }
    // Steel trusses taper into the dark roof above the board.
    var roofZ: f32 = 0.87 / max(0.139,view.y);
    var beams: f32 = abs(p.x * roofZ - 0.21 * sin(t));
    var ceilingY: f32 = 0.763 - roofZ + 0.17 * beams;
    var beamX: f32 = cell(2.7 * beams + 0.71 * ceilingY);
    var braceUV: f32 = abs(abs(beamX) + 3.21 * ceilingY - 0.401) - 0.047;
    var roofline: f32 = min(abs(ceilingY) - 0.017, max(braceUV, -ceilingY));
    var roofMetal: vec3f = coldSky * (0.074 + 0.368 * wisps) * (0.39 + 0.71 * beamX);
    roofMetal += sunlit * (0.26 + 0.63 * lightReach) * bell(81.9 * beamX) * bell(61.3 * ceilingY);
    var truss: f32 = sqrt(max(0.0,1.0 - 3.91 * beamX * beamX));
    roofMetal += sunlit * (0.29 + lightReach) * truss * bell(18.0 * (beamX - 0.31 * truss));
    col = mix(col,roofMetal,1.0 - smoothstep(-0.003,0.006,roofline));
    // A wave train folds around the central glass and is refracted inside it.
    var b: f32 = radius + 0.038 * cos(5.0 * t);
    var lens: f32 = 1.0 - smoothstep(-0.009, 0.0, r - b);
    var barrel: f32 = length(moon + 0.174 * axial) - b;
    var wall: f32 = min(r - b,barrel) - 0.027;
    var zCase: f32 = clamp((r - b - 0.027) / max(0.001,r - b - barrel),0.0,1.0);
    var lips: f32 = bell(14.0 * (zCase - 0.137)) + bell(13.0 * (zCase - 0.91));
    var casing: vec3f = coldSky * (0.037 + 0.241 * lips + 0.14 * cos(14.0 * a) * cos(14.0 * a));
    casing += sunlit * (0.22 + 0.97 * lips) * ridge(cos(3.0 * a + t));
    col = mix(col,casing,1.0 - smoothstep(-0.005,0.005,wall));
    var displaced: vec2f = moon * (1.0 - 0.61 * bell(3.1 * (r - b)));
    displaced = mix(displaced, rot(moon, 2.0 * t + 4.0 * r) * 1.274, lens);
    var slot: f32 = floor(22.0 * displaced.x + 0.5);
    var y: f32 = 0.101 * sin(0.271 * slot - 6.0 * t) + 0.084 * cos(0.157 * slot + 4.0 * t);
    var drive: f32 = pulse(0.32 * slot - 5.0 * t + 1.49 * sin(0.64 * slot + 3.0 * t));
    var height: f32 = 0.068 + (0.278 + 0.226 * mid) * drive;
    var d: f32 = box(vec2f(cell(displaced.x * 22.0) / 22.0, displaced.y - y), vec2f(0.012, height));
    var tint: f32 = 0.181 * sin(0.118 * slot + 2.0 * t) + 0.36 * lens;
    var bands: f32 = cell((displaced.y - y) * 24.0 - 3.0 * t / TAU);
    var pillar: f32 = cell(displaced.x * 22.0) / 0.264;
    var drum: f32 = sqrt(max(0.0,1.0 - pillar * pillar));
    col += pigment(tint) * (0.47 + 0.86 * pulse(bands * TAU)) * (1.0 - smoothstep(-0.005,0.002,d)) * (0.18 + 0.77 * drum + 0.57 * bell(11.0 * (pillar - 0.47 * drum)));
    col += neon(d, 0.003 + treble * 0.003, tint);
    col *= 0.261 + 0.739 * smoothstep(b - 0.04, b + 0.047, r);
    col += pigment(0.193) * (0.61 + 0.8 * bass) * bell(12.0 * r);
    col += enamel(r - b, 0.024, 0.49, 5.0 * t + 4.0 * a);
    var glass: f32 = sqrt(max(0.0, 1.0 - r * r / (b * b)));
    var glint: f32 = 0.81 * bell(35.1 * (r - b + 0.066)) * ridge(cos(a - 2.14 + 0.44 * cos(2.0 * t)));
    col += (coldSky * 0.31 * glass + vec3f(1.71 * glint)) * lens;
    // Illuminated minute marks and steel hands behind the clock crystal.
    var link: f32 = abs(abs(moon.x) - 0.57 * b);
    var cable: f32 = max(link - 0.0067, b * 0.71 - moon.y);
    var chain: f32 = bell(7.14 * cell(24.18 * moon.y));
    col = mix(col, coldSky * (0.156 + 0.421 * chain), 1.0 - smoothstep(-0.004, 0.003, cable));
    var bevel: f32 = abs(r - b - 0.012) - 0.01;
    col += sunlit * (0.41 + 0.81 * ridge(cos(3.0 * a + t))) * bell(137.0 * bevel);
    var minute: f32 = a * 36.0 / TAU;
    var hour: f32 = a * 12.0 / TAU;
    var tick: f32 = max(abs(cell(minute)) * 0.179 - 0.017, abs(r - 0.878 * b) - 0.013);
    var bold: f32 = max(abs(cell(hour)) * 0.173 - 0.011, abs(r - 0.784 * b) - 0.024);
    col *= 1.0 - 0.46 * lens;
    col += sunlit * (0.941 + pulse(t + a)) * bell(157.41 * min(tick, bold)) * lens;
    var shortArm: vec2f = rot(moon - 0.021 * axial,t);
    var longArm: vec2f = rot(moon - 0.032 * axial,6.0 * t);
    var hand: f32 = box(shortArm - vec2f(0.0, 0.21 * b), vec2f(0.009, 0.32 * b));
    var seconds: f32 = box(longArm - vec2f(0.0, 0.33 * b), vec2f(0.005, 0.419 * b));
    col += vec3f(1.61, 1.69, 1.83) * bell(181.0 * hand) + pigment(0.557) * 2.71 * bell(144.0 * seconds);
    var hub: vec2f = (moon - 0.033 * axial) / 0.034;
    var hubZ: f32 = sqrt(max(0.0,1.0 - dot(hub,hub)));
    col = mix(col,sunlit * (0.21 + 0.46 * hubZ + 1.61 * bell(7.4 * length(hub - vec2f(-0.27,0.47)))),smoothstep(0.0,0.38,hubZ));
    var normal: vec3f = normalize(vec3f(moon / b + vec2f(yaw,0.0),glass + 0.001));
    var highlight: f32 = ridge(dot(normal,vec3f(-0.61,0.59,0.523)));
    col += vec3f(1.79 * highlight * highlight) * lens;
    var h: f32 = -p.y - 0.243 + 0.142 * bass;
    var z: f32 = 1.0 / (0.097 + max(0.0, h));
    var x: f32 = p.x * z + 0.36 * sin(3.0 * t);
    var groove: f32 = cell(0.92 * z + 7.0 * t / TAU);
    var road: vec3f = neon(groove, 0.013 + 0.023 * treble, 0.22) * (0.3 + pulse(6.0 * x + 5.0 * t));
    road += neon(abs(x) - 1.32, 0.032, 0.492);
    road += pigment(tint) * bell(6.31 * h) * (0.23 + 0.63 * drive);
    road += neon(abs(x) - 0.69, 0.016, 0.12) * (0.53 + 2.0 * ridge(cos(z * 3.6 + 8.0 * t)));
    var deck: f32 = relief(vec2f(8.3 * x, 26.81 * z + 1.61 * cos(2.0 * t)));
    var tile: f32 = min(abs(cell(0.86 * z + 6.0 * t / TAU)), abs(cell(1.62 * x)));
    var lamp: f32 = bell(24.11 * (abs(x) - 1.81)) * bell(7.3 * groove);
    road += coldSky * (0.051 + 0.26 * deck) * (0.33 + 1.11 * drive);
    road += sunlit * (0.139 * bell(13.0 * tile) + 3.71 * lamp) * (0.31 + deck);
    road += pigment(tint) * (0.16 + 0.53 * deck) * bell(4.1 * h) * pulse(67.3 * p.x + 1.18 * deck);
    var stepY: f32 = cell(1.07 * z + 8.0 * t / TAU);
    var tracks: f32 = abs(abs(x) - 0.497);
    var sleeper: f32 = max(abs(stepY) - 0.111, abs(x) - 0.733);
    road = mix(road, coldSky * (0.067 + 0.27 * deck), 1.0 - smoothstep(-0.007, 0.008, sleeper));
    road += sunlit * (0.19 + 0.91 * deck) * bell(76.17 * tracks) * smoothstep(0.0, 0.174, h);
    col = mix(col, road, smoothstep(-0.003, 0.015, h));
    col += pigment(0.114) * 0.32 * bell(h * 25.0);
    // The near platform projects past the signal gantries.
    var rail: f32 = max(abs(p.x), 0.071);
    var ledge: f32 = (p.y + 0.241 - 0.142 * bass) / rail + 0.44;
    var railUV: f32 = 1.67 / rail + 6.0 * t / TAU;
    var platform: f32 = max(abs(ledge) - 0.061, 0.17 - rail);
    var post: f32 = max(abs(cell(railUV)) - 0.059, abs(ledge - 0.374) - 0.374);
    var signal: f32 = max(abs(cell(railUV)) - 0.093, abs(ledge - 0.714) - 0.143);
    var guard: f32 = min(platform, min(post, signal));
    var warning: f32 = bell(11.2 * cell(railUV * 5.0 + 4.14 * ledge - 2.0 * t / TAU));
    var steel: vec3f = coldSky * (0.027 + 0.171 * deck) + sunlit * 0.73 * warning * bell(14.9 * ledge);
    var postU: f32 = cell(railUV) / 0.061;
    var postZ: f32 = sqrt(max(0.0,1.0 - postU * postU));
    steel += coldSky * (0.37 * postZ + 0.38 * bell(6.1 * (postU + 0.51 * postZ)));
    var signalUV: vec2f = vec2f(cell(railUV),ledge - 0.743) / 0.063;
    var signalZ: f32 = sqrt(max(0.0,1.0 - dot(signalUV,signalUV)));
    steel += pigment(0.49 + 0.16 * drive) * (1.43 + 1.27 * drive) * signalZ;
    steel += vec3f(1.86 * bell(7.4 * length(signalUV - vec2f(-0.33,0.45))));
    var lightBox: f32 = length(vec2f(cell(railUV), ledge - 0.743));
    steel += sunlit * 0.47 * bell(71.18 * (lightBox - 0.063));
    steel += coldSky * (0.26 + deck) * bell(126.71 * guard);
    steel += coldSky * 0.23 * bell(21.31 * (cell(railUV) + 0.037));
    col = mix(col, steel, smoothstep(0.18, 0.63, rail) * (1.0 - smoothstep(-0.009, 0.007, guard)));

    col *= 0.73;

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},l=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(r))t.shaders[o]={...n}}t&&l&&(t.help=l);var v="vj/departureBoard",d="vj",m="departureBoard",u=t;export{u as default,v as effectId,m as effectName,l as help,d as namespace};
