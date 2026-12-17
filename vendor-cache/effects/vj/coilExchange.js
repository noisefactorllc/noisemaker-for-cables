/* vj/coilExchange */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Coil Exchange",func:"coilExchange",namespace:"vj",description:"A pair of chrome helices wind around a strand of glowing beads.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.63,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjCoilExchange",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

coilExchange(
    bass: audio(band: audioBand.low, min: 0, max: 1),
    mid: audio(band: audioBand.mid, min: 0, max: 1),
    treble: audio(band: audioBand.high, min: 0, max: 1)
).write(o0)
render(o0)`,loopLevel:"exact",tiling:"none",tilingReason:"The bloom and diffraction passes gather light from the entire frame."});var i={diffuse:{glsl:`#version 300 es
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
`},vjCoilExchange:{glsl:`#version 300 es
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
    vec3 q = vec3(rot(point.xy, 0.227 * sin(3.0 * t) + 0.11 * cos(2.0 * t)), point.z);
    q = vec3(rot(q.xz, 0.41 * sin(2.0 * t)), q.y);
    float arch = 0.14 * sin(2.6 * q.x + 3.0 * t);
    vec2 spine = q.yz - vec2(0.068 * cos(3.0 * t + q.x), arch);
    float along = clamp(q.x, -1.19, 1.19);
    float turn = along * (4.0 + 0.73 * sin(3.0 * t)) + 4.0 * t + mid * 1.71;
    vec2 s = rot(spine, turn);
    float mouth = 0.318 + 0.084 * bass + 0.097 * sin(3.2 * along - 5.0 * t);
    float tube = length(vec3(abs(s.x) - mouth, s.y, q.x - along)) - 0.079;
    float beat = ridge(cos(5.0 * q.x - 6.0 * t));
    float core = length(vec3(cell(q.x * 3.4) / 3.4, spine)) - 0.084 - 0.039 * beat;
    float d = min(tube * 0.416, max(abs(q.x) - 1.32, core * 0.67));
    float stripe = q.x + 0.51 * s.y + 0.23 * sign(s.x) * smoothstep(0.14, 0.24, length(s));
    return vec2(d, stripe);
}

// Integer cell IDs keep the same lights in view when the camera reverses.
float seedAt(vec2 id) {
    uint x = uint(int(id.x)) * 1597334677u + uint(int(id.y)) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

float densityAt(vec2 p) {
    vec2 a = floor(p);
    vec2 uv = fract(p);
    vec2 u = uv * uv * (vec2(3.0) - 2.0 * uv);
    float b = mix(seedAt(a), seedAt(a + vec2(1.0, 0.0)), u.x);
    float c = mix(seedAt(a + vec2(0.0, 1.0)), seedAt(a + vec2(1.0)), u.x);
    return mix(b, c, u.y);
}

float vaporAt(vec2 p) {
    vec2 q = p;
    float density = 0.0;
    float scale = 0.53;
    for (int j = 0; j < 5; j++) {
        density += scale * densityAt(q);
        q = vec2(q.x * 1.72 + q.y * 1.15, q.y * 1.72 - q.x * 1.15) + vec2(17.87, 8.21);
        scale *= 0.51;
    }
    return density;
}

// Glints remain inside their cells. The two planes share a camera and drift at different depths.
vec3 pinlights(vec2 uv, float scale, float t, float tint, float defocus) {
    vec2 q = uv * scale;
    vec2 id = floor(q);
    float depth = seedAt(id);
    float orbit = TAU * seedAt(id + vec2(11.0, 27.0));
    vec2 center = vec2(0.17) + 0.66 * vec2(seedAt(id + vec2(97.0, 0.0)), seedAt(id - vec2(23.0, 79.0)));
    vec2 wind = vec2(cos(orbit + t), sin(orbit + 2.0 * t));
    vec2 delta = fract(q) - center - 0.076 * wind;
    float d = length(delta);
    float dotSize = 0.013 + 0.012 * depth;
    float aperture = max(dotSize + defocus * depth, 1.23 * scale / (resolution.y * zoom));
    float normalized = d / aperture;
    float transmission = dotSize / aperture;
    float glint = 0.36 + 0.64 * ridge(cos(orbit - 2.0 * t));
    float brightness = 8.0 * depth * depth * depth * glint * transmission * transmission;
    float light = bell(normalized) * (1.0 - smoothstep(0.035, 0.092, d));
    float rays = bell(110.0 * delta.x) + bell(110.0 * delta.y);
    light += 0.092 * rays * bell(21.0 * d) * smoothstep(0.8, 1.0, depth);
    return (pigment(tint + 0.21 * depth) + vec3(0.32)) * light * brightness;
}

// Project a series of ridges through moving haze. Near spires cross the distant light.
vec3 basin(vec2 uv, float t, float tint, float horizon, float spires) {
    float path = 0.67 * sin(t + 7.02) + 0.14 * cos(2.0 * t);
    vec2 sky = vec2(uv.x + 0.14 * path, uv.y - horizon);
    vec2 lamp = sky - vec2(0.77 + 0.34 * sin(t), 0.41 + 0.09 * cos(2.0 * t));
    float ray = length(lamp);
    float wisps = vaporAt(sky * vec2(1.81, 8.14) + vec2(0.32 * cos(t), 0.24 * sin(t)));
    float sun = 1.0 - smoothstep(0.146, 0.155, ray);
    vec3 glowColor = pigment(tint + 0.33) + vec3(0.23, 0.12, 0.09);
    vec3 air = pigment(tint) * (0.028 + 0.52 * bell(2.76 * sky.y) * (0.38 + wisps));
    air += glowColor * (2.77 * sun + 1.4 * bell(3.3 * ray) + 0.31 * bell(24.0 * lamp.y)) * (0.15 + 1.19 * wisps);
    air += pinlights(sky, 13.0, t, tint, 0.0) * smoothstep(0.13, 0.92, sky.y);
    if (sky.y > 0.84) { return air; }
    // Follow a viewing ray over the basalt bed, retaining the closest grazing hit.
    float best = 1.0;
    float travel = 4.0;
    float prev = 0.24;
    float lastZ = 0.29;
    vec2 offset = vec2(0.69 * path, 0.17 * sin(t));
    for (int k = 0; k < 14; k++) {
        float depth = 0.41 + 0.083 * float(k) + 0.0151 * float(k * k);
        vec2 footprint = vec2(uv.x * depth, depth) + offset;
        float baseRock = densityAt(footprint * vec2(2.21, 1.44));
        float rough = abs(sin(12.0 * footprint.x + 9.4 * footprint.y + 6.0 * baseRock));
        float reliefY = (0.69 + spires * 0.36) * baseRock + 0.129 * rough - 0.531;
        float gap = (sky.y + 0.24) * depth - reliefY - 0.36 * smoothstep(0.5, 1.51, depth) + 0.21;
        if (gap < best) {
            best = gap;
            travel = mix(lastZ, depth, clamp(prev / max(0.0001,prev - gap), 0.0, 1.0));
        }
        if (gap < -0.005) { break; }
        lastZ = depth;
        prev = gap;
    }
    if (best < 0.03) {
        vec2 hit = vec2(uv.x * travel,travel) + offset;
        vec2 mapUV = hit * vec2(2.21, 1.44);
        float base = densityAt(mapUV);
        float slopeX = densityAt(mapUV + vec2(0.047,0.0)) - base;
        float slopeZ = densityAt(mapUV + vec2(0.0,0.054)) - base;
        vec3 normal = normalize(vec3(-slopeX,0.02,-0.69 * slopeZ));
        float lit = max(0.0,dot(normal,vec3(0.75,0.33,0.57)));
        float strata = densityAt(hit * 11.2 + vec2(travel * 6.0,sky.y * travel * 39.0));
        float fade = smoothstep(0.47,4.9,travel);
        vec3 rock = pigment(tint + 0.073) * (0.059 + 0.14 * strata + 0.26 * fade);
        rock += glowColor * (0.13 + 0.93 * bell(2.3 * ray)) * lit * (strata * 0.65 + 0.19);
        rock += glowColor * 0.35 * bell(91.0 * best) * strata;
        air = mix(air,rock,(1.0 - 0.56 * fade) * (1.0 - smoothstep(-0.006,0.005,best)));
    }
    return air;
}

// Foreshorten the windings about the horizon and resolve them against the axle.
vec3 terminal(vec3 sky, vec2 uv, float t) {
    float x = abs(uv.x);
    float aa = 1.48 / (resolution.y * zoom);
    float foot = length(vec2(x, 3.9 * (uv.y + 0.062)));
    float pulse = ridge(cos(6.0 * t));
    float head = length(vec2(x, uv.y - 1.212));
    vec3 brass = pigment(0.46) + vec3(0.063);
    vec3 plasma = pigment(-0.111) + vec3(0.058);
    vec3 col = sky * (1.0 - 0.91 * bell(4.7 * foot));
    col += plasma * (0.15 + 0.41 * pulse) * bell(5.84 * head);
    if (x > 0.31 || uv.y < -0.26 || uv.y > 1.46) { return col; }

    // Rubbed metal against the pavement. Carry the rim into its reflection.
    float baseZ = sqrt(max(0.0, 0.207 * 0.207 - x * x));
    float baseY = uv.y + 0.062 + 0.256 * baseZ;
    float polish = bell(29.0 * (uv.x - 0.35 * baseZ));
    float ground = 1.0 - smoothstep(0.207 - aa, 0.207 + aa, foot);
    col = mix(col, brass * (0.08 + 0.42 * polish), ground);
    col += plasma * bell(49.0 * (baseY + 0.033)) * smoothstep(-0.26, -0.15, uv.y) * (0.14 + polish) * (1.0 - smoothstep(0.17, 0.22, x));
    float h = uv.y + (0.58 - uv.y) * 0.42 * baseZ;
    float heel = 1.0 - smoothstep(0.027, 0.19, h);
    float cap = smoothstep(1.01, 1.105, h) * (1.0 - smoothstep(1.107, 1.17, h));
    float radius = 0.049 + 0.158 * heel + 0.072 * cap;
    float z = sqrt(max(0.0, radius * radius - x * x));
    float angle = atan(uv.x, z + 0.0001);
    float lathe = h + (h - 0.58) * 0.42 * (baseZ - z);
    float ridgeY = abs(cell(19.0 * lathe));
    float flute = bell(19.0 * sin(8.0 * angle + 4.0 * lathe));
    float highlight = bell(8.6 * (angle - 0.45 + 0.21 * sin(2.0 * t)));
    vec3 metal = brass * (0.056 + 1.27 * highlight + 0.38 * flute + 0.21 * bell(9.0 * ridgeY));
    metal += plasma * (0.053 + 0.79 * pulse) * bell(5.7 * (angle - 1.26));
    metal += vec3(0.89) * bell(19.0 * (angle + 0.53)) * (0.21 + heel + cap);
    metal += plasma * (0.37 + 1.93 * polish) * bell(179.0 * (baseY - 0.019));
    float d = max(max(-baseY, h - 1.21), x - radius);
    col = mix(col, metal, 1.0 - smoothstep(-aa, aa, d));

    // Keep the rear arc behind the shaft. A current travels up the helix.
    if (uv.y > 0.13 && uv.y < 1.1) {
        float turn = clamp(floor((uv.y - 0.149) / 0.148), 0.0, 5.0);
        float yc = 0.223 + turn * 0.148;
        float charge = ridge(cos(turn * 1.14 - 5.0 * t));
        float r = 0.135 + 0.026 * cos(turn * 1.14 - 5.0 * t) + 0.031 * bass;
        float side = sqrt(max(0.0, r * r - x * x));
        float slope = (yc - 0.58) * 0.49;
        float delta = uv.y - yc - 0.077 * uv.x * sin(3.0 * t + turn);
        float front = delta - slope * side;
        float rear = delta + slope * side;
        float wire = length(vec2(max(x - r, 0.0), front));
        float back = length(vec2(max(x - r, 0.0), rear));
        float roll = sqrt(max(0.0, 1.0 - wire * wire / 0.000361));
        float a = atan(uv.x, side + 0.0001);
        float chase = ridge(cos(4.0 * a - turn + 6.0 * t));
        vec3 enamel = plasma * (0.049 + 0.31 * roll + 1.19 * chase * roll + 0.32 * charge);
        enamel += (brass + vec3(0.42)) * (0.28 + 1.91 * chase) * bell(284.0 * (front - 0.009 * roll));
        enamel += vec3(0.58) * bell(12.0 * (a + 0.51)) * roll;
        float exposed = smoothstep(0.049 - aa, 0.049 + aa, x);
        col = mix(col, plasma * (0.13 + 0.5 * charge), exposed * (1.0 - smoothstep(0.015 - aa, 0.015 + aa, back)));
        col = mix(col, enamel, 1.0 - smoothstep(0.019 - aa, 0.019 + aa, wire));
        col += plasma * (0.11 + 0.65 * charge) * bell(59.0 * wire) * (1.0 - smoothstep(0.052, 0.074, abs(uv.y - yc)));
    }
    float crownZ = sqrt(max(0.0, 0.081 * 0.081 - head * head));
    vec3 n = vec3(uv.x, uv.y - 1.212, crownZ) / 0.081;
    float key = ridge(dot(n, vec3(0.36, 0.62, 0.69)));
    vec3 sphere = brass * (0.14 + 0.75 * n.z) + plasma * (0.42 + 1.6 * pulse) * (1.0 - n.z);
    sphere += vec3(2.2 * key + 0.56 * bell(9.4 * (n.y + 0.29))) * n.z;
    col = mix(col, sphere, 1.0 - smoothstep(0.081 - aa, 0.081 + aa, head));
    return col + plasma * (0.21 + pulse) * bell(87.0 * (head - 0.087)) * (1.0 - smoothstep(0.12, 0.22, head));
}

// Fractures in the obsidian pavement catch glancing light from above.
vec3 tessellate(vec3 sky, vec2 uv, float t, float tint, float lamp) {
    if (uv.y >= 0.0) { return sky; }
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
    windowUV.x = windowUV.x * 1.07;

    vec2 drift = vec2(0.153 * cos(t), 0.084 * sin(2.0 * t));
    p -= drift;
    float lens = 3.11 + 0.144 * sin(4.0 * t);
    vec3 ray = normalize(vec3(p, -lens));
    vec3 origin = vec3(0.0, 0.0, 3.55);
    // Clip against the coil envelope in its rotated cross-section.
    float tilt = 0.227 * sin(3.0 * t) + 0.11 * cos(2.0 * t);
    float swivel = 0.41 * sin(2.0 * t);
    vec2 slope = rot(ray.xy, tilt);
    vec2 axisRay = vec2(rot(vec2(slope.x, ray.z), swivel).y, slope.y);
    vec2 axisStart = vec2(origin.z * cos(swivel), 0.0);
    float projected = -dot(axisStart, axisRay);
    float raySquare = max(0.000001, dot(axisRay, axisRay));
    float cylinder = projected * projected - raySquare * (dot(axisStart, axisStart) - 0.81 * 0.81);
    float halfSpan = sqrt(max(0.0, cylinder));
    float reach = 1.56;
    float aim = -dot(origin, ray);
    float entry = reach * reach - dot(origin, origin) + aim * aim;
    float globe = sqrt(max(0.0, entry));
    float travel = max(aim - globe, (projected - halfSpan) / raySquare);
    float farSide = min(aim + globe, (projected + halfSpan) / raySquare);
    float envelope = smoothstep(0.0, 0.094, cylinder) * smoothstep(0.0, 0.17, farSide - travel);
    float cone = 1.0 / (lens * zoom * resolution.y);
    float closest = 1.0;
    float gapPixels = 1.55;
    float surfaceTravel = travel;
    vec2 surfaceHit = vec2(1.0);
    vec3 pos = origin;
    vec2 hit = vec2(1.0);
    for (int i = 0; i < 66; i++) {
        if (entry < 0.0 || cylinder < 0.0 || travel > farSide) { break; }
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
        if (hit.x < max(0.00045, 0.56 * cone * travel)) { break; }
        travel += hit.x * 0.92;
    }
    travel = surfaceTravel;
    pos = origin + travel * ray;
    hit = surfaceHit;
    float pixel = max(0.0005, cone * travel);
    float radius = length(pos);
    float coverage = 1.0 - smoothstep(0.34, 1.55, gapPixels);
    // Wide standing waves meet an electrical discharge behind the coils.
    // The opaque part of a hit replaces the environment completely.
    if (coverage < 1.0) {
        vec2 wall = p + 0.7 * drift;
        float arc = wall.y - 0.15 * sin(4.0 * wall.x + 3.0 * t);
        float hum = sin(14.0 * wall.x - 6.0 * t) + 0.47 * sin(31.0 * wall.x + 5.0 * t);
        float spark = ridge(cos(4.0 * wall.x - 7.0 * t));
        float wave = abs(arc - 0.037 * hum) - 0.48 - 0.21 * cos(3.0 * wall.x + 4.0 * t);
        col = pigment(-0.096) * (0.042 + 0.26 * bell(2.02 * arc));
        col += pigment(0.16) * (0.098 + 0.72 * spark) * bell(6.8 * wave);
        col += pigment(0.42) * (0.25 + 1.29 * spark) * bell(27.0 * (arc - 0.086 * hum));
        col += vec3(0.28 * spark * bell(58.0 * (arc - 0.086 * hum)));
        col += pigment(0.06) * (0.023 + 0.29 * glow) * bell(closest * 15.0) * envelope * smoothstep(0.0, 0.24, entry);
        col = 0.52 * col + 0.79 * basin(windowUV, t, 0.43, -0.34, 0.7);
        vec2 gridUV = vista + vec2(0.08 * cos(t), 0.81);
        float corona = 0.52 + 0.41 * sin(t * 4.0);
        float lightning = abs(gridUV.y - 0.84 + 0.33 * sin(1.8 * gridUV.x + t) + 0.14 * sin(8.0 * gridUV.x + 3.0 * t) + 0.29 * vaporAt(9.0 * gridUV + vec2(cos(t), sin(t))));
        col += pigment(-0.13) * (0.09 + 0.32 * corona) * bell(2.0 * (gridUV.y - 0.8));
        col += (pigment(-0.11) + vec3(0.26)) * corona * (2.16 * bell(177.0 * lightning) + 0.77 * bell(14.0 * lightning));
        float slack = 1.31 * 1.31 - gridUV.x * gridUV.x;
        float wire = gridUV.y - 1.238 + slack * (0.288 + 0.032 * sin(3.0 * t) + 0.044 * mid);
        float ropeY = wire + 0.052 * (1.0 - step(-0.026,wire));
        float rope = abs(ropeY);
        float spec = sqrt(max(0.0,1.0 - rope * rope * 7311.0));
        float clamps = abs(fract(8.0 * gridUV.x) - 0.5);
        float power = ridge(cos(gridUV.x * 6.31 - 5.0 * t));
        col = mix(col, pigment(0.458) * (0.062 + 0.17 * spec + (0.72 + power) * bell(476.0 * (ropeY - 0.008 * spec))), 1.0 - smoothstep(0.008, 0.014, rope));
        col += pigment(0.472) * bell(34.0 * length(vec2(0.155 * clamps, wire))) * (0.31 + 1.86 * power);
        col = tessellate(col, gridUV, t, 0.39, -drift.x);
        col = terminal(col, vec2(abs(gridUV.x) - 1.31, gridUV.y), t + 0.29 * smoothstep(-1.0, 1.0, gridUV.x));
    }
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
        float s = v.y - v.x;
        float contact = clamp(0.6 * field(pos + 0.06 * n, t).x / 0.06
            + 0.4 * field(pos + 0.19 * n, t).x / 0.19, 0.0, 1.0);
        vec3 key = normalize(vec3(-0.55 + 0.82 * cos(3.0 * t), 0.57 + 0.24 * sin(4.0 * t), 0.48));
        float diffuse = clamp(dot(n, key), 0.0, 1.0);
        float sheen = bell(8.0 * (s - 0.38 - 0.41 * sin(3.0 * t))) + 0.56 * bell(12.0 * (v.y + 0.48));
        float specular = ridge(max(dot(v, key), 0.0));
        float cut = cell(1.91 * hit.y - 5.0 * t / TAU);
        float line = bell(cut / (0.019 + 0.048 * treble + 3.4 * pixel));
        float shade = smoothstep(-0.97, 0.64, pos.z);
        float tint = 0.104 * hit.y + 0.058 * s + 0.101 * sin(3.0 * t);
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
        col += 1.070 * (0.47 + 1.9 * fresnel) * (skylight + pigment(tint + 0.125) * (2.81 * stripFlash + 0.25 * sheen));
        float charge = ridge(cos(6.0 * hit.y - 6.0 * t));
        float bands = bell(19.0 * cell(5.4 * hit.y + 7.0 * t / TAU));
        col += pigment(0.47) * (0.26 + 2.4 * charge) * (0.33 + bands);
        col += vec3(1.07 * charge * bands);
        // Thin brass ferrules run along each live strand.
        float coupler = abs(cell(3.4 * hit.y));
        float collar = 1.0 - smoothstep(0.056, 0.082 + 7.0 * pixel, coupler);
        float joint = bell((coupler - 0.092) / (0.021 + 5.0 * pixel));
        float surge = ridge(cos(5.9 * hit.y - 7.0 * t));
        col = mix(col, pigment(0.479) * (0.35 + 1.8 * sheen + 1.43 * diffuse), collar);
        col += joint * (vec3(0.41) + pigment(0.461) * (0.57 + 3.43 * surge));
        col *= (0.21 + 0.91 * shade) * (0.32 + 0.92 * contact) * (0.8 + 0.62 * glow);
        float arcSkin = 0.18 + 0.82 * ridge(cos(67.0 * pos.x + 35.0 * pos.y - t * 6.0));
        col += pigment(-0.097) * arcSkin * (rim + 0.53 * specular);
        col = mix(haze, col * 0.72, coverage);
    }

    // Defocus increases as the nearest motes sweep across the focal plane.
    vec2 flowUV = windowUV + vec2(0.57 * sin(t), 0.26 * cos(t));
    float motes = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);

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
    var q: vec3f = vec3f(rot(point.xy, 0.227 * sin(3.0 * t) + 0.11 * cos(2.0 * t)), point.z);
    q = vec3f(rot(q.xz, 0.41 * sin(2.0 * t)), q.y);
    var arch: f32 = 0.14 * sin(2.6 * q.x + 3.0 * t);
    var spine: vec2f = q.yz - vec2f(0.068 * cos(3.0 * t + q.x), arch);
    var along: f32 = clamp(q.x, -1.19, 1.19);
    var turn: f32 = along * (4.0 + 0.73 * sin(3.0 * t)) + 4.0 * t + mid * 1.71;
    var s: vec2f = rot(spine, turn);
    var mouth: f32 = 0.318 + 0.084 * bass + 0.097 * sin(3.2 * along - 5.0 * t);
    var tube: f32 = length(vec3f(abs(s.x) - mouth, s.y, q.x - along)) - 0.079;
    var beat: f32 = ridge(cos(5.0 * q.x - 6.0 * t));
    var core: f32 = length(vec3f(cell(q.x * 3.4) / 3.4, spine)) - 0.084 - 0.039 * beat;
    var d: f32 = min(tube * 0.416, max(abs(q.x) - 1.32, core * 0.67));
    var stripe: f32 = q.x + 0.51 * s.y + 0.23 * sign(s.x) * smoothstep(0.14, 0.24, length(s));
    return vec2f(d, stripe);
}

// Integer cell IDs keep the same lights in view when the camera reverses.
fn seedAt(id: vec2f) -> f32 {
    var x: u32 = u32(i32(id.x)) * 1597334677u + u32(i32(id.y)) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return f32((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
}

fn densityAt(p: vec2f) -> f32 {
    var a: vec2f = floor(p);
    var uv: vec2f = fract(p);
    var u: vec2f = uv * uv * (vec2f(3.0) - 2.0 * uv);
    var b: f32 = mix(seedAt(a), seedAt(a + vec2f(1.0, 0.0)), u.x);
    var c: f32 = mix(seedAt(a + vec2f(0.0, 1.0)), seedAt(a + vec2f(1.0)), u.x);
    return mix(b, c, u.y);
}

fn vaporAt(p: vec2f) -> f32 {
    var q: vec2f = p;
    var density: f32 = 0.0;
    var scale: f32 = 0.53;
    for (var j: i32 = 0; j < 5; j++) {
        density += scale * densityAt(q);
        q = vec2f(q.x * 1.72 + q.y * 1.15, q.y * 1.72 - q.x * 1.15) + vec2f(17.87, 8.21);
        scale *= 0.51;
    }
    return density;
}

// Glints remain inside their cells. The two planes share a camera and drift at different depths.
fn pinlights(uv: vec2f, scale: f32, t: f32, tint: f32, defocus: f32) -> vec3f {
    var q: vec2f = uv * scale;
    var id: vec2f = floor(q);
    var depth: f32 = seedAt(id);
    var orbit: f32 = TAU * seedAt(id + vec2f(11.0, 27.0));
    var center: vec2f = vec2f(0.17) + 0.66 * vec2f(seedAt(id + vec2f(97.0, 0.0)), seedAt(id - vec2f(23.0, 79.0)));
    var wind: vec2f = vec2f(cos(orbit + t), sin(orbit + 2.0 * t));
    var delta: vec2f = fract(q) - center - 0.076 * wind;
    var d: f32 = length(delta);
    var dotSize: f32 = 0.013 + 0.012 * depth;
    var aperture: f32 = max(dotSize + defocus * depth, 1.23 * scale / (resolution.y * zoom));
    var normalized: f32 = d / aperture;
    var transmission: f32 = dotSize / aperture;
    var glint: f32 = 0.36 + 0.64 * ridge(cos(orbit - 2.0 * t));
    var brightness: f32 = 8.0 * depth * depth * depth * glint * transmission * transmission;
    var light: f32 = bell(normalized) * (1.0 - smoothstep(0.035, 0.092, d));
    var rays: f32 = bell(110.0 * delta.x) + bell(110.0 * delta.y);
    light += 0.092 * rays * bell(21.0 * d) * smoothstep(0.8, 1.0, depth);
    return (pigment(tint + 0.21 * depth) + vec3f(0.32)) * light * brightness;
}

// Project a series of ridges through moving haze. Near spires cross the distant light.
fn basin(uv: vec2f, t: f32, tint: f32, horizon: f32, spires: f32) -> vec3f {
    var path: f32 = 0.67 * sin(t + 7.02) + 0.14 * cos(2.0 * t);
    var sky: vec2f = vec2f(uv.x + 0.14 * path, uv.y - horizon);
    var lamp: vec2f = sky - vec2f(0.77 + 0.34 * sin(t), 0.41 + 0.09 * cos(2.0 * t));
    var ray: f32 = length(lamp);
    var wisps: f32 = vaporAt(sky * vec2f(1.81, 8.14) + vec2f(0.32 * cos(t), 0.24 * sin(t)));
    var sun: f32 = 1.0 - smoothstep(0.146, 0.155, ray);
    var glowColor: vec3f = pigment(tint + 0.33) + vec3f(0.23, 0.12, 0.09);
    var air: vec3f = pigment(tint) * (0.028 + 0.52 * bell(2.76 * sky.y) * (0.38 + wisps));
    air += glowColor * (2.77 * sun + 1.4 * bell(3.3 * ray) + 0.31 * bell(24.0 * lamp.y)) * (0.15 + 1.19 * wisps);
    air += pinlights(sky, 13.0, t, tint, 0.0) * smoothstep(0.13, 0.92, sky.y);
    if (sky.y > 0.84) { return air; }
    // Follow a viewing ray over the basalt bed, retaining the closest grazing hit.
    var best: f32 = 1.0;
    var travel: f32 = 4.0;
    var prev: f32 = 0.24;
    var lastZ: f32 = 0.29;
    var offset: vec2f = vec2f(0.69 * path, 0.17 * sin(t));
    for (var k: i32 = 0; k < 14; k++) {
        var depth: f32 = 0.41 + 0.083 * f32(k) + 0.0151 * f32(k * k);
        var footprint: vec2f = vec2f(uv.x * depth, depth) + offset;
        var baseRock: f32 = densityAt(footprint * vec2f(2.21, 1.44));
        var rough: f32 = abs(sin(12.0 * footprint.x + 9.4 * footprint.y + 6.0 * baseRock));
        var reliefY: f32 = (0.69 + spires * 0.36) * baseRock + 0.129 * rough - 0.531;
        var gap: f32 = (sky.y + 0.24) * depth - reliefY - 0.36 * smoothstep(0.5, 1.51, depth) + 0.21;
        if (gap < best) {
            best = gap;
            travel = mix(lastZ, depth, clamp(prev / max(0.0001,prev - gap), 0.0, 1.0));
        }
        if (gap < -0.005) { break; }
        lastZ = depth;
        prev = gap;
    }
    if (best < 0.03) {
        var hit: vec2f = vec2f(uv.x * travel,travel) + offset;
        var mapUV: vec2f = hit * vec2f(2.21, 1.44);
        var base: f32 = densityAt(mapUV);
        var slopeX: f32 = densityAt(mapUV + vec2f(0.047,0.0)) - base;
        var slopeZ: f32 = densityAt(mapUV + vec2f(0.0,0.054)) - base;
        var normal: vec3f = normalize(vec3f(-slopeX,0.02,-0.69 * slopeZ));
        var lit: f32 = max(0.0,dot(normal,vec3f(0.75,0.33,0.57)));
        var strata: f32 = densityAt(hit * 11.2 + vec2f(travel * 6.0,sky.y * travel * 39.0));
        var fade: f32 = smoothstep(0.47,4.9,travel);
        var rock: vec3f = pigment(tint + 0.073) * (0.059 + 0.14 * strata + 0.26 * fade);
        rock += glowColor * (0.13 + 0.93 * bell(2.3 * ray)) * lit * (strata * 0.65 + 0.19);
        rock += glowColor * 0.35 * bell(91.0 * best) * strata;
        air = mix(air,rock,(1.0 - 0.56 * fade) * (1.0 - smoothstep(-0.006,0.005,best)));
    }
    return air;
}

// Foreshorten the windings about the horizon and resolve them against the axle.
fn terminal(sky: vec3f, uv: vec2f, t: f32) -> vec3f {
    var x: f32 = abs(uv.x);
    var aa: f32 = 1.48 / (resolution.y * zoom);
    var foot: f32 = length(vec2f(x, 3.9 * (uv.y + 0.062)));
    var pulse: f32 = ridge(cos(6.0 * t));
    var head: f32 = length(vec2f(x, uv.y - 1.212));
    var brass: vec3f = pigment(0.46) + vec3f(0.063);
    var plasma: vec3f = pigment(-0.111) + vec3f(0.058);
    var col: vec3f = sky * (1.0 - 0.91 * bell(4.7 * foot));
    col += plasma * (0.15 + 0.41 * pulse) * bell(5.84 * head);
    if (x > 0.31 || uv.y < -0.26 || uv.y > 1.46) { return col; }

    // Rubbed metal against the pavement. Carry the rim into its reflection.
    var baseZ: f32 = sqrt(max(0.0, 0.207 * 0.207 - x * x));
    var baseY: f32 = uv.y + 0.062 + 0.256 * baseZ;
    var polish: f32 = bell(29.0 * (uv.x - 0.35 * baseZ));
    var ground: f32 = 1.0 - smoothstep(0.207 - aa, 0.207 + aa, foot);
    col = mix(col, brass * (0.08 + 0.42 * polish), ground);
    col += plasma * bell(49.0 * (baseY + 0.033)) * smoothstep(-0.26, -0.15, uv.y) * (0.14 + polish) * (1.0 - smoothstep(0.17, 0.22, x));
    var h: f32 = uv.y + (0.58 - uv.y) * 0.42 * baseZ;
    var heel: f32 = 1.0 - smoothstep(0.027, 0.19, h);
    var cap: f32 = smoothstep(1.01, 1.105, h) * (1.0 - smoothstep(1.107, 1.17, h));
    var radius: f32 = 0.049 + 0.158 * heel + 0.072 * cap;
    var z: f32 = sqrt(max(0.0, radius * radius - x * x));
    var angle: f32 = atan2(uv.x, z + 0.0001);
    var lathe: f32 = h + (h - 0.58) * 0.42 * (baseZ - z);
    var ridgeY: f32 = abs(cell(19.0 * lathe));
    var flute: f32 = bell(19.0 * sin(8.0 * angle + 4.0 * lathe));
    var highlight: f32 = bell(8.6 * (angle - 0.45 + 0.21 * sin(2.0 * t)));
    var metal: vec3f = brass * (0.056 + 1.27 * highlight + 0.38 * flute + 0.21 * bell(9.0 * ridgeY));
    metal += plasma * (0.053 + 0.79 * pulse) * bell(5.7 * (angle - 1.26));
    metal += vec3f(0.89) * bell(19.0 * (angle + 0.53)) * (0.21 + heel + cap);
    metal += plasma * (0.37 + 1.93 * polish) * bell(179.0 * (baseY - 0.019));
    var d: f32 = max(max(-baseY, h - 1.21), x - radius);
    col = mix(col, metal, 1.0 - smoothstep(-aa, aa, d));

    // Keep the rear arc behind the shaft. A current travels up the helix.
    if (uv.y > 0.13 && uv.y < 1.1) {
        var turn: f32 = clamp(floor((uv.y - 0.149) / 0.148), 0.0, 5.0);
        var yc: f32 = 0.223 + turn * 0.148;
        var charge: f32 = ridge(cos(turn * 1.14 - 5.0 * t));
        var r: f32 = 0.135 + 0.026 * cos(turn * 1.14 - 5.0 * t) + 0.031 * bass;
        var side: f32 = sqrt(max(0.0, r * r - x * x));
        var slope: f32 = (yc - 0.58) * 0.49;
        var delta: f32 = uv.y - yc - 0.077 * uv.x * sin(3.0 * t + turn);
        var front: f32 = delta - slope * side;
        var rear: f32 = delta + slope * side;
        var wire: f32 = length(vec2f(max(x - r, 0.0), front));
        var back: f32 = length(vec2f(max(x - r, 0.0), rear));
        var roll: f32 = sqrt(max(0.0, 1.0 - wire * wire / 0.000361));
        var a: f32 = atan2(uv.x, side + 0.0001);
        var chase: f32 = ridge(cos(4.0 * a - turn + 6.0 * t));
        var enamel: vec3f = plasma * (0.049 + 0.31 * roll + 1.19 * chase * roll + 0.32 * charge);
        enamel += (brass + vec3f(0.42)) * (0.28 + 1.91 * chase) * bell(284.0 * (front - 0.009 * roll));
        enamel += vec3f(0.58) * bell(12.0 * (a + 0.51)) * roll;
        var exposed: f32 = smoothstep(0.049 - aa, 0.049 + aa, x);
        col = mix(col, plasma * (0.13 + 0.5 * charge), exposed * (1.0 - smoothstep(0.015 - aa, 0.015 + aa, back)));
        col = mix(col, enamel, 1.0 - smoothstep(0.019 - aa, 0.019 + aa, wire));
        col += plasma * (0.11 + 0.65 * charge) * bell(59.0 * wire) * (1.0 - smoothstep(0.052, 0.074, abs(uv.y - yc)));
    }
    var crownZ: f32 = sqrt(max(0.0, 0.081 * 0.081 - head * head));
    var n: vec3f = vec3f(uv.x, uv.y - 1.212, crownZ) / 0.081;
    var key: f32 = ridge(dot(n, vec3f(0.36, 0.62, 0.69)));
    var sphere: vec3f = brass * (0.14 + 0.75 * n.z) + plasma * (0.42 + 1.6 * pulse) * (1.0 - n.z);
    sphere += vec3f(2.2 * key + 0.56 * bell(9.4 * (n.y + 0.29))) * n.z;
    col = mix(col, sphere, 1.0 - smoothstep(0.081 - aa, 0.081 + aa, head));
    return col + plasma * (0.21 + pulse) * bell(87.0 * (head - 0.087)) * (1.0 - smoothstep(0.12, 0.22, head));
}

// Fractures in the obsidian pavement catch glancing light from above.
fn tessellate(sky: vec3f, uv: vec2f, t: f32, tint: f32, lamp: f32) -> vec3f {
    if (uv.y >= 0.0) { return sky; }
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
    windowUV.x = windowUV.x * 1.07;

    var drift: vec2f = vec2f(0.153 * cos(t), 0.084 * sin(2.0 * t));
    p -= drift;
    var lens: f32 = 3.11 + 0.144 * sin(4.0 * t);
    var ray: vec3f = normalize(vec3f(p, -lens));
    var origin: vec3f = vec3f(0.0, 0.0, 3.55);
    // Clip against the coil envelope in its rotated cross-section.
    var tilt: f32 = 0.227 * sin(3.0 * t) + 0.11 * cos(2.0 * t);
    var swivel: f32 = 0.41 * sin(2.0 * t);
    var slope: vec2f = rot(ray.xy, tilt);
    var axisRay: vec2f = vec2f(rot(vec2f(slope.x, ray.z), swivel).y, slope.y);
    var axisStart: vec2f = vec2f(origin.z * cos(swivel), 0.0);
    var projected: f32 = -dot(axisStart, axisRay);
    var raySquare: f32 = max(0.000001, dot(axisRay, axisRay));
    var cylinder: f32 = projected * projected - raySquare * (dot(axisStart, axisStart) - 0.81 * 0.81);
    var halfSpan: f32 = sqrt(max(0.0, cylinder));
    var reach: f32 = 1.56;
    var aim: f32 = -dot(origin, ray);
    var entry: f32 = reach * reach - dot(origin, origin) + aim * aim;
    var globe: f32 = sqrt(max(0.0, entry));
    var travel: f32 = max(aim - globe, (projected - halfSpan) / raySquare);
    var farSide: f32 = min(aim + globe, (projected + halfSpan) / raySquare);
    var envelope: f32 = smoothstep(0.0, 0.094, cylinder) * smoothstep(0.0, 0.17, farSide - travel);
    var cone: f32 = 1.0 / (lens * zoom * resolution.y);
    var closest: f32 = 1.0;
    var gapPixels: f32 = 1.55;
    var surfaceTravel: f32 = travel;
    var surfaceHit: vec2f = vec2f(1.0);
    var pos: vec3f = origin;
    var hit: vec2f = vec2f(1.0);
    for (var i: i32 = 0; i < 66; i++) {
        if (entry < 0.0 || cylinder < 0.0 || travel > farSide) { break; }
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
        if (hit.x < max(0.00045, 0.56 * cone * travel)) { break; }
        travel += hit.x * 0.92;
    }
    travel = surfaceTravel;
    pos = origin + travel * ray;
    hit = surfaceHit;
    var pixel: f32 = max(0.0005, cone * travel);
    var radius: f32 = length(pos);
    var coverage: f32 = 1.0 - smoothstep(0.34, 1.55, gapPixels);
    // Wide standing waves meet an electrical discharge behind the coils.
    // The opaque part of a hit replaces the environment completely.
    if (coverage < 1.0) {
        var wall: vec2f = p + 0.7 * drift;
        var arc: f32 = wall.y - 0.15 * sin(4.0 * wall.x + 3.0 * t);
        var hum: f32 = sin(14.0 * wall.x - 6.0 * t) + 0.47 * sin(31.0 * wall.x + 5.0 * t);
        var spark: f32 = ridge(cos(4.0 * wall.x - 7.0 * t));
        var wave: f32 = abs(arc - 0.037 * hum) - 0.48 - 0.21 * cos(3.0 * wall.x + 4.0 * t);
        col = pigment(-0.096) * (0.042 + 0.26 * bell(2.02 * arc));
        col += pigment(0.16) * (0.098 + 0.72 * spark) * bell(6.8 * wave);
        col += pigment(0.42) * (0.25 + 1.29 * spark) * bell(27.0 * (arc - 0.086 * hum));
        col += vec3f(0.28 * spark * bell(58.0 * (arc - 0.086 * hum)));
        col += pigment(0.06) * (0.023 + 0.29 * glow) * bell(closest * 15.0) * envelope * smoothstep(0.0, 0.24, entry);
        col = 0.52 * col + 0.79 * basin(windowUV, t, 0.43, -0.34, 0.7);
        var gridUV: vec2f = vista + vec2f(0.08 * cos(t), 0.81);
        var corona: f32 = 0.52 + 0.41 * sin(t * 4.0);
        var lightning: f32 = abs(gridUV.y - 0.84 + 0.33 * sin(1.8 * gridUV.x + t) + 0.14 * sin(8.0 * gridUV.x + 3.0 * t) + 0.29 * vaporAt(9.0 * gridUV + vec2f(cos(t), sin(t))));
        col += pigment(-0.13) * (0.09 + 0.32 * corona) * bell(2.0 * (gridUV.y - 0.8));
        col += (pigment(-0.11) + vec3f(0.26)) * corona * (2.16 * bell(177.0 * lightning) + 0.77 * bell(14.0 * lightning));
        var slack: f32 = 1.31 * 1.31 - gridUV.x * gridUV.x;
        var wire: f32 = gridUV.y - 1.238 + slack * (0.288 + 0.032 * sin(3.0 * t) + 0.044 * mid);
        var ropeY: f32 = wire + 0.052 * (1.0 - step(-0.026,wire));
        var rope: f32 = abs(ropeY);
        var spec: f32 = sqrt(max(0.0,1.0 - rope * rope * 7311.0));
        var clamps: f32 = abs(fract(8.0 * gridUV.x) - 0.5);
        var power: f32 = ridge(cos(gridUV.x * 6.31 - 5.0 * t));
        col = mix(col, pigment(0.458) * (0.062 + 0.17 * spec + (0.72 + power) * bell(476.0 * (ropeY - 0.008 * spec))), 1.0 - smoothstep(0.008, 0.014, rope));
        col += pigment(0.472) * bell(34.0 * length(vec2f(0.155 * clamps, wire))) * (0.31 + 1.86 * power);
        col = tessellate(col, gridUV, t, 0.39, -drift.x);
        col = terminal(col, vec2f(abs(gridUV.x) - 1.31, gridUV.y), t + 0.29 * smoothstep(-1.0, 1.0, gridUV.x));
    }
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
        var s: f32 = v.y - v.x;
        var contact: f32 = clamp(0.6 * field(pos + 0.06 * n, t).x / 0.06
            + 0.4 * field(pos + 0.19 * n, t).x / 0.19, 0.0, 1.0);
        var key: vec3f = normalize(vec3f(-0.55 + 0.82 * cos(3.0 * t), 0.57 + 0.24 * sin(4.0 * t), 0.48));
        var diffuse: f32 = clamp(dot(n, key), 0.0, 1.0);
        var sheen: f32 = bell(8.0 * (s - 0.38 - 0.41 * sin(3.0 * t))) + 0.56 * bell(12.0 * (v.y + 0.48));
        var specular: f32 = ridge(max(dot(v, key), 0.0));
        var cut: f32 = cell(1.91 * hit.y - 5.0 * t / TAU);
        var line: f32 = bell(cut / (0.019 + 0.048 * treble + 3.4 * pixel));
        var shade: f32 = smoothstep(-0.97, 0.64, pos.z);
        var tint: f32 = 0.104 * hit.y + 0.058 * s + 0.101 * sin(3.0 * t);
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
        col += 1.070 * (0.47 + 1.9 * fresnel) * (skylight + pigment(tint + 0.125) * (2.81 * stripFlash + 0.25 * sheen));
        var charge: f32 = ridge(cos(6.0 * hit.y - 6.0 * t));
        var bands: f32 = bell(19.0 * cell(5.4 * hit.y + 7.0 * t / TAU));
        col += pigment(0.47) * (0.26 + 2.4 * charge) * (0.33 + bands);
        col += vec3f(1.07 * charge * bands);
        // Thin brass ferrules run along each live strand.
        var coupler: f32 = abs(cell(3.4 * hit.y));
        var collar: f32 = 1.0 - smoothstep(0.056, 0.082 + 7.0 * pixel, coupler);
        var joint: f32 = bell((coupler - 0.092) / (0.021 + 5.0 * pixel));
        var surge: f32 = ridge(cos(5.9 * hit.y - 7.0 * t));
        col = mix(col, pigment(0.479) * (0.35 + 1.8 * sheen + 1.43 * diffuse), collar);
        col += joint * (vec3f(0.41) + pigment(0.461) * (0.57 + 3.43 * surge));
        col *= (0.21 + 0.91 * shade) * (0.32 + 0.92 * contact) * (0.8 + 0.62 * glow);
        var arcSkin: f32 = 0.18 + 0.82 * ridge(cos(67.0 * pos.x + 35.0 * pos.y - t * 6.0));
        col += pigment(-0.097) * arcSkin * (rim + 0.53 * specular);
        col = mix(haze, col * 0.72, coverage);
    }

    // Defocus increases as the nearest motes sweep across the focal plane.
    var flowUV: vec2f = windowUV + vec2f(0.57 * sin(t), 0.26 * cos(t));
    var motes: f32 = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[r,n]of Object.entries(i))t.shaders[r]={...n}}t&&o&&(t.help=o);var v="vj/coilExchange",p="vj",h="coilExchange",d=t;export{d as default,v as effectId,h as effectName,o as help,p as namespace};
