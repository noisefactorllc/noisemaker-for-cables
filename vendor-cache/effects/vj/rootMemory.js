/* vj/rootMemory */
var r=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new r({name:"Root Memory",func:"rootMemory",namespace:"vj",description:"A branching crystal turns above its reflection. Bass opens the forks and treble ignites the buds.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.49,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"},branches:{width:189,height:1,format:"rgba32f"}},passes:[{name:"grow",program:"vjRootMemoryBranches",inputs:{},outputs:{fragColor:"branches"},blend:!1},{name:"render",program:"vjRootMemory",inputs:{branchTex:"branches"},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

rootMemory(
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
`},vjRootMemory:{glsl:`#version 300 es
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
uniform sampler2D branchTex;
out vec4 fragColor;

const float TAU = 6.28318530718;

vec2 rot(vec2 v, float a) {
    return cos(a) * v + sin(a) * vec2(-v.y, v.x);
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
}

float cell(float x) {
    return fract(x + 0.5) - 0.5;
}

float crest(float x) {
    float u = clamp(x, 0.0, 1.0);
    float q = u * u * u;
    return q * q;
}

vec3 pigment(float tint) {
    vec3 dye = vec3(0.5) + 0.5 * cos(TAU * (vec3(hue + tint) + vec3(0.0, 0.67, 0.33)));
    return dye * dye + vec3(0.016, 0.008, 0.028);
}

// Continuous caustics in world space keep the reflected pattern attached.
float cascade(vec3 point, float t) {
    vec3 q = point;
    float f = 0.0;
    float a = 0.58;
    for (int i = 0; i < 4; i++) {
        q = q.yzx * 1.73 + sin(q.zxy + t) * 0.91 + vec3(0.81, 1.39, 2.62);
        f += a * dot(sin(q), cos(q.yzx)) * 0.47;
        a *= 0.56;
    }
    return f;
}

vec3 drift(vec3 d, float t, float tint) {
    vec3 v = 2.7 * d + vec3(0.45 * sin(t), 0.28 * cos(t), 0.48 * sin(2.0 * t));
    float a = cascade(v, t);
    float b = cascade(v * 1.86 + a, -t);
    float dust = bell(5.71 * (d.y + 0.53 * a - 0.27 * b));
    vec3 light = pigment(tint + 0.18 * b) * (0.17 + 0.14 * a + 0.48 * dust);
    light += pigment(tint + 0.41 + 0.13 * a) * (0.21 + 0.55 * dust) * (0.34 + b * b);
    for (int i = 0; i < 3; i++) {
        float k = float(i);
        vec2 grid = d.xy * (31.0 + 46.0 * k) + vec2(sin(k + t), cos(t - k)) * (1.21 + k * 0.81);
        vec2 id = floor(grid);
        float seed = fract(dot(id, vec2(0.43521, 0.7813)) + 0.076 * k);
        vec2 off = 0.5 + 0.33 * sin(vec2(131.0, 248.0) * seed);
        vec2 q = fract(grid) - off;
        float sparkle = crest(cos(41.0 * seed - t));
        light += (vec3(0.35) + pigment(tint + seed)) * (0.34 + treble) * sparkle * bell(28.0 * length(q));
    }
    return light;
}

// Compress the long axis of a twig to its radius before the sphere test.
float twigHit(vec3 delta, vec3 rd, vec3 a, float size, float k, float limit) {
    float radius = 0.147 - 0.009 * k;
    float scale = radius / 0.58 - 1.0;
    vec3 origin = delta + (scale * dot(delta, a)) * a;
    vec3 ray = rd + (scale * dot(rd, a)) * a;
    float inv = 1.0 / dot(ray, ray);
    float centre = dot(origin, ray) * inv;
    vec3 foot = origin - centre * ray;
    float disc = radius * radius * size * size - dot(foot, foot);
    if (disc <= 0.0) { return limit; }
    float depth = centre - sqrt(disc * inv);
    if (depth <= 0.0) { return limit; }
    return min(limit, depth);
}

// Resolve a single surface before evaluating its metal and engravings.
vec3 finishCrown(vec3 pos, vec3 ray, int index, float t) {
    int address = 3 * (index / 2);
    vec3 axis = vec3(1.0, 0.0, 0.0);
    vec3 across = vec3(0.0, 1.0, 0.0);
    float tint = 0.857;
    vec3 radii = vec3(1.0);
    vec3 p = vec3(0.0);
    if (index % 2 == 1) {
        vec4 bud = texelFetch(branchTex, ivec2(address + 2, 0), 0);
        radii = vec3(0.033 + 0.021 * treble + 0.023 * bud.w);
        p = pos - bud.xyz;
    } else {
        vec4 origin = texelFetch(branchTex, ivec2(address, 0), 0);
        vec4 dir = texelFetch(branchTex, ivec2(address + 1, 0), 0);
        axis = dir.xyz;
        vec3 refAxis = vec3(0.0, 0.0, 1.0);
        if (abs(axis.z) > 0.9999) { refAxis = vec3(1.0, 0.0, 0.0); }
        across = normalize(cross(axis, refAxis));
        float r = (0.147 - 0.009 * dir.w) * origin.w;
        radii = vec3(0.58 * origin.w, r, r);
        p = pos - origin.xyz;
        tint = 0.058 + 0.051 * dir.w;
    }
    vec3 w = cross(axis, across);
    vec3 uv = vec3(dot(p, axis), dot(p, across), dot(p, w)) / radii;
    vec3 local = uv / radii;
    vec3 n = normalize(local.x * axis + local.y * across + local.z * w);
    float facing = max(0.0, -dot(n, ray));
    vec3 r = reflect(ray, n);
    float view = 1.0 - facing;
    float bend = dot(uv, vec3(2.73, 6.12, 1.82));
    float braid = sin(4.0 * uv.x + 2.76 * sin(bend + t)) + 0.53 * cos(13.0 * uv.y - t);
    float groove = bell(9.2 * braid);
    float lint = crest(cos(29.0 * uv.x + 4.2 * braid + 11.0 * uv.z));
    float diffuse = 0.53 + 0.43 * dot(n, normalize(vec3(-0.48, 0.83, -0.41)));
    float lamp = crest(1.0 - abs(r.y + 0.27 * sin(5.0 * r.x + t) - 0.2));
    float sparks = crest(1.0 - abs(0.61 * r.x + 0.82 * r.z + 0.37)) * crest(abs(r.y));
    vec3 metal = pigment(tint + 0.092 * braid + 0.241 * view) * (0.181 + 0.27 * lint + 0.52 * diffuse);
    metal += pigment(tint + 0.29) * (0.32 * view + (0.48 + treble) * groove + 0.87 * lamp);
    metal += vec3(0.91, 0.88, 1.0) * (0.276 * lamp * lamp + 2.4 * sparks + 0.57 * crest(view));
    return metal;
}

// The low address bits select a common ancestor. Group its descendants
// around that bud. Their reach is bounded by the next two lengths plus
// the glow radius. This also contains the stem leading to the ancestor.
vec4 traceCrown(vec3 ro, vec3 rd, vec3 sky, float limit, float t) {
    vec3 col = sky;
    float nearest = limit;
    int index = -1;
    vec3 halo = vec3(0.0);
    for (int groupId = -1; groupId < 8; groupId++) {
        // The first group holds the trunk and its first two generations.
        if (groupId >= 0) {
            vec3 joint = texelFetch(branchTex, ivec2(3 * (7 + groupId) + 2, 0), 0).xyz;
            // 0.762 * (exp(-0.801) + exp(-1.068)) + sqrt(0.15) < 1.
            vec3 miss = cross(rd, joint - ro);
            if (dot(miss, miss) > 1.01) { continue; }
        }
        for (int j = 0; j < 7; j++) {
            int i = j;
            if (groupId >= 0) { i = 8 * (j + 1) - 1 + groupId; }
            vec4 bud = texelFetch(branchTex, ivec2(3 * i + 2, 0), 0);
            vec3 toBud = bud.xyz - ro;
            float depth = dot(rd, toBud);
            vec3 offset = toBud - rd * depth;
            float gap2 = dot(offset, offset);
            vec4 origin = texelFetch(branchTex, ivec2(3 * i, 0), 0);
            float bound = max(0.40, 1.09 * origin.w);
            if (gap2 > bound * bound || depth < -bound || depth > limit + bound) { continue; }
            vec4 dir = texelFetch(branchTex, ivec2(3 * i + 1, 0), 0);
            float k = dir.w;
            float visible = clamp(11.0 * min(depth, limit - depth), 0.0, 1.0) * clamp(10.0 * bud.y + 0.6, 0.0, 1.0);
            visible *= 1.0 - smoothstep(0.048, 0.15, gap2);
            halo += pigment(0.063 + 0.061 * k) * (bud.w * visible / (1.0 + 2304.0 * gap2));
            float radius = 0.033 + 0.021 * treble + 0.023 * bud.w;
            float disc = radius * radius - gap2;
            if (disc > 0.0) {
                float d = depth - sqrt(disc);
                if (d > 0.0 && d < nearest) {
                    nearest = d;
                    index = 2 * i + 1;
                }
            }
            vec3 delta = origin.xyz - ro;
            vec3 perpendicular = cross(rd, delta);
            if (dot(perpendicular, perpendicular) > 0.337 * origin.w * origin.w) { continue; }
            vec3 a = dir.xyz;
            float d = twigHit(delta, rd, a, origin.w, k, nearest);
            if (d < nearest) {
                nearest = d;
                index = 2 * i;
            }
        }
    }
    if (index >= 0) { col = finishCrown(ro + nearest * rd, rd, index, t); }
    return vec4(col + halo * (1.07 + treble) * (1.51 + glow), nearest);
}



void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 ro = vec3(0.0, 0.956, -3.91);
    vec3 rd = normalize(vec3(p.x, p.y - 0.207, 2.19));
    vec3 sky = drift(rd, t, 0.153) * 0.51;
    float plane = min(99.0, ro.y / max(0.0001, -rd.y));
    vec2 wave = ro.xz + plane * rd.xz;
    vec4 front = vec4(sky, plane);
    // Bound the near shore by all fork lengths plus the glow radius.
    if (plane == 99.0 || wave.y > -2.81) {
        front = traceCrown(ro, rd, sky, plane, t);
    }
    vec3 col = front.rgb;
    if (plane < 99.0 && front.w >= plane && wave.y < 1.82) {
        float r = length(wave);
        float chop = sin(wave.x * 8.31 + wave.y * 17.0 - t) * cos(wave.y * 13.71 + t);
        float swell = sin(11.7 * r - 3.0 * t + 0.56 * chop);
        float ripple = 0.47 * chop + swell;
        float attenuation = 0.33 + 0.21 * chop + 0.19 * bell(r);
        // A reflection begins at the surface, so a branch in front stays intact.
        vec3 mirror = vec3(wave.x, 0.0, wave.y);
        vec3 bounce = normalize(vec3(rd.x + 0.028 * chop, -rd.y + 0.061 * ripple, rd.z));
        vec4 reflected = traceCrown(mirror, bounce, sky, 99.0, t);
        float light = crest(cos(24.0 * r + 0.81 * chop - 6.0 * t));
        vec3 water = pigment(0.296) * (0.069 + 0.09 * swell + 0.057 * chop);
        water += pigment(0.131) * (0.47 + treble) * light * bell(1.38 * r);
        water += pigment(0.073) * (0.021 + 0.13 * crest(chop)) * bell(2.1 * wave.x);
        float shore = 1.0 - smoothstep(-0.12, 1.82, wave.y);
        // The direct ray missed the wood. Its glow lies in front of the water.
        col = mix(sky, mix(water, reflected.rgb, attenuation), shore) + (front.rgb - sky);
        col += pigment(0.156) * 0.24 * bell(14.0 * (p.y + 0.317)) * shore;
    }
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

@group(0) @binding(10) var branchTex: texture_2d<f32>;

const TAU: f32 = 6.28318530718;

fn rot(v: vec2f, a: f32) -> vec2f {
    return cos(a) * v + sin(a) * vec2f(-v.y, v.x);
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
}

fn cell(x: f32) -> f32 {
    return fract(x + 0.5) - 0.5;
}

fn crest(x: f32) -> f32 {
    var u: f32 = clamp(x, 0.0, 1.0);
    var q: f32 = u * u * u;
    return q * q;
}

fn pigment(tint: f32) -> vec3f {
    var dye: vec3f = vec3f(0.5) + 0.5 * cos(TAU * (vec3f(hue + tint) + vec3f(0.0, 0.67, 0.33)));
    return dye * dye + vec3f(0.016, 0.008, 0.028);
}

// Continuous caustics in world space keep the reflected pattern attached.
fn cascade(point: vec3f, t: f32) -> f32 {
    var q: vec3f = point;
    var f: f32 = 0.0;
    var a: f32 = 0.58;
    for (var i: i32 = 0; i < 4; i++) {
        q = q.yzx * 1.73 + sin(q.zxy + t) * 0.91 + vec3f(0.81, 1.39, 2.62);
        f += a * dot(sin(q), cos(q.yzx)) * 0.47;
        a *= 0.56;
    }
    return f;
}

fn drift(d: vec3f, t: f32, tint: f32) -> vec3f {
    var v: vec3f = 2.7 * d + vec3f(0.45 * sin(t), 0.28 * cos(t), 0.48 * sin(2.0 * t));
    var a: f32 = cascade(v, t);
    var b: f32 = cascade(v * 1.86 + a, -t);
    var dust: f32 = bell(5.71 * (d.y + 0.53 * a - 0.27 * b));
    var light: vec3f = pigment(tint + 0.18 * b) * (0.17 + 0.14 * a + 0.48 * dust);
    light += pigment(tint + 0.41 + 0.13 * a) * (0.21 + 0.55 * dust) * (0.34 + b * b);
    for (var i: i32 = 0; i < 3; i++) {
        var k: f32 = f32(i);
        var grid: vec2f = d.xy * (31.0 + 46.0 * k) + vec2f(sin(k + t), cos(t - k)) * (1.21 + k * 0.81);
        var id: vec2f = floor(grid);
        var seed: f32 = fract(dot(id, vec2f(0.43521, 0.7813)) + 0.076 * k);
        var off: vec2f = 0.5 + 0.33 * sin(vec2f(131.0, 248.0) * seed);
        var q: vec2f = fract(grid) - off;
        var sparkle: f32 = crest(cos(41.0 * seed - t));
        light += (vec3f(0.35) + pigment(tint + seed)) * (0.34 + treble) * sparkle * bell(28.0 * length(q));
    }
    return light;
}

// Compress the long axis of a twig to its radius before the sphere test.
fn twigHit(delta: vec3f, rd: vec3f, a: vec3f, size: f32, k: f32, limit: f32) -> f32 {
    var radius: f32 = 0.147 - 0.009 * k;
    var scale: f32 = radius / 0.58 - 1.0;
    var origin: vec3f = delta + (scale * dot(delta, a)) * a;
    var ray: vec3f = rd + (scale * dot(rd, a)) * a;
    var inv: f32 = 1.0 / dot(ray, ray);
    var centre: f32 = dot(origin, ray) * inv;
    var foot: vec3f = origin - centre * ray;
    var disc: f32 = radius * radius * size * size - dot(foot, foot);
    if (disc <= 0.0) { return limit; }
    var depth: f32 = centre - sqrt(disc * inv);
    if (depth <= 0.0) { return limit; }
    return min(limit, depth);
}

// Resolve a single surface before evaluating its metal and engravings.
fn finishCrown(pos: vec3f, ray: vec3f, index: i32, t: f32) -> vec3f {
    var address: i32 = 3 * (index / 2);
    var axis: vec3f = vec3f(1.0, 0.0, 0.0);
    var across: vec3f = vec3f(0.0, 1.0, 0.0);
    var tint: f32 = 0.857;
    var radii: vec3f = vec3f(1.0);
    var p: vec3f = vec3f(0.0);
    if (index % 2 == 1) {
        var bud: vec4f = textureLoad(branchTex, vec2i(address + 2, 0), 0);
        radii = vec3f(0.033 + 0.021 * treble + 0.023 * bud.w);
        p = pos - bud.xyz;
    } else {
        var origin: vec4f = textureLoad(branchTex, vec2i(address, 0), 0);
        var dir: vec4f = textureLoad(branchTex, vec2i(address + 1, 0), 0);
        axis = dir.xyz;
        var refAxis: vec3f = vec3f(0.0, 0.0, 1.0);
        if (abs(axis.z) > 0.9999) { refAxis = vec3f(1.0, 0.0, 0.0); }
        across = normalize(cross(axis, refAxis));
        var r: f32 = (0.147 - 0.009 * dir.w) * origin.w;
        radii = vec3f(0.58 * origin.w, r, r);
        p = pos - origin.xyz;
        tint = 0.058 + 0.051 * dir.w;
    }
    var w: vec3f = cross(axis, across);
    var uv: vec3f = vec3f(dot(p, axis), dot(p, across), dot(p, w)) / radii;
    var local: vec3f = uv / radii;
    var n: vec3f = normalize(local.x * axis + local.y * across + local.z * w);
    var facing: f32 = max(0.0, -dot(n, ray));
    var r: vec3f = reflect(ray, n);
    var view: f32 = 1.0 - facing;
    var bend: f32 = dot(uv, vec3f(2.73, 6.12, 1.82));
    var braid: f32 = sin(4.0 * uv.x + 2.76 * sin(bend + t)) + 0.53 * cos(13.0 * uv.y - t);
    var groove: f32 = bell(9.2 * braid);
    var lint: f32 = crest(cos(29.0 * uv.x + 4.2 * braid + 11.0 * uv.z));
    var diffuse: f32 = 0.53 + 0.43 * dot(n, normalize(vec3f(-0.48, 0.83, -0.41)));
    var lamp: f32 = crest(1.0 - abs(r.y + 0.27 * sin(5.0 * r.x + t) - 0.2));
    var sparks: f32 = crest(1.0 - abs(0.61 * r.x + 0.82 * r.z + 0.37)) * crest(abs(r.y));
    var metal: vec3f = pigment(tint + 0.092 * braid + 0.241 * view) * (0.181 + 0.27 * lint + 0.52 * diffuse);
    metal += pigment(tint + 0.29) * (0.32 * view + (0.48 + treble) * groove + 0.87 * lamp);
    metal += vec3f(0.91, 0.88, 1.0) * (0.276 * lamp * lamp + 2.4 * sparks + 0.57 * crest(view));
    return metal;
}

// The low address bits select a common ancestor. Group its descendants
// around that bud. Their reach is bounded by the next two lengths plus
// the glow radius. This also contains the stem leading to the ancestor.
fn traceCrown(ro: vec3f, rd: vec3f, sky: vec3f, limit: f32, t: f32) -> vec4f {
    var col: vec3f = sky;
    var nearest: f32 = limit;
    var index: i32 = -1;
    var halo: vec3f = vec3f(0.0);
    for (var groupId: i32 = -1; groupId < 8; groupId++) {
        // The first group holds the trunk and its first two generations.
        if (groupId >= 0) {
            var joint: vec3f = textureLoad(branchTex, vec2i(3 * (7 + groupId) + 2, 0), 0).xyz;
            // 0.762 * (exp(-0.801) + exp(-1.068)) + sqrt(0.15) < 1.
            var miss: vec3f = cross(rd, joint - ro);
            if (dot(miss, miss) > 1.01) { continue; }
        }
        for (var j: i32 = 0; j < 7; j++) {
            var i: i32 = j;
            if (groupId >= 0) { i = 8 * (j + 1) - 1 + groupId; }
            var bud: vec4f = textureLoad(branchTex, vec2i(3 * i + 2, 0), 0);
            var toBud: vec3f = bud.xyz - ro;
            var depth: f32 = dot(rd, toBud);
            var offset: vec3f = toBud - rd * depth;
            var gap2: f32 = dot(offset, offset);
            var origin: vec4f = textureLoad(branchTex, vec2i(3 * i, 0), 0);
            var bound: f32 = max(0.40, 1.09 * origin.w);
            if (gap2 > bound * bound || depth < -bound || depth > limit + bound) { continue; }
            var dir: vec4f = textureLoad(branchTex, vec2i(3 * i + 1, 0), 0);
            var k: f32 = dir.w;
            var visible: f32 = clamp(11.0 * min(depth, limit - depth), 0.0, 1.0) * clamp(10.0 * bud.y + 0.6, 0.0, 1.0);
            visible *= 1.0 - smoothstep(0.048, 0.15, gap2);
            halo += pigment(0.063 + 0.061 * k) * (bud.w * visible / (1.0 + 2304.0 * gap2));
            var radius: f32 = 0.033 + 0.021 * treble + 0.023 * bud.w;
            var disc: f32 = radius * radius - gap2;
            if (disc > 0.0) {
                var d: f32 = depth - sqrt(disc);
                if (d > 0.0 && d < nearest) {
                    nearest = d;
                    index = 2 * i + 1;
                }
            }
            var delta: vec3f = origin.xyz - ro;
            var perpendicular: vec3f = cross(rd, delta);
            if (dot(perpendicular, perpendicular) > 0.337 * origin.w * origin.w) { continue; }
            var a: vec3f = dir.xyz;
            var d: f32 = twigHit(delta, rd, a, origin.w, k, nearest);
            if (d < nearest) {
                nearest = d;
                index = 2 * i;
            }
        }
    }
    if (index >= 0) { col = finishCrown(ro + nearest * rd, rd, index, t); }
    return vec4f(col + halo * (1.07 + treble) * (1.51 + glow), nearest);
}



@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var ro: vec3f = vec3f(0.0, 0.956, -3.91);
    var rd: vec3f = normalize(vec3f(p.x, p.y - 0.207, 2.19));
    var sky: vec3f = drift(rd, t, 0.153) * 0.51;
    var plane: f32 = min(99.0, ro.y / max(0.0001, -rd.y));
    var wave: vec2f = ro.xz + plane * rd.xz;
    var front: vec4f = vec4f(sky, plane);
    // Bound the near shore by all fork lengths plus the glow radius.
    if (plane == 99.0 || wave.y > -2.81) {
        front = traceCrown(ro, rd, sky, plane, t);
    }
    var col: vec3f = front.rgb;
    if (plane < 99.0 && front.w >= plane && wave.y < 1.82) {
        var r: f32 = length(wave);
        var chop: f32 = sin(wave.x * 8.31 + wave.y * 17.0 - t) * cos(wave.y * 13.71 + t);
        var swell: f32 = sin(11.7 * r - 3.0 * t + 0.56 * chop);
        var ripple: f32 = 0.47 * chop + swell;
        var attenuation: f32 = 0.33 + 0.21 * chop + 0.19 * bell(r);
        // A reflection begins at the surface, so a branch in front stays intact.
        var mirror: vec3f = vec3f(wave.x, 0.0, wave.y);
        var bounce: vec3f = normalize(vec3f(rd.x + 0.028 * chop, -rd.y + 0.061 * ripple, rd.z));
        var reflected: vec4f = traceCrown(mirror, bounce, sky, 99.0, t);
        var light: f32 = crest(cos(24.0 * r + 0.81 * chop - 6.0 * t));
        var water: vec3f = pigment(0.296) * (0.069 + 0.09 * swell + 0.057 * chop);
        water += pigment(0.131) * (0.47 + treble) * light * bell(1.38 * r);
        water += pigment(0.073) * (0.021 + 0.13 * crest(chop)) * bell(2.1 * wave.x);
        var shore: f32 = 1.0 - smoothstep(-0.12, 1.82, wave.y);
        // The direct ray missed the wood. Its glow lies in front of the water.
        col = mix(sky, mix(water, reflected.rgb, attenuation), shore) + (front.rgb - sky);
        col += pigment(0.156) * 0.24 * bell(14.0 * (p.y + 0.317)) * shore;
    }
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`},vjRootMemoryBranches:{glsl:`#version 300 es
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

vec3 turn(vec3 q, float yaw, float pitch) {
    vec2 v = rot(q.xz, yaw);
    return vec3(v.x, rot(vec2(q.y, v.y), pitch));
}

// Store each branch's centre, axis and bud once per frame. A single
// row keeps integer addressing identical on both renderers.
void main() {
    int x = int(gl_FragCoord.x);
    int i = 1 + x / 3;
    float t = TAU * fract(time + phase);
    // The same low bits choose a common path to the parent joint.
    int address = i;
    vec3 root = vec3(0.0);
    vec3 axis = vec3(0.0, 1.0, 0.0);
    float size = 0.437;
    float k = 0.0;
    for (int j = 0; j < 6; j++) {
        if (address <= 1) { break; }
        root += axis * size;
        float side = 2.0 * float(address % 2) - 1.0;
        vec3 branch = vec3(rot(axis.xy, side * (0.784 + 0.163 * bass + 0.181 * sin(t + k))), axis.z);
        vec2 az = rot(branch.xz, 0.97 + 0.29 * cos(t + k + side));
        axis = vec3(az.x, branch.y, az.y);
        size = (0.689 + 0.073 * sin(2.0 * t - 1.31 * k + side)) * exp(-0.267 * k);
        address = address / 2;
        k += 1.0;
    }
    vec3 pos = root + axis * size * 0.5;
    float yaw = t + 0.36 * mid;
    vec3 a = turn(axis, yaw, 0.0);
    vec3 centre = turn(pos, yaw, 0.0);
    vec3 end = centre + a * size * 0.5;
    float pulse = 0.51 + 0.41 * cos(5.0 * end.y - 3.0 * t + end.x);
    vec4 result = vec4(centre, size);
    if (x % 3 == 1) { result = vec4(a, k); }
    if (x % 3 == 2) { result = vec4(end, pulse); }
    fragColor = result;
}
`,wgsl:`@group(0) @binding(0) var<uniform> time: f32;
@group(0) @binding(1) var<uniform> phase: f32;
@group(0) @binding(2) var<uniform> bass: f32;
@group(0) @binding(3) var<uniform> mid: f32;

const TAU: f32 = 6.28318530718;

fn rot(v: vec2f, a: f32) -> vec2f {
    return cos(a) * v + sin(a) * vec2f(-v.y, v.x);
}

fn turn(q: vec3f, yaw: f32, pitch: f32) -> vec3f {
    var v: vec2f = rot(q.xz, yaw);
    return vec3f(v.x, rot(vec2f(q.y, v.y), pitch));
}

// Store each branch's centre, axis and bud once per frame. A single
// row keeps integer addressing identical on both renderers.
@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var x: i32 = i32(position.x);
    var i: i32 = 1 + x / 3;
    var t: f32 = TAU * fract(time + phase);
    // The same low bits choose a common path to the parent joint.
    var address: i32 = i;
    var root: vec3f = vec3f(0.0);
    var axis: vec3f = vec3f(0.0, 1.0, 0.0);
    var size: f32 = 0.437;
    var k: f32 = 0.0;
    for (var j: i32 = 0; j < 6; j++) {
        if (address <= 1) { break; }
        root += axis * size;
        var side: f32 = 2.0 * f32(address % 2) - 1.0;
        var branch: vec3f = vec3f(rot(axis.xy, side * (0.784 + 0.163 * bass + 0.181 * sin(t + k))), axis.z);
        var az: vec2f = rot(branch.xz, 0.97 + 0.29 * cos(t + k + side));
        axis = vec3f(az.x, branch.y, az.y);
        size = (0.689 + 0.073 * sin(2.0 * t - 1.31 * k + side)) * exp(-0.267 * k);
        address = address / 2;
        k += 1.0;
    }
    var pos: vec3f = root + axis * size * 0.5;
    var yaw: f32 = t + 0.36 * mid;
    var a: vec3f = turn(axis, yaw, 0.0);
    var centre: vec3f = turn(pos, yaw, 0.0);
    var end: vec3f = centre + a * size * 0.5;
    var pulse: f32 = 0.51 + 0.41 * cos(5.0 * end.y - 3.0 * t + end.x);
    var result: vec4f = vec4f(centre, size);
    if (x % 3 == 1) { result = vec4f(a, k); }
    if (x % 3 == 2) { result = vec4f(end, pulse); }
    return result;
}
`}},o=null;if(t&&Object.keys(a).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(a))t.shaders[i]={...n}}t&&o&&(t.help=o);var v="vj/rootMemory",d="vj",u="rootMemory",p=t;export{p as default,v as effectId,u as effectName,o as help,d as namespace};
