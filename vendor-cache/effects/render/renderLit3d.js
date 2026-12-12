/* render/renderLit3d */
var C=class{constructor(t={}){this.state={},this.uniforms={};let e=t&&typeof t=="object"?t:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(t){return this._configOnUpdate?this._configOnUpdate.call(this,t):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(t){return this._configAsyncInit?this._configAsyncInit.call(this,t):Promise.resolve()}};var F=Object.freeze(["float","int","boolean","vec2","vec3","vec4","mat3","color","surface","volume","geometry","member","palette","button","string"]);var H=Object.freeze(["name","namespace","func","description","feature","tags","loopLevel","globals","passes","textures","textures3d","shaders","uniformLayout","uniformLayouts","paramAliases","openCategories","defaultProgram","hidden","deprecatedBy","externalTexture","externalMesh","builtinMeshes","outputTex","outputTex3d","outputGeo","outputXyz","outputVel","outputRgba","cooperatingGroups","tiling","tilingReason","samplingRadius","state","uniforms","onInit","onUpdate","onDestroy","asyncInit"]),X=Object.freeze(["onInit","onUpdate","onDestroy","asyncInit"]);var W=Object.freeze(["capabilities","includes"]);var J="^[A-Za-z_][A-Za-z0-9_]*$",Z="^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$";var j=Object.freeze(["parameters","textures"]),Q=Object.freeze(["id","version","description","options","bindings","dependencies","uploadOrientation","methods"]),ee=Object.freeze(["type","description","enum","minimum","maximum","required","properties","items"]),N=Object.freeze(["number","integer","string","boolean","object","array"]),ne=Object.freeze(["description","types","required"]),M=Object.freeze(["parameters","resources"]),k=Object.freeze(["flipY","none"]),B=Object.freeze([...Object.getOwnPropertyNames(Object.prototype),"prototype"]);var ye=new RegExp(Z),D=new RegExp(J),xe=new Set([...X,...H,...W,...B,"starter"]),ze=/^\s*(async\s+)?function\b|^\s*(async\s*)?\([^)]*\)\s*=>|^\s*(async\s+)?[A-Za-z_$][\w$]*\s*=>/,we=new Set(["number","integer"]);function h(n){return n!==null&&typeof n=="object"&&!Array.isArray(n)}function a(n,t,e){return{code:n,path:t,message:e}}function ie(n){try{let t=n!==null&&(typeof n=="object"||typeof n=="function")?n.message:void 0;if(typeof t=="string"&&t.length>0)return t;if(t!=null)return String(t)}catch{}try{return String(n)}catch{try{return Object.prototype.toString.call(n)}catch{return"unformattable error"}}}function P(n,t){return n?`${n}.${t}`:String(t)}var te=64;function re(n,t,e,o={copies:new Map,heights:new Map,open:new Set},i=0){if(n===null||typeof n=="boolean")return n;if(typeof n=="string"){if(ze.test(n)){e.push(a("function-string",t,`${t||"the descriptor"} holds function source; a descriptor holds data only`));return}return n}if(typeof n=="number"){if(Number.isFinite(n))return n;e.push(a("invalid-value",t,`${t||"the descriptor"} is not a finite number`));return}if(typeof n=="function"){e.push(a("function-value",t,`${t||"the descriptor"} is a function; a descriptor holds data only`));return}if(typeof n!="object"){e.push(a("invalid-value",t,`${t||"the descriptor"} is a ${typeof n}, which is not JSON data`));return}try{return Se(n,t,e,o,i)}catch(r){o.open.delete(n),e.push(a("invalid-value",t,`${t||"the descriptor"} could not be read: ${ie(r)}`));return}}function Oe(n,t){return n!==null&&typeof n=="object"?t.heights.get(n)??0:0}function Se(n,t,e,o,i){let r=Object.getPrototypeOf(n),s=Array.isArray(n);if(!s&&r!==Object.prototype&&r!==null){e.push(a("invalid-value",t,`${t||"the descriptor"} is not a plain object`));return}if(o.open.has(n)){e.push(a("invalid-value",t,`${t||"the descriptor"} refers to itself`));return}let l=o.copies.has(n)?o.heights.get(n):0;if(i+l>=te){e.push(a("too-deep",t,`${t||"the descriptor"} nests deeper than ${te} levels`));return}if(o.copies.has(n))return o.copies.get(n);o.open.add(n);let u=s?[]:{},c=Reflect.ownKeys(n);if(s){let f=c.filter(v=>v!=="length");if(f.length!==n.length||f.some((v,z)=>v!==String(z))){e.push(a("invalid-value",t,`${t||"the descriptor"} is an array with a hole or a key that is not an index`)),o.open.delete(n);return}}for(let f of c){if(typeof f=="symbol"){e.push(a("invalid-value",t,`${t||"the descriptor"} has a symbol key, which is not JSON data`));continue}if(s&&f==="length")continue;let v=P(t,f);if(B.includes(f)){e.push(a("reserved-key",v,`${v} uses the reserved key ${f}`));continue}let z=Object.getOwnPropertyDescriptor(n,f);if(!("value"in z)){e.push(a("accessor-value",v,`${v} is an accessor; a descriptor holds data only`));continue}let O=re(z.value,v,e,o,i+1);O!==void 0&&(u[f]=O)}o.open.delete(n);let p=0;for(let f of Object.values(u))f!==null&&typeof f=="object"&&(p=Math.max(p,1+Oe(f,o)));return o.copies.set(n,u),o.heights.set(n,p),o.heights.set(u,p),u}function $(n,t=new Map){if(Array.isArray(n)){if(t.has(n))return`<Circular:${t.get(n)}>`;t.set(n,t.size);try{return`[${n.map(e=>$(e,t)).join(",")}]`}finally{t.delete(n)}}if(h(n)){if(t.has(n))return`<Circular:${t.get(n)}>`;t.set(n,t.size);try{return`{${Object.keys(n).sort().map(e=>`${JSON.stringify(e)}:${$(n[e],t)}`).join(",")}}`}finally{t.delete(n)}}return typeof n=="bigint"?`<BigInt:${n.toString()}>`:JSON.stringify(n)}function T(n,t,e,o,i){for(let r of Object.keys(n))t.includes(r)||o.push(a("unknown-field",P(e,r),`${P(e,r)} is not a field of ${i}`))}function oe(n,t){switch(t){case"integer":return Number.isInteger(n);case"number":return typeof n=="number"&&Number.isFinite(n);case"string":return typeof n=="string";case"boolean":return typeof n=="boolean";case"object":return h(n);case"array":return Array.isArray(n);default:return!1}}function U(n,t,e){if(!h(n)){e.push(a("invalid-value",t,`${t} must be an option schema object`));return}T(n,ee,t,e,"an option schema");let o=N.includes(n.type);o||e.push(a("invalid-value",`${t}.type`,`${t}.type must be one of ${N.join(", ")}`));for(let i of["minimum","maximum"])n[i]!==void 0&&(we.has(n.type)?typeof n[i]!="number"&&e.push(a("invalid-value",`${t}.${i}`,`${t}.${i} must be a number`)):e.push(a("invalid-value",`${t}.${i}`,`${t}.${i} belongs to a number or integer option`)));if(typeof n.minimum=="number"&&typeof n.maximum=="number"&&n.minimum>n.maximum&&e.push(a("invalid-value",`${t}.minimum`,`${t}.minimum is greater than its maximum`)),n.required!==void 0&&typeof n.required!="boolean"&&e.push(a("invalid-value",`${t}.required`,`${t}.required must be true or false`)),n.description!==void 0&&typeof n.description!="string"&&e.push(a("invalid-value",`${t}.description`,`${t}.description must be a string`)),n.enum!==void 0&&(!Array.isArray(n.enum)||n.enum.length===0?e.push(a("invalid-value",`${t}.enum`,`${t}.enum must be a non-empty list of values`)):o&&n.enum.forEach((i,r)=>{oe(i,n.type)||e.push(a("invalid-value",`${t}.enum.${r}`,`${t}.enum.${r} is not a ${n.type}`))})),n.properties!==void 0)if(n.type!=="object"||!h(n.properties))e.push(a("invalid-value",`${t}.properties`,`${t}.properties belongs to an object option, as an object of option schemas`));else for(let[i,r]of Object.entries(n.properties))D.test(i)||e.push(a("invalid-name",`${t}.properties.${i}`,`${t}.properties.${i}: an option name is an identifier`)),U(r,`${t}.properties.${i}`,e);n.items!==void 0&&(n.type!=="array"?e.push(a("invalid-value",`${t}.items`,`${t}.items belongs to an array option`)):U(n.items,`${t}.items`,e))}function Ee(n,t){(typeof n.id!="string"||!ye.test(n.id))&&t.push(a("invalid-value","id","id must be <owner>/<name>, in lower case letters, digits and hyphens")),(!Number.isInteger(n.version)||n.version<1)&&t.push(a("invalid-value","version","version must be a positive integer, the contract version"))}function Ce(n,t){if(n!==void 0){if(!h(n)){t.push(a("invalid-value","bindings","bindings must be an object of binding kinds"));return}T(n,j,"bindings",t,"descriptor bindings");for(let e of j){let o=n[e];if(o!==void 0){if(!h(o)){t.push(a("invalid-value",`bindings.${e}`,`bindings.${e} must map role names to slots`));continue}for(let[i,r]of Object.entries(o)){let s=`bindings.${e}.${i}`;if(D.test(i)||t.push(a("invalid-name",s,`${s}: a role name is an identifier`)),!h(r)){t.push(a("invalid-value",s,`${s} must be a slot object`));continue}T(r,ne,s,t,"a binding slot"),r.types!==void 0&&(e!=="parameters"||!Array.isArray(r.types)||r.types.length===0||r.types.some(l=>!F.includes(l)))&&t.push(a("invalid-value",`${s}.types`,`${s}.types is a non-empty list of global types (${F.join(", ")}), for a parameter role`)),r.required!==void 0&&typeof r.required!="boolean"&&t.push(a("invalid-value",`${s}.required`,`${s}.required must be true or false`)),r.description!==void 0&&typeof r.description!="string"&&t.push(a("invalid-value",`${s}.description`,`${s}.description must be a string`))}}}}}function se(n,t,e,o){if(!Array.isArray(n)){e.push(a("invalid-value",t,`${t} must be a list of names`));return}let i=new Set;n.forEach((r,s)=>{if(i.has(r)){e.push(a("duplicate-name",`${t}.${s}`,`${t}.${s}: ${JSON.stringify(r)} is listed twice`));return}i.add(r),o(r,`${t}.${s}`)})}function $e(n,t){let e=n.dependencies;if(e===void 0)return;if(!h(e)){t.push(a("invalid-value","dependencies","dependencies must be an object of dependency kinds"));return}T(e,M,"dependencies",t,"descriptor dependencies");let o={parameters:h(n.bindings?.parameters)?Object.keys(n.bindings.parameters):[],resources:h(n.bindings?.textures)?Object.keys(n.bindings.textures):[]};for(let i of M)e[i]!==void 0&&se(e[i],`dependencies.${i}`,t,(r,s)=>{o[i].includes(r)||t.push(a("unknown-binding",s,`${s}: ${JSON.stringify(r)} is not a ${i==="parameters"?"parameter":"texture"} role of bindings`))})}function Y(n){let t=[],e;try{e=re(n,"",t)}catch(i){return{descriptor:null,diagnostics:[a("invalid-value","",`the descriptor could not be read: ${ie(i)}`)]}}if(t.length>0)return{descriptor:null,diagnostics:t};if(!h(e))return{descriptor:null,diagnostics:[a("invalid-value","","a capability descriptor is an object")]};if(T(e,Q,"",t,"a capability descriptor"),Ee(e,t),e.description!==void 0&&typeof e.description!="string"&&t.push(a("invalid-value","description","description must be a string")),e.options!==void 0)if(!h(e.options))t.push(a("invalid-value","options","options must be an object of option schemas"));else for(let[i,r]of Object.entries(e.options))D.test(i)||t.push(a("invalid-name",`options.${i}`,`options.${i}: an option name is an identifier`)),U(r,`options.${i}`,t);Ce(e.bindings,t),$e(e,t);let o=h(e.bindings?.textures)&&Object.keys(e.bindings.textures).length>0;return(e.uploadOrientation!==void 0||o)&&(k.includes(e.uploadOrientation)||t.push(a("invalid-value","uploadOrientation",`uploadOrientation must be ${k.join(" or ")}; a descriptor that binds a texture states it`))),e.methods!==void 0&&se(e.methods,"methods",t,(i,r)=>{(typeof i!="string"||!D.test(i)||xe.has(i)||i.startsWith("_"))&&t.push(a("invalid-name",r,`${r}: a method name is an identifier that is not private (no leading underscore), a lifecycle hook or a field of an effect`))}),t.length>0?{descriptor:null,diagnostics:t}:{descriptor:e,diagnostics:t}}function Re(n,t){return $(n)===$(t)}function Te(n,t="capabilityDescriptors"){let e=[],o=[],i=typeof t=="function"?t:s=>`${t}.${s}`;if(n==null)return{descriptors:e,diagnostics:o};if(!Array.isArray(n))return{descriptors:e,diagnostics:[a("invalid-value",typeof t=="string"?t:"","capability descriptors are a list")]};let r=[];return n.forEach((s,l)=>{let u=i(l),c=Y(s);for(let f of c.diagnostics)o.push({...f,path:f.path?P(u,f.path):u});if(!c.descriptor)return;let p=e.findIndex(f=>f.id===c.descriptor.id&&f.version===c.descriptor.version);if(p>=0){Re(e[p],c.descriptor)||o.push(a("conflicting-descriptor",u,`${u}: ${c.descriptor.id} version ${c.descriptor.version} differs from its descriptor at ${r[p]}`));return}e.push(c.descriptor),r.push(u)}),{descriptors:e,diagnostics:o}}function ae(n,t,e,o,i=new Set){if(!oe(n,t.type)){o.push(a("invalid-option",e,`${e} must be ${t.type==="integer"||t.type==="object"||t.type==="array"?"an":"a"} ${t.type}`));return}if(t.enum&&!t.enum.some(r=>$(r)===$(n))&&o.push(a("invalid-option",e,`${e} must be one of ${t.enum.map(r=>JSON.stringify(r)).join(", ")}`)),t.minimum!==void 0&&n<t.minimum&&o.push(a("invalid-option",e,`${e} must be at least ${t.minimum}`)),t.maximum!==void 0&&n>t.maximum&&o.push(a("invalid-option",e,`${e} must be at most ${t.maximum}`)),t.type==="object"&&le(n,t.properties??{},e,o,i),t.type==="array"&&t.items){if(i.has(n)){o.push(a("circular-value",e,`${e} references itself`));return}i.add(n);try{n.forEach((r,s)=>ae(r,t.items,`${e}.${s}`,o,i))}finally{i.delete(n)}}}function le(n,t,e,o,i=new Set){if(i.has(n)){o.push(a("circular-value",e,`${e} references itself`));return}i.add(n);try{for(let r of Object.keys(n))Object.hasOwn(t,r)||o.push(a("unknown-option",`${e}.${r}`,`${e}.${r} is not an option of this capability`));for(let[r,s]of Object.entries(t))Object.hasOwn(n,r)?ae(n[r],s,`${e}.${r}`,o,i):s.required&&o.push(a("missing-option",`${e}.${r}`,`${e}.${r} is required by this capability`))}finally{i.delete(n)}}function Ie(n,t,e,o,i){for(let r of j){let s=t.bindings?.[r]??{},l=h(n.bindings?.[r])?n.bindings[r]:{};for(let[u,c]of Object.entries(l)){let p=`${o}.bindings.${r}.${u}`;if(!Object.hasOwn(s,u)){i.push(a("unknown-binding",p,`${p}: ${t.id} version ${t.version} has no ${r} role ${u}`));continue}let f=s[u].types,z=(h(e)&&Object.hasOwn(e,c)?e[c]:void 0)?.type;r==="parameters"&&f&&!f.includes(z)&&i.push(a("invalid-binding",p,`${p}: the role takes a ${f.join(" or ")} global, and ${c} is ${z}`))}for(let[u,c]of Object.entries(s))c.required&&!Object.hasOwn(l,u)&&i.push(a("missing-binding",`${o}.bindings.${r}.${u}`,`${o}.bindings.${r}.${u}: ${t.id} version ${t.version} needs this role bound`))}}function ce(n,t=[],e="capabilityDescriptors"){let o=Te(t,e),i=[...o.diagnostics],r=[];return(Array.isArray(n?.capabilities)?n.capabilities:[]).forEach((l,u)=>{let c=`capabilities.${u}`;if(!h(l)){i.push(a("invalid-value",c,`${c} must be a capability declaration object`));return}let p=o.descriptors.filter(v=>v.id===l.id),f=p.find(v=>v.version===l.version);if(!f){p.length>0?i.push(a("unsupported-capability-version",`${c}.version`,`${c}.version: ${l.id} is described for version ${p.map(v=>v.version).join(", ")}, not ${l.version}`)):r.push({id:l.id,version:l.version});return}le(h(l.options)?l.options:{},f.options??{},`${c}.options`,i),Ie(l,f,n.globals,c,i)}),{diagnostics:i,complete:i.length===0&&r.length===0,unresolved:r,descriptors:o.descriptors}}function R(n,t,e){return{code:n,path:t,message:e}}function ue(n){let t=new Error(`Portable capability: ${n.map(e=>e.path?`${e.message} (${e.path})`:e.message).join("; ")}`);return t.diagnostics=n,t}var G=(n,t)=>`${n}@${t}`;function je(){let n=new Map;return Object.freeze({register(t={}){let{id:e,version:o,descriptor:i,create:r}=t&&typeof t=="object"?t:{},s=Y(i);if(!s.descriptor)throw ue(s.diagnostics.map(c=>({...c,path:c.path?`descriptor.${c.path}`:"descriptor"})));let l=[];if((s.descriptor.id!==e||s.descriptor.version!==o)&&l.push(R("invalid-descriptor","descriptor",`the descriptor describes ${s.descriptor.id} version ${s.descriptor.version}, not ${e} version ${o}`)),typeof r!="function"&&l.push(R("invalid-provider","create","create must be a function")),n.has(G(e,o))&&l.push(R("duplicate-provider","id",`a provider of ${e} version ${o} is already registered`)),l.length>0)throw ue(l);let u=Object.freeze({id:e,version:o,descriptor:Object.freeze(s.descriptor),create:r});return n.set(G(e,o),u),u},get(t,e){return n.get(G(t,e))??null},versions(t){return[...n.values()].filter(e=>e.id===t).map(e=>e.version)},list(){return[...n.values()].map(({id:t,version:e,descriptor:o})=>({id:t,version:e,descriptor:o}))}})}var S=je();function pe(n,t=S){let e=t??S;if(typeof e!="object"||typeof e.get!="function")throw new TypeError("resolvePortableCapabilities requires a capability registry");let o=Array.isArray(n?.capabilities)?n.capabilities:[],i=[],r=[];return o.forEach((s,l)=>{if(!s||typeof s!="object"){r.push(R("invalid-capability",`capabilities.${l}`,"capability declaration must be an object"));return}let u=e.get(s.id,s.version);if(u){i.push({declaration:s,provider:u});return}let c=typeof e.versions=="function"?e.versions(s.id):[];r.push(c.length>0?R("incompatible-provider",`capabilities.${l}.version`,`${s.id} is provided for version ${c.join(", ")}, not ${s.version}`):R("missing-provider",`capabilities.${l}`,`no provider is registered for capability ${s.id} version ${s.version}`))}),r.length===0&&r.push(...ce(n,i.map(s=>s.provider.descriptor)).diagnostics),{resolved:r.length===0?i:[],diagnostics:r}}var De=new WeakMap;function fe(n,{dependencies:t,resources:e=[]}){De.set(n,Object.freeze({dependencies:Object.freeze([...t]),resources:Object.freeze([...e])}))}function de(n,t){if(!n||typeof n!="object")throw new TypeError("providerContext requires an asyncInit context object");let e=t&&typeof t=="object"?t.uploadOrientation??"flipY":"flipY";return{...n,updateTexture:(o,i)=>n.updateTexture(o,i,{orientation:e})}}function me(n,t){let e=Array.isArray(t?.dependencies?.parameters)?t.dependencies.parameters:[],o=n?.bindings?.parameters&&typeof n.bindings.parameters=="object"?n.bindings.parameters:{};return e.filter(i=>Object.hasOwn(o,i)).map(i=>o[i])}function ve(n,t){let e=Array.isArray(t?.dependencies?.resources)?t.dependencies.resources:[],o=n?.bindings?.textures&&typeof n.bindings.textures=="object"?n.bindings.textures:{};return e.filter(i=>Object.hasOwn(o,i)).map(i=>o[i])}var Pe=new WeakMap;var Je=Object.freeze({catalog:!0}),Ae=["onInit","onUpdate","asyncInit","onDestroy"];function Le(n){if(typeof n=="string")return n;if(typeof n=="symbol")return n.toString();try{return String(n)}catch{try{let t=JSON.stringify(n);if(typeof t=="string")return t}catch{}try{return Object.prototype.toString.call(n)}catch{return"[unformattable]"}}}function _e(n){let t=n;try{n!=null&&n.message!==void 0&&(t=n.message)}catch{t=n}return Le(t)}function A(n){let t=new Error(`Portable effect: ${n.map(e=>e.path?`${e.message} (${e.path})`:e.message).join("; ")}`);return t.diagnostics=n,t}function Fe(n,t,e){let o=`capabilities.${e}`,i=`${t.id} version ${t.version}`;if(n===null||typeof n!="object"||Array.isArray(n))return[{code:"invalid-provider",path:o,message:`the provider of ${i} returned no lifecycle object`}];let r=[];for(let p of Ae)n[p]!==void 0&&typeof n[p]!="function"&&r.push({code:"invalid-provider",path:o,message:`the provider of ${i} gave a ${p} that is not a function`});let s=Array.isArray(t.descriptor?.methods)?t.descriptor.methods:[],l=n.methods!==void 0,u=l&&n.methods!==null&&typeof n.methods=="object"&&!Array.isArray(n.methods)?n.methods:null;l&&!u&&r.push({code:"invalid-provider",path:o,message:`the provider of ${i} gave methods that is not an object`});let c=u?Object.keys(u):[];for(let p of s)typeof u?.[p]!="function"&&r.push({code:"invalid-provider",path:o,message:`the provider of ${i} does not give the method ${p} that its descriptor names`});for(let p of c)s.includes(p)||r.push({code:"invalid-provider",path:o,message:`the provider of ${i} gives a method ${p} that its descriptor does not name`});return r}function he(n){let{fields:t,hooks:e,methods:o,attach:i}=Ne(n,{capabilities:S,host:{},recordEmptyUse:!1});return{fields:t,hooks:e,methods:o,attach:i}}function Ne(n,{capabilities:t,host:e,recordEmptyUse:o}){let{resolved:i,diagnostics:r}=pe(n,t);if(r.length>0)throw A(r);let s=[],l=[];try{i.forEach(({declaration:m,provider:d},b)=>{let g=new AbortController;s.push(g);let x=Object.fromEntries(Object.entries(m.bindings?.parameters??{}).map(([_,K])=>[_,n.globals?.[K]?.uniform??K])),y=d.create({options:structuredClone(m.options??{}),bindings:structuredClone(m.bindings??{}),uniforms:x,host:e,signal:g.signal}),E=Fe(y,d,b);if(E.length>0)throw A(E);l.push(y)})}catch(m){for(let g of s)g.abort();let d=!1;try{d=!!m?.diagnostics}catch{d=!1}if(d)throw m;let b=_e(m);throw A([{code:"failed-provider",path:`capabilities.${l.length}`,message:`a provider failed to create its lifecycle: ${b}`}])}let u=m=>l.some(d=>typeof d[m]=="function"),c={...n};delete c.capabilities,delete c.includes,delete c.starter;let p={};u("onInit")&&(p.onInit=function(){for(let d of l)d.onInit?.call(this)}),u("onUpdate")&&(p.onUpdate=function(d){let b={};for(let g of l){let x=g.onUpdate?.call(this,d);if(x&&typeof x=="object")for(let[y,E]of Object.entries(x))Object.defineProperty(b,y,{value:E,writable:!0,enumerable:!0,configurable:!0})}return b}),u("asyncInit")&&(p.asyncInit=async function(d){for(let[b,g]of l.entries()){if(b>0&&d.isCancelled())return;g.asyncInit&&await g.asyncInit.call(this,de(d,i[b].provider.descriptor))}}),u("onDestroy")&&(p.onDestroy=function(){for(let d of[...l].reverse())d.onDestroy?.call(this)});let f={},v=new Map,z=[],O;try{let m=new C({...c,...p});if(l.forEach((g,x)=>{for(let y of Object.keys(g.methods??{}))if(y.startsWith("_")||y in m)z.push({code:"invalid-provider",path:`capabilities.${x}`,message:`the method ${y} would replace a member of the effect`});else if(v.has(y))z.push({code:"duplicate-method",path:`capabilities.${x}`,message:`the method ${y} is also added by capabilities.${v.get(y)}`});else{v.set(y,x);let E=g.methods[y];f[y]=function(..._){return E.apply(this,_)}}}),z.length>0)throw A(z);let d=[...new Set(i.flatMap(({declaration:g,provider:x})=>me(g,x.descriptor)))],b=[...new Set(i.flatMap(({declaration:g,provider:x})=>ve(g,x.descriptor)))];O=i.length>0&&(o||d.length||b.length)?{dependencies:d,resources:b}:null}catch(m){for(let d of s)d.abort();throw m}return{fields:c,hooks:p,methods:f,controllers:s,attach(m){for(let[d,b]of Object.entries(f))d in m||(m[d]=b);O&&fe(m,{dependencies:[...O.dependencies],resources:[...O.resources]}),Pe.set(m,s)}}}var I=Object.freeze({id:"noisemaker/program-camera",version:1,description:"Renderer-owned program camera matrices and view scalars in backend clip space",dependencies:{parameters:[],resources:[]},methods:[]}),Me=[["viewMatrix",16],["projectionMatrix",16],["inverseViewProjection",16],["viewPosition",3]],ke=["viewNear","viewFar","viewTanHalfFov","viewOrthoHeight"];function V(n){let t=new Error(`ERR_PORTABLE_EXECUTION_CAPABILITY: noisemaker/program-camera@1 requires renderer global ${n}`);throw t.code="ERR_PORTABLE_EXECUTION_CAPABILITY",t.capability=I.id,t.version=I.version,t.uniform=n,t}var L=Object.freeze({id:I.id,version:I.version,descriptor:I,create(){return{onUpdate(n){let t=n?.uniforms;for(let[e,o]of Me){let i=t?.[e];(!Array.isArray(i)&&!ArrayBuffer.isView(i)||i.length!==o)&&V(e);for(let r=0;r<o;r++)Number.isFinite(i[r])||V(e)}for(let e of ke)Number.isFinite(t?.[e])||V(e)}}}});S.get(L.id,L.version)||S.register(L);var q=he({name:"RenderLit3D",namespace:"render",func:"renderLit3d",description:"Universal 3D volume raymarcher with advanced lighting",tags:["3d"],globals:{volumeSize:{type:"int",default:64,uniform:"volumeSize",choices:{v16:16,v32:32,v64:64,v128:128},ui:{control:!1}},shape:{type:"int",default:0,uniform:"shape",choices:{cube:0,sphere:1},ui:{label:"shape bounds",control:"dropdown"}},threshold:{type:"float",default:.5,min:0,max:1,randMax:.5,uniform:"threshold",ui:{label:"threshold"}},invert:{type:"boolean",default:!1,randChance:0,uniform:"invert",ui:{label:"invert thresh"}},orbitSpeed:{type:"int",default:1,min:-5,max:5,randMin:-1,randMax:1,zero:0,uniform:"orbitSpeed",ui:{label:"orbit speed"}},rotation:{type:"vec3",default:[8.110048,0,0],min:0,max:360,step:.1,randChance:0,uniform:"rotation",ui:{label:"rotation",control:"vector3",category:"view"}},translation:{type:"vec3",default:[0,0,1.464643],min:-100,max:100,step:.01,randChance:0,uniform:"translation",ui:{label:"translation",control:"vector3",category:"view"}},zoom:{type:"float",default:1.154701,min:.01,max:100,step:.01,randChance:0,uniform:"zoom",ui:{label:"zoom",control:"slider",category:"view"}},bgColor:{type:"color",default:[0,0,0],uniform:"bgColor",ui:{label:"bg color",control:"color",category:"background"}},bgAlpha:{type:"float",default:1,min:0,max:1,randChance:0,uniform:"bgAlpha",ui:{label:"bg opacity",category:"background"}},lightDirection:{type:"vec3",default:[.408248,.288978,.865924],uniform:"lightDirection",ui:{label:"light dir",control:"vector3",category:"lighting"}},diffuseColor:{type:"color",default:[1,1,1],uniform:"diffuseColor",ui:{label:"color",control:"color",category:"diffuse"}},diffuseIntensity:{type:"float",default:.7,min:0,max:2,step:.01,uniform:"diffuseIntensity",ui:{label:"intensity",control:"slider",category:"diffuse"}},specularColor:{type:"color",default:[1,1,1],uniform:"specularColor",ui:{label:"color",control:"color",category:"specular"}},specularIntensity:{type:"float",default:.3,min:0,max:2,step:.01,uniform:"specularIntensity",ui:{label:"intensity",control:"slider",category:"specular"}},shininess:{type:"int",default:32,min:1,max:256,step:1,uniform:"shininess",ui:{label:"shininess",control:"slider",category:"specular"}},rimIntensity:{type:"float",default:.15,min:0,max:1,step:.01,uniform:"rimIntensity",ui:{label:"intensity",control:"slider",category:"rim"}},rimPower:{type:"float",default:3,min:.5,max:8,step:.1,uniform:"rimPower",ui:{label:"power",control:"slider",category:"rim"}},ambientColor:{type:"color",default:[.1,.1,.1],uniform:"ambientColor",ui:{label:"ambient color",control:"color",category:"lighting"}}},passes:[{name:"render",program:"renderLit3d",drawBuffers:2,inputs:{volumeCache:"inputTex3d"},outputs:{color:"outputTex",geoOut:"screenGeoBuffer"}}],textures:{screenGeoBuffer:{width:"resolution",height:"resolution",format:"rgba16f"}},outputTex3d:"inputTex3d",outputGeo:"screenGeoBuffer",defaultProgram:`search synth3d, filter3d, render

noise3d()
.renderLit3d(specularIntensity: 2, shininess: 64)
.write(o0)`,capabilities:[{id:"noisemaker/program-camera",version:1}],tiling:"exact",loopLevel:"exact"}),Be=new class extends C{constructor(){super(),Object.assign(this,structuredClone(q.fields)),q.attach(this)}onUpdate(...n){return q.hooks.onUpdate.apply(this,n)}},w=Be;var ge={renderLit3d:{glsl:`/*
 * Universal 3D volume renderer with advanced lighting (GLSL)
 * 
 * Raymarches through a 3D volume texture to find isosurfaces,
 * with configurable bounding shapes and Blinn-Phong lighting.
 * 
 * Bounding shapes: cube, sphere
 * Lighting: diffuse, specular, ambient, rim
 */

#version 300 es
precision highp float;

uniform vec2 resolution;
uniform vec2 tileOffset;
uniform vec2 fullResolution;
uniform float time;
uniform float threshold;
uniform int invert;
uniform int volumeSize;
uniform int shape;
uniform int orbitSpeed;
uniform vec3 rotation;
uniform vec3 translation;
uniform float zoom;
// Program camera view globals (VIEW_GLOBALS)
uniform mat4 viewMatrix;
uniform vec3 viewPosition;
uniform float viewTanHalfFov;
uniform vec3 bgColor;
uniform float bgAlpha;
uniform sampler2D volumeCache;

// Lighting uniforms
uniform vec3 lightDirection;
uniform vec3 diffuseColor;
uniform float diffuseIntensity;
uniform vec3 specularColor;
uniform float specularIntensity;
uniform float shininess;
uniform vec3 ambientColor;
uniform float rimIntensity;
uniform float rimPower;

// MRT outputs: color and geometry buffer
layout(location = 0) out vec4 fragColor;
layout(location = 1) out vec4 geoOut;

const float TAU = 6.283185307179586;
const float PI = 3.141592653589793;
const int MAX_STEPS = 256;
const float MAX_DIST = 10.0;
const float NEAR_CLIP = 0.01;

// Helper to convert 3D texel coords to 2D atlas texel coords
ivec2 atlasTexel(ivec3 p, int volSize) {
    return ivec2(p.x, p.y + p.z * volSize);
}

// Sample the cached 3D volume with trilinear interpolation
// World position p is in [-1, 1]^3 (bounding box coordinates)
vec4 sampleVolume(vec3 worldPos) {
    int volSize = volumeSize;
    float volSizeF = float(volSize);
    
    // Convert world position [-1, 1] to normalized volume coords [0, 1]
    vec3 uvw = worldPos * 0.5 + 0.5;
    uvw = clamp(uvw, 0.0, 1.0);
    
    // Convert to texel coordinates
    vec3 texelPos = uvw * (volSizeF - 1.0);
    vec3 texelFloor = floor(texelPos);
    vec3 frac = texelPos - texelFloor;
    
    ivec3 i0 = ivec3(texelFloor);
    ivec3 i1 = min(i0 + 1, volSize - 1);
    
    // Trilinear filtering - sample all 8 corners
    vec4 c000 = texelFetch(volumeCache, atlasTexel(ivec3(i0.x, i0.y, i0.z), volSize), 0);
    vec4 c100 = texelFetch(volumeCache, atlasTexel(ivec3(i1.x, i0.y, i0.z), volSize), 0);
    vec4 c010 = texelFetch(volumeCache, atlasTexel(ivec3(i0.x, i1.y, i0.z), volSize), 0);
    vec4 c110 = texelFetch(volumeCache, atlasTexel(ivec3(i1.x, i1.y, i0.z), volSize), 0);
    vec4 c001 = texelFetch(volumeCache, atlasTexel(ivec3(i0.x, i0.y, i1.z), volSize), 0);
    vec4 c101 = texelFetch(volumeCache, atlasTexel(ivec3(i1.x, i0.y, i1.z), volSize), 0);
    vec4 c011 = texelFetch(volumeCache, atlasTexel(ivec3(i0.x, i1.y, i1.z), volSize), 0);
    vec4 c111 = texelFetch(volumeCache, atlasTexel(ivec3(i1.x, i1.y, i1.z), volSize), 0);
    
    // Trilinear interpolation
    vec4 c00 = mix(c000, c100, frac.x);
    vec4 c10 = mix(c010, c110, frac.x);
    vec4 c01 = mix(c001, c101, frac.x);
    vec4 c11 = mix(c011, c111, frac.x);
    
    vec4 c0 = mix(c00, c10, frac.y);
    vec4 c1 = mix(c01, c11, frac.y);
    
    return mix(c0, c1, frac.z);
}

// Get the scalar field value at a point
// HIGH values = SOLID, field < 0 = inside solid
float getField(vec3 p) {
    float val = sampleVolume(p).r;
    if (invert == 1) {
        val = 1.0 - val;
    }
    return threshold - val;
}

// Compute smooth normal using central differences
vec3 calcNormal(vec3 p) {
    float eps = 2.0 / float(volumeSize);
    
    float dx = getField(p + vec3(eps, 0.0, 0.0)) - getField(p - vec3(eps, 0.0, 0.0));
    float dy = getField(p + vec3(0.0, eps, 0.0)) - getField(p - vec3(0.0, eps, 0.0));
    float dz = getField(p + vec3(0.0, 0.0, eps)) - getField(p - vec3(0.0, 0.0, eps));
    
    vec3 n = vec3(dx, dy, dz);
    float len = length(n);
    if (len < 0.0001) return vec3(0.0, 1.0, 0.0);
    
    return n / len;
}

// Compute outward normal for bounding shape at position p
vec3 calcBoundaryNormal(vec3 p) {
    if (shape == 0) {
        // Cube: normal points outward from nearest face
        vec3 absP = abs(p);
        if (absP.x > absP.y && absP.x > absP.z) {
            return vec3(sign(p.x), 0.0, 0.0);
        } else if (absP.y > absP.z) {
            return vec3(0.0, sign(p.y), 0.0);
        } else {
            return vec3(0.0, 0.0, sign(p.z));
        }
    } else {
        // Sphere: normal is just the normalized position
        return normalize(p);
    }
}

// Ray-box intersection (cube shape)
// Returns (tEnter, tExit) or (-1, -1) if no hit
vec2 intersectBox(vec3 ro, vec3 rd) {
    vec3 invRd = 1.0 / rd;
    vec3 t0 = (-1.0 - ro) * invRd;
    vec3 t1 = (1.0 - ro) * invRd;
    vec3 tmin = min(t0, t1);
    vec3 tmax = max(t0, t1);
    float tEnter = max(max(tmin.x, tmin.y), tmin.z);
    float tExit = min(min(tmax.x, tmax.y), tmax.z);
    
    if (tEnter > tExit || tExit < 0.0) {
        return vec2(-1.0);
    }
    return vec2(tEnter, tExit);
}

// Ray-sphere intersection (radius 1 centered at origin)
// Returns (tEnter, tExit) or (-1, -1) if no hit
vec2 intersectSphere(vec3 ro, vec3 rd) {
    float b = dot(ro, rd);
    float c = dot(ro, ro) - 1.0;
    float disc = b * b - c;
    
    if (disc < 0.0) {
        return vec2(-1.0);
    }
    
    float sqrtDisc = sqrt(disc);
    float tEnter = -b - sqrtDisc;
    float tExit = -b + sqrtDisc;
    
    if (tExit < 0.0) {
        return vec2(-1.0);
    }
    return vec2(tEnter, tExit);
}

// Get ray bounds based on selected shape
// Returns (tStart, tEnd) accounting for near clip
vec2 getRayBounds(vec3 ro, vec3 rd) {
    vec2 t;
    
    if (shape == 0) {
        // Cube
        t = intersectBox(ro, rd);
    } else {
        // Sphere
        t = intersectSphere(ro, rd);
    }
    
    if (t.x < 0.0 && t.y < 0.0) {
        return vec2(-1.0);
    }
    
    // Apply near clip (handles camera inside volume)
    t.x = max(t.x, NEAR_CLIP);
    
    return t;
}

// Isosurface hit result
struct IsoHit {
    float dist;
    vec3 pos;
    bool hit;
    bool atBoundary;  // true if hit at bounding shape edge, not isosurface
};

// Raymarching with bisection refinement
IsoHit raymarch(vec3 ro, vec3 rd) {
    IsoHit result;
    result.hit = false;
    result.dist = -1.0;
    result.pos = vec3(0.0);
    result.atBoundary = false;
    
    vec2 bounds = getRayBounds(ro, rd);
    if (bounds.x < 0.0) return result;
    
    float tStart = bounds.x;
    float tEnd = bounds.y;
    
    // Step size based on volume resolution
    float stepSize = 1.5 / float(volumeSize);
    
    // March through volume
    float t = tStart;
    float prevField = getField(ro + rd * t);
    
    // If we start inside solid, hit immediately at boundary
    if (prevField < 0.0) {
        result.hit = true;
        result.dist = tStart;
        result.pos = ro + rd * tStart;
        result.atBoundary = true;
        return result;
    }
    
    for (int i = 0; i < MAX_STEPS; i++) {
        t += stepSize;
        if (t > tEnd) break;
        
        vec3 p = ro + rd * t;
        
        // For bounded shapes, check if still in bounds
        if (shape == 0) {
            // Cube bounds check
            if (any(lessThan(p, vec3(-1.0))) || any(greaterThan(p, vec3(1.0)))) {
                break;
            }
        } else if (shape == 1) {
            // Sphere bounds check
            if (dot(p, p) > 1.0) {
                break;
            }
        }
        // Plane and none don't need bounds checks (already handled by tEnd)
        
        float field = getField(p);
        
        // Check for sign change (threshold crossing)
        if (prevField * field < 0.0) {
            // Found crossing - refine with bisection
            float tLo = t - stepSize;
            float tHi = t;
            
            for (int j = 0; j < 8; j++) {
                float tMid = (tLo + tHi) * 0.5;
                float fMid = getField(ro + rd * tMid);
                
                if (prevField * fMid < 0.0) {
                    tHi = tMid;
                } else {
                    tLo = tMid;
                    prevField = fMid;
                }
            }
            
            result.hit = true;
            result.dist = (tLo + tHi) * 0.5;
            result.pos = ro + rd * result.dist;
            return result;
        }
        
        prevField = field;
    }
    
    return result;
}

// Advanced lighting calculation
vec3 applyLighting(vec3 baseColor, vec3 n, vec3 rd, vec3 worldLightDir) {
    vec3 lightDir = normalize(worldLightDir);
    vec3 viewDir = -rd;
    
    // Ensure normal faces the camera
    if (dot(n, viewDir) < 0.0) {
        n = -n;
    }
    
    // Ambient lighting
    vec3 ambient = ambientColor * baseColor;
    
    // Diffuse lighting (Lambertian)
    float diffuseFactor = max(dot(n, lightDir), 0.0);
    vec3 diffuse = diffuseColor * diffuseFactor * baseColor * diffuseIntensity;
    
    // Specular lighting (Blinn-Phong)
    vec3 halfDir = normalize(lightDir + viewDir);
    float specAngle = max(dot(halfDir, n), 0.0);
    float specularFactor = pow(specAngle, shininess);
    vec3 specular = specularColor * specularFactor * specularIntensity;
    
    // Fresnel rim lighting
    float rim = pow(1.0 - max(dot(n, viewDir), 0.0), rimPower);
    vec3 rimLight = vec3(rim) * rimIntensity;
    
    return ambient + diffuse + specular + rimLight;
}

// Shading - uses RGB from volume for coloring
vec3 shade(vec3 p, vec3 n, vec3 rd, vec3 worldLightDir) {
    vec4 volColor = sampleVolume(p);
    vec3 baseColor = volColor.rgb;
    
    // If volume appears grayscale, use neutral gray
    float colorVariance = length(volColor.rgb - vec3(volColor.r));
    if (colorVariance < 0.01) {
        baseColor = vec3(0.75);
    }
    
    return applyLighting(baseColor, n, rd, worldLightDir);
}

// Prevent FMA contraction and algebraic reassociation across backends.
float pin(float x) {
    float bound = 1e30 * resolution.x;
    return min(max(x, -bound), bound);
}

vec3 pin3(vec3 v) {
    vec3 bound = vec3(1e30 * resolution.x);
    return min(max(v, -bound), bound);
}

// Sine and cosine of an angle in degrees, matching across GLSL and WGSL.
vec2 sinCosDegrees(float degrees) {
    float q = floor(pin(degrees * 0.011111111111111112) + 0.5);
    float x = pin(pin(degrees - pin(q * 90.0)) * 0.017453292519943295);
    float z = pin(x * x);
    float p = pin(pin(-1.9515295891e-4 * z) + 8.3321608736e-3);
    p = pin(pin(p * z) - 1.6666654611e-1);
    float s = pin(pin(p * pin(z * x)) + x);
    p = pin(pin(2.443315711809948e-5 * z) - 1.388731625493765e-3);
    p = pin(pin(p * z) + 4.166664568298827e-2);
    float c = pin(pin(pin(p * pin(z * z)) - pin(0.5 * z)) + 1.0);
    int quarter = int(q) - 4 * int(floor(q * 0.25));
    if (quarter == 1) return vec2(c, -s);
    if (quarter == 2) return vec2(-s, -c);
    if (quarter == 3) return vec2(-c, s);
    return vec2(s, c);
}

// Rigid model rotation about X, then Y, then Z (R = Rz * Ry * Rx), in degrees.
vec3 forwardRotation(vec3 p) {
    vec2 ax = sinCosDegrees(rotation.x);
    vec2 ay = sinCosDegrees(rotation.y);
    vec2 az = sinCosDegrees(rotation.z);
    vec3 s = vec3(ax.x, ay.x, az.x);
    vec3 c = vec3(ax.y, ay.y, az.y);
    p = pin3(vec3(p.x, pin(p.y * c.x) - pin(p.z * s.x), pin(p.y * s.x) + pin(p.z * c.x)));
    p = pin3(vec3(pin(p.x * c.y) + pin(p.z * s.y), p.y, pin(p.z * c.y) - pin(p.x * s.y)));
    return pin3(vec3(pin(p.x * c.z) - pin(p.y * s.z), pin(p.x * s.z) + pin(p.y * c.z), p.z));
}

vec3 inverseRotation(vec3 p) {
    vec2 ax = sinCosDegrees(rotation.x);
    vec2 ay = sinCosDegrees(rotation.y);
    vec2 az = sinCosDegrees(rotation.z);
    vec3 s = vec3(ax.x, ay.x, az.x);
    vec3 c = vec3(ax.y, ay.y, az.y);
    p = pin3(vec3(pin(p.x * c.z) + pin(p.y * s.z), pin(p.y * c.z) - pin(p.x * s.z), p.z));
    p = pin3(vec3(pin(p.x * c.y) - pin(p.z * s.y), p.y, pin(p.x * s.y) + pin(p.z * c.y)));
    return pin3(vec3(p.x, pin(p.y * c.x) + pin(p.z * s.x), pin(p.z * c.x) - pin(p.y * s.x)));
}

// A view-space direction in world space: the transpose of the view matrix's rotation.
vec3 viewToWorld(vec3 v) {
    return pin3(vec3(
        pin(pin(viewMatrix[0][0] * v.x) + pin(viewMatrix[0][1] * v.y)) + pin(viewMatrix[0][2] * v.z),
        pin(pin(viewMatrix[1][0] * v.x) + pin(viewMatrix[1][1] * v.y)) + pin(viewMatrix[1][2] * v.z),
        pin(pin(viewMatrix[2][0] * v.x) + pin(viewMatrix[2][1] * v.y)) + pin(viewMatrix[2][2] * v.z)));
}

void main() {
    vec2 fullRes = fullResolution.x > 0.0 ? fullResolution : resolution;
    if (fullRes.x < 1.0) fullRes = vec2(1024.0, 1024.0);

    // Use global pixel coord so each tile casts the correct view ray
    vec2 globalCoord = gl_FragCoord.xy + tileOffset;
    vec2 uv = (globalCoord - 0.5 * fullRes) / fullRes.y;

    // Perspective ray from the program camera, scaled by image zoom
    float scale = max(zoom, 0.0001);
    vec2 framed = uv / scale;
    vec3 viewRay = vec3(framed * (2.0 * viewTanHalfFov), -1.0);
    vec3 worldRay = normalize(viewToWorld(viewRay));
    vec3 worldOrigin = viewPosition;

    // Transform world ray into the model's frame (before orbit)
    vec3 ro = inverseRotation(worldOrigin - translation);
    vec3 rd = inverseRotation(worldRay);

    // Light direction is in world space
    vec3 worldLightDir = dot(lightDirection, lightDirection) > 0.000001
        ? normalize(lightDirection)
        : vec3(0.0, 1.0, 0.0);

    // Rotate ray into volume space. The angle is negated so the volume spins
    // on screen in the same direction as in earlier releases.
    float angle = -time * TAU * float(orbitSpeed);
    float c = cos(angle);
    float s = sin(angle);
    // Rotation around Y axis
    vec3 roVol = vec3(ro.x * c + ro.z * s, ro.y, -ro.x * s + ro.z * c);
    vec3 rdVol = vec3(rd.x * c + rd.z * s, rd.y, -rd.x * s + rd.z * c);

    vec3 color;
    vec3 normal = vec3(0.0, 0.0, 1.0);
    float depth = 1.0;
    float alpha = 1.0;

    IsoHit hit = raymarch(roVol, rdVol);
    if (hit.hit) {
        if (hit.atBoundary) {
            normal = calcBoundaryNormal(hit.pos);
        } else {
            normal = calcNormal(hit.pos);
        }
        // Rotate normal from volume space to model space, then to world space
        vec3 modelNormal = vec3(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c);
        normal = forwardRotation(modelNormal);
        // Shade in world space against the program camera's ray and world light
        color = shade(hit.pos, normal, worldRay, worldLightDir);
        depth = hit.dist / MAX_DIST;
    } else {
        color = bgColor;
        alpha = bgAlpha;
    }

    // Gamma correction
    color = pow(color, vec3(1.0 / 2.2));

    fragColor = vec4(color, alpha);
    geoOut = vec4(normal * 0.5 + 0.5, depth);
}
`,wgsl:`/*
 * Universal 3D volume renderer with advanced lighting (WGSL)
 * 
 * Raymarches through a 3D volume texture to find isosurfaces,
 * with configurable bounding shapes and Blinn-Phong lighting.
 * 
 * Bounding shapes: cube, sphere
 * Lighting: diffuse, specular, ambient, rim
 */

// Uniforms struct matching definition.json uniform names and VIEW_GLOBALS
struct Uniforms {
    resolution: vec2f,
    tileOffset: vec2f,
    fullResolution: vec2f,
    time: f32,
    threshold: f32,
    volumeSize: i32,
    invert: i32,
    shape: i32,
    orbitSpeed: i32,
    rotation: vec3f,
    zoom: f32,
    translation: vec3f,
    bgAlpha: f32,
    bgColor: vec3f,
    diffuseIntensity: f32,
    lightDirection: vec3f,
    specularIntensity: f32,
    diffuseColor: vec3f,
    shininess: f32,
    specularColor: vec3f,
    rimIntensity: f32,
    ambientColor: vec3f,
    rimPower: f32,
    viewPosition: vec3f,
    viewTanHalfFov: f32,
    viewMatrix: mat4x4f,
}

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var volumeCache: texture_2d<f32>;

struct VertexOutput {
    @builtin(position) position: vec4f,
    @location(0) uv: vec2f,
}

@vertex
fn vertexMain(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
    // Fullscreen triangle - 3 vertices that cover the entire screen when clipped
    let positions = array<vec2f, 3>(
        vec2f(-1.0, -1.0),
        vec2f(3.0, -1.0),
        vec2f(-1.0, 3.0)
    );
    let pos = positions[vertexIndex];
    var output: VertexOutput;
    output.position = vec4f(pos, 0.0, 1.0);
    output.uv = pos * 0.5 + 0.5;
    return output;
}

struct FragmentOutput {
    @location(0) color: vec4f,
    @location(1) geo: vec4f,
}

const TAU: f32 = 6.283185307179586;
const PI: f32 = 3.141592653589793;
const MAX_STEPS: i32 = 256;
const MAX_DIST: f32 = 10.0;
const NEAR_CLIP: f32 = 0.01;

// Helper to convert 3D texel coords to 2D atlas texel coords
fn atlasTexel(p: vec3i, volSize: i32) -> vec2i {
    return vec2i(p.x, p.y + p.z * volSize);
}

// Sample the cached 3D volume with trilinear interpolation
fn sampleVolume(worldPos: vec3f) -> vec4f {
    let volSize = u.volumeSize;
    let volSizeF = f32(volSize);
    
    // Convert world position [-1, 1] to normalized volume coords [0, 1]
    var uvw = worldPos * 0.5 + 0.5;
    uvw = clamp(uvw, vec3f(0.0), vec3f(1.0));
    
    // Convert to texel coordinates
    let texelPos = uvw * (volSizeF - 1.0);
    let texelFloor = floor(texelPos);
    let frac = texelPos - texelFloor;
    
    let i0 = vec3i(texelFloor);
    let i1 = min(i0 + 1, vec3i(volSize - 1));
    
    // Trilinear filtering - sample all 8 corners
    let c000 = textureLoad(volumeCache, atlasTexel(vec3i(i0.x, i0.y, i0.z), volSize), 0);
    let c100 = textureLoad(volumeCache, atlasTexel(vec3i(i1.x, i0.y, i0.z), volSize), 0);
    let c010 = textureLoad(volumeCache, atlasTexel(vec3i(i0.x, i1.y, i0.z), volSize), 0);
    let c110 = textureLoad(volumeCache, atlasTexel(vec3i(i1.x, i1.y, i0.z), volSize), 0);
    let c001 = textureLoad(volumeCache, atlasTexel(vec3i(i0.x, i0.y, i1.z), volSize), 0);
    let c101 = textureLoad(volumeCache, atlasTexel(vec3i(i1.x, i0.y, i1.z), volSize), 0);
    let c011 = textureLoad(volumeCache, atlasTexel(vec3i(i0.x, i1.y, i1.z), volSize), 0);
    let c111 = textureLoad(volumeCache, atlasTexel(vec3i(i1.x, i1.y, i1.z), volSize), 0);
    
    // Trilinear interpolation
    let c00 = mix(c000, c100, frac.x);
    let c10 = mix(c010, c110, frac.x);
    let c01 = mix(c001, c101, frac.x);
    let c11 = mix(c011, c111, frac.x);
    
    let c0 = mix(c00, c10, frac.y);
    let c1 = mix(c01, c11, frac.y);
    
    return mix(c0, c1, frac.z);
}

// Get the scalar field value at a point
fn getField(p: vec3f) -> f32 {
    var val = sampleVolume(p).r;
    if (u.invert == 1) {
        val = 1.0 - val;
    }
    return u.threshold - val;
}

// Compute smooth normal using central differences
fn calcNormal(p: vec3f) -> vec3f {
    let eps = 2.0 / f32(u.volumeSize);
    
    let dx = getField(p + vec3f(eps, 0.0, 0.0)) - getField(p - vec3f(eps, 0.0, 0.0));
    let dy = getField(p + vec3f(0.0, eps, 0.0)) - getField(p - vec3f(0.0, eps, 0.0));
    let dz = getField(p + vec3f(0.0, 0.0, eps)) - getField(p - vec3f(0.0, 0.0, eps));
    
    let n = vec3f(dx, dy, dz);
    let len = length(n);
    if (len < 0.0001) {
        return vec3f(0.0, 1.0, 0.0);
    }
    
    return n / len;
}

// Compute outward normal for bounding shape at position p
fn calcBoundaryNormal(p: vec3f) -> vec3f {
    if (u.shape == 0) {
        // Cube: normal points outward from nearest face
        let absP = abs(p);
        if (absP.x > absP.y && absP.x > absP.z) {
            return vec3f(sign(p.x), 0.0, 0.0);
        } else if (absP.y > absP.z) {
            return vec3f(0.0, sign(p.y), 0.0);
        } else {
            return vec3f(0.0, 0.0, sign(p.z));
        }
    } else {
        // Sphere: normal is just the normalized position
        return normalize(p);
    }
}

// Ray-box intersection (cube shape)
fn intersectBox(ro: vec3f, rd: vec3f) -> vec2f {
    let invRd = 1.0 / rd;
    let t0 = (-1.0 - ro) * invRd;
    let t1 = (1.0 - ro) * invRd;
    let tmin = min(t0, t1);
    let tmax = max(t0, t1);
    let tEnter = max(max(tmin.x, tmin.y), tmin.z);
    let tExit = min(min(tmax.x, tmax.y), tmax.z);
    
    if (tEnter > tExit || tExit < 0.0) {
        return vec2f(-1.0);
    }
    return vec2f(tEnter, tExit);
}

// Ray-sphere intersection (radius 1 centered at origin)
fn intersectSphere(ro: vec3f, rd: vec3f) -> vec2f {
    let b = dot(ro, rd);
    let c = dot(ro, ro) - 1.0;
    let disc = b * b - c;
    
    if (disc < 0.0) {
        return vec2f(-1.0);
    }
    
    let sqrtDisc = sqrt(disc);
    let tEnter = -b - sqrtDisc;
    let tExit = -b + sqrtDisc;
    
    if (tExit < 0.0) {
        return vec2f(-1.0);
    }
    return vec2f(tEnter, tExit);
}

// Get ray bounds based on selected shape
fn getRayBounds(ro: vec3f, rd: vec3f) -> vec2f {
    var t: vec2f;
    
    if (u.shape == 0) {
        t = intersectBox(ro, rd);
    } else {
        t = intersectSphere(ro, rd);
    }
    
    if (t.x < 0.0 && t.y < 0.0) {
        return vec2f(-1.0);
    }
    
    // Apply near clip (handles camera inside volume)
    t.x = max(t.x, NEAR_CLIP);
    
    return t;
}

// Isosurface hit result
struct IsoHit {
    dist: f32,
    pos: vec3f,
    hit: bool,
    atBoundary: bool,  // true if hit at bounding shape edge, not isosurface
}

// Raymarching with bisection refinement
fn raymarch(ro: vec3f, rd: vec3f) -> IsoHit {
    var result: IsoHit;
    result.hit = false;
    result.dist = -1.0;
    result.pos = vec3f(0.0);
    result.atBoundary = false;
    
    let bounds = getRayBounds(ro, rd);
    if (bounds.x < 0.0) {
        return result;
    }
    
    let tStart = bounds.x;
    let tEnd = bounds.y;
    
    // Step size based on volume resolution
    let stepSize = 1.5 / f32(u.volumeSize);
    
    // March through volume
    var t = tStart;
    var prevField = getField(ro + rd * t);
    
    // If we start inside solid, hit immediately at boundary
    if (prevField < 0.0) {
        result.hit = true;
        result.dist = tStart;
        result.pos = ro + rd * tStart;
        result.atBoundary = true;
        return result;
    }
    
    for (var i = 0; i < MAX_STEPS; i++) {
        t += stepSize;
        if (t > tEnd) {
            break;
        }
        
        let p = ro + rd * t;
        
        // For bounded shapes, check if still in bounds
        if (u.shape == 0) {
            // Cube bounds check
            if (any(p < vec3f(-1.0)) || any(p > vec3f(1.0))) {
                break;
            }
        } else if (u.shape == 1) {
            // Sphere bounds check
            if (dot(p, p) > 1.0) {
                break;
            }
        }
        
        let field = getField(p);
        
        // Check for sign change (threshold crossing)
        if (prevField * field < 0.0) {
            // Found crossing - refine with bisection
            var tLo = t - stepSize;
            var tHi = t;
            var bisectPrevField = prevField;
            
            for (var j = 0; j < 8; j++) {
                let tMid = (tLo + tHi) * 0.5;
                let fMid = getField(ro + rd * tMid);
                
                if (bisectPrevField * fMid < 0.0) {
                    tHi = tMid;
                } else {
                    tLo = tMid;
                    bisectPrevField = fMid;
                }
            }
            
            result.hit = true;
            result.dist = (tLo + tHi) * 0.5;
            result.pos = ro + rd * result.dist;
            return result;
        }
        
        prevField = field;
    }
    
    return result;
}

// Advanced lighting calculation
fn applyLighting(baseColor: vec3f, n_in: vec3f, rd: vec3f, worldLightDir: vec3f) -> vec3f {
    let lightDir = normalize(worldLightDir);
    let viewDir = -rd;
    
    // Ensure normal faces the camera
    var n = n_in;
    if (dot(n, viewDir) < 0.0) {
        n = -n;
    }
    
    // Ambient lighting
    let ambient = u.ambientColor * baseColor;
    
    // Diffuse lighting (Lambertian)
    let diffuseFactor = max(dot(n, lightDir), 0.0);
    let diffuse = u.diffuseColor * diffuseFactor * baseColor * u.diffuseIntensity;
    
    // Specular lighting (Blinn-Phong)
    let halfDir = normalize(lightDir + viewDir);
    let specAngle = max(dot(halfDir, n), 0.0);
    let specularFactor = pow(specAngle, u.shininess);
    let specular = u.specularColor * specularFactor * u.specularIntensity;
    
    // Fresnel rim lighting
    let rim = pow(1.0 - max(dot(n, viewDir), 0.0), u.rimPower);
    let rimLight = vec3f(rim) * u.rimIntensity;
    
    return ambient + diffuse + specular + rimLight;
}

// Shading - uses RGB from volume for coloring
fn shade(p: vec3f, n: vec3f, rd: vec3f, worldLightDir: vec3f) -> vec3f {
    let volColor = sampleVolume(p);
    var baseColor = volColor.rgb;
    
    // If volume appears grayscale, use neutral gray
    let colorVariance = length(volColor.rgb - vec3f(volColor.r));
    if (colorVariance < 0.01) {
        baseColor = vec3f(0.75);
    }
    
    return applyLighting(baseColor, n, rd, worldLightDir);
}

// Prevent FMA contraction and algebraic reassociation across backends.
fn pin(x: f32) -> f32 {
    let bound = 1e30 * u.resolution.x;
    return min(max(x, -bound), bound);
}

fn pin3(v: vec3f) -> vec3f {
    let bound = vec3f(1e30 * u.resolution.x);
    return min(max(v, -bound), bound);
}

// Sine and cosine of an angle in degrees, matching across GLSL and WGSL.
fn sinCosDegrees(degrees: f32) -> vec2f {
    let q = floor(pin(degrees * 0.011111111111111112) + 0.5);
    let x = pin(pin(degrees - pin(q * 90.0)) * 0.017453292519943295);
    let z = pin(x * x);
    var p = pin(pin(-1.9515295891e-4 * z) + 8.3321608736e-3);
    p = pin(pin(p * z) - 1.6666654611e-1);
    let s = pin(pin(p * pin(z * x)) + x);
    p = pin(pin(2.443315711809948e-5 * z) - 1.388731625493765e-3);
    p = pin(pin(p * z) + 4.166664568298827e-2);
    let c = pin(pin(pin(p * pin(z * z)) - pin(0.5 * z)) + 1.0);
    let quarter = i32(q) - 4 * i32(floor(q * 0.25));
    if (quarter == 1) { return vec2f(c, -s); }
    if (quarter == 2) { return vec2f(-s, -c); }
    if (quarter == 3) { return vec2f(-c, s); }
    return vec2f(s, c);
}

// Rigid model rotation about X, then Y, then Z (R = Rz * Ry * Rx), in degrees.
fn forwardRotation(input: vec3f) -> vec3f {
    let ax = sinCosDegrees(u.rotation.x);
    let ay = sinCosDegrees(u.rotation.y);
    let az = sinCosDegrees(u.rotation.z);
    let s = vec3f(ax.x, ay.x, az.x);
    let c = vec3f(ax.y, ay.y, az.y);
    var p = pin3(vec3f(input.x, pin(input.y * c.x) - pin(input.z * s.x), pin(input.y * s.x) + pin(input.z * c.x)));
    p = pin3(vec3f(pin(p.x * c.y) + pin(p.z * s.y), p.y, pin(p.z * c.y) - pin(p.x * s.y)));
    return pin3(vec3f(pin(p.x * c.z) - pin(p.y * s.z), pin(p.x * s.z) + pin(p.y * c.z), p.z));
}

fn inverseRotation(input: vec3f) -> vec3f {
    let ax = sinCosDegrees(u.rotation.x);
    let ay = sinCosDegrees(u.rotation.y);
    let az = sinCosDegrees(u.rotation.z);
    let s = vec3f(ax.x, ay.x, az.x);
    let c = vec3f(ax.y, ay.y, az.y);
    var p = pin3(vec3f(pin(input.x * c.z) + pin(input.y * s.z), pin(input.y * c.z) - pin(input.x * s.z), input.z));
    p = pin3(vec3f(pin(p.x * c.y) - pin(p.z * s.y), p.y, pin(p.x * s.y) + pin(p.z * c.y)));
    return pin3(vec3f(p.x, pin(p.y * c.x) + pin(p.z * s.x), pin(p.z * c.x) - pin(p.y * s.x)));
}

// A view-space direction in world space: the transpose of the view matrix's rotation.
fn viewToWorld(v: vec3f) -> vec3f {
    let m = u.viewMatrix;
    return pin3(vec3f(
        pin(pin(m[0][0] * v.x) + pin(m[0][1] * v.y)) + pin(m[0][2] * v.z),
        pin(pin(m[1][0] * v.x) + pin(m[1][1] * v.y)) + pin(m[1][2] * v.z),
        pin(pin(m[2][0] * v.x) + pin(m[2][1] * v.y)) + pin(m[2][2] * v.z)));
}

@fragment
fn fragmentMain(input: VertexOutput) -> FragmentOutput {
    var fullRes = select(u.resolution, u.fullResolution, u.fullResolution.x > 0.0);
    if (fullRes.x < 1.0) {
        fullRes = vec2f(1024.0, 1024.0);
    }

    let fragCoord = input.position.xy;
    let uv = ((fragCoord + u.tileOffset) - 0.5 * fullRes) / fullRes.y;

    // Perspective ray from the program camera, scaled by image zoom
    let scale = max(u.zoom, 0.0001);
    let framed = uv / scale;
    let viewRay = vec3f(framed * (2.0 * u.viewTanHalfFov), -1.0);
    let worldRay = normalize(viewToWorld(viewRay));
    let worldOrigin = u.viewPosition;

    // Transform world ray into the model's frame (before orbit)
    let ro = inverseRotation(worldOrigin - u.translation);
    let rd = inverseRotation(worldRay);

    // Light direction is in world space
    var worldLightDir = vec3f(0.0, 1.0, 0.0);
    if (dot(u.lightDirection, u.lightDirection) > 0.000001) {
        worldLightDir = normalize(u.lightDirection);
    }

    // Rotate ray into volume space. The angle is negated so the volume spins
    // on screen in the same direction as in earlier releases.
    let angle = -u.time * TAU * f32(u.orbitSpeed);
    let c = cos(angle);
    let s = sin(angle);
    // Rotation around Y axis
    let roVol = vec3f(ro.x * c + ro.z * s, ro.y, -ro.x * s + ro.z * c);
    let rdVol = vec3f(rd.x * c + rd.z * s, rd.y, -rd.x * s + rd.z * c);

    var color: vec3f;
    var normal = vec3f(0.0, 0.0, 1.0);
    var depth = 1.0;
    var alpha = 1.0;

    let hit = raymarch(roVol, rdVol);
    if (hit.hit) {
        if (hit.atBoundary) {
            normal = calcBoundaryNormal(hit.pos);
        } else {
            normal = calcNormal(hit.pos);
        }
        // Rotate normal from volume space to model space, then to world space
        let modelNormal = vec3f(normal.x * c - normal.z * s, normal.y, normal.x * s + normal.z * c);
        normal = forwardRotation(modelNormal);
        // Shade in world space against the program camera's ray and world light
        color = shade(hit.pos, normal, worldRay, worldLightDir);
        depth = hit.dist / MAX_DIST;
    } else {
        color = u.bgColor;
        alpha = u.bgAlpha;
    }

    // Gamma correction
    color = pow(color, vec3f(1.0 / 2.2));

    var output: FragmentOutput;
    output.color = vec4f(color, alpha);
    output.geo = vec4f(normal * 0.5 + 0.5, depth);
    return output;
}
`}},be=`# renderLit3d

Universal 3D volume raymarcher with advanced lighting controls, viewed in perspective through the program camera.

The volume occupies the unit cube from -1 to 1 on each axis in model space. \`orbitSpeed\` spins the volume about its local Y axis, \`rotation\` turns the model about X, then Y, then Z in degrees, and \`translation\` places it in world space. \`zoom\` scales the projected image about its centre against the program camera's field of view.

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| volumeSize | int | v64 | v16/v32/v64/v128 | Volume resolution (inherited from upstream) |
| shape | int | cube | cube/sphere | Bounding shape for the volume |
| threshold | float | 0.5 | 0-1 | Surface threshold |
| invert | boolean | false | - | Invert threshold |
| orbitSpeed | int | 1 | -5 to 5 | Volume rotation speed |
| rotation | vec3 | 8.110048, 0, 0 | 0-360 | Right-handed model rotation about X, then Y, then Z (degrees) |
| translation | vec3 | 0, 0, 1.464643 | -100 to 100 | Model translation in world units |
| zoom | float | 1.154701 | 0.01-100 | Scales the projected image about its centre |
| bgColor | color | 0,0,0 | - | Background color |
| bgAlpha | float | 1 | 0-1 | Background alpha |

### Lighting Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| lightDirection | vec3 | 0.408248, 0.288978, 0.865924 | - | Direction of the light source in world space |
| diffuseColor | color | 1.0,1.0,1.0 | - | Color of diffuse lighting |
| diffuseIntensity | float | 0.7 | 0-2 | Intensity of diffuse lighting |
| specularColor | color | 1.0,1.0,1.0 | - | Color of specular highlights |
| specularIntensity | float | 0.3 | 0-2 | Intensity of specular highlights |
| shininess | int | 32 | 1-256 | Specular shininess (higher = tighter highlights) |
| ambientColor | color | 0.1,0.1,0.1 | - | Ambient light color |
| rimIntensity | float | 0.15 | 0-1 | Intensity of rim/fresnel lighting |
| rimPower | float | 3.0 | 0.5-8 | Rim lighting falloff power |

## Notes

This effect extends \`render3d\` with full lighting controls and renders through the program camera, allowing you to fine-tune:

- **Diffuse lighting**: Lambertian shading based on surface normal and light direction
- **Specular lighting**: Blinn-Phong highlights for shiny surfaces
- **Ambient lighting**: Base illumination for shadowed areas
- **Rim lighting**: Fresnel-based edge glow effect

### Bounding Shapes

- **cube**: Classic box-bounded volume (default)
- **sphere**: Spherical boundary for organic shapes

### Usage Examples

\`\`\`
// Basic lit 3D noise
noise3d().renderLit3d().write(o0)

// Spherical bounding for organic look
cell3d().renderLit3d(shape: sphere, shininess: 128).write(o0)

// Cube bounds with a lower surface threshold
fractal3d().renderLit3d(shape: cube, threshold: 0.3).write(o0)

// Dramatic rim lighting
fractal3d().renderLit3d(rimIntensity: 0.5, rimPower: 2.0, ambientColor: [0.05, 0.05, 0.1]).write(o0)

// Colored lighting
shape3d().renderLit3d(diffuseColor: [1.0, 0.8, 0.6], specularColor: [1.0, 0.9, 0.8]).write(o0)
\`\`\`

The volumeSize parameter is automatically inherited from the upstream 3D effect.

## Usage

\`\`\`
search synth, filter, render

renderLit3d()
  .write(o0)

render(o0)
\`\`\`
`;if(w&&Object.keys(ge).length>0){w.shaders||(w.shaders={});for(let[n,t]of Object.entries(ge))w.shaders[n]={...t}}w&&be&&(w.help=be);var ln="render/renderLit3d",cn="render",un="renderLit3d",pn=w;export{pn as default,ln as effectId,un as effectName,be as help,cn as namespace};
