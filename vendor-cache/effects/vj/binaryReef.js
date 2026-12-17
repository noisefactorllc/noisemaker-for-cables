/* vj/binaryReef */
var i=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var t=new i({name:"Binary Reef",func:"binaryReef",namespace:"vj",description:"A web of breathing perforations forms between two broad reefs. Bright mineral veins ride the surfaces.",starter:!0,tags:["audio","geometric"],globals:{zoom:{type:"float",min:.35,max:2.5,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},bass:{type:"float",min:0,max:1,step:.001,default:.18,uniform:"bass",ui:{label:"bass pressure",control:"slider",category:"audio"}},mid:{type:"float",min:0,max:1,step:.001,default:.24,uniform:"mid",ui:{label:"midrange motion",control:"slider",category:"audio"}},treble:{type:"float",min:0,max:1,step:.001,default:.16,uniform:"treble",ui:{label:"treble detail",control:"slider",category:"audio"}},hue:{type:"float",min:0,max:1,step:.001,default:.398,uniform:"hue",ui:{label:"hue",control:"slider",category:"color"}},glow:{type:"float",min:0,max:1,step:.001,default:.65,uniform:"glow",ui:{label:"edge glow",control:"slider",category:"color"}},backdrop:{type:"float",min:0,max:1,step:.001,default:1,uniform:"backdrop",ui:{label:"background opacity",control:"slider",category:"color"}}},textures:{radiance:{width:"screen",height:"screen",format:"rgba16f"},highlights:{width:"12.5%",height:"12.5%",format:"rgba16f"},veil:{width:"12.5%",height:"12.5%",format:"rgba16f"}},passes:[{name:"render",program:"vjBinaryReef",inputs:{},outputs:{fragColor:"radiance"},blend:!1},{name:"isolate",program:"isolate",inputs:{sceneTex:"radiance"},outputs:{fragColor:"highlights"},blend:!1},{name:"diffuse",program:"diffuse",inputs:{hotTex:"highlights"},outputs:{fragColor:"veil"},blend:!1},{name:"resolve",program:"resolve",inputs:{sceneTex:"radiance",veilTex:"veil"},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search vj

binaryReef(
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
`},vjBinaryReef:{glsl:`#version 300 es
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

// Surface distance, inlay coordinate and material mask.
vec3 field(vec3 atPoint, float t) {
    float z = atPoint.z * TAU;
    float tide = 0.177 * sin(z / 6.0) + 0.083 * cos(2.7 * atPoint.x + z / 3.0);
    vec2 q = atPoint.xy - vec2(0.0, tide);
    // Bound the two lips and the highest coral rim before evaluating either surface.
    float waterGap = 0.453 - abs(q.y);
    float crownGap = q.y + 0.296;
    if (waterGap > 0.083 && crownGap > 0.134) {
        return vec3(min(waterGap, 0.78 * crownGap), 0.0, 0.0);
    }
    float lip = 0.54 - abs(q.y) + 0.087 * sin(3.26 * q.x + z);
    float d = 1.0;
    if (q.y < -0.092) {
        // A cup and its stem share the same radial profile.
        vec2 bedCell = vec2(cell(q.x * 1.47 + 0.071 * sin(z + 3.0 * q.y + q.x * 2.1)), cell(atPoint.z));
        float crown = q.y + 0.429 + 0.061 * cos(3.6 * q.x + z / 3.0);
        float radius = length(bedCell);
        float stalk = radius - 0.036 - 0.024 * bell(15.2 * crown);
        float cup = abs(radius - 0.071 - 0.47 * crown) - 0.017;
        float polyp = max(cup, abs(crown) - 0.072);
        float sprout = max(stalk, abs(crown + 0.223) - 0.219);
        d = 0.55 * min(polyp, sprout);
        if (d < lip && d > 0.065) { return vec3(d, 0.0, 0.0); }
    }
    vec3 v = vec3(4.12 * q.x + 0.62 * sin(t), 4.36 * q.y, z);
    vec3 s = sin(v);
    vec3 c = cos(v);
    float pores = dot(s, c.yzx);
    float cavity = (abs(pores) - 0.32 - 0.194 * bass) * 0.087;
    float bevel = max(0.078 - abs(lip - cavity), 0.0);
    float reef = max(lip, cavity) + 3.2 * bevel * bevel;
    d = min(d, reef);
    float mark = 0.36 * q.x + 0.19 * c.z - 0.21 * s.y + 0.12 * pores;
    return vec3(d, mark, smoothstep(-0.077, 0.03, cavity - lip));
}

void main() {
    vec2 p = (2.0 * gl_FragCoord.xy - resolution) / (resolution.y * zoom);
    float t = TAU * fract(time + phase);
    vec3 col = vec3(0.0);

    float run = (12.0 * t + 1.26 * sin(2.0 * t)) / TAU;
    vec2 swim = vec2(0.75 * sin(2.0 * t), 0.17 * sin(run * TAU / 6.0) + 0.08 * cos(3.0 * t));
    vec3 origin = vec3(swim, run);
    vec2 view = rot(p, 0.32 * cos(2.0 * t) - 0.19 + 0.35 * mid) - 0.28 * swim;
    vec3 rd = normalize(vec3(view, 1.21));
    // The nearest crown clears the camera by at least 0.133 in tide space.
    float travel = 0.11;
    float haze = 0.0;
    float pixel = 0.0;
    vec3 pos = vec3(0.0);
    vec3 hit = vec3(1.0);
    for (int i = 0; i < 47; i++) {
        pos = origin + rd * travel;
        pixel = max(0.00078, 1.38 * travel / (resolution.y * zoom));
        hit = field(pos, t);
        if (hit.x < 0.675 * pixel || travel > 8.96) { break; }
        float stride = max(0.34 * pixel, hit.x * 0.91);
        // Haze is integrated over distance, independent of local step density.
        haze += stride * bell(hit.x * 18.0) / (0.41 + travel * 0.42);
        travel += stride;
    }
    float fog = exp(-0.338 * travel) * (1.0 - smoothstep(7.54, 8.96, travel));
    float shoal = bell(7.8 * view.y);
    float shaft = ridge(cos(13.0 * view.x + 5.0 * view.y + 1.3 * sin(2.0 * t)));
    col = pigment(0.159) * (0.074 + 0.42 * haze * glow);
    col += pigment(0.065) * (0.34 + shaft * 0.33) * shoal * (1.0 - fog);
    if (travel < 8.96 && hit.x < 1.34 * pixel) {
        float coverage = 1.0 - smoothstep(0.675, 1.34, hit.x / pixel);
        pos += 0.68 * hit.x * rd;
        vec2 e = vec2(1.0, -1.0) * clamp(1.07 * pixel, 0.0019, 0.019);
        vec3 grad = e.xyy * field(pos + e.xyy, t).x + e.yyx * field(pos + e.yyx, t).x
            + e.yxy * field(pos + e.yxy, t).x + e.xxx * field(pos + e.xxx, t).x;
        vec3 normal = grad / max(0.000001, length(grad));
        float contact = clamp(field(pos + normal * 0.118, t).x / 0.089, 0.0, 1.0);
        vec3 key = normalize(vec3(-0.56 + 0.31 * sin(t), 0.67, -0.45));
        float diffuse = max(0.0, dot(normal, key));
        float facing = clamp(dot(normal, -rd), 0.0, 1.0);
        float rim = (1.0 - facing) * (1.0 - facing);
        vec3 reflection = reflect(rd, normal);
        float specular = ridge(dot(reflection, key));
        float sheen = bell(6.7 * (reflection.y - 0.51));
        float mark = hit.y;
        float material = hit.z;
        float bank = smoothstep(-0.28, 0.28, pos.y);
        float span = 0.018 + 0.018 * treble;
        float width = span + 1.5 * pixel / max(facing, 0.28);
        float line = bell(cell(mark * 2.24) / width) * span / width;
        float cellLight = 0.5 + 0.5 * sin(TAU * pos.z / 3.0 - 2.0 * t + 4.0 * mark);
        float lattice = 0.54 + 0.46 * cos(12.7 * pos.x + 11.1 * pos.y + TAU * pos.z + t);
        float bubbles = ridge(lattice) * ridge(cellLight);
        vec3 coral = mix(pigment(-0.39), pigment(0.086), bank);
        vec3 mineral = mix(pigment(-0.266), pigment(-0.053), bank);
        vec3 surface = coral * (0.16 + 0.82 * diffuse + 0.54 * rim + 0.36 * cellLight);
        surface *= 1.13 - 0.52 * material;
        surface += mineral * (0.19 + 0.71 * sheen + rim + 1.6 * line) * (0.23 + cellLight);
        surface += (mineral + vec3(0.82)) * bubbles * (0.46 + 2.27 * treble);
        surface += vec3(0.68 * specular) + pigment(0.12) * 0.19 * rim;

        // The reflected strip narrows across the polished face and broadens at grazing incidence.
        float bevelWidth = pixel / max(0.22, facing);
        float spreadLight = 0.014 + bevelWidth * 1.8;
        float stripPos = reflection.x + 0.32 * reflection.z - 0.24;
        float strip = 0.014 * (bell(stripPos / spreadLight) + 0.52 * bell((stripPos - 0.054) / spreadLight)) / spreadLight;
        float louvers = 0.54 + 0.46 * cos(19.0 * reflection.y) * (1.0 - smoothstep(0.006, 0.047, bevelWidth));
        surface += (pigment(-0.082) + vec3(0.65)) * strip * (0.47 + 1.62 * rim) * louvers;
        float shell = 5.0 * pos.x + 4.0 * pos.y + 0.21 * cos(2.0 * TAU * pos.z - 4.0 * mark);
        vec2 reefCell = vec2(cell(shell), cell(4.0 * pos.z + 0.21 * sin(8.0 * mark)));
        float polyp = bell((length(reefCell) - 0.16) / (0.036 + 1.9 * bevelWidth));
        float flash = bell(length(reefCell) * 9.4);
        surface += mineral * (polyp + flash * 1.8) * (0.16 + cellLight) * (1.0 - smoothstep(0.01, 0.027, bevelWidth));
        float coralZ = TAU * pos.z;
        float y = pos.y - 0.177 * sin(coralZ / 6.0) - 0.083 * cos(2.7 * pos.x + coralZ / 3.0);
        vec2 bedCell = vec2(cell(pos.x * 1.47 + 0.071 * sin(coralZ + 3.0 * y + pos.x * 2.1)), cell(pos.z));
        float crown = y + 0.429 + 0.061 * cos(3.6 * pos.x + coralZ / 3.0);
        float tip = length(vec3(bedCell, crown));
        float lamp = 1.0 - smoothstep(0.127, 0.161, tip);
        float stem = (1.0 - smoothstep(0.061, 0.097, length(bedCell))) * (1.0 - bank);
        float bristle = ridge(cos(57.0 * bedCell.x + 18.0 * y));
        float larva = bell(121.0 * (crown - 0.066));
        surface *= 0.76 - 0.18 * stem - 0.21 * lamp;
        surface += (pigment(0.209) + vec3(0.31)) * (0.11 + 0.39 * bristle) * stem;
        surface += (pigment(-0.233) + vec3(0.43)) * lamp * (0.13 + 0.98 * larva + 0.19 * cellLight);
        col += coverage * (0.41 + 0.73 * contact) * (0.92 + 0.51 * glow) * fog * surface;
    }

    // Stable world-space motes cross the focal plane and vanish behind the first hit.
    vec3 dustTint = (pigment(-0.06) + vec3(0.42)) * (0.68 + 1.46 * treble);
    for (int j = 0; j < 5; j++) {
        float planeZ = floor(origin.z) + 1.0 + float(j);
        float depth = planeZ - origin.z;
        if (depth >= travel * rd.z) { break; }
        float layerIndex = floor(fract((planeZ + 0.25) / 12.0) * 12.0);
        float depthGate = smoothstep(0.17, 0.49, depth) * (1.0 - smoothstep(3.65, 5.0, depth));
        depthGate *= smoothstep(0.0, 0.15, travel * rd.z - depth);
        vec2 cloud = origin.xy + (depth / rd.z) * rd.xy;
        vec2 wind = vec2(cos(2.0 * t + layerIndex), sin(3.0 * t - layerIndex));
        vec2 dustGrid = cloud / 0.143 + 0.23 * wind;
        vec3 tile = vec3(floor(dustGrid), layerIndex);
        vec3 seed = fract(tile * vec3(0.173, 0.291, 0.443) + vec3(0.371, 0.83, 0.16));
        seed = fract((seed.xxy + seed.yzz) * (seed.zyx + vec3(7.15, 5.93, 12.4)));
        vec2 speck = (fract(dustGrid) - vec2(0.18) - 0.64 * seed.xy) * 0.143;
        float dustRadius = 0.0044 * (0.53 + 0.92 * seed.z);
        float spread = depth / (resolution.y * zoom) + 0.0044 * abs(depth - 1.58);
        if (max(abs(speck.x), abs(speck.y)) >= 1.25 * (dustRadius + spread)) { continue; }
        float focus = dustRadius / (dustRadius + spread);
        float dist = (length(speck)) / (dustRadius + spread);
        float mote = (1.0 - smoothstep(0.45, 1.25, dist)) * focus;
        float twinkle = 0.29 + 0.71 * ridge(cos(3.0 * t + 27.0 * seed.x));
        col += dustTint * depthGate * mote * twinkle * smoothstep(0.28, 0.968, seed.z) * 2.63;
    }
    col *= 0.46 + 0.7 * bell(0.61 * length(p));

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

// Surface distance, inlay coordinate and material mask.
fn field(atPoint: vec3f, t: f32) -> vec3f {
    var z: f32 = atPoint.z * TAU;
    var tide: f32 = 0.177 * sin(z / 6.0) + 0.083 * cos(2.7 * atPoint.x + z / 3.0);
    var q: vec2f = atPoint.xy - vec2f(0.0, tide);
    // Bound the two lips and the highest coral rim before evaluating either surface.
    var waterGap: f32 = 0.453 - abs(q.y);
    var crownGap: f32 = q.y + 0.296;
    if (waterGap > 0.083 && crownGap > 0.134) {
        return vec3f(min(waterGap, 0.78 * crownGap), 0.0, 0.0);
    }
    var lip: f32 = 0.54 - abs(q.y) + 0.087 * sin(3.26 * q.x + z);
    var d: f32 = 1.0;
    if (q.y < -0.092) {
        // A cup and its stem share the same radial profile.
        var bedCell: vec2f = vec2f(cell(q.x * 1.47 + 0.071 * sin(z + 3.0 * q.y + q.x * 2.1)), cell(atPoint.z));
        var crown: f32 = q.y + 0.429 + 0.061 * cos(3.6 * q.x + z / 3.0);
        var radius: f32 = length(bedCell);
        var stalk: f32 = radius - 0.036 - 0.024 * bell(15.2 * crown);
        var cup: f32 = abs(radius - 0.071 - 0.47 * crown) - 0.017;
        var polyp: f32 = max(cup, abs(crown) - 0.072);
        var sprout: f32 = max(stalk, abs(crown + 0.223) - 0.219);
        d = 0.55 * min(polyp, sprout);
        if (d < lip && d > 0.065) { return vec3f(d, 0.0, 0.0); }
    }
    var v: vec3f = vec3f(4.12 * q.x + 0.62 * sin(t), 4.36 * q.y, z);
    var s: vec3f = sin(v);
    var c: vec3f = cos(v);
    var pores: f32 = dot(s, c.yzx);
    var cavity: f32 = (abs(pores) - 0.32 - 0.194 * bass) * 0.087;
    var bevel: f32 = max(0.078 - abs(lip - cavity), 0.0);
    var reef: f32 = max(lip, cavity) + 3.2 * bevel * bevel;
    d = min(d, reef);
    var mark: f32 = 0.36 * q.x + 0.19 * c.z - 0.21 * s.y + 0.12 * pores;
    return vec3f(d, mark, smoothstep(-0.077, 0.03, cavity - lip));
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * position.xy - resolution) / (resolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    var col: vec3f = vec3f(0.0);

    var run: f32 = (12.0 * t + 1.26 * sin(2.0 * t)) / TAU;
    var swim: vec2f = vec2f(0.75 * sin(2.0 * t), 0.17 * sin(run * TAU / 6.0) + 0.08 * cos(3.0 * t));
    var origin: vec3f = vec3f(swim, run);
    var view: vec2f = rot(p, 0.32 * cos(2.0 * t) - 0.19 + 0.35 * mid) - 0.28 * swim;
    var rd: vec3f = normalize(vec3f(view, 1.21));
    // The nearest crown clears the camera by at least 0.133 in tide space.
    var travel: f32 = 0.11;
    var haze: f32 = 0.0;
    var pixel: f32 = 0.0;
    var pos: vec3f = vec3f(0.0);
    var hit: vec3f = vec3f(1.0);
    for (var i: i32 = 0; i < 47; i++) {
        pos = origin + rd * travel;
        pixel = max(0.00078, 1.38 * travel / (resolution.y * zoom));
        hit = field(pos, t);
        if (hit.x < 0.675 * pixel || travel > 8.96) { break; }
        var stride: f32 = max(0.34 * pixel, hit.x * 0.91);
        // Haze is integrated over distance, independent of local step density.
        haze += stride * bell(hit.x * 18.0) / (0.41 + travel * 0.42);
        travel += stride;
    }
    var fog: f32 = exp(-0.338 * travel) * (1.0 - smoothstep(7.54, 8.96, travel));
    var shoal: f32 = bell(7.8 * view.y);
    var shaft: f32 = ridge(cos(13.0 * view.x + 5.0 * view.y + 1.3 * sin(2.0 * t)));
    col = pigment(0.159) * (0.074 + 0.42 * haze * glow);
    col += pigment(0.065) * (0.34 + shaft * 0.33) * shoal * (1.0 - fog);
    if (travel < 8.96 && hit.x < 1.34 * pixel) {
        var coverage: f32 = 1.0 - smoothstep(0.675, 1.34, hit.x / pixel);
        pos += 0.68 * hit.x * rd;
        var e: vec2f = vec2f(1.0, -1.0) * clamp(1.07 * pixel, 0.0019, 0.019);
        var grad: vec3f = e.xyy * field(pos + e.xyy, t).x + e.yyx * field(pos + e.yyx, t).x
            + e.yxy * field(pos + e.yxy, t).x + e.xxx * field(pos + e.xxx, t).x;
        var normal: vec3f = grad / max(0.000001, length(grad));
        var contact: f32 = clamp(field(pos + normal * 0.118, t).x / 0.089, 0.0, 1.0);
        var key: vec3f = normalize(vec3f(-0.56 + 0.31 * sin(t), 0.67, -0.45));
        var diffuse: f32 = max(0.0, dot(normal, key));
        var facing: f32 = clamp(dot(normal, -rd), 0.0, 1.0);
        var rim: f32 = (1.0 - facing) * (1.0 - facing);
        var reflection: vec3f = reflect(rd, normal);
        var specular: f32 = ridge(dot(reflection, key));
        var sheen: f32 = bell(6.7 * (reflection.y - 0.51));
        var mark: f32 = hit.y;
        var material: f32 = hit.z;
        var bank: f32 = smoothstep(-0.28, 0.28, pos.y);
        var span: f32 = 0.018 + 0.018 * treble;
        var width: f32 = span + 1.5 * pixel / max(facing, 0.28);
        var line: f32 = bell(cell(mark * 2.24) / width) * span / width;
        var cellLight: f32 = 0.5 + 0.5 * sin(TAU * pos.z / 3.0 - 2.0 * t + 4.0 * mark);
        var lattice: f32 = 0.54 + 0.46 * cos(12.7 * pos.x + 11.1 * pos.y + TAU * pos.z + t);
        var bubbles: f32 = ridge(lattice) * ridge(cellLight);
        var coral: vec3f = mix(pigment(-0.39), pigment(0.086), bank);
        var mineral: vec3f = mix(pigment(-0.266), pigment(-0.053), bank);
        var surface: vec3f = coral * (0.16 + 0.82 * diffuse + 0.54 * rim + 0.36 * cellLight);
        surface *= 1.13 - 0.52 * material;
        surface += mineral * (0.19 + 0.71 * sheen + rim + 1.6 * line) * (0.23 + cellLight);
        surface += (mineral + vec3f(0.82)) * bubbles * (0.46 + 2.27 * treble);
        surface += vec3f(0.68 * specular) + pigment(0.12) * 0.19 * rim;

        // The reflected strip narrows across the polished face and broadens at grazing incidence.
        var bevelWidth: f32 = pixel / max(0.22, facing);
        var spreadLight: f32 = 0.014 + bevelWidth * 1.8;
        var stripPos: f32 = reflection.x + 0.32 * reflection.z - 0.24;
        var strip: f32 = 0.014 * (bell(stripPos / spreadLight) + 0.52 * bell((stripPos - 0.054) / spreadLight)) / spreadLight;
        var louvers: f32 = 0.54 + 0.46 * cos(19.0 * reflection.y) * (1.0 - smoothstep(0.006, 0.047, bevelWidth));
        surface += (pigment(-0.082) + vec3f(0.65)) * strip * (0.47 + 1.62 * rim) * louvers;
        var shell: f32 = 5.0 * pos.x + 4.0 * pos.y + 0.21 * cos(2.0 * TAU * pos.z - 4.0 * mark);
        var reefCell: vec2f = vec2f(cell(shell), cell(4.0 * pos.z + 0.21 * sin(8.0 * mark)));
        var polyp: f32 = bell((length(reefCell) - 0.16) / (0.036 + 1.9 * bevelWidth));
        var flash: f32 = bell(length(reefCell) * 9.4);
        surface += mineral * (polyp + flash * 1.8) * (0.16 + cellLight) * (1.0 - smoothstep(0.01, 0.027, bevelWidth));
        var coralZ: f32 = TAU * pos.z;
        var y: f32 = pos.y - 0.177 * sin(coralZ / 6.0) - 0.083 * cos(2.7 * pos.x + coralZ / 3.0);
        var bedCell: vec2f = vec2f(cell(pos.x * 1.47 + 0.071 * sin(coralZ + 3.0 * y + pos.x * 2.1)), cell(pos.z));
        var crown: f32 = y + 0.429 + 0.061 * cos(3.6 * pos.x + coralZ / 3.0);
        var tip: f32 = length(vec3f(bedCell, crown));
        var lamp: f32 = 1.0 - smoothstep(0.127, 0.161, tip);
        var stem: f32 = (1.0 - smoothstep(0.061, 0.097, length(bedCell))) * (1.0 - bank);
        var bristle: f32 = ridge(cos(57.0 * bedCell.x + 18.0 * y));
        var larva: f32 = bell(121.0 * (crown - 0.066));
        surface *= 0.76 - 0.18 * stem - 0.21 * lamp;
        surface += (pigment(0.209) + vec3f(0.31)) * (0.11 + 0.39 * bristle) * stem;
        surface += (pigment(-0.233) + vec3f(0.43)) * lamp * (0.13 + 0.98 * larva + 0.19 * cellLight);
        col += coverage * (0.41 + 0.73 * contact) * (0.92 + 0.51 * glow) * fog * surface;
    }

    // Stable world-space motes cross the focal plane and vanish behind the first hit.
    var dustTint: vec3f = (pigment(-0.06) + vec3f(0.42)) * (0.68 + 1.46 * treble);
    for (var j: i32 = 0; j < 5; j++) {
        var planeZ: f32 = floor(origin.z) + 1.0 + f32(j);
        var depth: f32 = planeZ - origin.z;
        if (depth >= travel * rd.z) { break; }
        var layerIndex: f32 = floor(fract((planeZ + 0.25) / 12.0) * 12.0);
        var depthGate: f32 = smoothstep(0.17, 0.49, depth) * (1.0 - smoothstep(3.65, 5.0, depth));
        depthGate *= smoothstep(0.0, 0.15, travel * rd.z - depth);
        var cloud: vec2f = origin.xy + (depth / rd.z) * rd.xy;
        var wind: vec2f = vec2f(cos(2.0 * t + layerIndex), sin(3.0 * t - layerIndex));
        var dustGrid: vec2f = cloud / 0.143 + 0.23 * wind;
        var tile: vec3f = vec3f(floor(dustGrid), layerIndex);
        var seed: vec3f = fract(tile * vec3f(0.173, 0.291, 0.443) + vec3f(0.371, 0.83, 0.16));
        seed = fract((seed.xxy + seed.yzz) * (seed.zyx + vec3f(7.15, 5.93, 12.4)));
        var speck: vec2f = (fract(dustGrid) - vec2f(0.18) - 0.64 * seed.xy) * 0.143;
        var dustRadius: f32 = 0.0044 * (0.53 + 0.92 * seed.z);
        var spread: f32 = depth / (resolution.y * zoom) + 0.0044 * abs(depth - 1.58);
        if (max(abs(speck.x), abs(speck.y)) >= 1.25 * (dustRadius + spread)) { continue; }
        var focus: f32 = dustRadius / (dustRadius + spread);
        var dist: f32 = (length(speck)) / (dustRadius + spread);
        var mote: f32 = (1.0 - smoothstep(0.45, 1.25, dist)) * focus;
        var twinkle: f32 = 0.29 + 0.71 * ridge(cos(3.0 * t + 27.0 * seed.x));
        col += dustTint * depthGate * mote * twinkle * smoothstep(0.28, 0.968, seed.z) * 2.63;
    }
    col *= 0.46 + 0.7 * bell(0.61 * length(p));

    // Carry linear light and coverage separately until the final resolve.
    return vec4f(clamp(col, vec3f(0.0), vec3f(128.0)), 1.0);
}
`}},o=null;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[a,n]of Object.entries(r))t.shaders[a]={...n}}t&&o&&(t.help=o);var v="vj/binaryReef",d="vj",p="binaryReef",m=t;export{m as default,v as effectId,p as effectName,o as help,d as namespace};
