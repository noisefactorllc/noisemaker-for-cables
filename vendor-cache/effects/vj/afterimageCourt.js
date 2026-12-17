/* vj/afterimageCourt */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Afterimage Court",func:"afterimageCourt",namespace:"vj",description:"A staircase of luminous frames twists into the distance. Bass raises each opening and mids turn the deeper frames further.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.29,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjAfterimageCourt",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

afterimageCourt(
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
`},vjAfterimageCourt:{glsl:`#version 300 es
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

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    // A staggered stair runs along the walls. Paired ghost edges trail each landing.
    float advance = (14.0 * t + 1.54 * sin(3.0 * t)) / TAU;
    vec2 pivot = vec2(0.21 * sin(2.0 * t), 0.152 * cos(2.0 * t));
    vec2 eye = p - pivot;
    float lamp = bell(6.1 * eye.x) * bell(8.7 * eye.y);
    col = pigment(0.345) * (0.062 + 0.51 * lamp);
    col += (pigment(0.194) + vec3(0.13)) * bell(31.0 * eye.x) * bell(6.2 * eye.y);
    // Project a staggered bank of inset galleries down the sides of the shaft.
    vec2 shaft = rot(eye, 0.44 * sin(2.0 * t));
    float distanceToSide = max(0.051, max(abs(shaft.x), 1.55 * abs(shaft.y)));
    float along = mix(shaft.x, shaft.y, step(1.55 * abs(shaft.y), abs(shaft.x))) / distanceToSide;
    vec2 stories = vec2(along * 12.6, -log(distanceToSide) * 5.93 + advance);
    stories.x += 0.5 * (floor(stories.y) - 2.0 * floor(0.5 * stories.y));
    vec2 panels = abs(fract(stories) - vec2(0.5));
    float lampId = seedAt(floor(stories) + vec2(0.0, 0.0 - 14.0 * floor(floor(stories.y) / 14.0)));
    float wall = max(panels.x, panels.y * 0.92);
    float gleam = bell(6.0 * (along - 0.59 * sin(2.0 * t)));
    col += pigment(0.362) * (0.024 + 0.23 * bell(22.0 * (wall - 0.424))) * (0.4 + gleam);
    col += pigment(-0.031) * smoothstep(0.59, 0.99, lampId) * (1.0 - smoothstep(0.17, 0.37, wall)) * (0.52 + mid + gleam);
    for (int i = 0; i < 7; i++) {
        float z = (6.0 - float(i) + fract(-advance)) / 7.0;
        float gate = smoothstep(0.0, 0.133, z) * (1.0 - smoothstep(0.792, 1.0, z));
        float hinge = cos(0.5 * TAU * (7.0 * z + advance));
        float turn = 0.44 * sin(2.0 * t + 4.0 * z) + (0.63 + 0.6 * mid) * z;
        vec2 stair = vec2(0.33 * sin(3.0 * t - 8.0 * z), 0.19 * cos(2.0 * t + 7.0 * z));
        vec2 view = rot(eye,turn);
        vec2 tilt = vec2(0.36 * sin(1.03 + t + z * 5.4),0.17 * cos(2.0 * t - z * 4.8));
        float denom = max(0.48,1.0 + dot(tilt,view));
        vec2 q = view * exp(4.52 * z - 1.51) / denom - stair;
        vec2 rear = q + (view + tilt) * 0.246 / denom;
        float rise = 0.5 + 0.5 * sin(3.0 * t - 12.0 * z);
        vec2 size = vec2(1.02 + 0.118 * hinge, 0.618 + 0.095 * rise + 0.096 * bass);
        float d = box(q, size) - 0.021;
        float lit = 3.4 * q.x + 3.0 * q.y - 3.0 * t;
        float tint = 0.254 + 0.19 * hinge;
        float chase = ridge(cos(lit));
        float band = 1.0 - smoothstep(0.044, 0.066, abs(d));
        vec3 frame = pigment(tint) * band * (0.31 + 0.52 * chase);
        frame += enamel(d + 0.046, 0.014, tint, lit);
        float endD = box(rear,size) - 0.021;
        float bound = max(min(d,endD) - 0.058,-max(d,endD) - 0.058);
        float depth = clamp((abs(d) - 0.058) / max(abs(endD - d),0.00001),0.0,1.0);
        vec2 hit = mix(q,rear,depth);
        float alongRail = mix(hit.x,hit.y,step(abs(hit.y) - size.y,abs(hit.x) - size.x));
        float flutes = bell(14.6 * cell(5.2 * alongRail));
        float lampRail = bell(24.0 * (depth - 0.73));
        float inside = 1.0 - smoothstep(-0.004,0.006,bound);
        vec3 reveal = pigment(tint + 0.185) * (0.087 + 0.29 * flutes + 0.43 * chase) * (1.0 - depth * 0.73);
        reveal += pigment(tint - 0.13) * lampRail * (0.89 + 1.61 * chase);
        frame += reveal * inside * (1.0 - band);
        float trail = endD - 0.071;
        frame += neon(trail, 0.009, tint + 0.24) * (0.23 + 0.47 * chase);
        frame += neon(d - 0.04, 0.006, 0.181) * (0.34 + chase);
        vec2 joint = rot(abs(q) - size, 0.48 * hinge * sin(3.0 * t + 6.0 * z));
        float clasp = box(joint, vec2(0.098, 0.068)) - 0.018;
        frame *= smoothstep(-0.022, 0.0, clasp);
        frame += enamel(clasp, 0.023, 0.54, lit) * 0.71;
        frame += neon(box(joint, vec2(0.044, 0.012)), 0.007, 0.163) * (0.52 + 0.75 * treble);
        float tread = box(vec2(cell(q.x * 6.0) / 6.0, abs(q.y) - size.y - 0.124), vec2(0.036, 0.014 + 0.044 * rise));
        frame += neon(tread, 0.008, 0.141) * (1.0 - smoothstep(0.74, 0.91, abs(q.x))) * (0.35 + treble);
        vec2 sleeve = abs(q) - size;
        float ledge = max(abs(sleeve.x - 0.112) - 0.044, abs(q.y) - 0.46);
        float louver = cos(49.0 * q.y - 3.0 * t * hinge);
        float cut = max(ledge, 0.049 * louver);
        frame += pigment(tint) * (0.14 + 0.57 * chase) * (1.0 - smoothstep(-0.003, 0.008, cut));
        frame += neon(cut, 0.005, tint - 0.137) * (0.17 + 0.32 * chase);
        float etching = ridge(cos(62.0 * q.y + 61.0 * q.x));
        frame += pigment(0.237) * etching * 0.35 * band;
        float mask = max(inside,1.0 - smoothstep(0.063, 0.122, min(abs(d), clasp)));
        col *= 1.0 - gate * mask * 0.975;
        col += gate * (1.19 - z) * frame;
        if (z < 0.76) {
            // Keep the same glint on each passing layer when the stack recycles.
            float layerNo = floor(fract((7.0 * z + advance + 0.25) / 14.0) * 14.0);
            vec2 dustGrid = q * 5.6 + 0.18 * vec2(cos(t + layerNo), sin(2.0 * t - layerNo));
            vec3 tileSeed = vec3(floor(dustGrid), layerNo);
            vec3 flicker = fract(tileSeed * vec3(0.195, 0.287, 0.417) + vec3(0.359, 0.73, 0.26));
            flicker = fract((flicker.xxy + flicker.yzz) * (flicker.zyx + vec3(8.17, 5.9, 12.4)));
            vec2 speck = fract(dustGrid) - vec2(0.18) - 0.64 * flicker.xy;
            float radiusDust = 0.038 * (0.43 + 0.86 * flicker.z);
            float blur = length(fwidth(dustGrid)) * 0.48 + 0.027 * bell(9.0 * (z - 0.13));
            float profile = (max(abs(speck.x), abs(speck.y))) / (radiusDust + blur);
            float coverDust = (1.0 - smoothstep(0.43, 1.25, profile)) * radiusDust / (radiusDust + blur);
            float twinkle = smoothstep(0.62, 0.969, flicker.z) * (0.32 + 0.68 * ridge(cos(3.0 * t + 8.0 * flicker.x)));
            col += (pigment(0.165) + vec3(0.39)) * gate * coverDust * twinkle * (0.65 + treble) * (1.0 - smoothstep(0.46, 0.76, z));
        }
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

fn box(v: vec2f, extent: vec2f) -> f32 {
    var q: vec2f = abs(v) - extent;
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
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

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    // A staggered stair runs along the walls. Paired ghost edges trail each landing.
    var advance: f32 = (14.0 * t + 1.54 * sin(3.0 * t)) / TAU;
    var pivot: vec2f = vec2f(0.21 * sin(2.0 * t), 0.152 * cos(2.0 * t));
    var eye: vec2f = p - pivot;
    var lamp: f32 = bell(6.1 * eye.x) * bell(8.7 * eye.y);
    col = pigment(0.345) * (0.062 + 0.51 * lamp);
    col += (pigment(0.194) + vec3f(0.13)) * bell(31.0 * eye.x) * bell(6.2 * eye.y);
    // Project a staggered bank of inset galleries down the sides of the shaft.
    var shaft: vec2f = rot(eye, 0.44 * sin(2.0 * t));
    var distanceToSide: f32 = max(0.051, max(abs(shaft.x), 1.55 * abs(shaft.y)));
    var along: f32 = mix(shaft.x, shaft.y, step(1.55 * abs(shaft.y), abs(shaft.x))) / distanceToSide;
    var stories: vec2f = vec2f(along * 12.6, -log(distanceToSide) * 5.93 + advance);
    stories.x += 0.5 * (floor(stories.y) - 2.0 * floor(0.5 * stories.y));
    var panels: vec2f = abs(fract(stories) - vec2f(0.5));
    var lampId: f32 = seedAt(floor(stories) + vec2f(0.0, 0.0 - 14.0 * floor(floor(stories.y) / 14.0)));
    var wall: f32 = max(panels.x, panels.y * 0.92);
    var gleam: f32 = bell(6.0 * (along - 0.59 * sin(2.0 * t)));
    col += pigment(0.362) * (0.024 + 0.23 * bell(22.0 * (wall - 0.424))) * (0.4 + gleam);
    col += pigment(-0.031) * smoothstep(0.59, 0.99, lampId) * (1.0 - smoothstep(0.17, 0.37, wall)) * (0.52 + mid + gleam);
    for (var i: i32 = 0; i < 7; i++) {
        var z: f32 = (6.0 - f32(i) + fract(-advance)) / 7.0;
        var gate: f32 = smoothstep(0.0, 0.133, z) * (1.0 - smoothstep(0.792, 1.0, z));
        var hinge: f32 = cos(0.5 * TAU * (7.0 * z + advance));
        var turn: f32 = 0.44 * sin(2.0 * t + 4.0 * z) + (0.63 + 0.6 * mid) * z;
        var stair: vec2f = vec2f(0.33 * sin(3.0 * t - 8.0 * z), 0.19 * cos(2.0 * t + 7.0 * z));
        var view: vec2f = rot(eye,turn);
        var tilt: vec2f = vec2f(0.36 * sin(1.03 + t + z * 5.4),0.17 * cos(2.0 * t - z * 4.8));
        var denom: f32 = max(0.48,1.0 + dot(tilt,view));
        var q: vec2f = view * exp(4.52 * z - 1.51) / denom - stair;
        var rear: vec2f = q + (view + tilt) * 0.246 / denom;
        var rise: f32 = 0.5 + 0.5 * sin(3.0 * t - 12.0 * z);
        var size: vec2f = vec2f(1.02 + 0.118 * hinge, 0.618 + 0.095 * rise + 0.096 * bass);
        var d: f32 = box(q, size) - 0.021;
        var lit: f32 = 3.4 * q.x + 3.0 * q.y - 3.0 * t;
        var tint: f32 = 0.254 + 0.19 * hinge;
        var chase: f32 = ridge(cos(lit));
        var band: f32 = 1.0 - smoothstep(0.044, 0.066, abs(d));
        var frame: vec3f = pigment(tint) * band * (0.31 + 0.52 * chase);
        frame += enamel(d + 0.046, 0.014, tint, lit);
        var endD: f32 = box(rear,size) - 0.021;
        var bound: f32 = max(min(d,endD) - 0.058,-max(d,endD) - 0.058);
        var depth: f32 = clamp((abs(d) - 0.058) / max(abs(endD - d),0.00001),0.0,1.0);
        var hit: vec2f = mix(q,rear,depth);
        var alongRail: f32 = mix(hit.x,hit.y,step(abs(hit.y) - size.y,abs(hit.x) - size.x));
        var flutes: f32 = bell(14.6 * cell(5.2 * alongRail));
        var lampRail: f32 = bell(24.0 * (depth - 0.73));
        var inside: f32 = 1.0 - smoothstep(-0.004,0.006,bound);
        var reveal: vec3f = pigment(tint + 0.185) * (0.087 + 0.29 * flutes + 0.43 * chase) * (1.0 - depth * 0.73);
        reveal += pigment(tint - 0.13) * lampRail * (0.89 + 1.61 * chase);
        frame += reveal * inside * (1.0 - band);
        var trail: f32 = endD - 0.071;
        frame += neon(trail, 0.009, tint + 0.24) * (0.23 + 0.47 * chase);
        frame += neon(d - 0.04, 0.006, 0.181) * (0.34 + chase);
        var joint: vec2f = rot(abs(q) - size, 0.48 * hinge * sin(3.0 * t + 6.0 * z));
        var clasp: f32 = box(joint, vec2f(0.098, 0.068)) - 0.018;
        frame *= smoothstep(-0.022, 0.0, clasp);
        frame += enamel(clasp, 0.023, 0.54, lit) * 0.71;
        frame += neon(box(joint, vec2f(0.044, 0.012)), 0.007, 0.163) * (0.52 + 0.75 * treble);
        var tread: f32 = box(vec2f(cell(q.x * 6.0) / 6.0, abs(q.y) - size.y - 0.124), vec2f(0.036, 0.014 + 0.044 * rise));
        frame += neon(tread, 0.008, 0.141) * (1.0 - smoothstep(0.74, 0.91, abs(q.x))) * (0.35 + treble);
        var sleeve: vec2f = abs(q) - size;
        var ledge: f32 = max(abs(sleeve.x - 0.112) - 0.044, abs(q.y) - 0.46);
        var louver: f32 = cos(49.0 * q.y - 3.0 * t * hinge);
        var cut: f32 = max(ledge, 0.049 * louver);
        frame += pigment(tint) * (0.14 + 0.57 * chase) * (1.0 - smoothstep(-0.003, 0.008, cut));
        frame += neon(cut, 0.005, tint - 0.137) * (0.17 + 0.32 * chase);
        var etching: f32 = ridge(cos(62.0 * q.y + 61.0 * q.x));
        frame += pigment(0.237) * etching * 0.35 * band;
        var mask: f32 = max(inside,1.0 - smoothstep(0.063, 0.122, min(abs(d), clasp)));
        col *= 1.0 - gate * mask * 0.975;
        col += gate * (1.19 - z) * frame;
        if (z < 0.76) {
            // Keep the same glint on each passing layer when the stack recycles.
            var layerNo: f32 = floor(fract((7.0 * z + advance + 0.25) / 14.0) * 14.0);
            var dustGrid: vec2f = q * 5.6 + 0.18 * vec2f(cos(t + layerNo), sin(2.0 * t - layerNo));
            var tileSeed: vec3f = vec3f(floor(dustGrid), layerNo);
            var flicker: vec3f = fract(tileSeed * vec3f(0.195, 0.287, 0.417) + vec3f(0.359, 0.73, 0.26));
            flicker = fract((flicker.xxy + flicker.yzz) * (flicker.zyx + vec3f(8.17, 5.9, 12.4)));
            var speck: vec2f = fract(dustGrid) - vec2f(0.18) - 0.64 * flicker.xy;
            var radiusDust: f32 = 0.038 * (0.43 + 0.86 * flicker.z);
            var blur: f32 = length(fwidth(dustGrid)) * 0.48 + 0.027 * bell(9.0 * (z - 0.13));
            var profile: f32 = (max(abs(speck.x), abs(speck.y))) / (radiusDust + blur);
            var coverDust: f32 = (1.0 - smoothstep(0.43, 1.25, profile)) * radiusDust / (radiusDust + blur);
            var twinkle: f32 = smoothstep(0.62, 0.969, flicker.z) * (0.32 + 0.68 * ridge(cos(3.0 * t + 8.0 * flicker.x)));
            col += (pigment(0.165) + vec3f(0.39)) * gate * coverDust * twinkle * (0.65 + treble) * (1.0 - smoothstep(0.46, 0.76, z));
        }
    }

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(r))t.shaders[a]={...n}}t&&o&&(t.help=o);var v="vj/afterimageCourt",d="vj",m="afterimageCourt",u=t;export{u as default,v as effectId,m as effectName,o as help,d as namespace};
