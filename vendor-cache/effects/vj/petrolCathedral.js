/* vj/petrolCathedral */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Petrol Cathedral",func:"petrolCathedral",namespace:"vj",description:"A reflective nave melts into columns of iridescent liquid. Bass spreads a rising ripple through the pillars.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.686,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjPetrolCathedral",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

petrolCathedral(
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
`},vjPetrolCathedral:{glsl:`#version 300 es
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

vec2 vault(vec3 pos, float t) {
    // Every rim and stud lies outside the inscribed cylinder.
    float clearance = 1.173 - length(pos.xy);
    if (clearance > 0.41) { return vec2(clearance, clearance + 0.19); }
    float k = floor(pos.z / 1.57 + 0.5);
    float z = pos.z - k * 1.57;
    vec2 q = rot(pos.xy, 0.174 * sin(0.57 * k - t + mid));
    float a = atan(q.y, q.x + 0.00001);
    float radius = length(pos.xy);
    float profile = 2.039 + 0.393 * sin(3.0 * a - t) + 0.13 * cos(8.0 * a + t);
    float contour = radius - profile;
    float race = abs(contour) - 0.132 - 0.064 * bass;
    float hoop = min(max(race, abs(z) - 0.156), length(vec2(race, abs(z) - 0.151)) - 0.036);
    float lip = length(vec2(contour + 0.294, z + 0.133)) - 0.042;
    float joint = a - (TAU / 12.0) * floor(a * (12.0 / TAU) + 0.5);
    float stud = length(vec3(radius * sin(joint), contour + 0.198, z)) - 0.133;
    float post = length(vec2(joint * radius, contour - 0.27)) - 0.061;
    post = max(post, abs(z) - 1.57 * 0.427);
    float surface = min(min(hoop, lip), min(stud, post));
    float safe = 1.57 * 0.573 - abs(z);
    vec2 nearby = vec2(min(surface, safe), min(lip, stud));
    return mix(nearby, vec2(clearance, clearance + 0.19), smoothstep(0.11, 0.41, clearance));
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 ro = vec3(0.74 * sin(t), 0.23 * cos(t), -0.71 + 0.68 * cos(t));
    vec3 rd = normalize(vec3(rot(p, 0.138 * sin(t)), 1.31));
    float pool = 0.0;
    float water = (ro.y + 0.76) / max(0.00001, -rd.y);
    float z = 0.026;
    float mist = 0.0;
    float light = 0.0;
    vec2 s = vec2(1.0);
    float width = 0.001;
    for (int i = 0; i < 60; i++) {
        vec3 pos = ro + rd * z;
        s = vault(pos, t);
        width = max(0.00092, 0.57 * z / (resolution.y * zoom));
        if (s.x < width || z > 23.0) { break; }
        mist += bell(13.0 * s.x) * s.x;
        light += bell(23.0 * s.y) * s.x;
        float advance = max(0.0007, s.x * 0.51);
        // Walk the direct ray before reflecting. An arch in front of
        // the water must win even on rays aimed below the horizon.
        if (pool == 0.0 && z + advance >= water) {
            vec3 impact = ro + water * rd;
            vec2 q = impact.xz;
            float ripple = sin(q.x * 8.0 + 11.0 * q.y - 5.0 * t) + 0.51 * cos(35.0 * q.y + 2.0 * t);
            float rise = max(0.001, -rd.y + (0.052 + 0.08 * bass) * ripple);
            rd = normalize(vec3(rd.x + 0.052 * ripple, rise, rd.z));
            ro = impact - water * rd;
            pool = 1.0;
            z = water;
        } else {
            z += advance;
        }
    }
    vec3 col = drift(rd, t, 0.931) * 0.6 + pigment(0.931 + 0.18) * bell(10.0 * length(rd.xy));
    if (z < 23.0 && s.x < width) {
        vec3 pos = ro + rd * z;
        float eps = max(0.001, width * 0.64);
        vec2 e = vec2(eps, -eps);
        // Pair opposite signs before scaling the tetrahedral gradient.
        float sample0 = vault(pos + e.xyy, t).x;
        float sample1 = vault(pos + e.yyx, t).x;
        float sample2 = vault(pos + e.yxy, t).x;
        float sample3 = vault(pos + e.xxx, t).x;
        vec3 raw = e.x * vec3(
            (sample3 - sample1) + (sample0 - sample2),
            (sample3 - sample0) + (sample2 - sample1),
            (sample3 - sample2) + (sample1 - sample0));
        vec3 n = raw / max(length(raw), 0.0000001);
        vec3 refl = reflect(rd, n);
        float a = atan(pos.y, pos.x + 0.00001);
        float rim = 1.0 - abs(dot(rd, n));
        float etch = crest(cos(74.0 * a + 11.0 * sin(6.0 * a + 3.0 * pos.z) + 53.0 * pos.z));
        // Fade unresolved engraving into the mean of its half-wave profile.
        etch = mix(0.15625, etch, bell(53.0 * width));
        float fire = crest(cos(5.0 * a - 3.0 * t + pos.z * 0.812));
        float tint = 0.931 + 0.155 * sin(4.0 * a + t + 0.812 * pos.z);
        float stamp = 1.0 - smoothstep(0.003, 0.021, s.y);
        vec3 coat = 0.32 * drift(refl, t, tint);
        coat += pigment(tint) * (0.19 + etch * 0.48 + 0.16 * n.y + 0.29 * rim);
        coat += pigment(tint + 0.39) * (0.69 + fire + treble) * stamp;
        coat += vec3(crest(rim) * 0.36 + crest(cos(5.0 * refl.x + 3.0 * refl.z - t)) * 0.59);
        col = mix(col, coat, exp(-0.056 * z));
    }
    col += pigment(0.931 + 0.16) * mist * 0.163 + pigment(0.931 + 0.39) * light * (0.653 + glow);
    col *= 1.0 - 0.48 * pool;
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

fn vault(pos: vec3f, t: f32) -> vec2f {
    // Every rim and stud lies outside the inscribed cylinder.
    var clearance: f32 = 1.173 - length(pos.xy);
    if (clearance > 0.41) { return vec2f(clearance, clearance + 0.19); }
    var k: f32 = floor(pos.z / 1.57 + 0.5);
    var z: f32 = pos.z - k * 1.57;
    var q: vec2f = rot(pos.xy, 0.174 * sin(0.57 * k - t + mid));
    var a: f32 = atan2(q.y, q.x + 0.00001);
    var radius: f32 = length(pos.xy);
    var profile: f32 = 2.039 + 0.393 * sin(3.0 * a - t) + 0.13 * cos(8.0 * a + t);
    var contour: f32 = radius - profile;
    var race: f32 = abs(contour) - 0.132 - 0.064 * bass;
    var hoop: f32 = min(max(race, abs(z) - 0.156), length(vec2f(race, abs(z) - 0.151)) - 0.036);
    var lip: f32 = length(vec2f(contour + 0.294, z + 0.133)) - 0.042;
    var joint: f32 = a - (TAU / 12.0) * floor(a * (12.0 / TAU) + 0.5);
    var stud: f32 = length(vec3f(radius * sin(joint), contour + 0.198, z)) - 0.133;
    var post: f32 = length(vec2f(joint * radius, contour - 0.27)) - 0.061;
    post = max(post, abs(z) - 1.57 * 0.427);
    var surface: f32 = min(min(hoop, lip), min(stud, post));
    var safe: f32 = 1.57 * 0.573 - abs(z);
    var nearby: vec2f = vec2f(min(surface, safe), min(lip, stud));
    return mix(nearby, vec2f(clearance, clearance + 0.19), smoothstep(0.11, 0.41, clearance));
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var ro: vec3f = vec3f(0.74 * sin(t), 0.23 * cos(t), -0.71 + 0.68 * cos(t));
    var rd: vec3f = normalize(vec3f(rot(p, 0.138 * sin(t)), 1.31));
    var pool: f32 = 0.0;
    var water: f32 = (ro.y + 0.76) / max(0.00001, -rd.y);
    var z: f32 = 0.026;
    var mist: f32 = 0.0;
    var light: f32 = 0.0;
    var s: vec2f = vec2f(1.0);
    var width: f32 = 0.001;
    for (var i: i32 = 0; i < 60; i++) {
        var pos: vec3f = ro + rd * z;
        s = vault(pos, t);
        width = max(0.00092, 0.57 * z / (resolution.y * zoom));
        if (s.x < width || z > 23.0) { break; }
        mist += bell(13.0 * s.x) * s.x;
        light += bell(23.0 * s.y) * s.x;
        var advance: f32 = max(0.0007, s.x * 0.51);
        // Walk the direct ray before reflecting. An arch in front of
        // the water must win even on rays aimed below the horizon.
        if (pool == 0.0 && z + advance >= water) {
            var impact: vec3f = ro + water * rd;
            var q: vec2f = impact.xz;
            var ripple: f32 = sin(q.x * 8.0 + 11.0 * q.y - 5.0 * t) + 0.51 * cos(35.0 * q.y + 2.0 * t);
            var rise: f32 = max(0.001, -rd.y + (0.052 + 0.08 * bass) * ripple);
            rd = normalize(vec3f(rd.x + 0.052 * ripple, rise, rd.z));
            ro = impact - water * rd;
            pool = 1.0;
            z = water;
        } else {
            z += advance;
        }
    }
    var col: vec3f = drift(rd, t, 0.931) * 0.6 + pigment(0.931 + 0.18) * bell(10.0 * length(rd.xy));
    if (z < 23.0 && s.x < width) {
        var pos: vec3f = ro + rd * z;
        var eps: f32 = max(0.001, width * 0.64);
        var e: vec2f = vec2f(eps, -eps);
        // Pair opposite signs before scaling the tetrahedral gradient.
        let sample0: f32 = vault(pos + e.xyy, t).x;
        let sample1: f32 = vault(pos + e.yyx, t).x;
        let sample2: f32 = vault(pos + e.yxy, t).x;
        let sample3: f32 = vault(pos + e.xxx, t).x;
        let raw: vec3f = e.x * vec3f(
            (sample3 - sample1) + (sample0 - sample2),
            (sample3 - sample0) + (sample2 - sample1),
            (sample3 - sample2) + (sample1 - sample0));
        var n: vec3f = raw / max(length(raw), 0.0000001);
        var refl: vec3f = reflect(rd, n);
        var a: f32 = atan2(pos.y, pos.x + 0.00001);
        var rim: f32 = 1.0 - abs(dot(rd, n));
        var etch: f32 = crest(cos(74.0 * a + 11.0 * sin(6.0 * a + 3.0 * pos.z) + 53.0 * pos.z));
        // Fade unresolved engraving into the mean of its half-wave profile.
        etch = mix(0.15625, etch, bell(53.0 * width));
        var fire: f32 = crest(cos(5.0 * a - 3.0 * t + pos.z * 0.812));
        var tint: f32 = 0.931 + 0.155 * sin(4.0 * a + t + 0.812 * pos.z);
        var stamp: f32 = 1.0 - smoothstep(0.003, 0.021, s.y);
        var coat: vec3f = 0.32 * drift(refl, t, tint);
        coat += pigment(tint) * (0.19 + etch * 0.48 + 0.16 * n.y + 0.29 * rim);
        coat += pigment(tint + 0.39) * (0.69 + fire + treble) * stamp;
        coat += vec3f(crest(rim) * 0.36 + crest(cos(5.0 * refl.x + 3.0 * refl.z - t)) * 0.59);
        col = mix(col, coat, exp(-0.056 * z));
    }
    col += pigment(0.931 + 0.16) * mist * 0.163 + pigment(0.931 + 0.39) * light * (0.653 + glow);
    col *= 1.0 - 0.48 * pool;
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(r))t.shaders[a]={...n}}t&&o&&(t.help=o);var v="vj/petrolCathedral",d="vj",p="petrolCathedral",u=t;export{u as default,v as effectId,p as effectName,o as help,d as namespace};
