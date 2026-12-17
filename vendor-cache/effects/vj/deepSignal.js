/* vj/deepSignal */
var a=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new a({name:"Deep Signal",func:"deepSignal",namespace:"vj",description:"A glass sphere bends a pulse between two glowing waveforms. Bass enlarges the sphere and mids spread the waves apart.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.55,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjDeepSignal",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

deepSignal(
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
`},vjDeepSignal:{glsl:`#version 300 es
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

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    // The upper and lower wavefronts travel in opposition around a live carrier.
    float advance = (13.0 * t + 1.51 * sin(3.0 * t)) / TAU;
    float roll = 0.19 * cos(2.0 * t);
    vec2 eye = p * cos(roll) + vec2(-p.y, p.x) * sin(roll) - vec2(0.26 * sin(2.0 * t), 0.104 * cos(3.0 * t));
    float impulse = ridge(cos(4.0 * eye.x - 4.0 * t));
    float carrier = eye.y - (0.016 + 0.059 * impulse + 0.018 * bass) * sin(21.0 * eye.x - 5.0 * t);
    col = pigment(0.126) * (0.013 + 0.34 * bell(6.0 * carrier));
    vec2 mast = eye - vec2(0.37 * sin(2.0 * t), 0.0);
    float radius = (0.163 + 0.052 * bass) * (1.0 + 0.218 * sin(t + 0.29));
    float orb = length(mast) - radius;
    vec2 lens = mast / radius;
    float sag = sqrt(max(0.0,1.0 - dot(lens,lens)));
    vec3 normal = vec3(lens,sag);
    vec3 reflected = 2.0 * normal * sag - vec3(0.0,0.0,1.0);
    vec2 refracted = eye - mast * (0.53 + 1.82 * sag);
    float bent = refracted.y - (0.016 + 0.059 * impulse + 0.018 * bass) * sin(21.0 * refracted.x - 5.0 * t);
    float caustic = bell(11.0 * (reflected.y - 0.22 * sin(6.0 * reflected.x - t * 3.0)));
    float glint = ridge(dot(reflected,vec3(-0.57,0.804,0.161)));
    col += (pigment(-0.096) + vec3(0.39)) * bell(5.86 * orb) * (0.72 + impulse);
    vec3 glass = pigment(0.39 + 0.13 * sag) * (0.07 + 0.21 * sag + 0.8 * caustic + 0.47 * (1.0 - sag));
    glass += (pigment(-0.124) + vec3(0.48)) * (0.63 + impulse) * bell(88.0 * bent) + vec3(3.2 * glint);
    col += neon(carrier, 0.004, -0.113) * (0.21 + 0.95 * impulse);
    col = mix(glass,col,smoothstep(-0.005,0.004,orb));
    col += neon(orb, 0.004, 0.377) * (0.32 + impulse);
    for (int i = 0; i < 8; i++) {
        float z = (7.0 - float(i) + fract(-advance)) / 8.0;
        float gate = smoothstep(0.0, 0.13, z) * (1.0 - smoothstep(0.762, 1.0, z));
        float yaw = 0.271 * sin(t + z * 6.3);
        float denom = max(0.41,1.0 + yaw * eye.x);
        vec2 q = eye * exp(4.36 * z - 1.53) / denom + vec2(0.43 * cos(2.0 * t + 9.1 * z), 0.0);
        float bank = smoothstep(-0.13, 0.13, q.y);
        float rollPhase = 3.0 * t + 9.7 * z;
        float x = q.x * (1.0 - 2.0 * bank);
        float pulseWave = ridge(cos(3.7 * x - 4.0 * t + 10.7 * z));
        float wave = 0.14 * sin(3.21 * x + rollPhase) + 0.041 * sin(9.4 * x - 2.0 * t + 7.0 * z);
        float gap = 0.57 + 0.19 * mid + wave - (0.088 + 0.115 * bass) * pulseWave;
        float d = abs(q.y) - gap;
        float tide = 0.11 + 0.063 * sin(9.0 * x + 3.0 * t - 5.0 * z);
        float light = 4.8 * x + rollPhase;
        float tint = mix(0.214, -0.089, bank);
        float bars = cell(8.0 * q.x) * 0.125;
        float bar = max(abs(bars) - 0.009, abs(d - tide) - tide);
        float spike = length(vec2(bars, d - 2.0 * tide));
        vec3 trace = pigment(tint) * (0.29 + 0.53 * pulseWave) * bell(5.6 * (d - 0.126));
        trace += enamel(d, 0.026 + 0.019 * bass, tint, light) * 0.68;
        trace += neon(bar, 0.005, tint + 0.093) * (0.15 + 0.47 * pulseWave);
        trace += neon(spike, 0.01 + 0.009 * treble, -0.45) * (0.34 + 0.95 * pulseWave);
        trace += neon(d + 0.089 + 0.047 * sin(19.0 * x - 3.0 * t), 0.005, tint) * (0.32 + 0.47 * treble);
        float dotTrack = length(vec2(bars, d + 0.167 + 0.032 * sin(x * 12.0 - 3.0 * t)));
        trace += neon(dotTrack, 0.007, tint + 0.09) * (0.19 + 0.66 * pulseWave);
        float mesh = ridge(cos(61.0 * q.x)) * ridge(cos(74.0 * d));
        trace += pigment(tint + 0.043) * mesh * bell(4.6 * d) * (0.16 + 0.63 * pulseWave);
        float span = 1.0 - smoothstep(1.9, 3.81, abs(q.x));
        float wall = smoothstep(-0.065, 0.07, d) * (1.0 - smoothstep(0.23, 0.39, d));
        col *= 1.0 - 0.88 * gate * wall * span;
        float seam = cell(12.0 * x);
        float spire = d + 0.26 * ridge(cos(5.23 * floor(12.0 * x + 0.5) + 5.72 * z));
        float basalt = smoothstep(-0.06, 0.0, spire) * smoothstep(0.46, 0.65, 1.0 - abs(seam)) * bell(5.8 * d);
        col *= 1.0 - gate * 0.87 * basalt * span;
        float curve = sqrt(max(0.0,1.0 - 5.12 * seam * seam));
        float cap = bell(63.0 * (spire + 0.029 * curve));
        float hit = bell(8.0 * (seam - curve * 0.31 + yaw * 0.36));
        trace = trace * (0.49 + 0.28 * pulseWave) + pigment(tint) * basalt * (hit * 1.16 + 0.15 * curve + 0.86 * cap);
        col += gate * (1.21 - z) * trace * span;
        if (z < 0.76) {
            // Keep the same glint on each passing layer when the stack recycles.
            float layerNo = floor(fract((8.0 * z + advance + 0.25) / 13.0) * 13.0);
            vec2 dustGrid = q * 5.9 + 0.18 * vec2(cos(t + layerNo), sin(2.0 * t - layerNo));
            vec3 tileSeed = vec3(floor(dustGrid), layerNo);
            vec3 flicker = fract(tileSeed * vec3(0.195, 0.287, 0.417) + vec3(0.359, 0.73, 0.26));
            flicker = fract((flicker.xxy + flicker.yzz) * (flicker.zyx + vec3(8.17, 5.9, 12.4)));
            vec2 speck = fract(dustGrid) - vec2(0.18) - 0.64 * flicker.xy;
            float radiusDust = 0.041 * (0.43 + 0.86 * flicker.z);
            float blur = length(fwidth(dustGrid)) * 0.48 + 0.027 * bell(9.0 * (z - 0.13));
            float profile = (length(speck)) / (radiusDust + blur);
            float coverDust = (1.0 - smoothstep(0.43, 1.25, profile)) * radiusDust / (radiusDust + blur);
            float twinkle = smoothstep(0.43, 0.969, flicker.z) * (0.32 + 0.68 * ridge(cos(3.0 * t + 8.0 * flicker.x)));
            col += (pigment(-0.125) + vec3(0.39)) * gate * coverDust * twinkle * (0.65 + treble) * (1.0 - smoothstep(0.46, 0.76, z));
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

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    // The upper and lower wavefronts travel in opposition around a live carrier.
    var advance: f32 = (13.0 * t + 1.51 * sin(3.0 * t)) / TAU;
    var roll: f32 = 0.19 * cos(2.0 * t);
    var eye: vec2f = p * cos(roll) + vec2f(-p.y, p.x) * sin(roll) - vec2f(0.26 * sin(2.0 * t), 0.104 * cos(3.0 * t));
    var impulse: f32 = ridge(cos(4.0 * eye.x - 4.0 * t));
    var carrier: f32 = eye.y - (0.016 + 0.059 * impulse + 0.018 * bass) * sin(21.0 * eye.x - 5.0 * t);
    col = pigment(0.126) * (0.013 + 0.34 * bell(6.0 * carrier));
    var mast: vec2f = eye - vec2f(0.37 * sin(2.0 * t), 0.0);
    var radius: f32 = (0.163 + 0.052 * bass) * (1.0 + 0.218 * sin(t + 0.29));
    var orb: f32 = length(mast) - radius;
    var lens: vec2f = mast / radius;
    var sag: f32 = sqrt(max(0.0,1.0 - dot(lens,lens)));
    var normal: vec3f = vec3f(lens,sag);
    var reflected: vec3f = 2.0 * normal * sag - vec3f(0.0,0.0,1.0);
    var refracted: vec2f = eye - mast * (0.53 + 1.82 * sag);
    var bent: f32 = refracted.y - (0.016 + 0.059 * impulse + 0.018 * bass) * sin(21.0 * refracted.x - 5.0 * t);
    var caustic: f32 = bell(11.0 * (reflected.y - 0.22 * sin(6.0 * reflected.x - t * 3.0)));
    var glint: f32 = ridge(dot(reflected,vec3f(-0.57,0.804,0.161)));
    col += (pigment(-0.096) + vec3f(0.39)) * bell(5.86 * orb) * (0.72 + impulse);
    var glass: vec3f = pigment(0.39 + 0.13 * sag) * (0.07 + 0.21 * sag + 0.8 * caustic + 0.47 * (1.0 - sag));
    glass += (pigment(-0.124) + vec3f(0.48)) * (0.63 + impulse) * bell(88.0 * bent) + vec3f(3.2 * glint);
    col += neon(carrier, 0.004, -0.113) * (0.21 + 0.95 * impulse);
    col = mix(glass,col,smoothstep(-0.005,0.004,orb));
    col += neon(orb, 0.004, 0.377) * (0.32 + impulse);
    for (var i: i32 = 0; i < 8; i++) {
        var z: f32 = (7.0 - f32(i) + fract(-advance)) / 8.0;
        var gate: f32 = smoothstep(0.0, 0.13, z) * (1.0 - smoothstep(0.762, 1.0, z));
        var yaw: f32 = 0.271 * sin(t + z * 6.3);
        var denom: f32 = max(0.41,1.0 + yaw * eye.x);
        var q: vec2f = eye * exp(4.36 * z - 1.53) / denom + vec2f(0.43 * cos(2.0 * t + 9.1 * z), 0.0);
        var bank: f32 = smoothstep(-0.13, 0.13, q.y);
        var rollPhase: f32 = 3.0 * t + 9.7 * z;
        var x: f32 = q.x * (1.0 - 2.0 * bank);
        var pulseWave: f32 = ridge(cos(3.7 * x - 4.0 * t + 10.7 * z));
        var wave: f32 = 0.14 * sin(3.21 * x + rollPhase) + 0.041 * sin(9.4 * x - 2.0 * t + 7.0 * z);
        var gap: f32 = 0.57 + 0.19 * mid + wave - (0.088 + 0.115 * bass) * pulseWave;
        var d: f32 = abs(q.y) - gap;
        var tide: f32 = 0.11 + 0.063 * sin(9.0 * x + 3.0 * t - 5.0 * z);
        var light: f32 = 4.8 * x + rollPhase;
        var tint: f32 = mix(0.214, -0.089, bank);
        var bars: f32 = cell(8.0 * q.x) * 0.125;
        var bar: f32 = max(abs(bars) - 0.009, abs(d - tide) - tide);
        var spike: f32 = length(vec2f(bars, d - 2.0 * tide));
        var trace: vec3f = pigment(tint) * (0.29 + 0.53 * pulseWave) * bell(5.6 * (d - 0.126));
        trace += enamel(d, 0.026 + 0.019 * bass, tint, light) * 0.68;
        trace += neon(bar, 0.005, tint + 0.093) * (0.15 + 0.47 * pulseWave);
        trace += neon(spike, 0.01 + 0.009 * treble, -0.45) * (0.34 + 0.95 * pulseWave);
        trace += neon(d + 0.089 + 0.047 * sin(19.0 * x - 3.0 * t), 0.005, tint) * (0.32 + 0.47 * treble);
        var dotTrack: f32 = length(vec2f(bars, d + 0.167 + 0.032 * sin(x * 12.0 - 3.0 * t)));
        trace += neon(dotTrack, 0.007, tint + 0.09) * (0.19 + 0.66 * pulseWave);
        var mesh: f32 = ridge(cos(61.0 * q.x)) * ridge(cos(74.0 * d));
        trace += pigment(tint + 0.043) * mesh * bell(4.6 * d) * (0.16 + 0.63 * pulseWave);
        var span: f32 = 1.0 - smoothstep(1.9, 3.81, abs(q.x));
        var wall: f32 = smoothstep(-0.065, 0.07, d) * (1.0 - smoothstep(0.23, 0.39, d));
        col *= 1.0 - 0.88 * gate * wall * span;
        var seam: f32 = cell(12.0 * x);
        var spire: f32 = d + 0.26 * ridge(cos(5.23 * floor(12.0 * x + 0.5) + 5.72 * z));
        var basalt: f32 = smoothstep(-0.06, 0.0, spire) * smoothstep(0.46, 0.65, 1.0 - abs(seam)) * bell(5.8 * d);
        col *= 1.0 - gate * 0.87 * basalt * span;
        var curve: f32 = sqrt(max(0.0,1.0 - 5.12 * seam * seam));
        var cap: f32 = bell(63.0 * (spire + 0.029 * curve));
        var hit: f32 = bell(8.0 * (seam - curve * 0.31 + yaw * 0.36));
        trace = trace * (0.49 + 0.28 * pulseWave) + pigment(tint) * basalt * (hit * 1.16 + 0.15 * curve + 0.86 * cap);
        col += gate * (1.21 - z) * trace * span;
        if (z < 0.76) {
            // Keep the same glint on each passing layer when the stack recycles.
            var layerNo: f32 = floor(fract((8.0 * z + advance + 0.25) / 13.0) * 13.0);
            var dustGrid: vec2f = q * 5.9 + 0.18 * vec2f(cos(t + layerNo), sin(2.0 * t - layerNo));
            var tileSeed: vec3f = vec3f(floor(dustGrid), layerNo);
            var flicker: vec3f = fract(tileSeed * vec3f(0.195, 0.287, 0.417) + vec3f(0.359, 0.73, 0.26));
            flicker = fract((flicker.xxy + flicker.yzz) * (flicker.zyx + vec3f(8.17, 5.9, 12.4)));
            var speck: vec2f = fract(dustGrid) - vec2f(0.18) - 0.64 * flicker.xy;
            var radiusDust: f32 = 0.041 * (0.43 + 0.86 * flicker.z);
            var blur: f32 = length(fwidth(dustGrid)) * 0.48 + 0.027 * bell(9.0 * (z - 0.13));
            var profile: f32 = (length(speck)) / (radiusDust + blur);
            var coverDust: f32 = (1.0 - smoothstep(0.43, 1.25, profile)) * radiusDust / (radiusDust + blur);
            var twinkle: f32 = smoothstep(0.43, 0.969, flicker.z) * (0.32 + 0.68 * ridge(cos(3.0 * t + 8.0 * flicker.x)));
            col += (pigment(-0.125) + vec3f(0.39)) * gate * coverDust * twinkle * (0.65 + treble) * (1.0 - smoothstep(0.46, 0.76, z));
        }
    }

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[i,t]of Object.entries(r))n.shaders[i]={...t}}n&&o&&(n.help=o);var v="vj/deepSignal",d="vj",u="deepSignal",m=n;export{m as default,v as effectId,u as effectName,o as help,d as namespace};
