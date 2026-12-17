/* vj/causticCrown */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Caustic Crown",func:"causticCrown",namespace:"vj",description:"A gleaming crown turns above a flooded arcade. Bass raises its points and mids tilt the whole crown.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.145,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"},pathSamples:{width:92,height:2,format:"rgba32f"}},passes:[{name:"projectPath",program:"vjCausticCrownPath",inputs:{},outputs:{fragColor:"pathSamples"},blend:!1},{name:"render",program:"vjCausticCrown",inputs:{pathTex:"pathSamples"},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

causticCrown(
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
`},vjCausticCrown:{glsl:`#version 300 es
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

float segment(vec2 v, vec2 a, vec2 b) {
    vec2 axis = b - a;
    float h = clamp(dot(v - a, axis) / max(0.000001, dot(axis, axis)), 0.0, 1.0);
    return length(v - a - h * axis);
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

// Integer cell IDs keep the same lights in view when the camera reverses.
float seedAt(vec2 id) {
    uint x = uint(int(id.x)) * 1597334677u + uint(int(id.y)) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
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

// Each bay cuts the same sight line through successive vaults.
vec3 arcade(vec3 sky, vec2 uv, float t, float tint, float density) {
    vec2 ray = vec2(uv.x * density,uv.y * 0.584);
    vec2 eye = vec2(0.093 * cos(t),0.037 * sin(t * 2.0));
    vec3 color = sky;
    float optical = 1.0 + 0.126 * cos(2.0 * t);
    for (int bay = 0; bay < 4; bay++) {
        float layer = 3.0 - float(bay);
        float z = optical * (0.57 + 0.411 * layer + 0.112 * layer * layer);
        float skew = 0.17 * sin(t + 0.34);
        float scale = 1.0 / max(0.41,1.0 + skew * ray.x);
        vec2 hit = eye + ray * z * scale;
        float id = floor(hit.x + 0.5);
        vec2 front = vec2(hit.x - id,hit.y - 0.139);
        vec2 rear = front + vec2(ray.x + skew,ray.y) * 0.136 * scale;
        float aperture = length(vec2(front.x,max(0.0,front.y))) - 0.386;
        float soffit = length(vec2(rear.x,max(0.0,rear.y))) - 0.386;
        float wall = max(aperture,soffit);
        if (wall < -0.023) { continue; }
        float k = clamp(-aperture / max(0.0001,soffit - aperture),0.0,1.0);
        vec2 at = mix(front,rear,k);
        float depth = smoothstep(0.0,0.011,-aperture);
        float rib = atan(max(0.0,at.y),at.x + 0.000001) * 34.0 / TAU;
        float pillar = (0.5 - abs(front.x)) / 0.114;
        float dome = sqrt(max(0.0,1.0 - pillar * pillar));
        float shaft = 1.0 - smoothstep(-0.077,0.043,front.y);
        vec3 below = normalize(vec3(-at.x,-max(0.0,at.y),-0.011));
        vec3 outside = normalize(vec3(-sign(front.x) * pillar,0.01,-dome));
        vec3 normal = mix(mix(vec3(0.0,0.0,-1.0),outside,shaft),below,depth);
        float spark = ridge(cos(t * 2.0 + id * 4.13 + 0.73 * layer));
        vec3 key = normalize(vec3(-0.79 * (2.0 * smoothstep(-0.42, 0.42, hit.x) - 1.0) + 0.39 * sin(t),-0.43,-0.42));
        float incidence = max(0.0,dot(normal,key));
        float arch = min(abs(aperture),abs(aperture - 0.061));
        float grout = bell(11.0 * sin(3.14159 * rib)) * (1.0 - shaft);
        float rings = bell(23.0 * sin(19.0 * at.y + 0.24 * dome)) * shaft;
        float flute = ridge(cos(29.0 * pillar + 4.1 * dome)) * shaft;
        float grain = seedAt(floor(73.0 * at) + vec2(id,layer));
        float marble = 0.5 + 0.5 * sin(at.y * 39.0 + 2.21 * sin(22.7 * at.x + 0.373 * grain));
        float flash = ridge(dot(normal,normalize(key - normalize(vec3(ray,1.0)))));
        vec3 stone = pigment(tint - 0.052 * layer) * (0.046 + 0.33 * incidence + 0.14 * rings + 0.147 * flute) * (0.66 + 0.26 * marble + 0.21 * grain);
        stone *= 1.0 - 0.39 * grout - depth * 0.41 * k;
        stone += pigment(tint + 0.117) * (0.37 + 0.71 * spark + 0.37 * grout) * bell(94.0 * arch);
        stone += (vec3(0.36) + pigment(tint)) * (depth * bell(18.0 * (k - 0.773)) * (0.31 + spark) + 0.54 * flash * flash);
        float lamp = length(front - vec2(0.0,0.418));
        float boss = length(vec2(0.071 * sin(3.14159 * rib),aperture - 0.033));
        stone += pigment(0.067) * (0.47 + 1.37 * spark) * bell(146.0 * boss) * (1.0 - shaft);
        float fog = 1.0 / (1.0 + 0.31 * layer * layer);
        float aa = max(0.002,1.03 * z / (zoom * resolution.y));
        float cover = smoothstep(-aa,aa,wall);
        color = mix(color,mix(0.71 * sky,stone,fog),cover);
        color += pigment(0.137) * (0.67 + 2.17 * spark) * bell(47.1 * lamp) * fog;
    }
    return color;
}

// Foreshortened ripples interrupt the pillars of light at the waterline.
vec3 inlet(vec3 sky, vec2 view, float t, float tint, float lamp) {
    float sea = max(0.0, -view.y);
    float z = 1.0 / (0.09 + sea);
    vec2 p = vec2(view.x * z, z);
    float swell = sin(3.6 * p.x - 3.0 * t + 4.72 * z) + 0.39 * sin(9.41 * p.x + 7.0 * t);
    float chop = sin(24.0 * z + 2.3 * swell + 5.0 * t) + 0.58 * sin(33.2 * z + 4.0 * p.x - 4.0 * t);
    float x = view.x - 0.088 * swell - 0.041 * chop;
    float caustic = ridge(clamp(0.7 * chop, 0.0, 1.0));
    float lampPath = bell((x - lamp) * (4.27 + 0.51 * z));
    float bounce = bell(2.36 * (x + 0.18 * sin(2.0 * t)));
    float foil = bell(5.64 * (chop - 0.39)) * smoothstep(0.02, 0.18, sea);
    vec3 surface = pigment(tint - 0.16) * (0.045 + 0.126 * caustic + 0.17 * bounce);
    surface += pigment(tint) * (0.09 + 1.62 * lampPath + 0.87 * bounce) * (0.14 + foil + 1.14 * caustic);
    surface += vec3(0.67 * lampPath * caustic) + sky * (0.44 + 0.17 * chop);
    return mix(sky, surface, smoothstep(0.0, 0.077, sea)) + pigment(tint) * 0.31 * bell(26.0 * view.y);
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);
    vec2 vista = p;
    vec2 windowUV = p;
    windowUV.x = windowUV.x * 1.41;

    p = rot(p - vec2(0.178 * sin(2.0 * t), -0.041), 0.138 * sin(3.0 * t));
    float rip = 0.019 * sin(49.0 * p.y - 5.0 * t + 3.0 * p.x);
    float pool = length(vec2(p.x + rip, (p.y + 0.614) * 3.41));
    float wake = ridge(cos(16.0 * pool - 7.0 * t));
    float beam = cos(9.0 * p.x + 0.82 * sin(5.0 * p.x + 3.0 * t) + 2.74 * p.y);
    float palace = smoothstep(-0.81, 0.37, p.y) * bell(0.98 * p.x);
    col = pigment(-0.426) * (0.091 + palace * (0.31 + 0.36 * ridge(beam)));
    col += pigment(0.056) * (0.27 + 1.02 * wake) * bell(4.9 * (pool - 0.84));
    col += pigment(-0.109) * (0.15 + 0.41 * glow) * bell(3.7 * p.y) * bell(p.x);
    for (int j = 0; j < 7; j++) {
        float post = (TAU * float(j) + 4.0 * t) / 7.0;
        vec3 root = texelFetch(pathTex, ivec2(85 + j, 0), 0).xyz;
        vec3 tip = texelFetch(pathTex, ivec2(85 + j, 1), 0).xyz;
        float flare = ridge(cos(3.0 * post + 3.0 * t));
        vec2 jewel = mix(root.xy, tip.xy, 0.49 + 0.39 * cos(4.0 * t + post));
        col += (0.51 + 0.43 * tip.z) * neon(segment(p, root.xy, tip.xy), 0.026, -0.181);
        col += (0.6 + 0.41 * tip.z) * neon(length(p - jewel), 0.032, -0.51);
        col += (0.82 + 0.48 * tip.z + flare) * neon(length(p - tip.xy) - 0.042, 0.01, -0.078);
    }
    // A flooded throne room catches the reflected light of the jewels.
    vec2 temple = vista + vec2(0.071 * sin(t),0.37);
    float reflectionY = abs(temple.y);
    float distortion = smoothstep(0.0,0.18,-temple.y);
    temple = vec2(temple.x + distortion * 0.071 * sin(77.0 * temple.y - 5.0 * t),reflectionY - 0.251);
    float halo = length(vista - vec2(-0.51, 0.28));
    vec3 throne = pigment(0.48) * (0.16 + 0.96 * palace);
    throne += pigment(0.017) * (0.91 * bell(2.52 * halo) + 1.61 * (1.0 - smoothstep(0.176, 0.186, halo)));
    throne = arcade(throne, temple, t, -0.183, 0.89);
    throne = inlet(throne, vista + vec2(0.0, 0.37), t, -0.042, 0.28 * sin(3.0 * t));
    col = 0.94 * col + throne;

    if (abs(p.x) < 1.67) {
        // Resolve the projected tube once per pixel. Depth breaks ties at crossings.
        float aura = 0.0;
        float nearest = 1000.0;
        float radial = 10.0;
        float span = 1.0;
        float z = 0.0;
        float flow = 0.0;
        vec2 local = vec2(0.0);
        vec2 tangent = vec2(1.0, 0.0);
        float strand = 0.0;
        for (int j = 0; j < 2; j++) {
            float side = float(j);
            vec3 prev = texelFetch(pathTex, ivec2(0, j), 0).xyz;
            int steps = 46 + 38 * j;
            for (int i = 1; i <= steps; i++) {
                float u = float(i) / float(steps);
                vec3 next = texelFetch(pathTex, ivec2(i, j), 0).xyz;
                vec2 axis = next.xy - prev.xy;
                // Skip spans outside the support of the widest halo.
                vec2 gapToBox = abs(p - 0.5 * (next.xy + prev.xy)) - 0.5 * abs(axis);
                if (max(gapToBox.x, gapToBox.y) < 0.313) {
                    float along = clamp(dot(p - prev.xy, axis) / max(dot(axis, axis), 0.000001), 0.0, 1.0);
                    vec3 samplePos = mix(prev, next, along);
                    vec2 offset = p - samplePos.xy;
                    float d = length(offset);
                    float f = (float(i - 1) + along) / float(steps);
                    float width = 1.67 * (0.038 + 0.011 * bass) * (1.0 + 0.38 * samplePos.z) * (1.27 - side * 0.44);
                    float gap = d - width;
                    float falloff = 1.0 / (1.0 + 75.0 * dot(offset, offset));
                    aura += max(0.0, falloff * falloff - 0.0144) * length(axis);
                    float score = gap - 0.071 * (1.0 - smoothstep(-0.014, 0.0, gap)) * max(0.0, 1.11 + samplePos.z);
                    // Make a shared endpoint choose the same tangent on both backends.
                    if (score + 0.000001 < nearest) {
                        nearest = score;
                        radial = d / width;
                        span = width;
                        z = samplePos.z;
                        flow = f;
                        local = offset / width;
                        tangent = axis;
                        strand = side;
                    }
                }
                prev = next;
            }
        }
        float pixel = 2.0 / (resolution.y * zoom);
        float aa = max(0.018, 0.68 * pixel / span);
        float cover = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, radial);
        float front = sqrt(max(0.0, 1.0 - radial * radial));
        float key = max(0.0, 0.76 * front + dot(local, vec2(-0.35 + 0.146 * sin(3.0 * t), 0.51)));
        float specular = ridge(min(1.0, key));
        float pulseLight = ridge(cos(TAU * flow * 7.0 - 4.0 * t + 0.5 * TAU * strand));
        float tint = -0.046 + 0.074 * strand + 0.044 * sin(TAU * flow + t) + 0.052 * z;
        float weight = 0.21 + 0.83 * smoothstep(-0.62, 0.46, z);
        float grain = ridge(cos(TAU * flow * 14.0 - 8.0 * t + 1.08 * front));
        float edge = bell((radial - 0.9) / max(aa, 0.086));
        vec3 tube = pigment(tint) * (0.31 + 0.73 * front + 1.07 * specular);
        tube += pigment(tint + 0.066) * (0.47 + 1.4 * treble) * pulseLight;
        tube += vec3(1.38 * specular * specular + 0.74 * pulseLight * front);
        tube += pigment(0.53) * (0.18 + 1.11 * grain) * (1.0 - strand);
        tube += vec3(1.46 * grain * specular);
        float bank = dot(local, vec2(-tangent.y, tangent.x)) / max(length(tangent), 0.0001);
        float polish = max(0.058, 0.74 * pixel / span);
        float ribbon = bell((bank + 0.46 + 0.18 * sin(4.0 * t + 3.0 * z)) / polish);
        float lip = bell((bank - 0.71) / (0.67 * polish));
        tube *= 0.33 + 0.36 * front + 0.16 * specular;
        tube += vec3(1.45 * ribbon * (0.27 + 0.94 * specular) + 0.46 * lip);
        tube += pigment(tint + 0.147) * (0.77 * lip + 0.37 * edge);
        float jewels = ridge(cos(TAU * flow * 7.0 - 4.0 * t));
        float gold = bell((bank + 0.33 * cos(TAU * flow * 14.0 - 8.0 * t)) / polish);
        tube += pigment(0.044) * gold * (0.41 + 1.47 * jewels);
        tube += vec3(1.63 * jewels * front * strand);
        tube *= 0.37 + 0.41 * jewels + 0.26 * gold;
        tube += pigment(-0.084) * (0.42 + 0.83 * jewels) * lip;
        tube += pigment(-0.046) * (0.25 + 0.63 * ribbon) * front;
        col = mix(col, weight * tube, cover);
        col += weight * pigment(tint + 0.061) * (0.35 + 0.68 * glow) * edge * (1.0 - smoothstep(1.0, 1.92, radial));
        // The halo integrates over arc length, so it remains continuous across joints.
        col += pigment(0.14 + 0.086 * sin(3.0 * t + 3.0 * p.x)) * (0.13 + 0.69 * glow) * aura;
        col += pigment(tint) * (0.12 + 0.29 * glow) * (0.17 + 0.89 * pulseLight) * (1.0 - smoothstep(0.93, 1.84, radial));
    }

    float rail = abs(vista.y + 0.96 - 0.24 * abs(vista.x));
    col += pigment(0.023) * 0.67 * bell(112.0 * rail) * smoothstep(0.82, 1.43, abs(vista.x));

    // Defocus increases as the nearest motes sweep across the focal plane.
    vec2 flowUV = windowUV + vec2(0.57 * sin(t), 0.26 * cos(t));
    float motes = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);
    col *= 0.66;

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

fn segment(v: vec2f, a: vec2f, b: vec2f) -> f32 {
    var axis: vec2f = b - a;
    var h: f32 = clamp(dot(v - a, axis) / max(0.000001, dot(axis, axis)), 0.0, 1.0);
    return length(v - a - h * axis);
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

// Integer cell IDs keep the same lights in view when the camera reverses.
fn seedAt(id: vec2f) -> f32 {
    var x: u32 = u32(i32(id.x)) * 1597334677u + u32(i32(id.y)) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return f32((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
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

// Each bay cuts the same sight line through successive vaults.
fn arcade(sky: vec3f, uv: vec2f, t: f32, tint: f32, density: f32) -> vec3f {
    var ray: vec2f = vec2f(uv.x * density,uv.y * 0.584);
    var eye: vec2f = vec2f(0.093 * cos(t),0.037 * sin(t * 2.0));
    var color: vec3f = sky;
    var optical: f32 = 1.0 + 0.126 * cos(2.0 * t);
    for (var bay: i32 = 0; bay < 4; bay++) {
        var layer: f32 = 3.0 - f32(bay);
        var z: f32 = optical * (0.57 + 0.411 * layer + 0.112 * layer * layer);
        var skew: f32 = 0.17 * sin(t + 0.34);
        var scale: f32 = 1.0 / max(0.41,1.0 + skew * ray.x);
        var hit: vec2f = eye + ray * z * scale;
        var id: f32 = floor(hit.x + 0.5);
        var front: vec2f = vec2f(hit.x - id,hit.y - 0.139);
        var rear: vec2f = front + vec2f(ray.x + skew,ray.y) * 0.136 * scale;
        var aperture: f32 = length(vec2f(front.x,max(0.0,front.y))) - 0.386;
        var soffit: f32 = length(vec2f(rear.x,max(0.0,rear.y))) - 0.386;
        var wall: f32 = max(aperture,soffit);
        if (wall < -0.023) { continue; }
        var k: f32 = clamp(-aperture / max(0.0001,soffit - aperture),0.0,1.0);
        var at: vec2f = mix(front,rear,k);
        var depth: f32 = smoothstep(0.0,0.011,-aperture);
        var rib: f32 = atan2(max(0.0,at.y),at.x + 0.000001) * 34.0 / TAU;
        var pillar: f32 = (0.5 - abs(front.x)) / 0.114;
        var dome: f32 = sqrt(max(0.0,1.0 - pillar * pillar));
        var shaft: f32 = 1.0 - smoothstep(-0.077,0.043,front.y);
        var below: vec3f = normalize(vec3f(-at.x,-max(0.0,at.y),-0.011));
        var outside: vec3f = normalize(vec3f(-sign(front.x) * pillar,0.01,-dome));
        var normal: vec3f = mix(mix(vec3f(0.0,0.0,-1.0),outside,shaft),below,depth);
        var spark: f32 = ridge(cos(t * 2.0 + id * 4.13 + 0.73 * layer));
        var key: vec3f = normalize(vec3f(-0.79 * (2.0 * smoothstep(-0.42, 0.42, hit.x) - 1.0) + 0.39 * sin(t),-0.43,-0.42));
        var incidence: f32 = max(0.0,dot(normal,key));
        var arch: f32 = min(abs(aperture),abs(aperture - 0.061));
        var grout: f32 = bell(11.0 * sin(3.14159 * rib)) * (1.0 - shaft);
        var rings: f32 = bell(23.0 * sin(19.0 * at.y + 0.24 * dome)) * shaft;
        var flute: f32 = ridge(cos(29.0 * pillar + 4.1 * dome)) * shaft;
        var grain: f32 = seedAt(floor(73.0 * at) + vec2f(id,layer));
        var marble: f32 = 0.5 + 0.5 * sin(at.y * 39.0 + 2.21 * sin(22.7 * at.x + 0.373 * grain));
        var flash: f32 = ridge(dot(normal,normalize(key - normalize(vec3f(ray,1.0)))));
        var stone: vec3f = pigment(tint - 0.052 * layer) * (0.046 + 0.33 * incidence + 0.14 * rings + 0.147 * flute) * (0.66 + 0.26 * marble + 0.21 * grain);
        stone *= 1.0 - 0.39 * grout - depth * 0.41 * k;
        stone += pigment(tint + 0.117) * (0.37 + 0.71 * spark + 0.37 * grout) * bell(94.0 * arch);
        stone += (vec3f(0.36) + pigment(tint)) * (depth * bell(18.0 * (k - 0.773)) * (0.31 + spark) + 0.54 * flash * flash);
        var lamp: f32 = length(front - vec2f(0.0,0.418));
        var boss: f32 = length(vec2f(0.071 * sin(3.14159 * rib),aperture - 0.033));
        stone += pigment(0.067) * (0.47 + 1.37 * spark) * bell(146.0 * boss) * (1.0 - shaft);
        var fog: f32 = 1.0 / (1.0 + 0.31 * layer * layer);
        var aa: f32 = max(0.002,1.03 * z / (zoom * resolution.y));
        var cover: f32 = smoothstep(-aa,aa,wall);
        color = mix(color,mix(0.71 * sky,stone,fog),cover);
        color += pigment(0.137) * (0.67 + 2.17 * spark) * bell(47.1 * lamp) * fog;
    }
    return color;
}

// Foreshortened ripples interrupt the pillars of light at the waterline.
fn inlet(sky: vec3f, view: vec2f, t: f32, tint: f32, lamp: f32) -> vec3f {
    var sea: f32 = max(0.0, -view.y);
    var z: f32 = 1.0 / (0.09 + sea);
    var p: vec2f = vec2f(view.x * z, z);
    var swell: f32 = sin(3.6 * p.x - 3.0 * t + 4.72 * z) + 0.39 * sin(9.41 * p.x + 7.0 * t);
    var chop: f32 = sin(24.0 * z + 2.3 * swell + 5.0 * t) + 0.58 * sin(33.2 * z + 4.0 * p.x - 4.0 * t);
    var x: f32 = view.x - 0.088 * swell - 0.041 * chop;
    var caustic: f32 = ridge(clamp(0.7 * chop, 0.0, 1.0));
    var lampPath: f32 = bell((x - lamp) * (4.27 + 0.51 * z));
    var bounce: f32 = bell(2.36 * (x + 0.18 * sin(2.0 * t)));
    var foil: f32 = bell(5.64 * (chop - 0.39)) * smoothstep(0.02, 0.18, sea);
    var surface: vec3f = pigment(tint - 0.16) * (0.045 + 0.126 * caustic + 0.17 * bounce);
    surface += pigment(tint) * (0.09 + 1.62 * lampPath + 0.87 * bounce) * (0.14 + foil + 1.14 * caustic);
    surface += vec3f(0.67 * lampPath * caustic) + sky * (0.44 + 0.17 * chop);
    return mix(sky, surface, smoothstep(0.0, 0.077, sea)) + pigment(tint) * 0.31 * bell(26.0 * view.y);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);
    var vista: vec2f = p;
    var windowUV: vec2f = p;
    windowUV.x = windowUV.x * 1.41;

    p = rot(p - vec2f(0.178 * sin(2.0 * t), -0.041), 0.138 * sin(3.0 * t));
    var rip: f32 = 0.019 * sin(49.0 * p.y - 5.0 * t + 3.0 * p.x);
    var pool: f32 = length(vec2f(p.x + rip, (p.y + 0.614) * 3.41));
    var wake: f32 = ridge(cos(16.0 * pool - 7.0 * t));
    var beam: f32 = cos(9.0 * p.x + 0.82 * sin(5.0 * p.x + 3.0 * t) + 2.74 * p.y);
    var palace: f32 = smoothstep(-0.81, 0.37, p.y) * bell(0.98 * p.x);
    col = pigment(-0.426) * (0.091 + palace * (0.31 + 0.36 * ridge(beam)));
    col += pigment(0.056) * (0.27 + 1.02 * wake) * bell(4.9 * (pool - 0.84));
    col += pigment(-0.109) * (0.15 + 0.41 * glow) * bell(3.7 * p.y) * bell(p.x);
    for (var j: i32 = 0; j < 7; j++) {
        var post: f32 = (TAU * f32(j) + 4.0 * t) / 7.0;
        var root: vec3f = textureLoad(pathTex, vec2i(85 + j, 0), 0).xyz;
        var tip: vec3f = textureLoad(pathTex, vec2i(85 + j, 1), 0).xyz;
        var flare: f32 = ridge(cos(3.0 * post + 3.0 * t));
        var jewel: vec2f = mix(root.xy, tip.xy, 0.49 + 0.39 * cos(4.0 * t + post));
        col += (0.51 + 0.43 * tip.z) * neon(segment(p, root.xy, tip.xy), 0.026, -0.181);
        col += (0.6 + 0.41 * tip.z) * neon(length(p - jewel), 0.032, -0.51);
        col += (0.82 + 0.48 * tip.z + flare) * neon(length(p - tip.xy) - 0.042, 0.01, -0.078);
    }
    // A flooded throne room catches the reflected light of the jewels.
    var temple: vec2f = vista + vec2f(0.071 * sin(t),0.37);
    var reflectionY: f32 = abs(temple.y);
    var distortion: f32 = smoothstep(0.0,0.18,-temple.y);
    temple = vec2f(temple.x + distortion * 0.071 * sin(77.0 * temple.y - 5.0 * t),reflectionY - 0.251);
    var halo: f32 = length(vista - vec2f(-0.51, 0.28));
    var throne: vec3f = pigment(0.48) * (0.16 + 0.96 * palace);
    throne += pigment(0.017) * (0.91 * bell(2.52 * halo) + 1.61 * (1.0 - smoothstep(0.176, 0.186, halo)));
    throne = arcade(throne, temple, t, -0.183, 0.89);
    throne = inlet(throne, vista + vec2f(0.0, 0.37), t, -0.042, 0.28 * sin(3.0 * t));
    col = 0.94 * col + throne;

    if (abs(p.x) < 1.67) {
        // Resolve the projected tube once per pixel. Depth breaks ties at crossings.
        var aura: f32 = 0.0;
        var nearest: f32 = 1000.0;
        var radial: f32 = 10.0;
        var span: f32 = 1.0;
        var z: f32 = 0.0;
        var flow: f32 = 0.0;
        var local: vec2f = vec2f(0.0);
        var tangent: vec2f = vec2f(1.0, 0.0);
        var strand: f32 = 0.0;
        for (var j: i32 = 0; j < 2; j++) {
            var side: f32 = f32(j);
            var prev: vec3f = textureLoad(pathTex, vec2i(0, j), 0).xyz;
            var steps: i32 = 46 + 38 * j;
            for (var i: i32 = 1; i <= steps; i++) {
                var u: f32 = f32(i) / f32(steps);
                var next: vec3f = textureLoad(pathTex, vec2i(i, j), 0).xyz;
                var axis: vec2f = next.xy - prev.xy;
                // Skip spans outside the support of the widest halo.
                var gapToBox: vec2f = abs(p - 0.5 * (next.xy + prev.xy)) - 0.5 * abs(axis);
                if (max(gapToBox.x, gapToBox.y) < 0.313) {
                    var along: f32 = clamp(dot(p - prev.xy, axis) / max(dot(axis, axis), 0.000001), 0.0, 1.0);
                    var samplePos: vec3f = mix(prev, next, along);
                    var offset: vec2f = p - samplePos.xy;
                    var d: f32 = length(offset);
                    var f: f32 = (f32(i - 1) + along) / f32(steps);
                    var width: f32 = 1.67 * (0.038 + 0.011 * bass) * (1.0 + 0.38 * samplePos.z) * (1.27 - side * 0.44);
                    var gap: f32 = d - width;
                    var falloff: f32 = 1.0 / (1.0 + 75.0 * dot(offset, offset));
                    aura += max(0.0, falloff * falloff - 0.0144) * length(axis);
                    var score: f32 = gap - 0.071 * (1.0 - smoothstep(-0.014, 0.0, gap)) * max(0.0, 1.11 + samplePos.z);
                    // Make a shared endpoint choose the same tangent on both backends.
                    if (score + 0.000001 < nearest) {
                        nearest = score;
                        radial = d / width;
                        span = width;
                        z = samplePos.z;
                        flow = f;
                        local = offset / width;
                        tangent = axis;
                        strand = side;
                    }
                }
                prev = next;
            }
        }
        var pixel: f32 = 2.0 / (resolution.y * zoom);
        var aa: f32 = max(0.018, 0.68 * pixel / span);
        var cover: f32 = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, radial);
        var front: f32 = sqrt(max(0.0, 1.0 - radial * radial));
        var key: f32 = max(0.0, 0.76 * front + dot(local, vec2f(-0.35 + 0.146 * sin(3.0 * t), 0.51)));
        var specular: f32 = ridge(min(1.0, key));
        var pulseLight: f32 = ridge(cos(TAU * flow * 7.0 - 4.0 * t + 0.5 * TAU * strand));
        var tint: f32 = -0.046 + 0.074 * strand + 0.044 * sin(TAU * flow + t) + 0.052 * z;
        var weight: f32 = 0.21 + 0.83 * smoothstep(-0.62, 0.46, z);
        var grain: f32 = ridge(cos(TAU * flow * 14.0 - 8.0 * t + 1.08 * front));
        var edge: f32 = bell((radial - 0.9) / max(aa, 0.086));
        var tube: vec3f = pigment(tint) * (0.31 + 0.73 * front + 1.07 * specular);
        tube += pigment(tint + 0.066) * (0.47 + 1.4 * treble) * pulseLight;
        tube += vec3f(1.38 * specular * specular + 0.74 * pulseLight * front);
        tube += pigment(0.53) * (0.18 + 1.11 * grain) * (1.0 - strand);
        tube += vec3f(1.46 * grain * specular);
        var bank: f32 = dot(local, vec2f(-tangent.y, tangent.x)) / max(length(tangent), 0.0001);
        var polish: f32 = max(0.058, 0.74 * pixel / span);
        var ribbon: f32 = bell((bank + 0.46 + 0.18 * sin(4.0 * t + 3.0 * z)) / polish);
        var lip: f32 = bell((bank - 0.71) / (0.67 * polish));
        tube *= 0.33 + 0.36 * front + 0.16 * specular;
        tube += vec3f(1.45 * ribbon * (0.27 + 0.94 * specular) + 0.46 * lip);
        tube += pigment(tint + 0.147) * (0.77 * lip + 0.37 * edge);
        var jewels: f32 = ridge(cos(TAU * flow * 7.0 - 4.0 * t));
        var gold: f32 = bell((bank + 0.33 * cos(TAU * flow * 14.0 - 8.0 * t)) / polish);
        tube += pigment(0.044) * gold * (0.41 + 1.47 * jewels);
        tube += vec3f(1.63 * jewels * front * strand);
        tube *= 0.37 + 0.41 * jewels + 0.26 * gold;
        tube += pigment(-0.084) * (0.42 + 0.83 * jewels) * lip;
        tube += pigment(-0.046) * (0.25 + 0.63 * ribbon) * front;
        col = mix(col, weight * tube, cover);
        col += weight * pigment(tint + 0.061) * (0.35 + 0.68 * glow) * edge * (1.0 - smoothstep(1.0, 1.92, radial));
        // The halo integrates over arc length, so it remains continuous across joints.
        col += pigment(0.14 + 0.086 * sin(3.0 * t + 3.0 * p.x)) * (0.13 + 0.69 * glow) * aura;
        col += pigment(tint) * (0.12 + 0.29 * glow) * (0.17 + 0.89 * pulseLight) * (1.0 - smoothstep(0.93, 1.84, radial));
    }

    var rail: f32 = abs(vista.y + 0.96 - 0.24 * abs(vista.x));
    col += pigment(0.023) * 0.67 * bell(112.0 * rail) * smoothstep(0.82, 1.43, abs(vista.x));

    // Defocus increases as the nearest motes sweep across the focal plane.
    var flowUV: vec2f = windowUV + vec2f(0.57 * sin(t), 0.26 * cos(t));
    var motes: f32 = 0.46 + 0.64 * treble + 0.53 * smoothstep(0.25, 0.91, abs(windowUV.y));
    col += motes * pinlights(flowUV, 3.8, t, 0.18, 0.041);
    col += (0.32 + 0.43 * glow) * pinlights(rot(flowUV, -0.61), 10.0, t, -0.09, 0.012);
    col *= 0.66;

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`},vjCausticCrownPath:{glsl:`#version 300 es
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

float ridge(float x) {
    float v = max(0.0, x);
    float v2 = v * v;
    return v2 * v2 * v2;
}

vec3 pathPoint(float a, float t, float side) {
    float crest = ridge(cos(7.0 * a - 4.0 * t));
    float arch = 0.5 + 0.5 * cos(3.0 * a + 3.0 * t);
    float r = mix(0.809 + 0.066 * sin(4.0 * t), 0.956 + 0.117 * crest, side);
    float y = mix(-0.31 + 0.041 * arch, 0.047 + (0.29 + 0.193 * arch + 0.111 * bass) * crest, side);
    vec3 q = vec3(r * cos(a), y, r * sin(a) * 0.666);
    q = vec3(q.x, rot(q.yz, 0.14 + 0.58 * sin(2.0 * t) + 0.316 * mid));
    float perspective = 3.3 / (3.3 - q.z);
    return vec3(q.xy * perspective, q.z);
}

void main() {
    float t = TAU * fract(time + phase);
    vec2 coord = floor(gl_FragCoord.xy);
    float side = coord.y;
    float intervals = (46.0 + 38.0 * side);
    float u = min(coord.x, intervals) / intervals;
    float angle = TAU * u;
    if (coord.x >= 85.0) {
        angle = (TAU * (coord.x - 85.0) + 4.0 * t) / 7.0;
    }
    fragColor = vec4(pathPoint(angle, t, side), 1.0);
}
`,wgsl:`@group(0) @binding(0) var<uniform> time: f32;
@group(0) @binding(1) var<uniform> phase: f32;
@group(0) @binding(2) var<uniform> bass: f32;
@group(0) @binding(3) var<uniform> mid: f32;

const TAU: f32 = 6.28318530718;

fn rot(v: vec2f, a: f32) -> vec2f {
    return cos(a) * v + sin(a) * vec2f(-v.y, v.x);
}

fn ridge(x: f32) -> f32 {
    var v: f32 = max(0.0, x);
    var v2: f32 = v * v;
    return v2 * v2 * v2;
}

fn pathPoint(a: f32, t: f32, side: f32) -> vec3f {
    var crest: f32 = ridge(cos(7.0 * a - 4.0 * t));
    var arch: f32 = 0.5 + 0.5 * cos(3.0 * a + 3.0 * t);
    var r: f32 = mix(0.809 + 0.066 * sin(4.0 * t), 0.956 + 0.117 * crest, side);
    var y: f32 = mix(-0.31 + 0.041 * arch, 0.047 + (0.29 + 0.193 * arch + 0.111 * bass) * crest, side);
    var q: vec3f = vec3f(r * cos(a), y, r * sin(a) * 0.666);
    q = vec3f(q.x, rot(q.yz, 0.14 + 0.58 * sin(2.0 * t) + 0.316 * mid));
    var perspective: f32 = 3.3 / (3.3 - q.z);
    return vec3f(q.xy * perspective, q.z);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var t: f32 = TAU * fract(time + phase);
    var coord: vec2f = floor(position.xy);
    var side: f32 = coord.y;
    var intervals: f32 = (46.0 + 38.0 * side);
    var u: f32 = min(coord.x, intervals) / intervals;
    var angle: f32 = TAU * u;
    if (coord.x >= 85.0) {
        angle = (TAU * (coord.x - 85.0) + 4.0 * t) / 7.0;
    }
    return vec4f(pathPoint(angle, t, side), 1.0);
}
`}},r=null;if(t&&Object.keys(i).length>0){t.shaders||(t.shaders={});for(let[o,n]of Object.entries(i))t.shaders[o]={...n}}t&&r&&(t.help=r);var v="vj/causticCrown",p="vj",d="causticCrown",h=t;export{h as default,v as effectId,d as effectName,r as help,p as namespace};
