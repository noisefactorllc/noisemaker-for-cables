/* vj/chlorophyll */
var a=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new a({name:"Chlorophyll",func:"chlorophyll",namespace:"vj",description:"Dew catches the light on overlapping leaves. Bass broadens the blades and mids turn them together.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.285,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjChlorophyll",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

chlorophyll(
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
`},vjChlorophyll:{glsl:`#version 300 es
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

    // Backlit blades overlap. The lateral veins divide into finer capillaries.
    vec2 light = vec2(-0.54 + 0.48 * cos(2.0 * t), 0.38 + 0.26 * sin(3.0 * t));
    float back = bell(1.72 * length(p - light));
    col = pigment(0.192) * (0.064 + 0.17 * back);
    col += pigment(-0.046) * back * (0.24 + 0.27 * pulse(4.74 * p.x - 1.8 * p.y + t));
    // Out-of-focus seed heads behind the sunlit canopy.
    for (int j = 0; j < 5; j++) {
        float row = float(j);
        float xRear = p.x - 0.79 * (row - 2.0) + 0.16 * cos(3.22 * p.y + t + row);
        float sprig = abs(xRear) - 0.107 * sin(8.0 * p.y - row);
        float bud = cell(4.1 * p.y + 0.163 * row);
        float tuft = bell(6.47 * length(vec2(5.5 * sprig, 1.4 * bud)));
        col += pigment(-0.077) * (0.21 * bell(xRear * 27.0) + 0.37 * tuft);
    }
    float flare = bell(8.0 * length(p - light));
    col += (pigment(-0.147) + vec3(0.5)) * flare * 1.47;
    for (int i = 0; i < 3; i++) {
        float k = float(i);
        float z = 0.5 * k;
        float side = cos(0.5 * TAU * k);
        float sway = 2.0 * t + 0.98 * k;
        float turn = 0.32 * sin(sway) + 0.31 * mid + 0.73 * (1.0 - z) * side;
        vec2 drift = vec2(0.14 * sin(sway), side * 0.82 * (1.0 - z));
        vec2 view = rot(p - drift,turn);
        float yaw = 0.29 * cos(sway + 1.2);
        vec2 q = view / max(0.55,1.0 + yaw * view.x);
        float x = q.x / (1.19 + 0.29 * z + 0.12 * sin(sway));
        float yAxis = q.y + 0.16 * sin(3.72 * x - 3.0 * t) + 0.082 * sin(5.0 * x + sway);
        float width = 0.546 + 0.081 * cos(sway) + 0.098 * bass;
        float gap = width * (1.0 - x * x) * (1.0 + 0.081 * sin(6.1 * x + sway));
        // Invert the projected arc of a leaf turning about the central rib.
        float tilt = 0.58 * sin(3.74 * x + sway) + 0.21 * side;
        float camber = 0.19 + 0.104 * cos(4.8 * x - sway);
        float ratio = yAxis / max(0.041,gap);
        float v = clamp(ratio / cos(tilt),-2.0,2.0);
        for (int solve = 0; solve < 3; solve++) {
            float error = v * (cos(tilt) + v * camber * sin(tilt)) - ratio;
            v = clamp(v - error / max(0.21,cos(tilt) + 2.0 * v * camber * sin(tilt)),-1.63,1.63);
        }
        float y = v * max(0.041,gap);
        float surfaceRoll = tilt - atan(2.0 * camber * v,1.0);
        float incline = 0.43 * cos(3.72 * x - 3.0 * t) + 0.31 * cos(5.0 * x + sway);
        vec3 normal = normalize(vec3(yaw + incline * sin(surfaceRoll),-sin(surfaceRoll),cos(surfaceRoll)));
        vec3 lamp = normalize(vec3(rot(light - p,turn),0.56));
        float glintBlade = ridge(max(0.0,dot(normal,lamp)));
        float blade = abs(y) - gap + 0.012 * cos(48.0 * x - 1.2 * y);
        float cord = abs(y) / max(0.043, gap);
        float stem = 5.18 * x - 3.09 * abs(y) + 0.33 * cos(5.1 * y + x);
        float rib = cell(stem);
        float branch = cell(16.0 * y + 1.21 * abs(rib) + 0.26 * sin(11.0 * x));
        float tissue = ridge(cos(9.0 * rib + 1.1 * sin(4.26 * branch)));
        float link = 0.28 + 0.72 * pulse(5.2 * x - 4.0 * t - 5.1 * abs(y));
        float ray = bell(4.0 * (cord - 0.39 - 0.184 * sin(6.1 * x + sway)));
        vec3 leaf = pigment(0.063) * (0.15 + 0.29 * tissue + 0.29 * link);
        leaf += pigment(-0.063) * ray * (0.19 + 0.79 * back + 0.25 * bass);
        leaf *= 0.66 + 0.19 * sin(7.3 * y) + 0.31 * back;
        leaf += pigment(-0.107) * (0.39 + 0.43 * link) * bell(15.0 * rib);
        leaf += pigment(-0.076) * (0.066 + 0.32 * treble) * bell(9.0 * branch);
        leaf += neon(y, 0.007, -0.129) * (0.19 + 0.38 * link);
        leaf *= 0.43 + 0.69 * normal.z + 0.33 * dot(normal,lamp);
        leaf += (pigment(-0.121) + vec3(0.14)) * glintBlade * (0.3 + 0.61 * tissue);
        float stemY = clamp(y / 0.033,-1.0,1.0);
        float stemZ = sqrt(max(0.0,1.0 - stemY * stemY));
        leaf += pigment(-0.114) * stemZ * (0.19 + 0.71 * bell(6.0 * (stemY - 0.35 * stemZ)));
        vec2 bubble = vec2(x + 0.247 + 0.149 * cos(sway),y - 0.137);
        vec2 waterUV = bubble * vec2(1.39,cos(surfaceRoll)) / 0.059;
        float bead = length(waterUV);
        float sag = sqrt(max(0.0,1.0 - bead * bead));
        vec3 lens = vec3(waterUV,sag);
        vec3 env = 2.0 * sag * lens - vec3(0.0,0.0,1.0);
        float shine = ridge(dot(env,lamp));
        float focus = bell(9.0 * (env.y + 0.16 * sin(5.4 * env.x)));
        vec3 dropLight = 0.39 * leaf + vec3(2.8 * shine) + pigment(-0.104) * (0.51 * focus + 0.36 * (1.0 - sag));
        leaf = mix(dropLight,leaf,smoothstep(0.94,1.07,bead));
        float network = abs(cell(stem * 2.0)) + abs(cell(y * 13.0 + x));
        float sapCell = bell((network - 0.38) * 21.0);
        leaf *= 0.68 + 0.23 * z + 0.16 * sapCell;
        leaf += pigment(0.016) * sapCell * 0.21 * link;
        for (int j = 0; j < 5; j++) {
            float id = float(j);
            float dropX = x + 0.496 - 0.244 * id;
            float dropY = y - 0.183 * cos(id * 2.16 + 0.42 * sin(sway));
            float dropSize = 0.026 + 0.015 * cos(id * 4.21);
            vec2 drop = vec2(dropX * 1.31, dropY) / dropSize;
            float dome = length(drop);
            float curvature = sqrt(max(0.0,1.0 - dome * dome));
            float glint = ridge(dot(vec3(drop,curvature),normalize(lamp + vec3(0.0,0.0,1.0))));
            float refracted = bell(4.6 * length(drop + lamp.xy * 0.49));
            vec3 sphere = 0.29 * leaf + vec3(2.18 * glint * glint) + pigment(-0.112) * refracted;
            leaf = mix(sphere, leaf, smoothstep(0.91, 1.08, dome));
            leaf += vec3(0.18, 0.44, 0.27) * bell(9.0 * (dome - 1.0));
        }
        // Outside the leaf, use the unclamped distance for penumbra and glints.
        float falloff = abs(yAxis) - gap;
        float mask = 1.0 - smoothstep(-0.009, 0.009, blade);
        col *= 1.0 - 0.47 * bell(8.3 * (falloff - 0.07)) * (0.29 + 0.69 * z);
        col = mix(col, leaf * (0.39 + 0.71 * z), mask);
        col += neon(blade, 0.004, -0.067) * (1.0 - smoothstep(0.041, 0.172, falloff)) * (0.073 + 0.26 * back);
    }

    // Flecks in the foreground drift at a different speed from the surface.
    for (int j = 0; j < 3; j++) {
        float depth = 1.0 + float(j);
        vec2 stream = p + 0.19 * vec2(cos(t + depth), sin(2.0 * t - depth));
        vec2 grid = stream * (3.17 * depth);
        vec3 tile = vec3(floor(grid), depth);
        vec3 seed = fract(tile * vec3(0.28, 0.51, 0.63) + vec3(0.28, 0.59, 0.13));
        seed = fract((seed.xzy + seed.zxy) * (seed.xyz + vec3(3.43, 5.91, 11.7)));
        vec2 fleck = fract(grid) - vec2(0.21) - 0.58 * seed.xy;
        float size = 0.017 + 0.026 * seed.z;
        float blur = 0.43 * length(fwidth(grid)) + 0.026 / depth;
        float distanceToFleck = length(fleck * vec2(0.88, 1.04)) / (size + blur);
        float dust = (1.0 - smoothstep(0.44, 1.25, distanceToFleck)) * size / (size + blur);
        dust += 0.24 * bell(0.8 * distanceToFleck);
        float twinkle = 0.18 + 0.82 * ridge(cos(3.0 * t + 17.0 * seed.x));
        col += (pigment(-0.15) + vec3(0.46)) * dust * smoothstep(0.47, 0.95, seed.z) * twinkle * 1.31;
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

    // Backlit blades overlap. The lateral veins divide into finer capillaries.
    var light: vec2f = vec2f(-0.54 + 0.48 * cos(2.0 * t), 0.38 + 0.26 * sin(3.0 * t));
    var back: f32 = bell(1.72 * length(p - light));
    col = pigment(0.192) * (0.064 + 0.17 * back);
    col += pigment(-0.046) * back * (0.24 + 0.27 * pulse(4.74 * p.x - 1.8 * p.y + t));
    // Out-of-focus seed heads behind the sunlit canopy.
    for (var j: i32 = 0; j < 5; j++) {
        var row: f32 = f32(j);
        var xRear: f32 = p.x - 0.79 * (row - 2.0) + 0.16 * cos(3.22 * p.y + t + row);
        var sprig: f32 = abs(xRear) - 0.107 * sin(8.0 * p.y - row);
        var bud: f32 = cell(4.1 * p.y + 0.163 * row);
        var tuft: f32 = bell(6.47 * length(vec2f(5.5 * sprig, 1.4 * bud)));
        col += pigment(-0.077) * (0.21 * bell(xRear * 27.0) + 0.37 * tuft);
    }
    var flare: f32 = bell(8.0 * length(p - light));
    col += (pigment(-0.147) + vec3f(0.5)) * flare * 1.47;
    for (var i: i32 = 0; i < 3; i++) {
        var k: f32 = f32(i);
        var z: f32 = 0.5 * k;
        var side: f32 = cos(0.5 * TAU * k);
        var sway: f32 = 2.0 * t + 0.98 * k;
        var turn: f32 = 0.32 * sin(sway) + 0.31 * mid + 0.73 * (1.0 - z) * side;
        var drift: vec2f = vec2f(0.14 * sin(sway), side * 0.82 * (1.0 - z));
        var view: vec2f = rot(p - drift,turn);
        var yaw: f32 = 0.29 * cos(sway + 1.2);
        var q: vec2f = view / max(0.55,1.0 + yaw * view.x);
        var x: f32 = q.x / (1.19 + 0.29 * z + 0.12 * sin(sway));
        var yAxis: f32 = q.y + 0.16 * sin(3.72 * x - 3.0 * t) + 0.082 * sin(5.0 * x + sway);
        var width: f32 = 0.546 + 0.081 * cos(sway) + 0.098 * bass;
        var gap: f32 = width * (1.0 - x * x) * (1.0 + 0.081 * sin(6.1 * x + sway));
        // Invert the projected arc of a leaf turning about the central rib.
        var tilt: f32 = 0.58 * sin(3.74 * x + sway) + 0.21 * side;
        var camber: f32 = 0.19 + 0.104 * cos(4.8 * x - sway);
        var ratio: f32 = yAxis / max(0.041,gap);
        var v: f32 = clamp(ratio / cos(tilt),-2.0,2.0);
        for (var solve: i32 = 0; solve < 3; solve++) {
            var error: f32 = v * (cos(tilt) + v * camber * sin(tilt)) - ratio;
            v = clamp(v - error / max(0.21,cos(tilt) + 2.0 * v * camber * sin(tilt)),-1.63,1.63);
        }
        var y: f32 = v * max(0.041,gap);
        var surfaceRoll: f32 = tilt - atan2(2.0 * camber * v,1.0);
        var incline: f32 = 0.43 * cos(3.72 * x - 3.0 * t) + 0.31 * cos(5.0 * x + sway);
        var normal: vec3f = normalize(vec3f(yaw + incline * sin(surfaceRoll),-sin(surfaceRoll),cos(surfaceRoll)));
        var lamp: vec3f = normalize(vec3f(rot(light - p,turn),0.56));
        var glintBlade: f32 = ridge(max(0.0,dot(normal,lamp)));
        var blade: f32 = abs(y) - gap + 0.012 * cos(48.0 * x - 1.2 * y);
        var cord: f32 = abs(y) / max(0.043, gap);
        var stem: f32 = 5.18 * x - 3.09 * abs(y) + 0.33 * cos(5.1 * y + x);
        var rib: f32 = cell(stem);
        var branch: f32 = cell(16.0 * y + 1.21 * abs(rib) + 0.26 * sin(11.0 * x));
        var tissue: f32 = ridge(cos(9.0 * rib + 1.1 * sin(4.26 * branch)));
        var link: f32 = 0.28 + 0.72 * pulse(5.2 * x - 4.0 * t - 5.1 * abs(y));
        var ray: f32 = bell(4.0 * (cord - 0.39 - 0.184 * sin(6.1 * x + sway)));
        var leaf: vec3f = pigment(0.063) * (0.15 + 0.29 * tissue + 0.29 * link);
        leaf += pigment(-0.063) * ray * (0.19 + 0.79 * back + 0.25 * bass);
        leaf *= 0.66 + 0.19 * sin(7.3 * y) + 0.31 * back;
        leaf += pigment(-0.107) * (0.39 + 0.43 * link) * bell(15.0 * rib);
        leaf += pigment(-0.076) * (0.066 + 0.32 * treble) * bell(9.0 * branch);
        leaf += neon(y, 0.007, -0.129) * (0.19 + 0.38 * link);
        leaf *= 0.43 + 0.69 * normal.z + 0.33 * dot(normal,lamp);
        leaf += (pigment(-0.121) + vec3f(0.14)) * glintBlade * (0.3 + 0.61 * tissue);
        var stemY: f32 = clamp(y / 0.033,-1.0,1.0);
        var stemZ: f32 = sqrt(max(0.0,1.0 - stemY * stemY));
        leaf += pigment(-0.114) * stemZ * (0.19 + 0.71 * bell(6.0 * (stemY - 0.35 * stemZ)));
        var bubble: vec2f = vec2f(x + 0.247 + 0.149 * cos(sway),y - 0.137);
        var waterUV: vec2f = bubble * vec2f(1.39,cos(surfaceRoll)) / 0.059;
        var bead: f32 = length(waterUV);
        var sag: f32 = sqrt(max(0.0,1.0 - bead * bead));
        var lens: vec3f = vec3f(waterUV,sag);
        var env: vec3f = 2.0 * sag * lens - vec3f(0.0,0.0,1.0);
        var shine: f32 = ridge(dot(env,lamp));
        var focus: f32 = bell(9.0 * (env.y + 0.16 * sin(5.4 * env.x)));
        var dropLight: vec3f = 0.39 * leaf + vec3f(2.8 * shine) + pigment(-0.104) * (0.51 * focus + 0.36 * (1.0 - sag));
        leaf = mix(dropLight,leaf,smoothstep(0.94,1.07,bead));
        var network: f32 = abs(cell(stem * 2.0)) + abs(cell(y * 13.0 + x));
        var sapCell: f32 = bell((network - 0.38) * 21.0);
        leaf *= 0.68 + 0.23 * z + 0.16 * sapCell;
        leaf += pigment(0.016) * sapCell * 0.21 * link;
        for (var j: i32 = 0; j < 5; j++) {
            var id: f32 = f32(j);
            var dropX: f32 = x + 0.496 - 0.244 * id;
            var dropY: f32 = y - 0.183 * cos(id * 2.16 + 0.42 * sin(sway));
            var dropSize: f32 = 0.026 + 0.015 * cos(id * 4.21);
            var drop: vec2f = vec2f(dropX * 1.31, dropY) / dropSize;
            var dome: f32 = length(drop);
            var curvature: f32 = sqrt(max(0.0,1.0 - dome * dome));
            var glint: f32 = ridge(dot(vec3f(drop,curvature),normalize(lamp + vec3f(0.0,0.0,1.0))));
            var refracted: f32 = bell(4.6 * length(drop + lamp.xy * 0.49));
            var sphere: vec3f = 0.29 * leaf + vec3f(2.18 * glint * glint) + pigment(-0.112) * refracted;
            leaf = mix(sphere, leaf, smoothstep(0.91, 1.08, dome));
            leaf += vec3f(0.18, 0.44, 0.27) * bell(9.0 * (dome - 1.0));
        }
        // Outside the leaf, use the unclamped distance for penumbra and glints.
        var falloff: f32 = abs(yAxis) - gap;
        var mask: f32 = 1.0 - smoothstep(-0.009, 0.009, blade);
        col *= 1.0 - 0.47 * bell(8.3 * (falloff - 0.07)) * (0.29 + 0.69 * z);
        col = mix(col, leaf * (0.39 + 0.71 * z), mask);
        col += neon(blade, 0.004, -0.067) * (1.0 - smoothstep(0.041, 0.172, falloff)) * (0.073 + 0.26 * back);
    }

    // Flecks in the foreground drift at a different speed from the surface.
    for (var j: i32 = 0; j < 3; j++) {
        var depth: f32 = 1.0 + f32(j);
        var stream: vec2f = p + 0.19 * vec2f(cos(t + depth), sin(2.0 * t - depth));
        var grid: vec2f = stream * (3.17 * depth);
        var tile: vec3f = vec3f(floor(grid), depth);
        var seed: vec3f = fract(tile * vec3f(0.28, 0.51, 0.63) + vec3f(0.28, 0.59, 0.13));
        seed = fract((seed.xzy + seed.zxy) * (seed.xyz + vec3f(3.43, 5.91, 11.7)));
        var fleck: vec2f = fract(grid) - vec2f(0.21) - 0.58 * seed.xy;
        var size: f32 = 0.017 + 0.026 * seed.z;
        var blur: f32 = 0.43 * length(fwidth(grid)) + 0.026 / depth;
        var distanceToFleck: f32 = length(fleck * vec2f(0.88, 1.04)) / (size + blur);
        var dust: f32 = (1.0 - smoothstep(0.44, 1.25, distanceToFleck)) * size / (size + blur);
        dust += 0.24 * bell(0.8 * distanceToFleck);
        var twinkle: f32 = 0.18 + 0.82 * ridge(cos(3.0 * t + 17.0 * seed.x));
        col += (pigment(-0.15) + vec3f(0.46)) * dust * smoothstep(0.47, 0.95, seed.z) * twinkle * 1.31;
    }
    col *= 0.37 + 0.72 * bell(0.58 * length(p));

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,n]of Object.entries(r))t.shaders[i]={...n}}t&&o&&(t.help=o);var v="vj/chlorophyll",d="vj",m="chlorophyll",u=t;export{u as default,v as effectId,m as effectName,o as help,d as namespace};
