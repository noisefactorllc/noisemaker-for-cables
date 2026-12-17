/* vj/jellyShepherd */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Jelly Shepherd",func:"jellyShepherd",namespace:"vj",description:"A translucent floating bell trails a fan of fine tentacles. Mids set the long tentacles swaying.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.736,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjJellyShepherd",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

jellyShepherd(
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
`},vjJellyShepherd:{glsl:`#version 300 es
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

float bedAt(vec2 q) {
    float wall = smoothstep(0.41, 2.16, abs(q.x + 0.34 * sin(2.31 * q.y)));
    float reef = grit(2.6 * q) + 0.57 * grit(6.9 * q);
    return (0.213 + wall + 0.12 * sin(q.x)) * (0.197 + 0.639 * reef);
}

vec3 terrain(vec3 sky, vec2 p, float t, vec3 lamp, float flash) {
    vec3 ro = vec3(0.48 * sin(t), 1.48 + 0.12 * cos(t), 0.673 * cos(t));
    vec3 ray = normalize(vec3(p.x, p.y - 0.138, 1.38));
    if (ray.y > 0.154) { return sky; }
    float d = 0.16;
    float prev = 0.0;
    float gap = 1.0;
    for (int i = 0; i < 46; i++) {
        vec3 samplePos = ro + d * ray;
        gap = samplePos.y - bedAt(samplePos.xz);
        if (gap <= 0.0 || d > 17.0) { break; }
        prev = d;
        d += clamp(0.41 * gap, 0.043 + 0.009 * d, 0.29 + 0.049 * d);
    }
    if (gap > 0.0 || d > 17.0) { return sky; }
    for (int i = 0; i < 5; i++) {
        float midD = 0.5 * (d + prev);
        vec3 q = ro + midD * ray;
        if (q.y > bedAt(q.xz)) { prev = midD; } else { d = midD; }
    }
    vec3 hit = ro + d * ray;
    float stepN = 0.009 + d * 0.0013;
    vec2 e = vec2(stepN, 0.0);
    float dx = bedAt(hit.xz + e) - bedAt(hit.xz - e);
    float dz = bedAt(hit.xz + e.yx) - bedAt(hit.xz - e.yx);
    vec3 n = normalize(vec3(-dx, 2.0 * stepN, -dz));
    vec3 sun = normalize(lamp);
    float shade = smoothstep(-0.17, 0.18, hit.y + 0.71 * sun.y - bedAt(hit.xz + 0.71 * sun.xz));
    float key = max(dot(sun, n), 0.0) * shade;
    float hot = ridge(dot(reflect(ray,n), sun));
    float rim = 1.0 - clamp(dot(n,-ray), 0.0, 1.0);
    float grain = grit(hit.xz * 19.7 + hit.yy * 3.9);
    float fissure = bell(17.0 * cell(8.1 * hit.y + 0.18 * grain + 0.31 * sin(3.1 * hit.x)));
    float polyps = smoothstep(0.57, 0.804, grain);
    float sweep = ridge(cos(1.92 * hit.x + 2.32 * hit.z + 3.0 * t));
    vec3 rock = pigment(0.84) * (0.032 + 0.176 * key + 0.126 * rim) * (0.47 + grain);
    rock += pigment(0.47) * (0.219 + 0.75 * flash) * polyps * sweep * (0.27 + fissure);
    float fog = 1.0 - exp(-0.093 * d);
    vec3 mist = 0.31 * sky + pigment(0.12) * (0.147 + 0.193 * flash);
    return mix(mix(rock, mist, fog), sky, smoothstep(8.1, 16.5, d));
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    // Refracted light and suspended motes pass behind the silhouette.
    float veil = p.x + 0.26 * p.y + 0.21 * sin(3.7 * p.y + 2.0 * t);
    float ray = 8.0 * veil + 1.1 * sin(4.5 * veil - t) - 2.0 * t;
    float shaft = ridge(cos(ray)) + 0.49 * ridge(cos(13.0 * veil + 1.76 * sin(4.5 * veil - t) - 3.0 * t + 0.6 * sin(17.0 * veil + t)));
    vec2 dust = p * 5.0 + vec2(0.34 * sin(2.0 * t + p.y), -8.0 * t / TAU);
    vec2 tile = floor(dust);
    vec2 grain = fract(vec2(tile.x, fract(tile.y * 0.125) * 8.0) * vec2(0.1977, 0.1643));
    grain += vec2(dot(grain, grain.yx + vec2(15.19)));
    float scatter = 18.0 * fract((grain.x + grain.y) * grain.y);
    vec2 mote = fract(dust) - vec2(0.5) - 0.26 * sin(vec2(scatter, 2.3 * scatter));
    float sparks = (1.0 - smoothstep(0.08, 0.237, length(mote))) * bell(length(mote) * (17.0 + 10.0 * sin(scatter))) * ridge(cos(4.0 * scatter - 2.0 * t));
    col = pigment(0.847) * (0.125 + 0.14 * shaft) * bell(1.6 * (p.y - 0.76));
    col += pigment(0.054) * (0.16 * bell(1.57 * length(p)) + (0.34 + 0.37 * treble) * sparks);

    // Sun shafts spread from a moving lens on the surface of the water.
    vec2 driftUV = p + vec2(0.21 * sin(t), -0.073 * cos(2.0 * t));
    float depthUV = max(0.15, 1.47 - p.y);
    float beamUV = (p.x - 0.79 + 0.28 * cos(t)) / depthUV;
    float mist = relief(3.7 * driftUV + 0.47 * vec2(cos(t), sin(t)));
    float shaftField = relief(vec2(6.3 * beamUV, 9.87 + 0.89 * sin(t)));
    float lensLight = smoothstep(0.472, 0.97, shaftField + 0.25 * mist) * bell(0.63 * beamUV);
    vec2 surface = vec2(4.1 * beamUV + 0.46 * cos(t), 7.24 / depthUV + 0.57 * sin(2.0 * t));
    float caustics = relief(surface + vec2(mist, shaftField));
    float laceLight = bell(16.4 * (caustics - 0.528));
    vec3 sunlight = mix(pigment(0.771), vec3(0.89, 0.95, 1.0), 0.233);
    col += sunlight * (0.09 + 1.07 * lensLight + 0.4 * mist) * bell(1.23 * depthUV);
    col += sunlight * (0.26 + 1.42 * lensLight) * laceLight * smoothstep(0.31, 1.16, p.y);
    col += pigment(0.847) * (0.26 + lensLight) * bell((mist - 0.58) * 9.2) * bell(1.8 * p.y);

    col = terrain(col, p, t, vec3(0.871 * sin(t), 1.0, 0.47), lensLight);
    float stroke = 3.0 * t + 0.66 * sin(3.0 * t);
    float surge = pulse(stroke);
    float tilt = 0.471 * cos(t) + 0.17 * sin(3.0 * t);
    vec2 centre = vec2(0.489 * sin(t) - 0.106 * cos(3.0 * t), 0.091 + 0.113 * sin(stroke));
    vec2 lens = rot(p - centre, -0.29 * cos(t));
    float span = 0.537 + 0.171 * surge + 0.113 * bass;
    float crest = 0.574 - 0.236 * surge;
    vec3 radii = vec3(span, crest, span);
    vec3 rayBell = vec3(0.0, sin(tilt), cos(tilt));
    vec3 point = vec3(lens.x, lens.y * cos(tilt), -lens.y * sin(tilt));
    vec3 scaled = point / radii;
    vec3 dir = rayBell / radii;
    float proj = dot(dir, scaled);
    float disc = proj * proj + dot(dir, dir) * (1.0 - dot(scaled,scaled));
    float nearRoot = (-proj + sqrt(max(0.0, disc))) / dot(dir,dir);
    float farRoot = (-proj - sqrt(max(0.0, disc))) / dot(dir,dir);
    float closest = -2.0;
    vec3 tentacles = vec3(0.0);
    for (int i = 0; i < 19; i++) {
        float a = TAU * float(i) / 19.0 + t;
        float height = (span * sin(a) * sin(tilt) - lens.y) / cos(tilt);
        float lengthArm = 0.831 + 0.241 * sin(3.0 * a - 2.0 * t);
        float reach = height / lengthArm;
        float wave = 8.0 * height - 5.0 * t + a;
        float roll = a + (0.71 + 0.41 * mid) * height * sin(wave);
        float drift = height * (0.224 * cos(4.1 * height - 2.0 * t) + 0.189 * mid);
        float x = drift + span * (1.0 - 0.611 * reach) * cos(roll);
        float z = span * sin(roll) - height * sin(tilt);
        float radial = lens.x - x;
        float width = (0.011 + 0.007 * sin(4.0 * a)) * (1.0 - 0.73 * reach);
        float roundZ = sqrt(max(0.0, 1.0 - radial * radial / max(0.000004, width * width)));
        float gate = smoothstep(-0.082, 0.0, height) * (1.0 - smoothstep(0.69, 1.0, reach));
        float pulseArm = ridge(cos(wave * 2.0 + a));
        vec3 fiber = pigment(0.231 + 0.18 * sin(a)) * (0.281 + 1.041 * roundZ + 0.379 * z);
        fiber += vec3(0.74 + treble) * pulseArm * roundZ;
        if (z > closest && roundZ * gate > 0.12) {
            closest = z;
            tentacles *= 0.41;
        }
        tentacles += fiber * gate * (0.41 * bell(39.0 * radial) + roundZ * 0.74);
    }
    col += tentacles;
    for (int shell = 0; shell < 2; shell++) {
        float depth = mix(farRoot,nearRoot,float(shell));
        vec3 hit = point + rayBell * depth;
        vec3 normal = normalize(hit / (radii * radii) + vec3(0.0,0.0,0.00001));
        float a = atan(hit.x,hit.z + 0.000001);
        float v = hit.y / crest;
        float rim = 0.051 * cos(13.0 * a + 0.631 * sin(stroke));
        float mask = smoothstep(-0.031, 0.024, v - rim) * smoothstep(-0.041, 0.11, disc);
        float ribs = bell(5.11 * sin(8.0 * a + 0.29 * sin(7.7 * v + stroke)));
        float hoop = bell(11.8 * (v - rim));
        float fresnel = 1.0 - abs(dot(normal,rayBell));
        float shimmer = ridge(dot(reflect(-rayBell,normal),normalize(vec3(0.37,0.89,0.27))));
        float vein = bell(9.0 * sin(11.2 * v - 3.0 * t + 0.74 * sin(8.0 * a)));
        vec3 gel = pigment(0.182 + 0.184 * v) * (0.119 + 0.83 * fresnel + 0.873 * ribs);
        gel += pigment(0.029) * (0.18 + 0.471 * vein + 0.61 * ribs) * (0.29 + surge);
        gel += vec3(0.839, 0.728, 1.29) * (hoop + 1.78 * shimmer + fresnel * fresnel * 0.53);
        col = col * (1.0 - 0.29 * mask) + gel * mask * (0.391 + 0.47 * float(shell));
    }
    // Carry linear light and coverage separately until the final resolve.
    col *= 0.86 + 0.26 * glow;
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

fn bedAt(q: vec2f) -> f32 {
    var wall: f32 = smoothstep(0.41, 2.16, abs(q.x + 0.34 * sin(2.31 * q.y)));
    var reef: f32 = grit(2.6 * q) + 0.57 * grit(6.9 * q);
    return (0.213 + wall + 0.12 * sin(q.x)) * (0.197 + 0.639 * reef);
}

fn terrain(sky: vec3f, p: vec2f, t: f32, lamp: vec3f, flash: f32) -> vec3f {
    var ro: vec3f = vec3f(0.48 * sin(t), 1.48 + 0.12 * cos(t), 0.673 * cos(t));
    var ray: vec3f = normalize(vec3f(p.x, p.y - 0.138, 1.38));
    if (ray.y > 0.154) { return sky; }
    var d: f32 = 0.16;
    var prev: f32 = 0.0;
    var gap: f32 = 1.0;
    for (var i: i32 = 0; i < 46; i++) {
        var samplePos: vec3f = ro + d * ray;
        gap = samplePos.y - bedAt(samplePos.xz);
        if (gap <= 0.0 || d > 17.0) { break; }
        prev = d;
        d += clamp(0.41 * gap, 0.043 + 0.009 * d, 0.29 + 0.049 * d);
    }
    if (gap > 0.0 || d > 17.0) { return sky; }
    for (var i: i32 = 0; i < 5; i++) {
        var midD: f32 = 0.5 * (d + prev);
        var q: vec3f = ro + midD * ray;
        if (q.y > bedAt(q.xz)) { prev = midD; } else { d = midD; }
    }
    var hit: vec3f = ro + d * ray;
    var stepN: f32 = 0.009 + d * 0.0013;
    var e: vec2f = vec2f(stepN, 0.0);
    var dx: f32 = bedAt(hit.xz + e) - bedAt(hit.xz - e);
    var dz: f32 = bedAt(hit.xz + e.yx) - bedAt(hit.xz - e.yx);
    var n: vec3f = normalize(vec3f(-dx, 2.0 * stepN, -dz));
    var sun: vec3f = normalize(lamp);
    var shade: f32 = smoothstep(-0.17, 0.18, hit.y + 0.71 * sun.y - bedAt(hit.xz + 0.71 * sun.xz));
    var key: f32 = max(dot(sun, n), 0.0) * shade;
    var hot: f32 = ridge(dot(reflect(ray,n), sun));
    var rim: f32 = 1.0 - clamp(dot(n,-ray), 0.0, 1.0);
    var grain: f32 = grit(hit.xz * 19.7 + hit.yy * 3.9);
    var fissure: f32 = bell(17.0 * cell(8.1 * hit.y + 0.18 * grain + 0.31 * sin(3.1 * hit.x)));
    var polyps: f32 = smoothstep(0.57, 0.804, grain);
    var sweep: f32 = ridge(cos(1.92 * hit.x + 2.32 * hit.z + 3.0 * t));
    var rock: vec3f = pigment(0.84) * (0.032 + 0.176 * key + 0.126 * rim) * (0.47 + grain);
    rock += pigment(0.47) * (0.219 + 0.75 * flash) * polyps * sweep * (0.27 + fissure);
    var fog: f32 = 1.0 - exp(-0.093 * d);
    var mist: vec3f = 0.31 * sky + pigment(0.12) * (0.147 + 0.193 * flash);
    return mix(mix(rock, mist, fog), sky, smoothstep(8.1, 16.5, d));
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    // Refracted light and suspended motes pass behind the silhouette.
    var veil: f32 = p.x + 0.26 * p.y + 0.21 * sin(3.7 * p.y + 2.0 * t);
    var ray: f32 = 8.0 * veil + 1.1 * sin(4.5 * veil - t) - 2.0 * t;
    var shaft: f32 = ridge(cos(ray)) + 0.49 * ridge(cos(13.0 * veil + 1.76 * sin(4.5 * veil - t) - 3.0 * t + 0.6 * sin(17.0 * veil + t)));
    var dust: vec2f = p * 5.0 + vec2f(0.34 * sin(2.0 * t + p.y), -8.0 * t / TAU);
    var tile: vec2f = floor(dust);
    var grain: vec2f = fract(vec2f(tile.x, fract(tile.y * 0.125) * 8.0) * vec2f(0.1977, 0.1643));
    grain += vec2f(dot(grain, grain.yx + vec2f(15.19)));
    var scatter: f32 = 18.0 * fract((grain.x + grain.y) * grain.y);
    var mote: vec2f = fract(dust) - vec2f(0.5) - 0.26 * sin(vec2f(scatter, 2.3 * scatter));
    var sparks: f32 = (1.0 - smoothstep(0.08, 0.237, length(mote))) * bell(length(mote) * (17.0 + 10.0 * sin(scatter))) * ridge(cos(4.0 * scatter - 2.0 * t));
    col = pigment(0.847) * (0.125 + 0.14 * shaft) * bell(1.6 * (p.y - 0.76));
    col += pigment(0.054) * (0.16 * bell(1.57 * length(p)) + (0.34 + 0.37 * treble) * sparks);

    // Sun shafts spread from a moving lens on the surface of the water.
    var driftUV: vec2f = p + vec2f(0.21 * sin(t), -0.073 * cos(2.0 * t));
    var depthUV: f32 = max(0.15, 1.47 - p.y);
    var beamUV: f32 = (p.x - 0.79 + 0.28 * cos(t)) / depthUV;
    var mist: f32 = relief(3.7 * driftUV + 0.47 * vec2f(cos(t), sin(t)));
    var shaftField: f32 = relief(vec2f(6.3 * beamUV, 9.87 + 0.89 * sin(t)));
    var lensLight: f32 = smoothstep(0.472, 0.97, shaftField + 0.25 * mist) * bell(0.63 * beamUV);
    var surface: vec2f = vec2f(4.1 * beamUV + 0.46 * cos(t), 7.24 / depthUV + 0.57 * sin(2.0 * t));
    var caustics: f32 = relief(surface + vec2f(mist, shaftField));
    var laceLight: f32 = bell(16.4 * (caustics - 0.528));
    var sunlight: vec3f = mix(pigment(0.771), vec3f(0.89, 0.95, 1.0), 0.233);
    col += sunlight * (0.09 + 1.07 * lensLight + 0.4 * mist) * bell(1.23 * depthUV);
    col += sunlight * (0.26 + 1.42 * lensLight) * laceLight * smoothstep(0.31, 1.16, p.y);
    col += pigment(0.847) * (0.26 + lensLight) * bell((mist - 0.58) * 9.2) * bell(1.8 * p.y);

    col = terrain(col, p, t, vec3f(0.871 * sin(t), 1.0, 0.47), lensLight);
    var stroke: f32 = 3.0 * t + 0.66 * sin(3.0 * t);
    var surge: f32 = pulse(stroke);
    var tilt: f32 = 0.471 * cos(t) + 0.17 * sin(3.0 * t);
    var centre: vec2f = vec2f(0.489 * sin(t) - 0.106 * cos(3.0 * t), 0.091 + 0.113 * sin(stroke));
    var lens: vec2f = rot(p - centre, -0.29 * cos(t));
    var span: f32 = 0.537 + 0.171 * surge + 0.113 * bass;
    var crest: f32 = 0.574 - 0.236 * surge;
    var radii: vec3f = vec3f(span, crest, span);
    var rayBell: vec3f = vec3f(0.0, sin(tilt), cos(tilt));
    var point: vec3f = vec3f(lens.x, lens.y * cos(tilt), -lens.y * sin(tilt));
    var scaled: vec3f = point / radii;
    var dir: vec3f = rayBell / radii;
    var proj: f32 = dot(dir, scaled);
    var disc: f32 = proj * proj + dot(dir, dir) * (1.0 - dot(scaled,scaled));
    var nearRoot: f32 = (-proj + sqrt(max(0.0, disc))) / dot(dir,dir);
    var farRoot: f32 = (-proj - sqrt(max(0.0, disc))) / dot(dir,dir);
    var closest: f32 = -2.0;
    var tentacles: vec3f = vec3f(0.0);
    for (var i: i32 = 0; i < 19; i++) {
        var a: f32 = TAU * f32(i) / 19.0 + t;
        var height: f32 = (span * sin(a) * sin(tilt) - lens.y) / cos(tilt);
        var lengthArm: f32 = 0.831 + 0.241 * sin(3.0 * a - 2.0 * t);
        var reach: f32 = height / lengthArm;
        var wave: f32 = 8.0 * height - 5.0 * t + a;
        var roll: f32 = a + (0.71 + 0.41 * mid) * height * sin(wave);
        var drift: f32 = height * (0.224 * cos(4.1 * height - 2.0 * t) + 0.189 * mid);
        var x: f32 = drift + span * (1.0 - 0.611 * reach) * cos(roll);
        var z: f32 = span * sin(roll) - height * sin(tilt);
        var radial: f32 = lens.x - x;
        var width: f32 = (0.011 + 0.007 * sin(4.0 * a)) * (1.0 - 0.73 * reach);
        var roundZ: f32 = sqrt(max(0.0, 1.0 - radial * radial / max(0.000004, width * width)));
        var gate: f32 = smoothstep(-0.082, 0.0, height) * (1.0 - smoothstep(0.69, 1.0, reach));
        var pulseArm: f32 = ridge(cos(wave * 2.0 + a));
        var fiber: vec3f = pigment(0.231 + 0.18 * sin(a)) * (0.281 + 1.041 * roundZ + 0.379 * z);
        fiber += vec3f(0.74 + treble) * pulseArm * roundZ;
        if (z > closest && roundZ * gate > 0.12) {
            closest = z;
            tentacles *= 0.41;
        }
        tentacles += fiber * gate * (0.41 * bell(39.0 * radial) + roundZ * 0.74);
    }
    col += tentacles;
    for (var shell: i32 = 0; shell < 2; shell++) {
        var depth: f32 = mix(farRoot,nearRoot,f32(shell));
        var hit: vec3f = point + rayBell * depth;
        var normal: vec3f = normalize(hit / (radii * radii) + vec3f(0.0,0.0,0.00001));
        var a: f32 = atan2(hit.x,hit.z + 0.000001);
        var v: f32 = hit.y / crest;
        var rim: f32 = 0.051 * cos(13.0 * a + 0.631 * sin(stroke));
        var mask: f32 = smoothstep(-0.031, 0.024, v - rim) * smoothstep(-0.041, 0.11, disc);
        var ribs: f32 = bell(5.11 * sin(8.0 * a + 0.29 * sin(7.7 * v + stroke)));
        var hoop: f32 = bell(11.8 * (v - rim));
        var fresnel: f32 = 1.0 - abs(dot(normal,rayBell));
        var shimmer: f32 = ridge(dot(reflect(-rayBell,normal),normalize(vec3f(0.37,0.89,0.27))));
        var vein: f32 = bell(9.0 * sin(11.2 * v - 3.0 * t + 0.74 * sin(8.0 * a)));
        var gel: vec3f = pigment(0.182 + 0.184 * v) * (0.119 + 0.83 * fresnel + 0.873 * ribs);
        gel += pigment(0.029) * (0.18 + 0.471 * vein + 0.61 * ribs) * (0.29 + surge);
        gel += vec3f(0.839, 0.728, 1.29) * (hoop + 1.78 * shimmer + fresnel * fresnel * 0.53);
        col = col * (1.0 - 0.29 * mask) + gel * mask * (0.391 + 0.47 * f32(shell));
    }
    // Carry linear light and coverage separately until the final resolve.
    col *= 0.86 + 0.26 * glow;
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(n&&Object.keys(a).length>0){n.shaders||(n.shaders={});for(let[r,t]of Object.entries(a))n.shaders[r]={...t}}n&&o&&(n.help=o);var v="vj/jellyShepherd",d="vj",h="jellyShepherd",m=n;export{m as default,v as effectId,h as effectName,o as help,d as namespace};
