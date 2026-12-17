/* tiles/sphereStrings */
var i=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var n=new i({name:"Staggered Spheres",func:"sphereStrings",namespace:"tiles",description:"Two sizes of polished spheres pack into staggered layers. Their centres move in counterpoint, casting soft shadows and reflecting their neighbours.",starter:!0,tags:["geometric"],globals:{zoom:{type:"float",min:.35,max:3,step:.001,default:1,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},angle:{type:"float",min:0,max:1,step:.001,default:0,uniform:"angle",ui:{label:"rotation",control:"slider",category:"view"}},phase:{type:"float",min:0,max:1,step:.001,default:0,uniform:"phase",ui:{label:"loop phase",control:"slider",category:"view"}},shape:{type:"float",min:0,max:1,step:.001,default:.5,uniform:"shape",ui:{label:"small sphere radius",control:"slider",category:"geometry"}},relief:{type:"float",min:0,max:1,step:.001,default:.68,uniform:"relief",ui:{label:"relief",control:"slider",category:"geometry"}},motion:{type:"float",min:0,max:1,step:.001,default:.72,uniform:"motion",ui:{label:"motion",control:"slider",category:"motion"}},hue:{type:"float",min:0,max:1,step:.001,default:0,uniform:"hue",ui:{label:"hue rotation",control:"slider",category:"color"}}},passes:[{name:"render",program:"tileSphereStrings",inputs:{},outputs:{fragColor:"outputTex"},blend:!1}],defaultProgram:`search tiles

sphereStrings().write(o0)
render(o0)`,loopLevel:"exact",tiling:"exact"});var o={tileSphereStrings:{glsl:`#version 300 es
precision highp float;
precision highp int;

uniform vec2 fullResolution;
uniform vec2 tileOffset;
uniform float time;
uniform float zoom;
uniform float angle;
uniform float phase;
uniform float shape;
uniform float relief;
uniform float motion;
uniform float hue;
out vec4 fragColor;

const float TAU = 6.28318530718;

float px() {
    return 2.0 / (fullResolution.y * zoom);
}

vec2 rot(vec2 p, float a) {
    return cos(a) * p + sin(a) * vec2(-p.y, p.x);
}

float box2(vec2 p, vec2 b) {
    vec2 q = abs(p) - b;
    return length(max(q, vec2(0.0))) + min(max(q.x, q.y), 0.0);
}

float bell(float x) {
    return 1.0 / (1.0 + x * x);
}

float pulse(float a) {
    return 0.5 + 0.5 * cos(a);
}

float aa(float dist, float width) {
    float w = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
float travelAmount() {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

vec4 packedSphere(vec2 id, float tier, float t) {
    float wave = 2.0 * t + 1.431 * id.x - 1.073 * id.y;
    float radius = 0.446 + 0.016 * cos(wave);
    float height = 0.231 * travelAmount() * sin(wave) + 0.054 * cos(t + 2.3 * id.y);
    if (tier == 1.0) {
        radius = 0.111 + 0.099 * shape + 0.018 * cos(wave + t);
        height = 0.067 - 0.412 * travelAmount() * sin(wave);
    }
    if (tier == 2.0) {
        radius = 0.421;
        height = -1.24;
    }
    return vec4(id, height, radius);
}

vec3 sphereDye(vec2 id, float tier, float t) {
    float wave = pulse(1.431 * id.x - 1.073 * id.y + 2.0 * t);
    float pat = fract((id.x + 2.0 * id.y) / 3.0 + 0.17);
    vec3 base = mix(vec3(0.012, 0.063, 0.131), vec3(0.017, 0.713, 0.629), wave);
    if (pat > 0.60) { base = mix(vec3(0.581, 0.194, 0.128), vec3(1.41, 0.926, 0.613), wave); }
    if (tier == 1.0) { base = mix(vec3(1.13, 0.129, 0.024), vec3(1.41, 0.617, 0.063), wave); }
    return base;
}

vec3 pattern(vec2 p, float t) {
    float swing = travelAmount() * sin(t);
    float sway = travelAmount() * cos(t);
    vec2 panel = rot(p, 0.59 + 0.252 * swing);
    vec2 tilt = vec2(0.181 + 0.226 * sway, -0.259 + 0.151 * swing);
    vec3 view = normalize(vec3(tilt, 1.0));
    vec3 right = normalize(vec3(1.0, 0.0, -tilt.x));
    vec3 up = cross(view, right);
    vec3 origin = 2.29 * (right * panel.x + up * panel.y);
    vec2 drift = vec2(0.74 * swing, 0.53 * sway + 0.242 * travelAmount() * sin(2.0 * t));
    vec2 baseXY = origin.xy - origin.z * tilt + drift;
    float w = max(0.00015, px() * 1.52);
    vec4 ball = vec4(0.0);
    float zHit = -3.0;
    float depth = 0.0;
    float coverage = 0.0;
    // At each layer's mean depth the sphere and its excursion project less
    // than one pitch along either axis. Test all four bracketing sites.
    for (int layer = 0; layer < 3; layer++) {
        float tier = float(layer);
        float shifted = min(tier, 1.0);
        float bed = min(0.0, 1.0 - tier) * 1.24;
        vec2 offset = vec2(0.5 * shifted);
        vec2 cellId = floor(baseXY + tilt * bed - offset) + offset;
        for (int j = 0; j < 4; j++) {
            vec2 id = cellId + vec2(fract(0.5 * float(j)) * 2.0, floor(0.5 * float(j)));
            vec4 b = packedSphere(id, tier, t);
            vec3 delta = b.xyz - vec3(baseXY, 0.0);
            float projection = dot(delta, view);
            vec3 radial = delta - projection * view;
            float r2 = dot(radial, radial);
            float chord = b.w * b.w - r2;
            if (chord >= -2.0 * b.w * w) {
                float z = view.z * (projection + sqrt(max(chord, 0.0)));
                if (z > zHit) {
                    ball = b;
                    depth = tier;
                    zHit = z;
                    coverage = aa(sqrt(r2) - b.w, w);
                }
            }
        }
    }
    vec3 ground = vec3(0.008, 0.012, 0.029);
    if (zHit < -2.0) { return sqrt(ground); }
    vec3 pos = vec3(baseXY + zHit * tilt, zHit);
    vec3 n = normalize(pos - ball.xyz);
    vec3 mirror = reflect(-view, n);
    vec3 sun = normalize(vec3(-0.673 + 0.191 * swing, 0.682, 0.92));
    vec3 base = sphereDye(ball.xy, depth, t);
    float exposure = 1.0;
    float occlusion = 0.0;
    float reflectionDepth = 0.0;
    vec3 reflected = vec3(0.0);
    // Integrate the solid angles of nearby spheres for contact and reflections.
    for (int layer = 0; layer < 2; layer++) {
        float tier = float(layer);
        vec2 offset = vec2(0.5 * tier);
        vec2 corner = floor(pos.xy - offset) + offset;
        for (int j = 0; j < 4; j++) {
            vec2 id = corner + vec2(fract(0.5 * float(j)) * 2.0, floor(0.5 * float(j)));
            vec4 b = packedSphere(id, tier, t);
            vec3 diff = b.xyz - pos;
            float dist = max(length(diff), 0.001);
            vec3 dir = diff / dist;
            float width = b.w / dist;
            float facing = dot(dir, n);
            float visible = smoothstep(-0.93, 0.08, facing);
            float cover = max(0.0, 1.0 - width * width);
            float cut = sqrt(cover);
            float shadow = smoothstep(cut - 0.131, cut + 0.043, dot(dir, sun));
            exposure *= 1.0 - 0.92 * shadow * visible;
            occlusion += width * width * max(0.0, facing + 0.28 * width);
            float shine = visible * smoothstep(cut - 0.039, cut + 0.022, dot(dir, mirror));
            reflected += shine * sphereDye(id, tier, t);
            reflectionDepth += shine;
        }
    }
    float fine = 1.0 - step(0.5, abs(depth - 1.0));
    float facing = max(0.0, dot(view, n));
    float fresnel = (1.0 - facing) * (1.0 - facing);
    float shade = 0.051 + 0.96 * exposure * max(0.0, dot(n, sun));
    float contact = 1.0 / (1.0 + 1.56 * occlusion);
    float lobe = max(0.0, dot(sun, mirror));
    float strip = bell(6.73 * (mirror.y + 0.213 * mirror.x - 0.481));
    float glass = smoothstep(0.02, 0.27, mirror.z) * strip;
    float softbox = aa(box2(mirror.xy - vec2(0.439, 0.289), vec2(0.087, 0.259)), 0.046);
    float edgeLight = bell(11.0 * (mirror.x + 0.87));
    float glint = lobe * lobe * lobe * lobe;
    glint *= glint;
    glint *= glint;
    vec3 studio = vec3(1.0, 0.863, 0.627) * (0.31 * glass + exposure * 2.46 * glint * glint);
    studio += vec3(0.438, 0.71, 1.0) * (1.07 * softbox + 0.53 * edgeLight);
    studio += vec3(0.101, 0.283, 0.368) * smoothstep(-0.7, 0.06, mirror.y);
    vec3 reflection = mix(studio, reflected / max(reflectionDepth, 1.0), min(0.798, reflectionDepth));
    vec3 color = base * mix(0.64, shade, relief);
    color += relief * reflection * (vec3(0.221 + 0.867 * fresnel) + base * (0.59 + 0.37 * fine));
    color *= mix(1.0, contact, relief);
    color *= mix(1.0, 0.191, step(1.5, depth));
    vec3 mapped = vec3(1.0) - exp(-1.53 * mix(ground, color, coverage));
    return sqrt(max(mapped, vec3(0.0)));
}

void main() {
    vec2 p = (2.0 * (gl_FragCoord.xy + tileOffset) - fullResolution) / (fullResolution.y * zoom);
    float t = TAU * fract(time + phase);
    if (motion == 0.0) { t = TAU * fract(phase); }
    vec3 color = pattern(rot(p, -angle * TAU), t);
    // Rotate chroma around the neutral axis without changing the grays.
    vec3 axis = vec3(0.57735026919);
    float a = TAU * hue;
    vec3 shifted = color * cos(a) + cross(axis, color) * sin(a) + axis * dot(axis, color) * (1.0 - cos(a));
    fragColor = vec4(clamp(shifted, vec3(0.0), vec3(1.0)), 1.0);
}
`,wgsl:`@group(0) @binding(0) var<uniform> fullResolution: vec2f;
@group(0) @binding(1) var<uniform> time: f32;
@group(0) @binding(2) var<uniform> zoom: f32;
@group(0) @binding(3) var<uniform> angle: f32;
@group(0) @binding(4) var<uniform> phase: f32;
@group(0) @binding(5) var<uniform> shape: f32;
@group(0) @binding(6) var<uniform> relief: f32;
@group(0) @binding(7) var<uniform> motion: f32;
@group(0) @binding(8) var<uniform> hue: f32;
@group(0) @binding(9) var<uniform> tileOffset: vec2f;

const TAU: f32 = 6.28318530718;

fn px() -> f32 {
    return 2.0 / (fullResolution.y * zoom);
}

fn rot(p: vec2f, a: f32) -> vec2f {
    return cos(a) * p + sin(a) * vec2f(-p.y, p.x);
}

fn box2(p: vec2f, b: vec2f) -> f32 {
    var q: vec2f = abs(p) - b;
    return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0);
}

fn bell(x: f32) -> f32 {
    return 1.0 / (1.0 + x * x);
}

fn pulse(a: f32) -> f32 {
    return 0.5 + 0.5 * cos(a);
}

fn aa(dist: f32, width: f32) -> f32 {
    var w: f32 = max(0.000001, width);
    return 1.0 - smoothstep(-w, w, dist);
}

// A zero motion setting holds the default animation at the selected phase.
fn travelAmount() -> f32 {
    if (motion == 0.0) { return 0.72; }
    return motion;
}

fn packedSphere(id: vec2f, tier: f32, t: f32) -> vec4f {
    var wave: f32 = 2.0 * t + 1.431 * id.x - 1.073 * id.y;
    var radius: f32 = 0.446 + 0.016 * cos(wave);
    var height: f32 = 0.231 * travelAmount() * sin(wave) + 0.054 * cos(t + 2.3 * id.y);
    if (tier == 1.0) {
        radius = 0.111 + 0.099 * shape + 0.018 * cos(wave + t);
        height = 0.067 - 0.412 * travelAmount() * sin(wave);
    }
    if (tier == 2.0) {
        radius = 0.421;
        height = -1.24;
    }
    return vec4f(id, height, radius);
}

fn sphereDye(id: vec2f, tier: f32, t: f32) -> vec3f {
    var wave: f32 = pulse(1.431 * id.x - 1.073 * id.y + 2.0 * t);
    var pat: f32 = fract((id.x + 2.0 * id.y) / 3.0 + 0.17);
    var base: vec3f = mix(vec3f(0.012, 0.063, 0.131), vec3f(0.017, 0.713, 0.629), wave);
    if (pat > 0.60) { base = mix(vec3f(0.581, 0.194, 0.128), vec3f(1.41, 0.926, 0.613), wave); }
    if (tier == 1.0) { base = mix(vec3f(1.13, 0.129, 0.024), vec3f(1.41, 0.617, 0.063), wave); }
    return base;
}

fn pattern(p: vec2f, t: f32) -> vec3f {
    var swing: f32 = travelAmount() * sin(t);
    var sway: f32 = travelAmount() * cos(t);
    var panel: vec2f = rot(p, 0.59 + 0.252 * swing);
    var tilt: vec2f = vec2f(0.181 + 0.226 * sway, -0.259 + 0.151 * swing);
    var view: vec3f = normalize(vec3f(tilt, 1.0));
    var right: vec3f = normalize(vec3f(1.0, 0.0, -tilt.x));
    var up: vec3f = cross(view, right);
    var origin: vec3f = 2.29 * (right * panel.x + up * panel.y);
    var drift: vec2f = vec2f(0.74 * swing, 0.53 * sway + 0.242 * travelAmount() * sin(2.0 * t));
    var baseXY: vec2f = origin.xy - origin.z * tilt + drift;
    var w: f32 = max(0.00015, px() * 1.52);
    var ball: vec4f = vec4f(0.0);
    var zHit: f32 = -3.0;
    var depth: f32 = 0.0;
    var coverage: f32 = 0.0;
    // At each layer's mean depth the sphere and its excursion project less
    // than one pitch along either axis. Test all four bracketing sites.
    for (var layer: i32 = 0; layer < 3; layer++) {
        var tier: f32 = f32(layer);
        var shifted: f32 = min(tier, 1.0);
        var bed: f32 = min(0.0, 1.0 - tier) * 1.24;
        var offset: vec2f = vec2f(0.5 * shifted);
        var cellId: vec2f = floor(baseXY + tilt * bed - offset) + offset;
        for (var j: i32 = 0; j < 4; j++) {
            var id: vec2f = cellId + vec2f(fract(0.5 * f32(j)) * 2.0, floor(0.5 * f32(j)));
            var b: vec4f = packedSphere(id, tier, t);
            var delta: vec3f = b.xyz - vec3f(baseXY, 0.0);
            var projection: f32 = dot(delta, view);
            var radial: vec3f = delta - projection * view;
            var r2: f32 = dot(radial, radial);
            var chord: f32 = b.w * b.w - r2;
            if (chord >= -2.0 * b.w * w) {
                var z: f32 = view.z * (projection + sqrt(max(chord, 0.0)));
                if (z > zHit) {
                    ball = b;
                    depth = tier;
                    zHit = z;
                    coverage = aa(sqrt(r2) - b.w, w);
                }
            }
        }
    }
    var ground: vec3f = vec3f(0.008, 0.012, 0.029);
    if (zHit < -2.0) { return sqrt(ground); }
    var pos: vec3f = vec3f(baseXY + zHit * tilt, zHit);
    var n: vec3f = normalize(pos - ball.xyz);
    var mirror: vec3f = reflect(-view, n);
    var sun: vec3f = normalize(vec3f(-0.673 + 0.191 * swing, 0.682, 0.92));
    var base: vec3f = sphereDye(ball.xy, depth, t);
    var exposure: f32 = 1.0;
    var occlusion: f32 = 0.0;
    var reflectionDepth: f32 = 0.0;
    var reflected: vec3f = vec3f(0.0);
    // Integrate the solid angles of nearby spheres for contact and reflections.
    for (var layer: i32 = 0; layer < 2; layer++) {
        var tier: f32 = f32(layer);
        var offset: vec2f = vec2f(0.5 * tier);
        var corner: vec2f = floor(pos.xy - offset) + offset;
        for (var j: i32 = 0; j < 4; j++) {
            var id: vec2f = corner + vec2f(fract(0.5 * f32(j)) * 2.0, floor(0.5 * f32(j)));
            var b: vec4f = packedSphere(id, tier, t);
            var diff: vec3f = b.xyz - pos;
            var dist: f32 = max(length(diff), 0.001);
            var dir: vec3f = diff / dist;
            var width: f32 = b.w / dist;
            var facing: f32 = dot(dir, n);
            var visible: f32 = smoothstep(-0.93, 0.08, facing);
            var cover: f32 = max(0.0, 1.0 - width * width);
            var cut: f32 = sqrt(cover);
            var shadow: f32 = smoothstep(cut - 0.131, cut + 0.043, dot(dir, sun));
            exposure *= 1.0 - 0.92 * shadow * visible;
            occlusion += width * width * max(0.0, facing + 0.28 * width);
            var shine: f32 = visible * smoothstep(cut - 0.039, cut + 0.022, dot(dir, mirror));
            reflected += shine * sphereDye(id, tier, t);
            reflectionDepth += shine;
        }
    }
    var fine: f32 = 1.0 - step(0.5, abs(depth - 1.0));
    var facing: f32 = max(0.0, dot(view, n));
    var fresnel: f32 = (1.0 - facing) * (1.0 - facing);
    var shade: f32 = 0.051 + 0.96 * exposure * max(0.0, dot(n, sun));
    var contact: f32 = 1.0 / (1.0 + 1.56 * occlusion);
    var lobe: f32 = max(0.0, dot(sun, mirror));
    var strip: f32 = bell(6.73 * (mirror.y + 0.213 * mirror.x - 0.481));
    var glass: f32 = smoothstep(0.02, 0.27, mirror.z) * strip;
    var softbox: f32 = aa(box2(mirror.xy - vec2f(0.439, 0.289), vec2f(0.087, 0.259)), 0.046);
    var edgeLight: f32 = bell(11.0 * (mirror.x + 0.87));
    var glint: f32 = lobe * lobe * lobe * lobe;
    glint *= glint;
    glint *= glint;
    var studio: vec3f = vec3f(1.0, 0.863, 0.627) * (0.31 * glass + exposure * 2.46 * glint * glint);
    studio += vec3f(0.438, 0.71, 1.0) * (1.07 * softbox + 0.53 * edgeLight);
    studio += vec3f(0.101, 0.283, 0.368) * smoothstep(-0.7, 0.06, mirror.y);
    var reflection: vec3f = mix(studio, reflected / max(reflectionDepth, 1.0), min(0.798, reflectionDepth));
    var color: vec3f = base * mix(0.64, shade, relief);
    color += relief * reflection * (vec3f(0.221 + 0.867 * fresnel) + base * (0.59 + 0.37 * fine));
    color *= mix(1.0, contact, relief);
    color *= mix(1.0, 0.191, step(1.5, depth));
    var mapped: vec3f = vec3f(1.0) - exp(-1.53 * mix(ground, color, coverage));
    return sqrt(max(mapped, vec3f(0.0)));
}

@fragment
fn main(@builtin(position) position: vec4f) -> @location(0) vec4f {
    var p: vec2f = (2.0 * (position.xy + tileOffset) - fullResolution) / (fullResolution.y * zoom);
    var t: f32 = TAU * fract(time + phase);
    if (motion == 0.0) { t = TAU * fract(phase); }
    var color: vec3f = pattern(rot(p, -angle * TAU), t);
    // Rotate chroma around the neutral axis without changing the grays.
    var axis: vec3f = vec3f(0.57735026919);
    var a: f32 = TAU * hue;
    var shifted: vec3f = color * cos(a) + cross(axis, color) * sin(a) + axis * dot(axis, color) * (1.0 - cos(a));
    return vec4f(clamp(shifted, vec3f(0.0), vec3f(1.0)), 1.0);
}
`}},a=null;if(n&&Object.keys(o).length>0){n.shaders||(n.shaders={});for(let[r,t]of Object.entries(o))n.shaders[r]={...t}}n&&a&&(n.help=a);var v="tiles/sphereStrings",u="tiles",d="sphereStrings",p=n;export{p as default,v as effectId,d as effectName,a as help,u as namespace};
