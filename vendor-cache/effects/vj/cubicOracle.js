/* vj/cubicOracle */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Cubic Oracle",func:"cubicOracle",namespace:"vj",description:"A cube pierced by nested square tunnels tumbles above a city. Bass widens the tunnels and mids tilt the cube.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba32f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjCubicOracle",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

cubicOracle(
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
`},vjCubicOracle:{glsl:`#version 300 es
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
    vec3 q = vec3(rot(point.xy, 0.41 * sin(4.0 * t) + 0.6 * mid + 0.19), point.z);
    q = vec3(q.x, rot(q.yz, 2.0 * t + 0.48));
    q = vec3(rot(q.xz, 0.61 * sin(3.0 * t)), q.y);
    vec3 a = abs(q);
    float d = max(max(a.x, a.y), a.z) - 0.665;
    float s = 1.0;
    for (int j = 0; j < 2; j++) {
        vec3 v = abs(fract(q * (s / 1.33) + vec3(0.5)) - vec3(0.5));
        float crossCut = min(max(v.x, v.y), min(max(v.y, v.z), max(v.z, v.x)));
        float aperture = 0.203 + 0.059 * bass + 0.088 * sin(4.0 * t + 2.36 * float(j));
        d = max(d, (aperture - crossCut) * 1.33 / s);
        s *= 3.0;
    }
    d -= 0.016;
    float stripe = a.x + a.y + a.z - max(max(a.x, a.y), a.z);
    return vec2(d, stripe);
}

// Integer cell IDs keep the same lights in view when the camera reverses.
float seedAt(vec2 id) {
    uint x = uint(int(id.x)) * 1597334677u + uint(int(id.y)) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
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

    vec2 drift = vec2(0.34 * sin(2.0 * t), 0.04 * cos(3.0 * t));
    p -= drift;
    float lens = 2.42 + 0.25 * sin(4.0 * t);
    vec3 ray = normalize(vec3(p, -lens));
    vec3 origin = vec3(0.0, 0.0, 3.55);
    float reach = 1.47;
    float aim = -dot(origin, ray);
    float entry = reach * reach - dot(origin, origin) + aim * aim;
    float travel = aim - sqrt(max(0.0, entry));
    float cone = 1.0 / (lens * zoom * resolution.y);
    float closest = 1.0;
    float gapPixels = 1.55;
    float surfaceTravel = travel;
    vec2 surfaceHit = vec2(1.0);
    vec3 pos = origin;
    vec2 hit = vec2(1.0);
    for (int i = 0; i < 66; i++) {
        if (entry < 0.0) { break; }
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
    // Perspective light boxes sweep past the aperture.
    vec2 room = rot(p + drift * 0.58, 0.25 * sin(3.0 * t) + 0.2 * mid);
    vec2 walls = abs(room) * vec2(0.72, 1.0);
    float edge = max(walls.x, walls.y);
    float lane = min(walls.x, walls.y) / max(edge, 0.1);
    float frame = cell(3.2 * log(0.38 + edge) - 3.0 * t / TAU);
    float pulse = bell(10.0 * frame) + 0.48 * bell(23.0 * (frame - 0.139));
    float rails = bell(13.0 * cell(lane * 4.0)) * smoothstep(0.18, 0.6, edge);
    col = pigment(0.43) * (0.087 + 0.48 * pulse + 0.27 * rails);
    col += pigment(0.23) * (0.09 + 0.86 * glow) * (pulse * rails + bell(2.8 * edge));
    col += pigment(0.06) * (0.023 + 0.29 * glow) * bell(closest * 15.0) * smoothstep(0.0, 0.24, entry);
    // A tilted city block rotates inside a sunlit freight bay.
    vec2 yard = vista + vec2(0.18 * sin(t), 0.357);
    float smog = sin(28.0 * yard.y + 1.54 * sin(4.68 * yard.x + t));
    float sun = length(yard - vec2(-0.81 + 0.21 * sin(t), 0.689));
    vec3 factory = pigment(-0.171) * (0.39 + 0.14 * smog + 1.78 * bell(2.4 * sun));
    factory += vec3(1.61, 0.86, 0.31) * (1.0 - smoothstep(0.187, 0.193, sun));
    factory = district(factory, yard, t, -0.196, 14.0, 1.04);
    factory = tessellate(factory, vista + vec2(0.0, 0.407), t, -0.079, drift.x);
    col = 0.18 * col + factory;
    float cubeShadow = length(vec2(vista.x - drift.x, 4.87 * (vista.y + 0.842)));
    col *= 1.0 - 0.81 * bell(1.41 * cubeShadow);
    col += pigment(-0.194) * (0.13 + 0.41 * ridge(cos(3.0 * t))) * bell(16.7 * (cubeShadow - 0.64));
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
        float s = v.x - v.z + v.y;
        float contact = clamp(0.6 * field(pos + 0.06 * n, t).x / 0.06
            + 0.4 * field(pos + 0.19 * n, t).x / 0.19, 0.0, 1.0);
        vec3 key = normalize(vec3(-0.55 + 0.82 * cos(3.0 * t), 0.57 + 0.24 * sin(4.0 * t), 0.48));
        float diffuse = clamp(dot(n, key), 0.0, 1.0);
        float sheen = bell(8.0 * (s - 0.38 - 0.41 * sin(3.0 * t))) + 0.56 * bell(12.0 * (v.y + 0.48));
        float specular = ridge(max(dot(v, key), 0.0));
        float cut = cell(2.13 * hit.y - 3.0 * t / TAU);
        float line = bell(cut / (0.019 + 0.048 * treble + 3.4 * pixel));
        float shade = smoothstep(-0.97, 0.64, pos.z);
        float tint = 0.097 * s + 0.072 * sin(3.0 * t) + 0.16 * abs(n.y);
        col = pigment(tint) * (0.19 + 0.78 * diffuse + 1.74 * sheen);
        col += pigment(tint + 0.25 + 0.06 * s) * (1.91 * rim * rim + (1.58 + 1.39 * treble) * line);
        col += vec3(1.86 * specular * specular + 0.48 * sheen * sheen + 0.26 * line * line);
        // Split the reflected light at grazing angles. Keep the recesses dark.
        float fresnel = 0.05 + 0.95 * rim * rim * rim * rim;
        float horizonLight = v.y + 0.13 * v.x + 0.18 * sin(2.0 * t) + 0.16 * pos.y;
        float aperture = 0.026 + 3.7 * pixel;
        vec3 dispersion = (vec3(horizonLight) + vec3(-0.022, 0.0, 0.031) * rim) / aperture;
        vec3 skylight = vec3(1.0) / (vec3(1.0) + dispersion * dispersion);
        float stripFlash = bell((v.x + 0.37 * v.z - 0.18) / aperture) * smoothstep(-0.39, 0.11, v.y);
        col *= 0.460 + 0.22 * diffuse;
        col += 0.930 * (0.47 + 1.9 * fresnel) * (skylight + pigment(tint + 0.125) * (2.81 * stripFlash + 0.25 * sheen));
        float tile = cell(5.0 * hit.y);
        float scan = bell(22.0 * tile) * (0.31 + 1.41 * ridge(cos(9.0 * pos.z + 6.0 * t)));
        col += pigment(0.31) * scan * (0.84 + treble);
        col *= 0.38 + 0.62 * smoothstep(0.49, 0.86, radius);
        // Angle-cut tiled cladding has inset luminous sockets.
        vec3 panel = vec3(rot(pos.xy, 0.41 * sin(4.0 * t) + 0.6 * mid + 0.19), pos.z);
        panel = vec3(panel.x, rot(panel.yz, 2.0 * t + 0.48));
        panel = vec3(rot(panel.xz, 0.61 * sin(3.0 * t)), panel.y);
        vec3 grid = abs(fract(panel * 6.767 + vec3(0.5)) - vec3(0.5));
        float bevel = max(grid.x, max(grid.y, grid.z));
        float tracery = bell((bevel - 0.411) / (0.034 + 7.0 * pixel));
        float port = bell((length(grid) - 0.246) / (0.035 + 7.0 * pixel));
        float blink = ridge(cos(23.0 * hit.y - 7.0 * t));
        col *= 1.0 - 0.61 * tracery;
        col += pigment(0.621) * (0.15 + 2.6 * blink) * (0.43 * tracery + port);
        col *= (0.21 + 0.91 * shade) * (0.32 + 0.92 * contact) * (0.8 + 0.62 * glow);
        col *= 0.48 + 0.47 * blink;
        col += pigment(-0.178) * (0.84 * tracery + 0.56 * port) * (0.58 + diffuse);
        col = mix(haze, col * 0.72, coverage);
    }

    float truck = 0.211 * cos(t);
    float railX = abs(vista.x + truck);
    float slope = railX + 0.27 * vista.y;
    float gap = 1.571 - slope;
    float entryZ = clamp((gap - 0.074) / max(0.12, slope), 0.0, 0.104);
    float sideY = vista.y * (1.0 + entryZ);
    float sideD = max(gap - 0.074 - 0.104 * slope, -gap - 0.074);
    float girder = abs(gap) - 0.074;
    float strut = max(girder, abs(fract(4.2 * vista.y) - 0.5) - 0.47);
    float rail = bell(139.0 * (entryZ - 0.083)) + bell(131.0 * (entryZ - 0.01));
    float flange = abs(fract(4.2 * sideY) - 0.5);
    vec3 oxidized = pigment(-0.123) * (0.057 + 0.16 * rail + 0.085 * flange);
    oxidized += pigment(0.089) * (0.14 + 1.12 * ridge(cos(sideY * 7.9 + 3.0 * t))) * bell(108.0 * (entryZ - 0.041));
    col = mix(col, oxidized, 1.0 - smoothstep(-0.003,0.004,sideD));
    float rivet = bell(115.0 * length(vec2(girder + 0.031, 0.237 * (fract(4.2 * vista.y) - 0.5))));
    float guide = bell(174.0 * (girder + 0.017));
    vec3 iron = pigment(-0.133) * (0.026 + 0.43 * bell(112.0 * strut));
    iron += pigment(-0.141) * ((0.51 + 1.43 * ridge(cos(12.0 * vista.y + t * 3.0))) * rivet + 0.28 * guide);
    col = mix(col, iron, 1.0 - smoothstep(-0.003, 0.004, strut));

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
    var q: vec3f = vec3f(rot(point.xy, 0.41 * sin(4.0 * t) + 0.6 * mid + 0.19), point.z);
    q = vec3f(q.x, rot(q.yz, 2.0 * t + 0.48));
    q = vec3f(rot(q.xz, 0.61 * sin(3.0 * t)), q.y);
    var a: vec3f = abs(q);
    var d: f32 = max(max(a.x, a.y), a.z) - 0.665;
    var s: f32 = 1.0;
    for (var j: i32 = 0; j < 2; j++) {
        var v: vec3f = abs(fract(q * (s / 1.33) + vec3f(0.5)) - vec3f(0.5));
        var crossCut: f32 = min(max(v.x, v.y), min(max(v.y, v.z), max(v.z, v.x)));
        var aperture: f32 = 0.203 + 0.059 * bass + 0.088 * sin(4.0 * t + 2.36 * f32(j));
        d = max(d, (aperture - crossCut) * 1.33 / s);
        s *= 3.0;
    }
    d -= 0.016;
    var stripe: f32 = a.x + a.y + a.z - max(max(a.x, a.y), a.z);
    return vec2f(d, stripe);
}

// Integer cell IDs keep the same lights in view when the camera reverses.
fn seedAt(id: vec2f) -> f32 {
    var x: u32 = u32(i32(id.x)) * 1597334677u + u32(i32(id.y)) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return f32((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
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

    var drift: vec2f = vec2f(0.34 * sin(2.0 * t), 0.04 * cos(3.0 * t));
    p -= drift;
    var lens: f32 = 2.42 + 0.25 * sin(4.0 * t);
    var ray: vec3f = normalize(vec3f(p, -lens));
    var origin: vec3f = vec3f(0.0, 0.0, 3.55);
    var reach: f32 = 1.47;
    var aim: f32 = -dot(origin, ray);
    var entry: f32 = reach * reach - dot(origin, origin) + aim * aim;
    var travel: f32 = aim - sqrt(max(0.0, entry));
    var cone: f32 = 1.0 / (lens * zoom * resolution.y);
    var closest: f32 = 1.0;
    var gapPixels: f32 = 1.55;
    var surfaceTravel: f32 = travel;
    var surfaceHit: vec2f = vec2f(1.0);
    var pos: vec3f = origin;
    var hit: vec2f = vec2f(1.0);
    for (var i: i32 = 0; i < 66; i++) {
        if (entry < 0.0) { break; }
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
    // Perspective light boxes sweep past the aperture.
    var room: vec2f = rot(p + drift * 0.58, 0.25 * sin(3.0 * t) + 0.2 * mid);
    var walls: vec2f = abs(room) * vec2f(0.72, 1.0);
    var edge: f32 = max(walls.x, walls.y);
    var lane: f32 = min(walls.x, walls.y) / max(edge, 0.1);
    var frame: f32 = cell(3.2 * log(0.38 + edge) - 3.0 * t / TAU);
    var pulse: f32 = bell(10.0 * frame) + 0.48 * bell(23.0 * (frame - 0.139));
    var rails: f32 = bell(13.0 * cell(lane * 4.0)) * smoothstep(0.18, 0.6, edge);
    col = pigment(0.43) * (0.087 + 0.48 * pulse + 0.27 * rails);
    col += pigment(0.23) * (0.09 + 0.86 * glow) * (pulse * rails + bell(2.8 * edge));
    col += pigment(0.06) * (0.023 + 0.29 * glow) * bell(closest * 15.0) * smoothstep(0.0, 0.24, entry);
    // A tilted city block rotates inside a sunlit freight bay.
    var yard: vec2f = vista + vec2f(0.18 * sin(t), 0.357);
    var smog: f32 = sin(28.0 * yard.y + 1.54 * sin(4.68 * yard.x + t));
    var sun: f32 = length(yard - vec2f(-0.81 + 0.21 * sin(t), 0.689));
    var factory: vec3f = pigment(-0.171) * (0.39 + 0.14 * smog + 1.78 * bell(2.4 * sun));
    factory += vec3f(1.61, 0.86, 0.31) * (1.0 - smoothstep(0.187, 0.193, sun));
    factory = district(factory, yard, t, -0.196, 14.0, 1.04);
    factory = tessellate(factory, vista + vec2f(0.0, 0.407), t, -0.079, drift.x);
    col = 0.18 * col + factory;
    var cubeShadow: f32 = length(vec2f(vista.x - drift.x, 4.87 * (vista.y + 0.842)));
    col *= 1.0 - 0.81 * bell(1.41 * cubeShadow);
    col += pigment(-0.194) * (0.13 + 0.41 * ridge(cos(3.0 * t))) * bell(16.7 * (cubeShadow - 0.64));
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
        var s: f32 = v.x - v.z + v.y;
        var contact: f32 = clamp(0.6 * field(pos + 0.06 * n, t).x / 0.06
            + 0.4 * field(pos + 0.19 * n, t).x / 0.19, 0.0, 1.0);
        var key: vec3f = normalize(vec3f(-0.55 + 0.82 * cos(3.0 * t), 0.57 + 0.24 * sin(4.0 * t), 0.48));
        var diffuse: f32 = clamp(dot(n, key), 0.0, 1.0);
        var sheen: f32 = bell(8.0 * (s - 0.38 - 0.41 * sin(3.0 * t))) + 0.56 * bell(12.0 * (v.y + 0.48));
        var specular: f32 = ridge(max(dot(v, key), 0.0));
        var cut: f32 = cell(2.13 * hit.y - 3.0 * t / TAU);
        var line: f32 = bell(cut / (0.019 + 0.048 * treble + 3.4 * pixel));
        var shade: f32 = smoothstep(-0.97, 0.64, pos.z);
        var tint: f32 = 0.097 * s + 0.072 * sin(3.0 * t) + 0.16 * abs(n.y);
        col = pigment(tint) * (0.19 + 0.78 * diffuse + 1.74 * sheen);
        col += pigment(tint + 0.25 + 0.06 * s) * (1.91 * rim * rim + (1.58 + 1.39 * treble) * line);
        col += vec3f(1.86 * specular * specular + 0.48 * sheen * sheen + 0.26 * line * line);
        // Split the reflected light at grazing angles. Keep the recesses dark.
        var fresnel: f32 = 0.05 + 0.95 * rim * rim * rim * rim;
        var horizonLight: f32 = v.y + 0.13 * v.x + 0.18 * sin(2.0 * t) + 0.16 * pos.y;
        var aperture: f32 = 0.026 + 3.7 * pixel;
        var dispersion: vec3f = (vec3f(horizonLight) + vec3f(-0.022, 0.0, 0.031) * rim) / aperture;
        var skylight: vec3f = vec3f(1.0) / (vec3f(1.0) + dispersion * dispersion);
        var stripFlash: f32 = bell((v.x + 0.37 * v.z - 0.18) / aperture) * smoothstep(-0.39, 0.11, v.y);
        col *= 0.460 + 0.22 * diffuse;
        col += 0.930 * (0.47 + 1.9 * fresnel) * (skylight + pigment(tint + 0.125) * (2.81 * stripFlash + 0.25 * sheen));
        var tile: f32 = cell(5.0 * hit.y);
        var scan: f32 = bell(22.0 * tile) * (0.31 + 1.41 * ridge(cos(9.0 * pos.z + 6.0 * t)));
        col += pigment(0.31) * scan * (0.84 + treble);
        col *= 0.38 + 0.62 * smoothstep(0.49, 0.86, radius);
        // Angle-cut tiled cladding has inset luminous sockets.
        var panel: vec3f = vec3f(rot(pos.xy, 0.41 * sin(4.0 * t) + 0.6 * mid + 0.19), pos.z);
        panel = vec3f(panel.x, rot(panel.yz, 2.0 * t + 0.48));
        panel = vec3f(rot(panel.xz, 0.61 * sin(3.0 * t)), panel.y);
        var grid: vec3f = abs(fract(panel * 6.767 + vec3f(0.5)) - vec3f(0.5));
        var bevel: f32 = max(grid.x, max(grid.y, grid.z));
        var tracery: f32 = bell((bevel - 0.411) / (0.034 + 7.0 * pixel));
        var port: f32 = bell((length(grid) - 0.246) / (0.035 + 7.0 * pixel));
        var blink: f32 = ridge(cos(23.0 * hit.y - 7.0 * t));
        col *= 1.0 - 0.61 * tracery;
        col += pigment(0.621) * (0.15 + 2.6 * blink) * (0.43 * tracery + port);
        col *= (0.21 + 0.91 * shade) * (0.32 + 0.92 * contact) * (0.8 + 0.62 * glow);
        col *= 0.48 + 0.47 * blink;
        col += pigment(-0.178) * (0.84 * tracery + 0.56 * port) * (0.58 + diffuse);
        col = mix(haze, col * 0.72, coverage);
    }

    var truck: f32 = 0.211 * cos(t);
    var railX: f32 = abs(vista.x + truck);
    var slope: f32 = railX + 0.27 * vista.y;
    var gap: f32 = 1.571 - slope;
    var entryZ: f32 = clamp((gap - 0.074) / max(0.12, slope), 0.0, 0.104);
    var sideY: f32 = vista.y * (1.0 + entryZ);
    var sideD: f32 = max(gap - 0.074 - 0.104 * slope, -gap - 0.074);
    var girder: f32 = abs(gap) - 0.074;
    var strut: f32 = max(girder, abs(fract(4.2 * vista.y) - 0.5) - 0.47);
    var rail: f32 = bell(139.0 * (entryZ - 0.083)) + bell(131.0 * (entryZ - 0.01));
    var flange: f32 = abs(fract(4.2 * sideY) - 0.5);
    var oxidized: vec3f = pigment(-0.123) * (0.057 + 0.16 * rail + 0.085 * flange);
    oxidized += pigment(0.089) * (0.14 + 1.12 * ridge(cos(sideY * 7.9 + 3.0 * t))) * bell(108.0 * (entryZ - 0.041));
    col = mix(col, oxidized, 1.0 - smoothstep(-0.003,0.004,sideD));
    var rivet: f32 = bell(115.0 * length(vec2f(girder + 0.031, 0.237 * (fract(4.2 * vista.y) - 0.5))));
    var guide: f32 = bell(174.0 * (girder + 0.017));
    var iron: vec3f = pigment(-0.133) * (0.026 + 0.43 * bell(112.0 * strut));
    iron += pigment(-0.141) * ((0.51 + 1.43 * ridge(cos(12.0 * vista.y + t * 3.0))) * rivet + 0.28 * guide);
    col = mix(col, iron, 1.0 - smoothstep(-0.003, 0.004, strut));

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&o&&(t.help=o);var v="vj/cubicOracle",p="vj",d="cubicOracle",m=t;export{m as default,v as effectId,d as effectName,o as help,p as namespace};
