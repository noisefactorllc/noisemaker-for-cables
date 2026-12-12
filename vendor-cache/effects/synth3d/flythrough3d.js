/* synth3d/flythrough3d */
var o=class{constructor(e={}){this.state={},this.uniforms={};let n=e&&typeof e=="object"?e:{};n.name&&(this.name=n.name),n.namespace&&(this.namespace=n.namespace),n.func&&(this.func=n.func),n.description&&(this.description=n.description),n.tags&&(this.tags=n.tags),n.globals&&(this.globals=n.globals),n.passes&&(this.passes=n.passes),n.textures&&(this.textures=n.textures),n.textures3d&&(this.textures3d=n.textures3d),n.shaders&&(this.shaders=n.shaders),n.externalTexture&&(this.externalTexture=n.externalTexture),n.externalMesh&&(this.externalMesh=n.externalMesh),n.builtinMeshes&&(this.builtinMeshes=n.builtinMeshes),n.outputTex&&(this.outputTex=n.outputTex),n.outputTex3d&&(this.outputTex3d=n.outputTex3d),n.outputGeo&&(this.outputGeo=n.outputGeo),n.outputXyz&&(this.outputXyz=n.outputXyz),n.outputVel&&(this.outputVel=n.outputVel),n.outputRgba&&(this.outputRgba=n.outputRgba),n.cooperatingGroups&&(this.cooperatingGroups=n.cooperatingGroups),n.uniformLayout&&(this.uniformLayout=n.uniformLayout),n.uniformLayouts&&(this.uniformLayouts=n.uniformLayouts),n.paramAliases&&(this.paramAliases=n.paramAliases),n.openCategories&&(this.openCategories=n.openCategories),n.defaultProgram&&(this.defaultProgram=n.defaultProgram),n.hidden&&(this.hidden=!0),n.deprecatedBy&&(this.deprecatedBy=n.deprecatedBy),n.tiling!==void 0&&(this.tiling=n.tiling),n.tilingReason!==void 0&&(this.tilingReason=n.tilingReason),n.samplingRadius!==void 0&&(this.samplingRadius=n.samplingRadius),n.loopLevel!==void 0&&(this.loopLevel=n.loopLevel),typeof n.starter=="boolean"&&Object.defineProperty(this,"starter",{value:n.starter,writable:!0,configurable:!0,enumerable:!1}),n.onInit&&(this._configOnInit=n.onInit),n.onUpdate&&(this._configOnUpdate=n.onUpdate),n.onDestroy&&(this._configOnDestroy=n.onDestroy),n.asyncInit&&(this._configAsyncInit=n.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(e){return this._configOnUpdate?this._configOnUpdate.call(this,e):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(e){return this._configAsyncInit?this._configAsyncInit.call(this,e):Promise.resolve()}};var t=new o({name:"Flythrough3D",namespace:"synth3d",func:"flythrough3d",description:"3D fractal flythrough with camera-relative volume",tags:["3d","fractal"],globals:{volumeSize:{type:"int",default:64,uniform:"volumeSize",choices:{x16:16,x32:32,x64:64,x128:128},randChoices:[16,32,64],ui:{label:"volume size",control:"dropdown"}},type:{type:"int",default:0,uniform:"noiseType",choices:{mandelbulb:0,mandelbox:1},ui:{label:"fractal type",control:"dropdown"}},power:{type:"float",default:8,min:-3,max:16,uniform:"power",ui:{label:"power/scale",control:"slider",category:"fractal"}},iterations:{type:"int",default:12,min:4,max:24,uniform:"iterations",ui:{label:"iterations",control:"slider",category:"fractal"}},bailout:{type:"float",default:4,min:1,max:16,uniform:"bailout",ui:{label:"bailout",control:"slider",category:"fractal"}},speed:{type:"float",default:.2,min:0,max:1,zero:0,uniform:"speed",ui:{label:"speed",control:"slider",category:"camera"}},voiSize:{type:"float",default:.5,min:.1,max:2,uniform:"voiSize",ui:{label:"view size",control:"slider",category:"camera"}},seed:{type:"int",default:0,min:0,max:100,uniform:"seed",ui:{control:!1}}},passes:[{name:"precompute",program:"precompute",drawBuffers:2,viewport:{width:{param:"volumeSize",default:64},height:{param:"volumeSize",power:2,default:4096}},inputs:{},outputs:{color:"volumeCache",geoOut:"geoBuffer"}}],textures:{volumeCache:{width:{param:"volumeSize",default:64},height:{param:"volumeSize",power:2,default:4096},format:"rgba16f"},geoBuffer:{width:{param:"volumeSize",default:64},height:{param:"volumeSize",power:2,default:4096},format:"rgba16f"}},outputTex3d:"volumeCache",outputGeo:"geoBuffer",tiling:"exact"});var r={precompute:{glsl:`#version 300 es
precision highp float;

// Uniforms
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float time;
uniform int volumeSize;
uniform int noiseType;
uniform float power;
uniform int iterations;
uniform float bailout;
uniform float speed;
uniform float voiSize;
uniform float seed;

const float SAFETY_RADIUS = 0.08;

// MRT outputs: volume cache and geometry buffer
layout(location = 0) out vec4 fragColor;
layout(location = 1) out vec4 geoOut;

const float PI = 3.141592653589793;
const float TAU = 6.283185307179586;

// ============================================================================
// FLYTHROUGH ENGINE - Orbital path through fractal interior
// ============================================================================
// 
// The fractal has interior voids and corridors. The camera follows an orbital
// path that weaves through these spaces, creating a true flythrough effect.
//
// Path design:
// 1. Base orbit: tilted ellipse or trefoil knot inside the fractal boundary
// 2. The path stays in empty space (positive distance field)
// 3. Camera looks along the path tangent (forward motion)
// 4. Wobble adds exploration perpendicular to the main path

// Simple hash for procedural variation
float hash(float n) {
    return fract(sin(n + seed) * 43758.5453123);
}

// ============================================================================
// ORBIT PATH GENERATION
// ============================================================================

// Trefoil knot - creates a complex 3D orbit path
// Radius ~0.6-0.8 stays inside the Mandelbulb boundary (~1.5) but in interior voids
vec3 trefoilKnot(float t, float scale) {
    // Trefoil parametric: winds 3 times around one axis, 2 times around another
    float p = 2.0, q = 3.0;
    float r = 0.5 + 0.2 * cos(q * t);
    return scale * vec3(
        r * cos(p * t),
        r * sin(p * t),
        0.3 * sin(q * t)
    );
}

// Tilted elliptical orbit - simpler but effective
vec3 tiltedOrbit(float t, float scale) {
    float tilt = 0.4;  // ~23 degrees, like Earth's axial tilt
    
    // Ellipse in XY plane
    float a = 1.0, b = 0.7;  // Semi-major and semi-minor axes
    vec3 pos = vec3(
        a * cos(t),
        b * sin(t),
        0.0
    );
    
    // Apply tilt rotation around X axis
    float c = cos(tilt), s = sin(tilt);
    pos = vec3(pos.x, pos.y * c - pos.z * s, pos.y * s + pos.z * c);
    
    return scale * pos;
}

// Lissajous curve - figure-8 style 3D path
vec3 lissajousOrbit(float t, float scale) {
    // Lissajous with irrational frequency ratio for non-repeating path
    float fx = 1.0, fy = 1.618, fz = 2.0;  // Golden ratio for Y
    float px = 0.0, py = PI * 0.5, pz = PI * 0.25;  // Phase offsets
    
    return scale * vec3(
        sin(fx * t + px),
        sin(fy * t + py) * 0.6,
        sin(fz * t + pz) * 0.4
    );
}

// Get orbital position based on seed selection
vec3 getOrbitPosition(float t) {
    // Orbit radius: stay well inside the fractal (~0.6-0.8 of boundary)
    // Mandelbulb boundary is ~1.5, Mandelbox ~2.0
    float orbitScale = 0.7;
    
    // Use seed to select orbit noiseType
    int orbitType = int(mod(seed * 3.0, 3.0));
    
    if (orbitType == 0) {
        return trefoilKnot(t, orbitScale);
    } else if (orbitType == 1) {
        return tiltedOrbit(t, orbitScale);
    } else {
        return lissajousOrbit(t, orbitScale);
    }
}

// Get orbit tangent (velocity direction) via finite difference
vec3 getOrbitTangent(float t) {
    float dt = 0.01;
    vec3 p0 = getOrbitPosition(t);
    vec3 p1 = getOrbitPosition(t + dt);
    return normalize(p1 - p0);
}

// Add wobble/exploration perpendicular to path
vec3 getWobbleOffset(float t, vec3 tangent) {
    // Create perpendicular basis
    vec3 up = vec3(0.0, 1.0, 0.0);
    if (abs(dot(tangent, up)) > 0.99) {
        up = vec3(1.0, 0.0, 0.0);
    }
    vec3 right = normalize(cross(tangent, up));
    vec3 realUp = normalize(cross(right, tangent));
    
    // Multi-frequency wobble for organic motion
    float wobbleAmp = 0.15;
    float wx = sin(t * 2.7 + seed * PI) * wobbleAmp;
    float wy = sin(t * 1.9 + seed * TAU) * wobbleAmp * 0.7;
    
    return right * wx + realUp * wy;
}

// ============================================================================
// CAMERA STATE
// ============================================================================

void getCameraState(float t, out vec3 pos, out vec3 dir, out vec3 up) {
    // Time along orbit - speed controls how fast we travel
    float orbitTime = t * speed * 0.3;  // 0.3 gives comfortable pace
    
    // Base position on orbit
    vec3 orbitPos = getOrbitPosition(orbitTime);
    
    // Tangent gives forward direction
    vec3 tangent = getOrbitTangent(orbitTime);
    
    // Add wobble for exploration
    vec3 wobble = getWobbleOffset(orbitTime, tangent);
    pos = orbitPos + wobble;
    
    // Look along the path (forward motion)
    dir = tangent;
    
    // Up vector: maintain consistent orientation
    vec3 worldUp = vec3(0.0, 1.0, 0.0);
    vec3 right = normalize(cross(worldUp, dir));
    up = normalize(cross(dir, right));
    
    // Add slight roll for dynamism
    float roll = sin(orbitTime * 0.5) * 0.1;
    vec3 rollRight = right * cos(roll) + up * sin(roll);
    up = normalize(cross(rollRight, dir));
}

// ============================================================================
// MANDELBULB - Distance estimator with orbit trap
// ============================================================================

struct FractalResult {
    float dist;
    float trap;
    float iterRatio;
};

FractalResult mandelbulb(vec3 pos, float n, int maxIter, float bail) {
    FractalResult result;
    vec3 z = pos;
    float dr = 1.0;
    float r = 0.0;
    float trap = 1e10;
    float iter = 0.0;
    
    for (int i = 0; i < maxIter; i++) {
        r = length(z);
        if (r > bail) break;
        
        trap = min(trap, r);
        
        float theta = acos(z.z / r);
        float phi = atan(z.y, z.x);
        
        dr = pow(r, n - 1.0) * n * dr + 1.0;
        
        float zr = pow(r, n);
        float newTheta = theta * n;
        float newPhi = phi * n;
        
        z = zr * vec3(
            sin(newTheta) * cos(newPhi),
            sin(newTheta) * sin(newPhi),
            cos(newTheta)
        );
        z += pos;
        
        iter += 1.0;
    }
    
    result.dist = 0.5 * log(r) * r / dr;
    result.trap = trap;
    result.iterRatio = iter / float(maxIter);
    return result;
}

// ============================================================================
// MANDELBOX - Distance estimator
// ============================================================================

vec3 boxFold(vec3 z, float foldLimit) {
    return clamp(z, -foldLimit, foldLimit) * 2.0 - z;
}

FractalResult mandelbox(vec3 pos, float scale, int maxIter, float bail) {
    FractalResult result;
    vec3 z = pos;
    float dr = 1.0;
    float trap = 1e10;
    float iter = 0.0;
    
    float foldLimit = 1.0;
    float minRadius2 = 0.25;
    float fixedRadius2 = 1.0;
    
    for (int i = 0; i < maxIter; i++) {
        z = boxFold(z, foldLimit);
        
        float r2 = dot(z, z);
        if (r2 < minRadius2) {
            float factor = fixedRadius2 / minRadius2;
            z *= factor;
            dr *= factor;
        } else if (r2 < fixedRadius2) {
            float factor = fixedRadius2 / r2;
            z *= factor;
            dr *= factor;
        }
        
        z = z * scale + pos;
        dr = dr * abs(scale) + 1.0;
        
        float planeTrap = min(min(abs(z.x), abs(z.y)), abs(z.z));
        trap = min(trap, planeTrap);
        
        iter += 1.0;
        
        if (length(z) > bail) break;
    }
    
    float r = length(z);
    result.dist = r / abs(dr);
    result.trap = trap;
    result.iterRatio = iter / float(maxIter);
    return result;
}

// ============================================================================
// UNIFIED FRACTAL INTERFACE
// ============================================================================

FractalResult computeFractal(vec3 p) {
    if (noiseType == 0) {
        return mandelbulb(p, power, iterations, bailout);
    } else {
        return mandelbox(p, power, iterations, bailout);
    }
}

vec3 computeGradient(vec3 p, float eps) {
    float d0 = computeFractal(p).dist;
    float dx = computeFractal(p + vec3(eps, 0.0, 0.0)).dist;
    float dy = computeFractal(p + vec3(0.0, eps, 0.0)).dist;
    float dz = computeFractal(p + vec3(0.0, 0.0, eps)).dist;
    return vec3(dx - d0, dy - d0, dz - d0) / eps;
}

// ============================================================================
// COLLISION AVOIDANCE - Push camera away from surfaces
// ============================================================================

vec3 applyCollisionAvoidance(vec3 pos) {
    FractalResult fr = computeFractal(pos);
    
    if (fr.dist < SAFETY_RADIUS) {
        vec3 grad = computeGradient(pos, 0.01);
        vec3 pushDir = normalize(grad + vec3(1e-6));
        float pushDist = SAFETY_RADIUS - fr.dist;
        pos += pushDir * pushDist * 1.5;  // Extra margin
    }
    
    return pos;
}

// ============================================================================
// MAIN
// ============================================================================

void main() {
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    int volSize = volumeSize;
    float volSizeF = float(volSize);
    
    // Atlas coordinates -> 3D voxel coordinates
    ivec2 pixelCoord = ivec2(gl_FragCoord.xy);
    int vx = pixelCoord.x;
    int vy = pixelCoord.y % volSize;
    int vz = pixelCoord.y / volSize;
    
    // Bounds check
    if (vx >= volSize || vy >= volSize || vz >= volSize) {
        fragColor = vec4(0.0);
        geoOut = vec4(0.5, 0.5, 0.5, 0.0);
        return;
    }
    
    // Get camera state
    vec3 camPos, camDir, camUp;
    getCameraState(time, camPos, camDir, camUp);
    
    // Apply collision avoidance
    camPos = applyCollisionAvoidance(camPos);
    
    // Build camera basis
    vec3 camRight = normalize(cross(camDir, camUp));
    camUp = normalize(cross(camRight, camDir));
    
    // Convert voxel coords to normalized coords [-1, 1]^3
    vec3 normalizedCoord = (vec3(float(vx), float(vy), float(vz)) / (volSizeF - 1.0)) * 2.0 - 1.0;
    
    // VOI centered on camera, looking forward
    float halfExtent = voiSize * 0.5;
    vec3 voiOffset = camDir * halfExtent;  // Center VOI ahead of camera
    
    vec3 worldPos = camPos + voiOffset
                  + camRight * normalizedCoord.x * halfExtent
                  + camUp * normalizedCoord.y * halfExtent
                  + camDir * normalizedCoord.z * halfExtent;
    
    // Compute fractal
    FractalResult fr = computeFractal(worldPos);
    
    // Distance to density mapping
    float dist = fr.dist;
    float normalizedDist = 1.0 - clamp(dist * 2.0 + 0.5, 0.0, 1.0);
    
    float trap = clamp(fr.trap * 0.5, 0.0, 1.0);
    float iterRatio = fr.iterRatio;
    
    // Compute normal from gradient
    float eps = 0.02;
    vec3 gradient = computeGradient(worldPos, eps);
    vec3 normal = normalize(gradient + vec3(1e-6));
    
    // Output
    fragColor = vec4(normalizedDist, trap, iterRatio, 1.0);
    geoOut = vec4(normal * 0.5 + 0.5, normalizedDist);
}
`,wgsl:`// Flythrough3D Precompute - WGSL
// Orbital path through fractal interior

@group(0) @binding(0) var<uniform> time: f32;
@group(0) @binding(1) var<uniform> volumeSize: i32;
@group(0) @binding(2) var<uniform> noiseType: i32;
@group(0) @binding(3) var<uniform> power: f32;
@group(0) @binding(4) var<uniform> iterations: i32;
@group(0) @binding(5) var<uniform> bailout: f32;
@group(0) @binding(6) var<uniform> speed: f32;
@group(0) @binding(7) var<uniform> voiSize: f32;
@group(0) @binding(8) var<uniform> seed: f32;

const SAFETY_RADIUS: f32 = 0.08;
const PI: f32 = 3.141592653589793;
const TAU: f32 = 6.283185307179586;

// ============================================================================
// FLYTHROUGH ENGINE - Orbital path through fractal interior
// ============================================================================

fn hash(n: f32) -> f32 {
    return fract(sin(n + seed) * 43758.5453123);
}

// ============================================================================
// ORBIT PATH GENERATION
// ============================================================================

fn trefoilKnot(t: f32, scale: f32) -> vec3f {
    let p = 2.0;
    let q = 3.0;
    let r = 0.5 + 0.2 * cos(q * t);
    return scale * vec3f(
        r * cos(p * t),
        r * sin(p * t),
        0.3 * sin(q * t)
    );
}

fn tiltedOrbit(t: f32, scale: f32) -> vec3f {
    let tilt = 0.4;
    
    let a = 1.0;
    let b = 0.7;
    var pos = vec3f(
        a * cos(t),
        b * sin(t),
        0.0
    );
    
    let c = cos(tilt);
    let s = sin(tilt);
    pos = vec3f(pos.x, pos.y * c - pos.z * s, pos.y * s + pos.z * c);
    
    return scale * pos;
}

fn lissajousOrbit(t: f32, scale: f32) -> vec3f {
    let fx = 1.0;
    let fy = 1.618;
    let fz = 2.0;
    let px = 0.0;
    let py = PI * 0.5;
    let pz = PI * 0.25;
    
    return scale * vec3f(
        sin(fx * t + px),
        sin(fy * t + py) * 0.6,
        sin(fz * t + pz) * 0.4
    );
}

fn getOrbitPosition(t: f32) -> vec3f {
    let orbitScale = 0.7;
    let orbitType = i32(seed * 3.0) % 3;
    
    if (orbitType == 0) {
        return trefoilKnot(t, orbitScale);
    } else if (orbitType == 1) {
        return tiltedOrbit(t, orbitScale);
    } else {
        return lissajousOrbit(t, orbitScale);
    }
}

fn getOrbitTangent(t: f32) -> vec3f {
    let dt = 0.01;
    let p0 = getOrbitPosition(t);
    let p1 = getOrbitPosition(t + dt);
    return normalize(p1 - p0);
}

fn getWobbleOffset(t: f32, tangent: vec3f) -> vec3f {
    var up = vec3f(0.0, 1.0, 0.0);
    if (abs(dot(tangent, up)) > 0.99) {
        up = vec3f(1.0, 0.0, 0.0);
    }
    let right = normalize(cross(tangent, up));
    let realUp = normalize(cross(right, tangent));
    
    let wobbleAmp = 0.15;
    let wx = sin(t * 2.7 + seed * PI) * wobbleAmp;
    let wy = sin(t * 1.9 + seed * TAU) * wobbleAmp * 0.7;
    
    return right * wx + realUp * wy;
}

// ============================================================================
// CAMERA STATE
// ============================================================================

struct CameraState {
    pos: vec3f,
    dir: vec3f,
    up: vec3f,
}

fn getCameraState(t: f32) -> CameraState {
    let orbitTime = t * speed * 0.3;
    
    let orbitPos = getOrbitPosition(orbitTime);
    let tangent = getOrbitTangent(orbitTime);
    let wobble = getWobbleOffset(orbitTime, tangent);
    let pos = orbitPos + wobble;
    
    let dir = tangent;
    
    let worldUp = vec3f(0.0, 1.0, 0.0);
    var right = normalize(cross(worldUp, dir));
    var up = normalize(cross(dir, right));
    
    let roll = sin(orbitTime * 0.5) * 0.1;
    let rollRight = right * cos(roll) + up * sin(roll);
    up = normalize(cross(rollRight, dir));
    
    return CameraState(pos, dir, up);
}

// ============================================================================
// FRACTAL DISTANCE ESTIMATORS
// ============================================================================

struct FractalResult {
    dist: f32,
    trap: f32,
    iterRatio: f32,
}

fn mandelbulb(pos: vec3f, n: f32, maxIter: i32, bail: f32) -> FractalResult {
    var z = pos;
    var dr = 1.0;
    var r = 0.0;
    var trap = 1e10;
    var iter = 0.0;
    
    for (var i = 0; i < maxIter; i++) {
        r = length(z);
        if (r > bail) { break; }
        
        trap = min(trap, r);
        
        let theta = acos(z.z / r);
        let phi = atan2(z.y, z.x);
        
        dr = pow(r, n - 1.0) * n * dr + 1.0;
        
        let zr = pow(r, n);
        let newTheta = theta * n;
        let newPhi = phi * n;
        
        z = zr * vec3f(
            sin(newTheta) * cos(newPhi),
            sin(newTheta) * sin(newPhi),
            cos(newTheta)
        );
        z += pos;
        
        iter += 1.0;
    }
    
    let dist = 0.5 * log(r) * r / dr;
    return FractalResult(dist, trap, iter / f32(maxIter));
}

fn boxFold(z: vec3f, foldLimit: f32) -> vec3f {
    return clamp(z, vec3f(-foldLimit), vec3f(foldLimit)) * 2.0 - z;
}

fn mandelbox(pos: vec3f, scale: f32, maxIter: i32, bail: f32) -> FractalResult {
    var z = pos;
    var dr = 1.0;
    var trap = 1e10;
    var iter = 0.0;
    
    let foldLimit = 1.0;
    let minRadius2 = 0.25;
    let fixedRadius2 = 1.0;
    
    for (var i = 0; i < maxIter; i++) {
        z = boxFold(z, foldLimit);
        
        let r2 = dot(z, z);
        if (r2 < minRadius2) {
            let factor = fixedRadius2 / minRadius2;
            z *= factor;
            dr *= factor;
        } else if (r2 < fixedRadius2) {
            let factor = fixedRadius2 / r2;
            z *= factor;
            dr *= factor;
        }
        
        z = z * scale + pos;
        dr = dr * abs(scale) + 1.0;
        
        let planeTrap = min(min(abs(z.x), abs(z.y)), abs(z.z));
        trap = min(trap, planeTrap);
        
        iter += 1.0;
        
        if (length(z) > bail) { break; }
    }
    
    let r = length(z);
    let dist = r / abs(dr);
    return FractalResult(dist, trap, iter / f32(maxIter));
}

fn computeFractal(p: vec3f) -> FractalResult {
    if (noiseType == 0) {
        return mandelbulb(p, power, iterations, bailout);
    } else {
        return mandelbox(p, power, iterations, bailout);
    }
}

fn computeGradient(p: vec3f, eps: f32) -> vec3f {
    let d0 = computeFractal(p).dist;
    let dx = computeFractal(p + vec3f(eps, 0.0, 0.0)).dist;
    let dy = computeFractal(p + vec3f(0.0, eps, 0.0)).dist;
    let dz = computeFractal(p + vec3f(0.0, 0.0, eps)).dist;
    return vec3f(dx - d0, dy - d0, dz - d0) / eps;
}

// ============================================================================
// COLLISION AVOIDANCE
// ============================================================================

fn applyCollisionAvoidance(pos: vec3f) -> vec3f {
    let fr = computeFractal(pos);
    
    if (fr.dist < SAFETY_RADIUS) {
        let grad = computeGradient(pos, 0.01);
        let pushDir = normalize(grad + vec3f(1e-6));
        let pushDist = SAFETY_RADIUS - fr.dist;
        return pos + pushDir * pushDist * 1.5;
    }
    
    return pos;
}

// ============================================================================
// MAIN
// ============================================================================

struct FragmentOutput {
    @location(0) color: vec4f,
    @location(1) geo: vec4f,
}

@fragment
fn main(@builtin(position) fragCoord: vec4f) -> FragmentOutput {
    let volSize = volumeSize;
    let volSizeF = f32(volSize);
    
    let pixelCoord = vec2i(fragCoord.xy);
    let vx = pixelCoord.x;
    let vy = pixelCoord.y % volSize;
    let vz = pixelCoord.y / volSize;
    
    if (vx >= volSize || vy >= volSize || vz >= volSize) {
        return FragmentOutput(
            vec4f(0.0),
            vec4f(0.5, 0.5, 0.5, 0.0)
        );
    }
    
    // Get camera state
    let cam = getCameraState(time);
    
    // Apply collision avoidance
    let camPos = applyCollisionAvoidance(cam.pos);
    
    // Build camera basis
    let camRight = normalize(cross(cam.dir, cam.up));
    let camUp = normalize(cross(camRight, cam.dir));
    
    // Convert voxel coords to normalized coords
    let normalizedCoord = (vec3f(f32(vx), f32(vy), f32(vz)) / (volSizeF - 1.0)) * 2.0 - 1.0;
    
    // VOI centered on camera
    let halfExtent = voiSize * 0.5;
    let voiOffset = cam.dir * halfExtent;
    
    let worldPos = camPos + voiOffset
                 + camRight * normalizedCoord.x * halfExtent
                 + camUp * normalizedCoord.y * halfExtent
                 + cam.dir * normalizedCoord.z * halfExtent;
    
    // Compute fractal
    let fr = computeFractal(worldPos);
    
    // Distance to density mapping
    let dist = fr.dist;
    let normalizedDist = 1.0 - clamp(dist * 2.0 + 0.5, 0.0, 1.0);
    
    let trap = clamp(fr.trap * 0.5, 0.0, 1.0);
    let iterRatio = fr.iterRatio;
    
    // Compute normal
    let eps = 0.02;
    let gradient = computeGradient(worldPos, eps);
    let normal = normalize(gradient + vec3f(1e-6));
    
    return FragmentOutput(
        vec4f(normalizedDist, trap, iterRatio, 1.0),
        vec4f(normal * 0.5 + 0.5, normalizedDist)
    );
}
`}},a=`# flythrough3d

3D fractal flythrough volume generator with camera-relative sampling.

## Description

Generates a moving volume-of-interest (VOI) that samples fractal space around a spline-based camera path. Designed for deep interior flythroughs of Mandelbulb and Mandelbox fractals with smooth navigation and collision avoidance.

## Key Features

- **Camera-relative VOI**: The voxel grid moves with the camera, sampling fractal space around the current position
- **Distance estimation**: Uses DE for stable shell rendering, normals, and collision avoidance
- **Spline pathing**: Smooth Catmull-Rom spline trajectory through fractal space
- **Collision avoidance**: Automatic push-away from surfaces using DE gradient
- **Hybrid density**: Thin surface shell + soft interior haze for depth
- **Orbit trap coloring**: Rich color variation based on fractal dynamics

## Parameters

### Fractal

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| \`type\` | int | mandelbulb | mandelbulb/mandelbox | Fractal type |
| \`power\` | float | 8.0 | -3-16 | Mandelbulb power exponent |
| \`iterations\` | int | 12 | 4-24 | Fractal iteration depth |
| \`bailout\` | float | 4.0 | 1-16 | Escape radius |

### Camera

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| \`speed\` | float | 0.2 | 0-1 | Flight speed along path |
| \`voiSize\` | float | 0.5 | 0.1-2 | Half-extent of view volume |

### Volume

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| \`volumeSize\` | int | x64 | x16/x32/x64/x128 | Voxel grid resolution |
| \`seed\` | int | 0 | 0-100 | Flight path seed (no UI control) |

## Examples

Basic flythrough:
\`\`\`
flythrough3d().render3d().write(o0)
\`\`\`

Fast Mandelbulb flight:
\`\`\`
flythrough3d(type: mandelbulb, speed: 0.5, power: 8).render3d().write(o0)
\`\`\`

Deep Mandelbox interior:
\`\`\`
flythrough3d(type: mandelbox, voiSize: 0.3).render3d().write(o0)
\`\`\`

Voxel-style rendering:
\`\`\`
flythrough3d().render3d(filtering: voxel, threshold: 0.4).write(o0)
\`\`\`

## Architecture

1. **Flight Path**: Procedural spline through fractal space, seeded by \`seed\`
2. **VOI Transform**: Camera-relative bounding box mapped to voxel grid
3. **Fractal Sampling**: DE-based density with hybrid shell/interior
4. **Collision Response**: Gradient-based push when camera approaches surface
5. **Volume Output**: Compatible with render3d pipeline

## Tips

- **Mandelbox** with negative scale creates navigable cavern-like interiors
- **Lower voiSize** = more detail but smaller view distance
- Change **seed** for different flight paths through the same fractal

## Usage

\`\`\`
search synth3d, filter3d, render

flythrough3d()
  .render3d()
  .write(o0)

render(o0)
\`\`\`
`;if(t&&Object.keys(r).length>0){t.shaders||(t.shaders={});for(let[i,e]of Object.entries(r))t.shaders[i]={...e}}t&&a&&(t.help=a);var p="synth3d/flythrough3d",d="synth3d",u="flythrough3d",m=t;export{m as default,p as effectId,u as effectName,a as help,d as namespace};
