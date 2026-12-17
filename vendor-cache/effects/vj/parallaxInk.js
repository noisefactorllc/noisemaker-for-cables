/* vj/parallaxInk */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Parallax Ink",func:"parallaxInk",namespace:"vj",description:"Split a source along its own luminance. Mids turn the displacement direction, bass changes the separation.",starter:!1,tags:["audio","distort"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.316,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjParallaxInk",inputs:{inputTex:"inputTex"},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj, synth

noise(scaleX: 92, scaleY: 77, octaves: 3, type: hermite, speed: 0, seed: 28, colorMode: oklab, hueRotation: 248)
    .parallaxInk(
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
    vec4 light = vec4(0.0);
    float mass = 0.0;
    float footprint = 0.83;
    for (int j = -2; j <= 2; j++) {
        for (int i = -2; i <= 2; i++) {
            vec2 v = vec2(float(i), float(j));
            float weight = 1.0 / (1.0 + dot(v, v));
            light += fetchPixel(hotTex, center + v, dims) * weight;
            mass += weight;
        }
    }
    vec4 streak = vec4(0.0);
    for (int i = 1; i <= 6; i++) {
        float d = float(i);
        vec2 offset = vec2(floor(0.5 + d * (0.62 + d * 0.36)), 0.0);
        vec4 pair = fetchPixel(hotTex, center + offset, dims)
            + fetchPixel(hotTex, center - offset, dims);
        streak += pair / (1.0 + d);
        footprint += 0.108 / (1.0 + d);
    }
    fragColor = (0.83 * light / mass + 0.054 * streak) / footprint;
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
    var light: vec4f = vec4f(0.0);
    var mass: f32 = 0.0;
    var footprint: f32 = 0.83;
    for (var j: i32 = -2; j <= 2; j++) {
        for (var i: i32 = -2; i <= 2; i++) {
            var v: vec2f = vec2f(f32(i), f32(j));
            var weight: f32 = 1.0 / (1.0 + dot(v, v));
            light += fetchPixel(hotTex, center + v, dims) * weight;
            mass += weight;
        }
    }
    var streak: vec4f = vec4f(0.0);
    for (var i: i32 = 1; i <= 6; i++) {
        var d: f32 = f32(i);
        var offset: vec2f = vec2f(floor(0.5 + d * (0.62 + d * 0.36)), 0.0);
        var pair: vec4f = fetchPixel(hotTex, center + offset, dims)
            + fetchPixel(hotTex, center - offset, dims);
        streak += pair / (1.0 + d);
        footprint += 0.108 / (1.0 + d);
    }
    return (0.83 * light / mass + 0.054 * streak) / footprint;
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
    // Only covered emitters scatter light. A uniform fade must keep its color.
    return vec4(hit.rgb * (bright * hit.a), hit.a);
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
    // Only covered emitters scatter light. A uniform fade must keep its color.
    return vec4f(hit.rgb * (bright * hit.a), hit.a);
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
    vec4 a = mix(fetchPixel(veilTex, base, dims), fetchPixel(veilTex, base + vec2(1.0, 0.0), dims), weight.x);
    vec4 b = mix(fetchPixel(veilTex, base + vec2(0.0, 1.0), dims), fetchPixel(veilTex, base + vec2(1.0), dims), weight.x);
    vec4 veil = mix(a, b, weight.y);
    // Divide after spreading both light and coverage. A sparse, faint source
    // cannot illuminate a solid neighbor as strongly as an opaque emitter.
    vec3 haze = veil.rgb / max(0.000001, max(veil.a, surface.a));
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
    var a: vec4f = mix(fetchPixel(veilTex, base, dims), fetchPixel(veilTex, base + vec2f(1.0, 0.0), dims), weight.x);
    var b: vec4f = mix(fetchPixel(veilTex, base + vec2f(0.0, 1.0), dims), fetchPixel(veilTex, base + vec2f(1.0), dims), weight.x);
    var veil: vec4f = mix(a, b, weight.y);
    // Divide after spreading both light and coverage. A sparse, faint source
    // cannot illuminate a solid neighbor as strongly as an opaque emitter.
    var haze: vec3f = veil.rgb / max(0.000001, max(veil.a, surface.a));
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
`},vjParallaxInk:{glsl:`#version 300 es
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
uniform sampler2D inputTex;
out vec4 fragColor;

const float TAU = 6.28318530718;

float bell(float x) {
    return 1.0 / (1.0 + x * x);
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

// Separate the plates at a fixed ink precision, independent of source coverage.
vec3 inkColor(vec4 source) {
    vec3 straight = source.rgb / max(source.a, 0.000001);
    return floor(straight * 255.0 + 0.5) / 255.0;
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    // Mirror at the source edges before shading in straight color.
    vec4 original = texture(inputTex, gl_FragCoord.xy / resolution);
    float tone = dot(inkColor(original), vec3(0.2126, 0.7152, 0.0722));
    float offset = tone - 0.5;
    float plate = smoothstep(0.12, 0.18, offset) + smoothstep(-0.16, -0.1, offset) - 1.0;
    vec2 drift = vec2(cos(2.0 * t + mid * 1.1), sin(2.0 * t + mid * 1.1));
    vec2 q = p + drift * (0.22 + 0.26 * bass) * (0.68 * plate + 0.32 * offset);
    vec2 ratio = vec2(resolution.y / resolution.x, 1.0);
    vec2 sourceUV = vec2(0.5) + q * ratio * 0.5;
    vec2 uv = vec2(1.0) - abs(fract(sourceUV * 0.5) * 2.0 - vec2(1.0));
    vec4 sampleColor = texture(inputTex, uv);
    vec3 base = inkColor(sampleColor);
    float luma = dot(base, vec3(0.2126, 0.7152, 0.0722));
    float boundary = abs(offset) - 0.138;
    float tint = 0.169 * luma + 0.067 * sin(t);
    float ink = bell(12.0 * boundary);
    col = base * (1.08 + 0.36 * luma);
    col += pigment(tint) * ink * (0.11 + 0.43 * treble);
    float layer = smoothstep(0.25, 0.332, luma) + smoothstep(0.637, 0.724, luma);
    float shadow = max(0.0, dot(vec2(dFdx(tone), abs(dFdy(tone))) * (resolution.y / 270.0), drift));
    col = col * 0.57 + pigment(-0.21 + 0.318 * layer) * (0.083 + 0.49 * layer);
    col *= bell(13.0 * shadow);
    col += (0.21 + 0.59 * treble) * neon(boundary, 0.014, 0.284);

    // The registration shadow moves with the light and stays within source alpha.
    vec2 delayUV = vec2(0.5) + (q - 0.074 * drift) * ratio * 0.5;
    vec4 prior = texture(inputTex, vec2(1.0) - abs(fract(delayUV * 0.5) * 2.0 - vec2(1.0)));
    float delay = dot(inkColor(prior), vec3(0.2126, 0.7152, 0.0722));
    float support = min(1.0, prior.a / max(0.000001, sampleColor.a));
    col *= 1.0 - 0.58 * smoothstep(0.03, 0.17, delay - luma) * support;
    col += pigment(0.49) * 0.71 * smoothstep(0.04, 0.32, luma - delay) * support;

    vec2 press = vec2(dot(p, drift), dot(p, vec2(-drift.y, drift.x)));
    float etch = 19.0 * (press.x + 0.39 * press.y) + 0.34 * plate;
    float lines = cos(TAU * etch);
    float halftone = smoothstep(0.53, 0.94, lines * cos(press.y * TAU * 22.0));
    float darkInk = 1.0 - smoothstep(0.17, 0.59, luma);
    float registration = max(0.0, tone - delay) * support;
    col *= 1.0 - darkInk * (0.24 + 0.56 * halftone);
    col += pigment(0.085) * registration * (0.14 + 1.19 * halftone) * (0.29 + 0.67 * treble);
    col += pigment(0.19) * bell(56.0 * (boundary - 0.039)) * (0.066 + 0.27 * lines * lines);

    // Carry linear light and coverage separately until the final resolve.
    fragColor = vec4(clamp(col, vec3(0.0), vec3(128.0)), sampleColor.a);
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

@group(0) @binding(10) var inputSampler: sampler;
@group(0) @binding(11) var inputTex: texture_2d<f32>;

const TAU: f32 = 6.28318530718;

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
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

// Separate the plates at a fixed ink precision, independent of source coverage.
fn inkColor(source: vec4f) -> vec3f {
    let straight: vec3f = source.rgb / max(source.a, 0.000001);
    return floor(straight * 255.0 + 0.5) / 255.0;
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    // Mirror at the source edges before shading in straight color.
    var original: vec4f = textureSample(inputTex, inputSampler, position.xy / resolution);
    var tone: f32 = dot(inkColor(original), vec3f(0.2126, 0.7152, 0.0722));
    var offset: f32 = tone - 0.5;
    var plate: f32 = smoothstep(0.12, 0.18, offset) + smoothstep(-0.16, -0.1, offset) - 1.0;
    var drift: vec2f = vec2f(cos(2.0 * t + mid * 1.1), sin(2.0 * t + mid * 1.1));
    var q: vec2f = p + drift * (0.22 + 0.26 * bass) * (0.68 * plate + 0.32 * offset);
    var ratio: vec2f = vec2f(resolution.y / resolution.x, 1.0);
    var sourceUV: vec2f = vec2f(0.5) + q * ratio * 0.5;
    var uv: vec2f = vec2f(1.0) - abs(fract(sourceUV * 0.5) * 2.0 - vec2f(1.0));
    var sampleColor: vec4f = textureSample(inputTex, inputSampler, uv);
    var base: vec3f = inkColor(sampleColor);
    var luma: f32 = dot(base, vec3f(0.2126, 0.7152, 0.0722));
    var boundary: f32 = abs(offset) - 0.138;
    var tint: f32 = 0.169 * luma + 0.067 * sin(t);
    var ink: f32 = bell(12.0 * boundary);
    col = base * (1.08 + 0.36 * luma);
    col += pigment(tint) * ink * (0.11 + 0.43 * treble);
    var layer: f32 = smoothstep(0.25, 0.332, luma) + smoothstep(0.637, 0.724, luma);
    var shadow: f32 = max(0.0, dot(vec2f(dpdx(tone), abs(dpdy(tone))) * (resolution.y / 270.0), drift));
    col = col * 0.57 + pigment(-0.21 + 0.318 * layer) * (0.083 + 0.49 * layer);
    col *= bell(13.0 * shadow);
    col += (0.21 + 0.59 * treble) * neon(boundary, 0.014, 0.284);

    // The registration shadow moves with the light and stays within source alpha.
    var delayUV: vec2f = vec2f(0.5) + (q - 0.074 * drift) * ratio * 0.5;
    var prior: vec4f = textureSample(inputTex, inputSampler, vec2f(1.0) - abs(fract(delayUV * 0.5) * 2.0 - vec2f(1.0)));
    var delay: f32 = dot(inkColor(prior), vec3f(0.2126, 0.7152, 0.0722));
    var support: f32 = min(1.0, prior.a / max(0.000001, sampleColor.a));
    col *= 1.0 - 0.58 * smoothstep(0.03, 0.17, delay - luma) * support;
    col += pigment(0.49) * 0.71 * smoothstep(0.04, 0.32, luma - delay) * support;

    var press: vec2f = vec2f(dot(p, drift), dot(p, vec2f(-drift.y, drift.x)));
    var etch: f32 = 19.0 * (press.x + 0.39 * press.y) + 0.34 * plate;
    var lines: f32 = cos(TAU * etch);
    var halftone: f32 = smoothstep(0.53, 0.94, lines * cos(press.y * TAU * 22.0));
    var darkInk: f32 = 1.0 - smoothstep(0.17, 0.59, luma);
    var registration: f32 = max(0.0, tone - delay) * support;
    col *= 1.0 - darkInk * (0.24 + 0.56 * halftone);
    col += pigment(0.085) * registration * (0.14 + 1.19 * halftone) * (0.29 + 0.67 * treble);
    col += pigment(0.19) * bell(56.0 * (boundary - 0.039)) * (0.066 + 0.27 * lines * lines);

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), sampleColor.a);
}
`}},a=null;if(n&&Object.keys(r).length>0){n.shaders||(n.shaders={});for(let[o,t]of Object.entries(r))n.shaders[o]={...t}}n&&a&&(n.help=a);var u="vj/parallaxInk",v="vj",d="parallaxInk",p=n;export{p as default,u as effectId,d as effectName,a as help,v as namespace};
