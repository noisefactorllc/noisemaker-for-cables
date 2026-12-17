/* vj/plasmaScript */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Plasma Script",func:"plasmaScript",namespace:"vj",description:"Luminous calligraphic loops swim in the grooves of a polished wave plate.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.59,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"},pathSamples:{width:81,height:1,format:"rgba32f"}},passes:[{name:"projectPath",program:"vjPlasmaScriptPath",inputs:{},outputs:{fragColor:"pathSamples"},blend:!1},{name:"render",program:"vjPlasmaScript",inputs:{pathTex:"pathSamples"},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

plasmaScript(
    bass: audio(band: audioBand.low, min: 0, max: 1),
    mid: audio(band: audioBand.mid, min: 0, max: 1),
    treble: audio(band: audioBand.high, min: 0, max: 1)
).write(o0)
render(o0)`,loopLevel:"exact",tiling:"none",tilingReason:"The bloom and diffraction passes gather light from the entire frame."});var o={diffuse:{glsl:`#version 300 es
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
`},vjPlasmaScript:{glsl:`#version 300 es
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
uniform sampler2D pathTex;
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

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    // Sweep a pressure-sensitive nib across the plate, selecting the upper stroke at crossings.
    float yaw = 0.22 * sin(2.0 * t) + 0.15 * mid;
    vec2 eye = rot(p, yaw) - vec2(0.13 * cos(2.0 * t), 0.112 * sin(3.0 * t));
    vec2 q = eye + 0.074 * vec2(sin(4.22 * eye.y + 2.0 * t), cos(2.97 * eye.x - 2.0 * t));
    float wave = 3.8 * q.y + 1.39 * cos(q.x * 3.8 + 2.0 * t) + 0.47 * sin(5.1 * q.y + 3.0 * t);
    float film = pulse(1.67 * wave + 0.56 * sin(3.0 * q.x - t));
    float plate = cell(1.86 * wave);
    col = pigment(0.061 + 0.14 * film) * (0.037 + 0.14 * film + 0.14 * bell(16.0 * plate));
    col += pigment(-0.127) * 0.16 * ridge(cos(1.4 * q.x - 2.1 * q.y + t));
    // The lit stylus leaves its mark above an engraved ceremonial plate.
    vec2 table = eye + vec2(0.187 * sin(2.0 * t), 0.086 * cos(t));
    float a = angleOf(table) + t;
    float radius = length(table);
    float lip = abs(radius - 0.771) - 0.073;
    float tick = abs(cell(48.0 * a / TAU)) * 0.097;
    float sigil = max(tick - 0.011, abs(radius - 0.771) - 0.035 - 0.014 * cos(12.0 * a));
    float etched = abs(radius - 0.549 - 0.081 * cos(9.0 * a - 8.0 * t));
    float back = 0.38 + 0.55 * pulse(3.0 * a - 4.0 * t);
    float metal = 0.135 + 0.28 * pulse(38.0 * radius + 0.43 * sin(4.0 * a));
    col += pigment(0.135) * metal * (1.0 - smoothstep(0.82, 0.844, radius)) * 0.58;
    col += enamel(lip, 0.009, 0.459, 4.0 * a) * back * 0.43;
    col += neon(sigil, 0.004, 0.473) * back * 0.32;
    col += neon(etched, 0.003, -0.081) * back * 0.29;
    for (int j = 0; j < 4; j++) {
        float colNo = float(j);
        float x = abs(eye.x + 0.12 * cos(t + colNo)) - 0.99 - 0.208 * colNo - eye.y * 0.18;
        float groove = abs(x) - 0.074;
        float cut = cell(5.2 * eye.y + 0.33 * colNo + 0.46 * cos(t + colNo));
        float gate = 1.0 - smoothstep(-0.007, 0.007, max(groove, abs(cut) - 0.426));
        vec3 brass = pigment(0.157) * (0.057 + 0.23 * ridge(cos(43.0 * x + t)));
        brass += pigment(0.445) * 0.31 * bell(15.0 * cut);
        col = mix(col, brass, gate);
    }
    vec3 prev = texelFetch(pathTex, ivec2(0, 0), 0).xyz;
    float best = 8.0;
    float along = 0.0;
    float lift = 0.0;
    float width = 0.01;
    float ink = 9.0;
    for (int i = 1; i <= 80; i++) {
        vec3 next = texelFetch(pathTex, ivec2(i, 0), 0).xyz;
        vec2 delta = next.xy - prev.xy;
        // A segment cannot win if its box is farther than the best score plus
        // the largest possible pressure and depth adjustment.
        vec2 gap = abs(q - (prev.xy + next.xy) * 0.5) - abs(delta) * 0.5;
        if (max(gap.x, gap.y) <= best + 0.098) {
            float f = clamp(dot(q - prev.xy, delta) / max(0.00001, dot(delta, delta)), 0.0, 1.0);
            vec3 spot = mix(prev, next, f);
            float d = length(q - spot.xy);
            float arc = TAU * (float(i) - 1.0 + f) / 80.0;
            float pressure = 0.014 + 0.046 * pulse(4.0 * arc - 3.0 * t) + 0.013 * bass;
            float score = d - pressure - 0.027 * spot.z;
            float closer = 1.0 - step(best, score);
            along = mix(along, arc, closer);
            lift = mix(lift, spot.z, closer);
            width = mix(width, pressure, closer);
            ink = mix(ink, d, closer);
            best = min(best, score);
        }
        prev = next;
    }
    // Refine just the closest span to avoid faceted turns in the broad strokes.
    float sampleArc = along * (80.0 / TAU);
    int idx = int(clamp(floor(sampleArc), 0.0, 79.0));
    vec2 knotA = texelFetch(pathTex, ivec2((idx + 79) % 80, 0), 0).xy;
    vec2 knotB = texelFetch(pathTex, ivec2(idx, 0), 0).xy;
    vec2 knotC = texelFetch(pathTex, ivec2(idx + 1, 0), 0).xy;
    vec2 knotD = texelFetch(pathTex, ivec2((idx + 2) % 80, 0), 0).xy;
    vec2 firstTerm = 0.5 * (knotC - knotA);
    vec2 quadratic = knotA - 2.5 * knotB + 2.0 * knotC - 0.5 * knotD;
    vec2 cubic = 0.5 * (knotD - knotA) + 1.5 * (knotB - knotC);
    float u = sampleArc - float(idx);
    vec2 curve = knotB + u * (firstTerm + u * (quadratic + u * cubic));
    vec2 tangent = firstTerm + u * (2.0 * quadratic + 3.0 * u * cubic);
    u = clamp(u + dot(q - curve, tangent) / max(0.00001, dot(tangent, tangent)), 0.0, 1.0);
    curve = knotB + u * (firstTerm + u * (quadratic + u * cubic));
    ink = length(q - curve);
    along = TAU * (float(idx) + u) / 80.0;
    width = 0.014 + 0.046 * pulse(4.0 * along - 3.0 * t) + 0.013 * bass;
    float pen = ridge(cos(along - 3.0 * t));
    float light = 7.0 * along - 5.0 * t;
    float head = ridge(cos(light));
    float tint = 0.136 + 0.158 * sin(2.0 * along + t);
    float flank = ink - width;
    float mask = 1.0 - smoothstep(-0.005, 0.005, flank);
    col *= 0.29 + 0.71 * smoothstep(0.0, 0.078, flank);
    vec3 body = pigment(tint) * (0.29 + 0.68 * head + 0.47 * pen);
    body += pigment(tint - 0.141) * bell(2.7 * (ink / width - 0.44)) * 0.77;
    float tip = ridge(cos(3.0 * along - 9.0 * t)) * pen;
    body += (vec3(0.7) + pigment(0.452)) * 1.43 * tip * bell(1.42 * ink / width);
    col += body * mask * (0.78 + 0.41 * lift);
    col += enamel(flank, 0.006, tint, light) * 0.39;
    col += vec3(0.72, 0.63, 0.74) * bell(7.1 * (ink / width - 0.64)) * (0.27 + 0.34 * head);
    col += neon(ink, 0.005 + 0.003 * treble, 0.506) * (0.38 + 0.57 * pen + 0.28 * head);
    col += neon(flank - 0.039, 0.003, -0.138) * (0.11 + 0.41 * head);
    col += (pigment(0.481) + vec3(0.43)) * pen * pen * bell(ink * 17.0);

    // Flecks in the foreground drift at a different speed from the surface.
    for (int j = 0; j < 3; j++) {
        float depth = 1.0 + float(j);
        vec2 stream = eye + vec2(0.18 * sin(t + depth), 0.17 * cos(2.0 * t + depth));
        vec2 grid = stream * (3.17 * depth);
        vec3 tile = vec3(floor(grid), depth);
        vec3 seed = fract(tile * vec3(0.28, 0.51, 0.63) + vec3(0.28, 0.59, 0.13));
        seed = fract((seed.xzy + seed.zxy) * (seed.xyz + vec3(3.43, 5.91, 11.7)));
        vec2 fleck = fract(grid) - vec2(0.21) - 0.58 * seed.xy;
        float size = 0.017 + 0.026 * seed.z;
        float blur = 0.43 * length(fwidth(grid)) + 0.026 / depth;
        float distanceToFleck = length(fleck * vec2(0.91, 1.02)) / (size + blur);
        float dust = (1.0 - smoothstep(0.44, 1.25, distanceToFleck)) * size / (size + blur);
        float twinkle = 0.18 + 0.82 * ridge(cos(3.0 * t + 17.0 * seed.x));
        col += (pigment(0.441) + vec3(0.46)) * dust * smoothstep(0.47, 0.95, seed.z) * twinkle * (0.38 + 1.71 * bell(4.6 * ink));
    }
    col *= 0.37 + 0.72 * bell(0.58 * length(p));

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

@group(0) @binding(10) var pathTex: texture_2d<f32>;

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

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    // Sweep a pressure-sensitive nib across the plate, selecting the upper stroke at crossings.
    var yaw: f32 = 0.22 * sin(2.0 * t) + 0.15 * mid;
    var eye: vec2f = rot(p, yaw) - vec2f(0.13 * cos(2.0 * t), 0.112 * sin(3.0 * t));
    var q: vec2f = eye + 0.074 * vec2f(sin(4.22 * eye.y + 2.0 * t), cos(2.97 * eye.x - 2.0 * t));
    var wave: f32 = 3.8 * q.y + 1.39 * cos(q.x * 3.8 + 2.0 * t) + 0.47 * sin(5.1 * q.y + 3.0 * t);
    var film: f32 = pulse(1.67 * wave + 0.56 * sin(3.0 * q.x - t));
    var plate: f32 = cell(1.86 * wave);
    col = pigment(0.061 + 0.14 * film) * (0.037 + 0.14 * film + 0.14 * bell(16.0 * plate));
    col += pigment(-0.127) * 0.16 * ridge(cos(1.4 * q.x - 2.1 * q.y + t));
    // The lit stylus leaves its mark above an engraved ceremonial plate.
    var table: vec2f = eye + vec2f(0.187 * sin(2.0 * t), 0.086 * cos(t));
    var a: f32 = angleOf(table) + t;
    var radius: f32 = length(table);
    var lip: f32 = abs(radius - 0.771) - 0.073;
    var tick: f32 = abs(cell(48.0 * a / TAU)) * 0.097;
    var sigil: f32 = max(tick - 0.011, abs(radius - 0.771) - 0.035 - 0.014 * cos(12.0 * a));
    var etched: f32 = abs(radius - 0.549 - 0.081 * cos(9.0 * a - 8.0 * t));
    var back: f32 = 0.38 + 0.55 * pulse(3.0 * a - 4.0 * t);
    var metal: f32 = 0.135 + 0.28 * pulse(38.0 * radius + 0.43 * sin(4.0 * a));
    col += pigment(0.135) * metal * (1.0 - smoothstep(0.82, 0.844, radius)) * 0.58;
    col += enamel(lip, 0.009, 0.459, 4.0 * a) * back * 0.43;
    col += neon(sigil, 0.004, 0.473) * back * 0.32;
    col += neon(etched, 0.003, -0.081) * back * 0.29;
    for (var j: i32 = 0; j < 4; j++) {
        var colNo: f32 = f32(j);
        var x: f32 = abs(eye.x + 0.12 * cos(t + colNo)) - 0.99 - 0.208 * colNo - eye.y * 0.18;
        var groove: f32 = abs(x) - 0.074;
        var cut: f32 = cell(5.2 * eye.y + 0.33 * colNo + 0.46 * cos(t + colNo));
        var gate: f32 = 1.0 - smoothstep(-0.007, 0.007, max(groove, abs(cut) - 0.426));
        var brass: vec3f = pigment(0.157) * (0.057 + 0.23 * ridge(cos(43.0 * x + t)));
        brass += pigment(0.445) * 0.31 * bell(15.0 * cut);
        col = mix(col, brass, gate);
    }
    var prev: vec3f = textureLoad(pathTex, vec2i(0, 0), 0).xyz;
    var best: f32 = 8.0;
    var along: f32 = 0.0;
    var lift: f32 = 0.0;
    var width: f32 = 0.01;
    var ink: f32 = 9.0;
    for (var i: i32 = 1; i <= 80; i++) {
        var next: vec3f = textureLoad(pathTex, vec2i(i, 0), 0).xyz;
        var delta: vec2f = next.xy - prev.xy;
        // A segment cannot win if its box is farther than the best score plus
        // the largest possible pressure and depth adjustment.
        var gap: vec2f = abs(q - (prev.xy + next.xy) * 0.5) - abs(delta) * 0.5;
        if (max(gap.x, gap.y) <= best + 0.098) {
            var f: f32 = clamp(dot(q - prev.xy, delta) / max(0.00001, dot(delta, delta)), 0.0, 1.0);
            var spot: vec3f = mix(prev, next, f);
            var d: f32 = length(q - spot.xy);
            var arc: f32 = TAU * (f32(i) - 1.0 + f) / 80.0;
            var pressure: f32 = 0.014 + 0.046 * pulse(4.0 * arc - 3.0 * t) + 0.013 * bass;
            var score: f32 = d - pressure - 0.027 * spot.z;
            var closer: f32 = 1.0 - step(best, score);
            along = mix(along, arc, closer);
            lift = mix(lift, spot.z, closer);
            width = mix(width, pressure, closer);
            ink = mix(ink, d, closer);
            best = min(best, score);
        }
        prev = next;
    }
    // Refine just the closest span to avoid faceted turns in the broad strokes.
    var sampleArc: f32 = along * (80.0 / TAU);
    var idx: i32 = i32(clamp(floor(sampleArc), 0.0, 79.0));
    var knotA: vec2f = textureLoad(pathTex, vec2i((idx + 79) % 80, 0), 0).xy;
    var knotB: vec2f = textureLoad(pathTex, vec2i(idx, 0), 0).xy;
    var knotC: vec2f = textureLoad(pathTex, vec2i(idx + 1, 0), 0).xy;
    var knotD: vec2f = textureLoad(pathTex, vec2i((idx + 2) % 80, 0), 0).xy;
    var firstTerm: vec2f = 0.5 * (knotC - knotA);
    var quadratic: vec2f = knotA - 2.5 * knotB + 2.0 * knotC - 0.5 * knotD;
    var cubic: vec2f = 0.5 * (knotD - knotA) + 1.5 * (knotB - knotC);
    var u: f32 = sampleArc - f32(idx);
    var curve: vec2f = knotB + u * (firstTerm + u * (quadratic + u * cubic));
    var tangent: vec2f = firstTerm + u * (2.0 * quadratic + 3.0 * u * cubic);
    u = clamp(u + dot(q - curve, tangent) / max(0.00001, dot(tangent, tangent)), 0.0, 1.0);
    curve = knotB + u * (firstTerm + u * (quadratic + u * cubic));
    ink = length(q - curve);
    along = TAU * (f32(idx) + u) / 80.0;
    width = 0.014 + 0.046 * pulse(4.0 * along - 3.0 * t) + 0.013 * bass;
    var pen: f32 = ridge(cos(along - 3.0 * t));
    var light: f32 = 7.0 * along - 5.0 * t;
    var head: f32 = ridge(cos(light));
    var tint: f32 = 0.136 + 0.158 * sin(2.0 * along + t);
    var flank: f32 = ink - width;
    var mask: f32 = 1.0 - smoothstep(-0.005, 0.005, flank);
    col *= 0.29 + 0.71 * smoothstep(0.0, 0.078, flank);
    var body: vec3f = pigment(tint) * (0.29 + 0.68 * head + 0.47 * pen);
    body += pigment(tint - 0.141) * bell(2.7 * (ink / width - 0.44)) * 0.77;
    var tip: f32 = ridge(cos(3.0 * along - 9.0 * t)) * pen;
    body += (vec3f(0.7) + pigment(0.452)) * 1.43 * tip * bell(1.42 * ink / width);
    col += body * mask * (0.78 + 0.41 * lift);
    col += enamel(flank, 0.006, tint, light) * 0.39;
    col += vec3f(0.72, 0.63, 0.74) * bell(7.1 * (ink / width - 0.64)) * (0.27 + 0.34 * head);
    col += neon(ink, 0.005 + 0.003 * treble, 0.506) * (0.38 + 0.57 * pen + 0.28 * head);
    col += neon(flank - 0.039, 0.003, -0.138) * (0.11 + 0.41 * head);
    col += (pigment(0.481) + vec3f(0.43)) * pen * pen * bell(ink * 17.0);

    // Flecks in the foreground drift at a different speed from the surface.
    for (var j: i32 = 0; j < 3; j++) {
        var depth: f32 = 1.0 + f32(j);
        var stream: vec2f = eye + vec2f(0.18 * sin(t + depth), 0.17 * cos(2.0 * t + depth));
        var grid: vec2f = stream * (3.17 * depth);
        var tile: vec3f = vec3f(floor(grid), depth);
        var seed: vec3f = fract(tile * vec3f(0.28, 0.51, 0.63) + vec3f(0.28, 0.59, 0.13));
        seed = fract((seed.xzy + seed.zxy) * (seed.xyz + vec3f(3.43, 5.91, 11.7)));
        var fleck: vec2f = fract(grid) - vec2f(0.21) - 0.58 * seed.xy;
        var size: f32 = 0.017 + 0.026 * seed.z;
        var blur: f32 = 0.43 * length(fwidth(grid)) + 0.026 / depth;
        var distanceToFleck: f32 = length(fleck * vec2f(0.91, 1.02)) / (size + blur);
        var dust: f32 = (1.0 - smoothstep(0.44, 1.25, distanceToFleck)) * size / (size + blur);
        var twinkle: f32 = 0.18 + 0.82 * ridge(cos(3.0 * t + 17.0 * seed.x));
        col += (pigment(0.441) + vec3f(0.46)) * dust * smoothstep(0.47, 0.95, seed.z) * twinkle * (0.38 + 1.71 * bell(4.6 * ink));
    }
    col *= 0.37 + 0.72 * bell(0.58 * length(p));

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`},vjPlasmaScriptPath:{glsl:`#version 300 es
precision highp float;

uniform float time;
uniform float phase;
uniform float bass;
uniform float mid;
out vec4 fragColor;

const float TAU = 6.28318530718;

vec3 pathPoint(float a, float t) {
    float bow = 5.0 * a + 3.0 * t + 0.48 * sin(2.0 * a - t);
    float x = 1.19 * cos(a) + (0.28 + 0.114 * mid) * cos(bow);
    float y = 0.34 * sin(a + 0.51 * sin(2.0 * t)) + (0.29 + 0.114 * bass) * sin(bow);
    float z = 0.58 * cos(3.0 * a - 2.0 * t) + 0.26 * sin(bow);
    return vec3(vec2(x, y) * (1.0 + 0.114 * z), z);
}

void main() {
    float t = TAU * fract(time + phase);
    vec2 coord = floor(gl_FragCoord.xy);
    float intervals = 80.0;
    float u = min(coord.x, intervals) / intervals;
    float angle = TAU * u;
    fragColor = vec4(pathPoint(angle, t), 1.0);
}
`,wgsl:`@group(0) @binding(0) var<uniform> time: f32;
@group(0) @binding(1) var<uniform> phase: f32;
@group(0) @binding(2) var<uniform> bass: f32;
@group(0) @binding(3) var<uniform> mid: f32;

const TAU: f32 = 6.28318530718;

fn pathPoint(a: f32, t: f32) -> vec3f {
    var bow: f32 = 5.0 * a + 3.0 * t + 0.48 * sin(2.0 * a - t);
    var x: f32 = 1.19 * cos(a) + (0.28 + 0.114 * mid) * cos(bow);
    var y: f32 = 0.34 * sin(a + 0.51 * sin(2.0 * t)) + (0.29 + 0.114 * bass) * sin(bow);
    var z: f32 = 0.58 * cos(3.0 * a - 2.0 * t) + 0.26 * sin(bow);
    return vec3f(vec2f(x, y) * (1.0 + 0.114 * z), z);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var t: f32 = TAU * fract(time + phase);
    var coord: vec2f = floor(position.xy);
    var intervals: f32 = 80.0;
    var u: f32 = min(coord.x, intervals) / intervals;
    var angle: f32 = TAU * u;
    return vec4f(pathPoint(angle, t), 1.0);
}
`}},r=null;if(t&&Object.keys(o).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(o))t.shaders[i]={...n}}t&&r&&(t.help=r);var v="vj/plasmaScript",d="vj",u="plasmaScript",p=t;export{p as default,v as effectId,u as effectName,r as help,d as namespace};
