/* vj/gordianCurrent */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Gordian Current",func:"gordianCurrent",namespace:"vj",description:"Electric beads run around a trefoil. The low band opens the knot and mids turn its crossing points.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.02,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"},pathSamples:{width:85,height:1,format:"rgba32f"}},passes:[{name:"projectPath",program:"vjGordianCurrentPath",inputs:{},outputs:{fragColor:"pathSamples"},blend:!1},{name:"render",program:"vjGordianCurrent",inputs:{pathTex:"pathSamples"},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

gordianCurrent(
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
`},vjGordianCurrent:{glsl:`#version 300 es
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

// Integer cell IDs keep the same lights in view when the camera reverses.
float seedAt(vec2 id) {
    uint x = uint(int(id.x)) * 1597334677u + uint(int(id.y)) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return float((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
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
    surface += vec3(0.67 * lampPath * caustic);
    return mix(sky, surface, smoothstep(0.0, 0.077, sea)) + pigment(tint) * 0.31 * bell(26.0 * view.y);
}

vec3 colonnade(vec3 sky, vec2 uv, float t, float tint) {
    vec3 eye = vec3(0.513 * sin(t), 0.113 * cos(2.0 * t), 0.39 * sin(2.0 * t));
    vec3 rd = vec3(uv, 1.62);
    vec2 dir = normalize(rd.xz);
    float pitch = 0.51;
    float nearest = 128.0;
    vec3 result = sky;
    for (int row = 0; row < 4; row++) {
        float layer = float(row);
        float z = 2.51 + 1.39 * layer;
        float x = eye.x + (z - eye.z) * rd.x / rd.z;
        float id = floor(x / pitch + 0.39 * layer);
        for (int j = 0; j < 2; j++) {
            float index = id + float(j);
            float seed = seedAt(vec2(index, layer + 13.1));
            vec2 centre = vec2((index - 0.39 * layer) * pitch, z);
            vec2 delta = centre - eye.xz;
            float radius = 0.096 + 0.116 * seed;
            float proj = dot(delta, dir);
            float radial = dot(delta, vec2(dir.y,-dir.x));
            float disc = radius * radius - radial * radial;
            if (disc <= 0.0) { continue; }
            float entry = (proj - sqrt(disc)) / length(rd.xz);
            if (entry >= nearest) { continue; }
            vec3 pos = eye + entry * rd;
            vec2 n = (pos.xz - centre) / radius;
            float a = atan(n.x, -n.y + 0.00001);
            float light = max(0.0, dot(n, vec2(-0.76, -0.649)));
            float spec = ridge(cos(a - 0.47 * sin(t + layer) + 0.52));
            float band = 0.5 + 0.5 * cos(3.19 * pos.y + 2.17 * index - 3.0 * t);
            float height = (0.071 + seed * seed) * (0.37 + 0.81 * abs(centre.x)) - 0.61;
            if (pos.y > height) { continue; }
            float louvers = bell(5.0 * sin(pos.y * 26.1 + 0.31 * a));
            float panes = 0.5 + 0.5 * cos(6.0 * a);
            vec3 stone = pigment(tint) * (0.039 + 0.277 * spec + 0.123 * light);
            stone += (pigment(tint + 0.061) + vec3(0.21)) * panes * louvers * (0.29 + band * 1.44);
            nearest = entry;
            result = mix(stone, sky, min(0.79, 0.07 + 0.166 * layer));
        }
    }
    return result;
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);
    vec2 vista = p;
    vec2 windowUV = p;

    vec2 drift = vec2(0.291 * cos(2.0 * t), 0.041 * sin(3.0 * t));
    p = (p - drift) * (1.049 + 0.084 * bass + 0.024 * cos(3.0 * t));
    vec2 whirl = p + 0.5 * drift;
    float r = length(whirl);
    vec2 curl = rot(whirl, 2.41 * r - 2.0 * t);
    float petal = curl.x * (curl.x * curl.x - 3.0 * curl.y * curl.y) / max(0.032, r * r * r);
    float spiral = r + 0.18 * petal;
    float echo = ridge(cos(15.0 * spiral - 6.0 * t));
    float current = bell(4.3 * (spiral - 0.95));
    col = pigment(0.64 + 0.09 * petal) * (0.084 + 0.32 * current + 0.19 * echo);
    col += pigment(0.07) * (0.13 + 0.59 * echo) * current;
    col += pigment(0.12) * (0.38 + 0.17 * glow) * bell(3.74 * r);
    // A suspended braid feeds a foundry on the water.
    float smog = sin(11.3 * vista.y + 0.58 * sin(5.9 * vista.x + t) + 2.0 * t);
    vec2 furnace = vista - vec2(0.71 + 0.16 * sin(t), 0.29);
    float arc = length(furnace);
    vec3 copper = pigment(0.052) + vec3(0.25, 0.094, 0.024);
    col = 0.21 * col + copper * (0.42 + 0.19 * smog) * bell(2.3 * vista.y);
    col += copper * (2.31 * bell(8.71 * arc) + 1.88 * bell(2.8 * arc));
    col = colonnade(col, vista, t, 0.062);
    vec2 tilt = rot(vista - 0.51 * drift, 0.267 * sin(t));
    float bank = 0.65 * cos(t) + 0.19;
    float plane = 1.0 + 0.331 * tilt.y * sin(bank);
    vec2 rimUV = vec2(tilt.x, tilt.y / cos(bank)) / max(0.19, plane);
    float theta = atan(rimUV.y, rimUV.x + 0.000001);
    float radius = length(rimUV);
    float bevel = clamp((radius - 1.03) / 0.139, -1.0, 1.0);
    float face = sqrt(max(0.0, 1.0 - bevel * bevel));
    float teeth = 0.5 + 0.5 * cos(27.0 * (theta - t) + 1.17 * bevel);
    vec3 normal = vec3(bevel * rimUV / max(0.01, radius), face);
    float shine = ridge(dot(normal, normalize(vec3(0.61, 0.31, 0.83))));
    vec3 metal = copper * (0.031 + 0.16 * teeth + shine * 1.56);
    metal += pigment(0.1) * bell(56.0 * (teeth - 0.81)) * (0.53 + shine);
    col = mix(col, metal, smoothstep(0.02, 0.39, face));
    col = inlet(col, vista + vec2(0.0, 0.61), t, 0.047, 0.71);

    if (length(p) < 1.52) {
        // Resolve the projected tube once per pixel. Depth breaks ties at crossings.
        float aura = 0.0;
        float nearest = 1000.0;
        float radial = 10.0;
        float span = 1.0;
        float z = 0.0;
        float flow = 0.0;
        vec2 local = vec2(0.0);
        vec2 tangent = vec2(1.0, 0.0);
        vec3 prev = texelFetch(pathTex, ivec2(0, 0), 0).xyz;
        for (int i = 1; i <= 84; i++) {
            vec3 next = texelFetch(pathTex, ivec2(i, 0), 0).xyz;
            vec2 axis = next.xy - prev.xy;
            // Skip spans outside the support of the widest halo.
            vec2 gapToBox = abs(p - 0.5 * (next.xy + prev.xy)) - 0.5 * abs(axis);
            if (max(gapToBox.x, gapToBox.y) < 0.313) {
                float along = clamp(dot(p - prev.xy, axis) / max(dot(axis, axis), 0.000001), 0.0, 1.0);
                vec3 samplePos = mix(prev, next, along);
                vec2 offset = p - samplePos.xy;
                float d = length(offset);
                float f = (float(i - 1) + along) / 84.0;
                float width = 1.55 * (0.06 + 0.018 * bass) * (1.0 + 0.42 * samplePos.z);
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
                }
            }
            prev = next;
        }
        float pixel = 2.0 / (resolution.y * zoom);
        float aa = max(0.018, 0.68 * pixel / span);
        float cover = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, radial);
        float front = sqrt(max(0.0, 1.0 - radial * radial));
        float key = max(0.0, 0.76 * front + dot(local, vec2(-0.35 + 0.146 * sin(3.0 * t), 0.51)));
        float specular = ridge(min(1.0, key));
        float pulseLight = ridge(cos(TAU * flow * 7.0 - 8.0 * t));
        float tint = 0.146 * sin(TAU * flow + 3.0 * t) + 0.086 * z;
        float weight = 0.21 + 0.83 * smoothstep(-0.62, 0.46, z);
        float grain = ridge(cos(TAU * flow * 21.0 - 3.0 * t + 2.0 * front));
        float edge = bell((radial - 0.9) / max(aa, 0.086));
        vec3 tube = pigment(tint) * (0.31 + 0.73 * front + 1.07 * specular);
        tube += pigment(tint + 0.176) * (0.47 + 1.4 * treble) * pulseLight;
        tube += vec3(1.38 * specular * specular + 0.74 * pulseLight * front);
        tube += pigment(0.57) * (0.34 + 1.76 * grain) * (0.32 + front);
        tube += vec3(0.87 * grain * pulseLight);
        float bank = dot(local, vec2(-tangent.y, tangent.x)) / max(length(tangent), 0.0001);
        float polish = max(0.058, 0.74 * pixel / span);
        float ribbon = bell((bank + 0.46 + 0.18 * sin(4.0 * t + 3.0 * z)) / polish);
        float lip = bell((bank - 0.71) / (0.67 * polish));
        tube *= 0.33 + 0.36 * front + 0.16 * specular;
        tube += vec3(1.45 * ribbon * (0.27 + 0.94 * specular) + 0.46 * lip);
        tube += pigment(tint + 0.147) * (0.77 * lip + 0.37 * edge);
        float clasp = bell(sin(TAU * flow * 9.0 - 4.0 * t) / (0.16 + polish));
        float diamond = bell((abs(bank) + 0.57 * abs(cos(TAU * flow * 18.0 - 8.0 * t)) - 0.61) / polish);
        tube += pigment(0.53) * (0.43 + 1.41 * pulseLight) * diamond;
        tube += vec3(0.71 * clasp * front);
        float armour = smoothstep(0.12, 0.31, abs(sin(18.0 * TAU * flow)));
        tube *= 0.094 + 0.29 * armour + 0.27 * diamond;
        tube += copper * (0.43 * diamond + 0.64 * clasp + 0.93 * lip * armour);
        col = mix(col, weight * tube, cover);
        col += weight * pigment(tint + 0.061) * (0.35 + 0.68 * glow) * edge * (1.0 - smoothstep(1.0, 1.92, radial));
        // The halo integrates over arc length, so it remains continuous across joints.
        col += pigment(0.14 + 0.086 * sin(3.0 * t + 3.0 * p.x)) * (0.13 + 0.69 * glow) * aura;
        col += pigment(tint) * (0.12 + 0.29 * glow) * (0.17 + 0.89 * pulseLight) * (1.0 - smoothstep(0.93, 1.84, radial));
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

@group(0) @binding(10) var pathTex: texture_2d<f32>;

const TAU: f32 = 6.28318530718;

fn rot(v: vec2f, a: f32) -> vec2f {
    return cos(a) * v + sin(a) * vec2f(-v.y, v.x);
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

// Integer cell IDs keep the same lights in view when the camera reverses.
fn seedAt(id: vec2f) -> f32 {
    var x: u32 = u32(i32(id.x)) * 1597334677u + u32(i32(id.y)) * 3812015801u;
    x = (x ^ (x >> 16u)) * 2246822519u;
    x = (x ^ (x >> 13u)) * 3266489917u;
    return f32((x ^ (x >> 16u)) & 16777215u) / 16777216.0;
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
    surface += vec3f(0.67 * lampPath * caustic);
    return mix(sky, surface, smoothstep(0.0, 0.077, sea)) + pigment(tint) * 0.31 * bell(26.0 * view.y);
}

fn colonnade(sky: vec3f, uv: vec2f, t: f32, tint: f32) -> vec3f {
    var eye: vec3f = vec3f(0.513 * sin(t), 0.113 * cos(2.0 * t), 0.39 * sin(2.0 * t));
    var rd: vec3f = vec3f(uv, 1.62);
    var dir: vec2f = normalize(rd.xz);
    var pitch: f32 = 0.51;
    var nearest: f32 = 128.0;
    var result: vec3f = sky;
    for (var row: i32 = 0; row < 4; row++) {
        var layer: f32 = f32(row);
        var z: f32 = 2.51 + 1.39 * layer;
        var x: f32 = eye.x + (z - eye.z) * rd.x / rd.z;
        var id: f32 = floor(x / pitch + 0.39 * layer);
        for (var j: i32 = 0; j < 2; j++) {
            var index: f32 = id + f32(j);
            var seed: f32 = seedAt(vec2f(index, layer + 13.1));
            var centre: vec2f = vec2f((index - 0.39 * layer) * pitch, z);
            var delta: vec2f = centre - eye.xz;
            var radius: f32 = 0.096 + 0.116 * seed;
            var proj: f32 = dot(delta, dir);
            var radial: f32 = dot(delta, vec2f(dir.y,-dir.x));
            var disc: f32 = radius * radius - radial * radial;
            if (disc <= 0.0) { continue; }
            var entry: f32 = (proj - sqrt(disc)) / length(rd.xz);
            if (entry >= nearest) { continue; }
            var pos: vec3f = eye + entry * rd;
            var n: vec2f = (pos.xz - centre) / radius;
            var a: f32 = atan2(n.x, -n.y + 0.00001);
            var light: f32 = max(0.0, dot(n, vec2f(-0.76, -0.649)));
            var spec: f32 = ridge(cos(a - 0.47 * sin(t + layer) + 0.52));
            var band: f32 = 0.5 + 0.5 * cos(3.19 * pos.y + 2.17 * index - 3.0 * t);
            var height: f32 = (0.071 + seed * seed) * (0.37 + 0.81 * abs(centre.x)) - 0.61;
            if (pos.y > height) { continue; }
            var louvers: f32 = bell(5.0 * sin(pos.y * 26.1 + 0.31 * a));
            var panes: f32 = 0.5 + 0.5 * cos(6.0 * a);
            var stone: vec3f = pigment(tint) * (0.039 + 0.277 * spec + 0.123 * light);
            stone += (pigment(tint + 0.061) + vec3f(0.21)) * panes * louvers * (0.29 + band * 1.44);
            nearest = entry;
            result = mix(stone, sky, min(0.79, 0.07 + 0.166 * layer));
        }
    }
    return result;
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);
    var vista: vec2f = p;
    var windowUV: vec2f = p;

    var drift: vec2f = vec2f(0.291 * cos(2.0 * t), 0.041 * sin(3.0 * t));
    p = (p - drift) * (1.049 + 0.084 * bass + 0.024 * cos(3.0 * t));
    var whirl: vec2f = p + 0.5 * drift;
    var r: f32 = length(whirl);
    var curl: vec2f = rot(whirl, 2.41 * r - 2.0 * t);
    var petal: f32 = curl.x * (curl.x * curl.x - 3.0 * curl.y * curl.y) / max(0.032, r * r * r);
    var spiral: f32 = r + 0.18 * petal;
    var echo: f32 = ridge(cos(15.0 * spiral - 6.0 * t));
    var current: f32 = bell(4.3 * (spiral - 0.95));
    col = pigment(0.64 + 0.09 * petal) * (0.084 + 0.32 * current + 0.19 * echo);
    col += pigment(0.07) * (0.13 + 0.59 * echo) * current;
    col += pigment(0.12) * (0.38 + 0.17 * glow) * bell(3.74 * r);
    // A suspended braid feeds a foundry on the water.
    var smog: f32 = sin(11.3 * vista.y + 0.58 * sin(5.9 * vista.x + t) + 2.0 * t);
    var furnace: vec2f = vista - vec2f(0.71 + 0.16 * sin(t), 0.29);
    var arc: f32 = length(furnace);
    var copper: vec3f = pigment(0.052) + vec3f(0.25, 0.094, 0.024);
    col = 0.21 * col + copper * (0.42 + 0.19 * smog) * bell(2.3 * vista.y);
    col += copper * (2.31 * bell(8.71 * arc) + 1.88 * bell(2.8 * arc));
    col = colonnade(col, vista, t, 0.062);
    var tilt: vec2f = rot(vista - 0.51 * drift, 0.267 * sin(t));
    var bank: f32 = 0.65 * cos(t) + 0.19;
    var plane: f32 = 1.0 + 0.331 * tilt.y * sin(bank);
    var rimUV: vec2f = vec2f(tilt.x, tilt.y / cos(bank)) / max(0.19, plane);
    var theta: f32 = atan2(rimUV.y, rimUV.x + 0.000001);
    var radius: f32 = length(rimUV);
    var bevel: f32 = clamp((radius - 1.03) / 0.139, -1.0, 1.0);
    var face: f32 = sqrt(max(0.0, 1.0 - bevel * bevel));
    var teeth: f32 = 0.5 + 0.5 * cos(27.0 * (theta - t) + 1.17 * bevel);
    var normal: vec3f = vec3f(bevel * rimUV / max(0.01, radius), face);
    var shine: f32 = ridge(dot(normal, normalize(vec3f(0.61, 0.31, 0.83))));
    var metal: vec3f = copper * (0.031 + 0.16 * teeth + shine * 1.56);
    metal += pigment(0.1) * bell(56.0 * (teeth - 0.81)) * (0.53 + shine);
    col = mix(col, metal, smoothstep(0.02, 0.39, face));
    col = inlet(col, vista + vec2f(0.0, 0.61), t, 0.047, 0.71);

    if (length(p) < 1.52) {
        // Resolve the projected tube once per pixel. Depth breaks ties at crossings.
        var aura: f32 = 0.0;
        var nearest: f32 = 1000.0;
        var radial: f32 = 10.0;
        var span: f32 = 1.0;
        var z: f32 = 0.0;
        var flow: f32 = 0.0;
        var local: vec2f = vec2f(0.0);
        var tangent: vec2f = vec2f(1.0, 0.0);
        var prev: vec3f = textureLoad(pathTex, vec2i(0, 0), 0).xyz;
        for (var i: i32 = 1; i <= 84; i++) {
            var next: vec3f = textureLoad(pathTex, vec2i(i, 0), 0).xyz;
            var axis: vec2f = next.xy - prev.xy;
            // Skip spans outside the support of the widest halo.
            var gapToBox: vec2f = abs(p - 0.5 * (next.xy + prev.xy)) - 0.5 * abs(axis);
            if (max(gapToBox.x, gapToBox.y) < 0.313) {
                var along: f32 = clamp(dot(p - prev.xy, axis) / max(dot(axis, axis), 0.000001), 0.0, 1.0);
                var samplePos: vec3f = mix(prev, next, along);
                var offset: vec2f = p - samplePos.xy;
                var d: f32 = length(offset);
                var f: f32 = (f32(i - 1) + along) / 84.0;
                var width: f32 = 1.55 * (0.06 + 0.018 * bass) * (1.0 + 0.42 * samplePos.z);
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
                }
            }
            prev = next;
        }
        var pixel: f32 = 2.0 / (resolution.y * zoom);
        var aa: f32 = max(0.018, 0.68 * pixel / span);
        var cover: f32 = 1.0 - smoothstep(1.0 - aa, 1.0 + aa, radial);
        var front: f32 = sqrt(max(0.0, 1.0 - radial * radial));
        var key: f32 = max(0.0, 0.76 * front + dot(local, vec2f(-0.35 + 0.146 * sin(3.0 * t), 0.51)));
        var specular: f32 = ridge(min(1.0, key));
        var pulseLight: f32 = ridge(cos(TAU * flow * 7.0 - 8.0 * t));
        var tint: f32 = 0.146 * sin(TAU * flow + 3.0 * t) + 0.086 * z;
        var weight: f32 = 0.21 + 0.83 * smoothstep(-0.62, 0.46, z);
        var grain: f32 = ridge(cos(TAU * flow * 21.0 - 3.0 * t + 2.0 * front));
        var edge: f32 = bell((radial - 0.9) / max(aa, 0.086));
        var tube: vec3f = pigment(tint) * (0.31 + 0.73 * front + 1.07 * specular);
        tube += pigment(tint + 0.176) * (0.47 + 1.4 * treble) * pulseLight;
        tube += vec3f(1.38 * specular * specular + 0.74 * pulseLight * front);
        tube += pigment(0.57) * (0.34 + 1.76 * grain) * (0.32 + front);
        tube += vec3f(0.87 * grain * pulseLight);
        var bank: f32 = dot(local, vec2f(-tangent.y, tangent.x)) / max(length(tangent), 0.0001);
        var polish: f32 = max(0.058, 0.74 * pixel / span);
        var ribbon: f32 = bell((bank + 0.46 + 0.18 * sin(4.0 * t + 3.0 * z)) / polish);
        var lip: f32 = bell((bank - 0.71) / (0.67 * polish));
        tube *= 0.33 + 0.36 * front + 0.16 * specular;
        tube += vec3f(1.45 * ribbon * (0.27 + 0.94 * specular) + 0.46 * lip);
        tube += pigment(tint + 0.147) * (0.77 * lip + 0.37 * edge);
        var clasp: f32 = bell(sin(TAU * flow * 9.0 - 4.0 * t) / (0.16 + polish));
        var diamond: f32 = bell((abs(bank) + 0.57 * abs(cos(TAU * flow * 18.0 - 8.0 * t)) - 0.61) / polish);
        tube += pigment(0.53) * (0.43 + 1.41 * pulseLight) * diamond;
        tube += vec3f(0.71 * clasp * front);
        var armour: f32 = smoothstep(0.12, 0.31, abs(sin(18.0 * TAU * flow)));
        tube *= 0.094 + 0.29 * armour + 0.27 * diamond;
        tube += copper * (0.43 * diamond + 0.64 * clasp + 0.93 * lip * armour);
        col = mix(col, weight * tube, cover);
        col += weight * pigment(tint + 0.061) * (0.35 + 0.68 * glow) * edge * (1.0 - smoothstep(1.0, 1.92, radial));
        // The halo integrates over arc length, so it remains continuous across joints.
        col += pigment(0.14 + 0.086 * sin(3.0 * t + 3.0 * p.x)) * (0.13 + 0.69 * glow) * aura;
        col += pigment(tint) * (0.12 + 0.29 * glow) * (0.17 + 0.89 * pulseLight) * (1.0 - smoothstep(0.93, 1.84, radial));
    }


    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`},vjGordianCurrentPath:{glsl:`#version 300 es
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

vec3 pathPoint(float a, float t) {
    float twist = 3.0 * a + 4.0 * t;
    float lobe = 0.222 + 0.086 * sin(3.0 * t) + 0.082 * bass;
    float r = 0.579 + lobe * cos(twist);
    vec3 q = vec3(rot(vec2(r, 0.0), 2.0 * a + 0.95 * mid + t), (0.32 + 0.139 * cos(4.0 * t)) * sin(twist));
    q = vec3(q.x, rot(q.yz, 0.28 + 0.72 * sin(2.0 * t)));
    float perspective = 3.3 / (3.3 - q.z);
    return vec3(q.xy * perspective, q.z);
}

void main() {
    float t = TAU * fract(time + phase);
    vec2 coord = floor(gl_FragCoord.xy);
    float intervals = 84.0;
    float u = min(coord.x, intervals) / intervals;
    float angle = TAU * u;
    fragColor = vec4(pathPoint(angle, t), 1.0);
}
`,wgsl:`@group(0) @binding(0) var<uniform> time: f32;
@group(0) @binding(1) var<uniform> phase: f32;
@group(0) @binding(2) var<uniform> bass: f32;
@group(0) @binding(3) var<uniform> mid: f32;

const TAU: f32 = 6.28318530718;

fn rot(v: vec2f, a: f32) -> vec2f {
    return cos(a) * v + sin(a) * vec2f(-v.y, v.x);
}

fn pathPoint(a: f32, t: f32) -> vec3f {
    var twist: f32 = 3.0 * a + 4.0 * t;
    var lobe: f32 = 0.222 + 0.086 * sin(3.0 * t) + 0.082 * bass;
    var r: f32 = 0.579 + lobe * cos(twist);
    var q: vec3f = vec3f(rot(vec2f(r, 0.0), 2.0 * a + 0.95 * mid + t), (0.32 + 0.139 * cos(4.0 * t)) * sin(twist));
    q = vec3f(q.x, rot(q.yz, 0.28 + 0.72 * sin(2.0 * t)));
    var perspective: f32 = 3.3 / (3.3 - q.z);
    return vec3f(q.xy * perspective, q.z);
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var t: f32 = TAU * fract(time + phase);
    var coord: vec2f = floor(position.xy);
    var intervals: f32 = 84.0;
    var u: f32 = min(coord.x, intervals) / intervals;
    var angle: f32 = TAU * u;
    return vec4f(pathPoint(angle, t), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&o&&(t.help=o);var v="vj/gordianCurrent",p="vj",u="gordianCurrent",d=t;export{d as default,v as effectId,u as effectName,o as help,p as namespace};
