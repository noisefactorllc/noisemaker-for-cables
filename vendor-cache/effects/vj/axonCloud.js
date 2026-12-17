/* vj/axonCloud */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Axon Cloud",func:"axonCloud",namespace:"vj",description:"Sparks travel between pairs of glassy nerve cells. Bass spreads the branches and treble lights the finest threads.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjAxonCloud",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

axonCloud(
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
`},vjAxonCloud:{glsl:`#version 300 es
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

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    // Separate paired ganglia from the fine fibres behind them.
    vec2 eye = rot(p, 0.156 * sin(2.0 * t) + 0.114 * mid);
    float cloud = sin(3.7 * eye.x + t) + cos(4.0 * eye.y - 2.0 * t) + 0.56 * sin(6.6 * eye.y + 3.2 * eye.x);
    col = pigment(0.145) * (0.072 + 0.126 * pulse(cloud * 2.0 + t));
    col += pigment(-0.054) * (0.18 + 0.082 * sin(cloud)) * bell(1.63 * length(eye));
    // Receding chains of cells give the discharges a volume to travel through.
    for (int j = 0; j < 4; j++) {
        float row = float(j);
        vec2 remote = rot(eye, 0.221 * sin(t + row)) + vec2(0.076 * row * sin(t), 0.13 * sin(3.0 * eye.x - t + row));
        vec2 lanes = remote * vec2(2.0 + 0.74 * row, 2.9 + row) + vec2(0.48 * row, 0.56 * cos(t + row));
        vec2 indexCell = floor(lanes);
        float pulseCell = pulse(dot(indexCell, vec2(7.43, 2.387)) - 3.0 * t);
        vec2 site = fract(lanes) - vec2(0.5) + 0.116 * cos(indexCell.yx * 3.16 + vec2(t));
        float membraneD = length(site) - 0.149 - 0.082 * pulseCell;
        float thorn = ridge(cos(9.0 * angleOf(site) + 2.0 * t));
        col += pigment(0.181 - 0.031 * row) * (0.056 + 0.117 * thorn) * bell(26.0 * membraneD) * pulseCell;
    }
    for (int i = 0; i < 3; i++) {
        float k = float(i);
        float z = 0.5 * k;
        float bend = 2.0 * t + 2.3 * k;
        vec2 shift = vec2(0.123 * cos(bend), 0.143 * sin(bend));
        vec2 q = rot(eye - shift, 0.44 * sin(bend) + 0.16 * mid) * (1.53 - 0.59 * z);
        float span = 0.61 + 0.162 * sin(3.0 * t + k) + 0.17 * bass;
        float x = length(vec2(q.x, 0.012)) - span;
        float arch = 0.22 * sin(2.57 * q.x + bend) + 0.142 * cos(4.62 * q.x - 3.0 * t + k);
        float y = q.y - arch;
        float node = length(vec2(x, y));
        float voltage = ridge(cos(5.8 * q.x - 6.0 * t - 1.47 * k));
        float axis = y + 0.058 * sin(12.0 * x + 3.0 * t);
        float tip = 0.33 + 0.156 * bass;
        float fork = length(vec2(axis, 0.017)) - tip * x - 0.066 * sin(7.6 * x - bend);
        float dendrite = length(vec2(fork, 0.013)) - max(0.0, 0.279 * (x - 0.126));
        float twig = abs(dendrite) - 0.111 * abs(x - 0.29) * (1.0 + 0.52 * cos(12.0 * y + 2.0 * t));
        float branch = mix(abs(axis), min(abs(dendrite), abs(fork)), smoothstep(-0.11, 0.084, x));
        float thickness = 0.006 + 0.006 * z + 0.008 * voltage;
        float extension = smoothstep(-0.04, 0.35, x);
        vec3 light = pigment(0.161 - 0.24 * z) * (0.16 + 0.62 * voltage) * bell(9.3 * branch);
        light += neon(branch, thickness, 0.088 - 0.144 * z) * (0.43 + 0.46 * voltage);
        light += neon(twig, 0.0036, 0.266) * (0.23 + 0.77 * treble) * extension;
        float sheath = bell(cell(6.3 * x + 0.47 * axis - 3.0 * t / TAU) * 13.0);
        light += pigment(0.047) * sheath * bell(97.0 * (branch - 0.026)) * (0.47 + 0.71 * treble);
        float charge = ridge(cos(19.2 * x - 7.0 * t + 1.25 * k));
        light += (vec3(0.46) + pigment(-0.394)) * charge * bell(33.0 * branch) * 1.63;
        float pulseRadius = 0.104 + 0.037 * voltage;
        float radial = node / pulseRadius;
        float core = bell(2.3 * radial);
        float membrane = radial - 1.0 + 0.124 * cos(26.0 * x - 2.0 * t);
        float polar = angleOf(vec2(x, y));
        float tentacle = abs(sin(polar * 8.0 + 1.37 * sin(9.0 * node + bend))) * node;
        float halo = bell(7.34 * (node - 0.17));
        float tipNode = length(vec2(node - 0.244 - 0.057 * sin(3.0 * polar + bend), 0.274 * sin(8.0 * polar + 1.37 * sin(9.0 * node + bend))));
        light += neon(tentacle, 0.017, 0.12) * (0.13 + 0.35 * voltage) * halo;
        light += (pigment(-0.327) + vec3(0.37)) * (0.64 + voltage) * bell(39.0 * tipNode);
        float bundle = branch - 0.037 - 0.011 * sin(42.0 * x + 3.0 * t);
        light += neon(bundle, 0.003, -0.081) * (0.18 + 0.27 * charge);
        vec2 uv = vec2(x * sign(q.x),y) / pulseRadius;
        float gel = sqrt(max(0.0,1.0 - dot(uv,uv)));
        vec3 norm = vec3(uv,gel);
        vec3 reflected = 2.0 * norm * gel - vec3(0.0,0.0,1.0);
        float glint = ridge(dot(reflected,normalize(vec3(-0.75,0.77,0.21 + 0.32 * sin(t)))));
        float vein = bell(11.0 * (reflected.y - 0.21 * sin(7.0 * reflected.x + bend)));
        float shell = 1.0 - smoothstep(0.91,1.04,radial);
        light *= 1.0 - 0.87 * shell;
        light += pigment(-0.076) * (0.64 + voltage) * bell(radial);
        light += neon(membrane, 0.046, 0.213) * (0.41 + 0.54 * voltage);
        light += (pigment(-0.417) + vec3(0.87)) * core * (0.32 + 0.91 * gel + voltage);
        light += shell * (pigment(0.143) * (0.77 + voltage) * vein + vec3(3.1 * glint));
        col *= 1.0 - z * 0.79 * bell(0.86 * radial);
        col += light * (0.197 + 0.657 * z);
    }

    // Flecks in the foreground drift at a different speed from the surface.
    for (int j = 0; j < 3; j++) {
        float depth = 1.0 + float(j);
        vec2 stream = eye + vec2(0.22 * cos(t + depth), 0.15 * sin(2.0 * t + depth));
        vec2 grid = stream * (3.17 * depth);
        vec3 tile = vec3(floor(grid), depth);
        vec3 seed = fract(tile * vec3(0.28, 0.51, 0.63) + vec3(0.28, 0.59, 0.13));
        seed = fract((seed.xzy + seed.zxy) * (seed.xyz + vec3(3.43, 5.91, 11.7)));
        vec2 fleck = fract(grid) - vec2(0.21) - 0.58 * seed.xy;
        float size = 0.017 + 0.026 * seed.z;
        float blur = 0.43 * length(fwidth(grid)) + 0.026 / depth;
        float distanceToFleck = length(fleck) / (size + blur);
        float dust = (1.0 - smoothstep(0.44, 1.25, distanceToFleck)) * size / (size + blur);
        float twinkle = 0.18 + 0.82 * ridge(cos(3.0 * t + 17.0 * seed.x));
        col += (pigment(-0.054) + vec3(0.46)) * dust * smoothstep(0.47, 0.95, seed.z) * twinkle * (0.76 + 1.32 * pulse(5.1 * eye.x - 4.0 * t));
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

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    // Separate paired ganglia from the fine fibres behind them.
    var eye: vec2f = rot(p, 0.156 * sin(2.0 * t) + 0.114 * mid);
    var cloud: f32 = sin(3.7 * eye.x + t) + cos(4.0 * eye.y - 2.0 * t) + 0.56 * sin(6.6 * eye.y + 3.2 * eye.x);
    col = pigment(0.145) * (0.072 + 0.126 * pulse(cloud * 2.0 + t));
    col += pigment(-0.054) * (0.18 + 0.082 * sin(cloud)) * bell(1.63 * length(eye));
    // Receding chains of cells give the discharges a volume to travel through.
    for (var j: i32 = 0; j < 4; j++) {
        var row: f32 = f32(j);
        var remote: vec2f = rot(eye, 0.221 * sin(t + row)) + vec2f(0.076 * row * sin(t), 0.13 * sin(3.0 * eye.x - t + row));
        var lanes: vec2f = remote * vec2f(2.0 + 0.74 * row, 2.9 + row) + vec2f(0.48 * row, 0.56 * cos(t + row));
        var indexCell: vec2f = floor(lanes);
        var pulseCell: f32 = pulse(dot(indexCell, vec2f(7.43, 2.387)) - 3.0 * t);
        var site: vec2f = fract(lanes) - vec2f(0.5) + 0.116 * cos(indexCell.yx * 3.16 + vec2f(t));
        var membraneD: f32 = length(site) - 0.149 - 0.082 * pulseCell;
        var thorn: f32 = ridge(cos(9.0 * angleOf(site) + 2.0 * t));
        col += pigment(0.181 - 0.031 * row) * (0.056 + 0.117 * thorn) * bell(26.0 * membraneD) * pulseCell;
    }
    for (var i: i32 = 0; i < 3; i++) {
        var k: f32 = f32(i);
        var z: f32 = 0.5 * k;
        var bend: f32 = 2.0 * t + 2.3 * k;
        var shift: vec2f = vec2f(0.123 * cos(bend), 0.143 * sin(bend));
        var q: vec2f = rot(eye - shift, 0.44 * sin(bend) + 0.16 * mid) * (1.53 - 0.59 * z);
        var span: f32 = 0.61 + 0.162 * sin(3.0 * t + k) + 0.17 * bass;
        var x: f32 = length(vec2f(q.x, 0.012)) - span;
        var arch: f32 = 0.22 * sin(2.57 * q.x + bend) + 0.142 * cos(4.62 * q.x - 3.0 * t + k);
        var y: f32 = q.y - arch;
        var node: f32 = length(vec2f(x, y));
        var voltage: f32 = ridge(cos(5.8 * q.x - 6.0 * t - 1.47 * k));
        var axis: f32 = y + 0.058 * sin(12.0 * x + 3.0 * t);
        var tip: f32 = 0.33 + 0.156 * bass;
        var fork: f32 = length(vec2f(axis, 0.017)) - tip * x - 0.066 * sin(7.6 * x - bend);
        var dendrite: f32 = length(vec2f(fork, 0.013)) - max(0.0, 0.279 * (x - 0.126));
        var twig: f32 = abs(dendrite) - 0.111 * abs(x - 0.29) * (1.0 + 0.52 * cos(12.0 * y + 2.0 * t));
        var branch: f32 = mix(abs(axis), min(abs(dendrite), abs(fork)), smoothstep(-0.11, 0.084, x));
        var thickness: f32 = 0.006 + 0.006 * z + 0.008 * voltage;
        var extension: f32 = smoothstep(-0.04, 0.35, x);
        var light: vec3f = pigment(0.161 - 0.24 * z) * (0.16 + 0.62 * voltage) * bell(9.3 * branch);
        light += neon(branch, thickness, 0.088 - 0.144 * z) * (0.43 + 0.46 * voltage);
        light += neon(twig, 0.0036, 0.266) * (0.23 + 0.77 * treble) * extension;
        var sheath: f32 = bell(cell(6.3 * x + 0.47 * axis - 3.0 * t / TAU) * 13.0);
        light += pigment(0.047) * sheath * bell(97.0 * (branch - 0.026)) * (0.47 + 0.71 * treble);
        var charge: f32 = ridge(cos(19.2 * x - 7.0 * t + 1.25 * k));
        light += (vec3f(0.46) + pigment(-0.394)) * charge * bell(33.0 * branch) * 1.63;
        var pulseRadius: f32 = 0.104 + 0.037 * voltage;
        var radial: f32 = node / pulseRadius;
        var core: f32 = bell(2.3 * radial);
        var membrane: f32 = radial - 1.0 + 0.124 * cos(26.0 * x - 2.0 * t);
        var polar: f32 = angleOf(vec2f(x, y));
        var tentacle: f32 = abs(sin(polar * 8.0 + 1.37 * sin(9.0 * node + bend))) * node;
        var halo: f32 = bell(7.34 * (node - 0.17));
        var tipNode: f32 = length(vec2f(node - 0.244 - 0.057 * sin(3.0 * polar + bend), 0.274 * sin(8.0 * polar + 1.37 * sin(9.0 * node + bend))));
        light += neon(tentacle, 0.017, 0.12) * (0.13 + 0.35 * voltage) * halo;
        light += (pigment(-0.327) + vec3f(0.37)) * (0.64 + voltage) * bell(39.0 * tipNode);
        var bundle: f32 = branch - 0.037 - 0.011 * sin(42.0 * x + 3.0 * t);
        light += neon(bundle, 0.003, -0.081) * (0.18 + 0.27 * charge);
        var uv: vec2f = vec2f(x * sign(q.x),y) / pulseRadius;
        var gel: f32 = sqrt(max(0.0,1.0 - dot(uv,uv)));
        var norm: vec3f = vec3f(uv,gel);
        var reflected: vec3f = 2.0 * norm * gel - vec3f(0.0,0.0,1.0);
        var glint: f32 = ridge(dot(reflected,normalize(vec3f(-0.75,0.77,0.21 + 0.32 * sin(t)))));
        var vein: f32 = bell(11.0 * (reflected.y - 0.21 * sin(7.0 * reflected.x + bend)));
        var shell: f32 = 1.0 - smoothstep(0.91,1.04,radial);
        light *= 1.0 - 0.87 * shell;
        light += pigment(-0.076) * (0.64 + voltage) * bell(radial);
        light += neon(membrane, 0.046, 0.213) * (0.41 + 0.54 * voltage);
        light += (pigment(-0.417) + vec3f(0.87)) * core * (0.32 + 0.91 * gel + voltage);
        light += shell * (pigment(0.143) * (0.77 + voltage) * vein + vec3f(3.1 * glint));
        col *= 1.0 - z * 0.79 * bell(0.86 * radial);
        col += light * (0.197 + 0.657 * z);
    }

    // Flecks in the foreground drift at a different speed from the surface.
    for (var j: i32 = 0; j < 3; j++) {
        var depth: f32 = 1.0 + f32(j);
        var stream: vec2f = eye + vec2f(0.22 * cos(t + depth), 0.15 * sin(2.0 * t + depth));
        var grid: vec2f = stream * (3.17 * depth);
        var tile: vec3f = vec3f(floor(grid), depth);
        var seed: vec3f = fract(tile * vec3f(0.28, 0.51, 0.63) + vec3f(0.28, 0.59, 0.13));
        seed = fract((seed.xzy + seed.zxy) * (seed.xyz + vec3f(3.43, 5.91, 11.7)));
        var fleck: vec2f = fract(grid) - vec2f(0.21) - 0.58 * seed.xy;
        var size: f32 = 0.017 + 0.026 * seed.z;
        var blur: f32 = 0.43 * length(fwidth(grid)) + 0.026 / depth;
        var distanceToFleck: f32 = length(fleck) / (size + blur);
        var dust: f32 = (1.0 - smoothstep(0.44, 1.25, distanceToFleck)) * size / (size + blur);
        var twinkle: f32 = 0.18 + 0.82 * ridge(cos(3.0 * t + 17.0 * seed.x));
        col += (pigment(-0.054) + vec3f(0.46)) * dust * smoothstep(0.47, 0.95, seed.z) * twinkle * (0.76 + 1.32 * pulse(5.1 * eye.x - 4.0 * t));
    }
    col *= 0.37 + 0.72 * bell(0.58 * length(p));

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},a=null;if(t&&Object.keys(o).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(o))t.shaders[r]={...n}}t&&a&&(t.help=a);var v="vj/axonCloud",d="vj",h="axonCloud",g=t;export{g as default,v as effectId,h as effectName,a as help,d as namespace};
