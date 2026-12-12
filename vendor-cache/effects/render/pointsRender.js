/* render/pointsRender */
var _=class{constructor(n={}){this.state={},this.uniforms={};let e=n&&typeof n=="object"?n:{};e.name&&(this.name=e.name),e.namespace&&(this.namespace=e.namespace),e.func&&(this.func=e.func),e.description&&(this.description=e.description),e.tags&&(this.tags=e.tags),e.globals&&(this.globals=e.globals),e.passes&&(this.passes=e.passes),e.textures&&(this.textures=e.textures),e.textures3d&&(this.textures3d=e.textures3d),e.shaders&&(this.shaders=e.shaders),e.externalTexture&&(this.externalTexture=e.externalTexture),e.externalMesh&&(this.externalMesh=e.externalMesh),e.builtinMeshes&&(this.builtinMeshes=e.builtinMeshes),e.outputTex&&(this.outputTex=e.outputTex),e.outputTex3d&&(this.outputTex3d=e.outputTex3d),e.outputGeo&&(this.outputGeo=e.outputGeo),e.outputXyz&&(this.outputXyz=e.outputXyz),e.outputVel&&(this.outputVel=e.outputVel),e.outputRgba&&(this.outputRgba=e.outputRgba),e.cooperatingGroups&&(this.cooperatingGroups=e.cooperatingGroups),e.uniformLayout&&(this.uniformLayout=e.uniformLayout),e.uniformLayouts&&(this.uniformLayouts=e.uniformLayouts),e.paramAliases&&(this.paramAliases=e.paramAliases),e.openCategories&&(this.openCategories=e.openCategories),e.defaultProgram&&(this.defaultProgram=e.defaultProgram),e.hidden&&(this.hidden=!0),e.deprecatedBy&&(this.deprecatedBy=e.deprecatedBy),e.tiling!==void 0&&(this.tiling=e.tiling),e.tilingReason!==void 0&&(this.tilingReason=e.tilingReason),e.samplingRadius!==void 0&&(this.samplingRadius=e.samplingRadius),e.loopLevel!==void 0&&(this.loopLevel=e.loopLevel),typeof e.starter=="boolean"&&Object.defineProperty(this,"starter",{value:e.starter,writable:!0,configurable:!0,enumerable:!1}),e.onInit&&(this._configOnInit=e.onInit),e.onUpdate&&(this._configOnUpdate=e.onUpdate),e.onDestroy&&(this._configOnDestroy=e.onDestroy),e.asyncInit&&(this._configAsyncInit=e.asyncInit)}onInit(){this._configOnInit&&this._configOnInit.call(this)}onUpdate(n){return this._configOnUpdate?this._configOnUpdate.call(this,n):{}}onDestroy(){this._configOnDestroy&&this._configOnDestroy.call(this)}asyncInit(n){return this._configAsyncInit?this._configAsyncInit.call(this,n):Promise.resolve()}};var N=Object.freeze(["float","int","boolean","vec2","vec3","vec4","mat3","color","surface","volume","geometry","member","palette","button","string"]);var q=Object.freeze(["name","namespace","func","description","feature","tags","loopLevel","globals","passes","textures","textures3d","shaders","uniformLayout","uniformLayouts","paramAliases","openCategories","defaultProgram","hidden","deprecatedBy","externalTexture","externalMesh","builtinMeshes","outputTex","outputTex3d","outputGeo","outputXyz","outputVel","outputRgba","cooperatingGroups","tiling","tilingReason","samplingRadius","state","uniforms","onInit","onUpdate","onDestroy","asyncInit"]),H=Object.freeze(["onInit","onUpdate","onDestroy","asyncInit"]);var Z=Object.freeze(["capabilities","includes"]);var W="^[A-Za-z_][A-Za-z0-9_]*$",J="^[a-z][a-z0-9-]*/[a-z][a-z0-9-]*$";var C=Object.freeze(["parameters","textures"]),Q=Object.freeze(["id","version","description","options","bindings","dependencies","uploadOrientation","methods"]),ee=Object.freeze(["type","description","enum","minimum","maximum","required","properties","items"]),Y=Object.freeze(["number","integer","string","boolean","object","array"]),te=Object.freeze(["description","types","required"]),L=Object.freeze(["parameters","resources"]),k=Object.freeze(["flipY","none"]),U=Object.freeze([...Object.getOwnPropertyNames(Object.prototype),"prototype"]);var ve=new RegExp(J),A=new RegExp(W),xe=new Set([...H,...q,...Z,...U,"starter"]),Oe=/^\s*(async\s+)?function\b|^\s*(async\s*)?\([^)]*\)\s*=>|^\s*(async\s+)?[A-Za-z_$][\w$]*\s*=>/,we=new Set(["number","integer"]);function h(t){return t!==null&&typeof t=="object"&&!Array.isArray(t)}function a(t,n,e){return{code:t,path:n,message:e}}function ie(t){try{let n=t!==null&&(typeof t=="object"||typeof t=="function")?t.message:void 0;if(typeof n=="string"&&n.length>0)return n;if(n!=null)return String(n)}catch{}try{return String(t)}catch{try{return Object.prototype.toString.call(t)}catch{return"unformattable error"}}}function D(t,n){return t?`${t}.${n}`:String(n)}var ne=64;function oe(t,n,e,r={copies:new Map,heights:new Map,open:new Set},i=0){if(t===null||typeof t=="boolean")return t;if(typeof t=="string"){if(Oe.test(t)){e.push(a("function-string",n,`${n||"the descriptor"} holds function source; a descriptor holds data only`));return}return t}if(typeof t=="number"){if(Number.isFinite(t))return t;e.push(a("invalid-value",n,`${n||"the descriptor"} is not a finite number`));return}if(typeof t=="function"){e.push(a("function-value",n,`${n||"the descriptor"} is a function; a descriptor holds data only`));return}if(typeof t!="object"){e.push(a("invalid-value",n,`${n||"the descriptor"} is a ${typeof t}, which is not JSON data`));return}try{return $e(t,n,e,r,i)}catch(o){r.open.delete(t),e.push(a("invalid-value",n,`${n||"the descriptor"} could not be read: ${ie(o)}`));return}}function Ee(t,n){return t!==null&&typeof t=="object"?n.heights.get(t)??0:0}function $e(t,n,e,r,i){let o=Object.getPrototypeOf(t),s=Array.isArray(t);if(!s&&o!==Object.prototype&&o!==null){e.push(a("invalid-value",n,`${n||"the descriptor"} is not a plain object`));return}if(r.open.has(t)){e.push(a("invalid-value",n,`${n||"the descriptor"} refers to itself`));return}let c=r.copies.has(t)?r.heights.get(t):0;if(i+c>=ne){e.push(a("too-deep",n,`${n||"the descriptor"} nests deeper than ${ne} levels`));return}if(r.copies.has(t))return r.copies.get(t);r.open.add(t);let l=s?[]:{},p=Reflect.ownKeys(t);if(s){let f=p.filter(y=>y!=="length");if(f.length!==t.length||f.some((y,O)=>y!==String(O))){e.push(a("invalid-value",n,`${n||"the descriptor"} is an array with a hole or a key that is not an index`)),r.open.delete(t);return}}for(let f of p){if(typeof f=="symbol"){e.push(a("invalid-value",n,`${n||"the descriptor"} has a symbol key, which is not JSON data`));continue}if(s&&f==="length")continue;let y=D(n,f);if(U.includes(f)){e.push(a("reserved-key",y,`${y} uses the reserved key ${f}`));continue}let O=Object.getOwnPropertyDescriptor(t,f);if(!("value"in O)){e.push(a("accessor-value",y,`${y} is an accessor; a descriptor holds data only`));continue}let E=oe(O.value,y,e,r,i+1);E!==void 0&&(l[f]=E)}r.open.delete(t);let u=0;for(let f of Object.values(l))f!==null&&typeof f=="object"&&(u=Math.max(u,1+Ee(f,r)));return r.copies.set(t,l),r.heights.set(t,u),r.heights.set(l,u),l}function z(t,n=new Map){if(Array.isArray(t)){if(n.has(t))return`<Circular:${n.get(t)}>`;n.set(t,n.size);try{return`[${t.map(e=>z(e,n)).join(",")}]`}finally{n.delete(t)}}if(h(t)){if(n.has(t))return`<Circular:${n.get(t)}>`;n.set(t,n.size);try{return`{${Object.keys(t).sort().map(e=>`${JSON.stringify(e)}:${z(t[e],n)}`).join(",")}}`}finally{n.delete(t)}}return typeof t=="bigint"?`<BigInt:${t.toString()}>`:JSON.stringify(t)}function S(t,n,e,r,i){for(let o of Object.keys(t))n.includes(o)||r.push(a("unknown-field",D(e,o),`${D(e,o)} is not a field of ${i}`))}function re(t,n){switch(n){case"integer":return Number.isInteger(t);case"number":return typeof t=="number"&&Number.isFinite(t);case"string":return typeof t=="string";case"boolean":return typeof t=="boolean";case"object":return h(t);case"array":return Array.isArray(t);default:return!1}}function B(t,n,e){if(!h(t)){e.push(a("invalid-value",n,`${n} must be an option schema object`));return}S(t,ee,n,e,"an option schema");let r=Y.includes(t.type);r||e.push(a("invalid-value",`${n}.type`,`${n}.type must be one of ${Y.join(", ")}`));for(let i of["minimum","maximum"])t[i]!==void 0&&(we.has(t.type)?typeof t[i]!="number"&&e.push(a("invalid-value",`${n}.${i}`,`${n}.${i} must be a number`)):e.push(a("invalid-value",`${n}.${i}`,`${n}.${i} belongs to a number or integer option`)));if(typeof t.minimum=="number"&&typeof t.maximum=="number"&&t.minimum>t.maximum&&e.push(a("invalid-value",`${n}.minimum`,`${n}.minimum is greater than its maximum`)),t.required!==void 0&&typeof t.required!="boolean"&&e.push(a("invalid-value",`${n}.required`,`${n}.required must be true or false`)),t.description!==void 0&&typeof t.description!="string"&&e.push(a("invalid-value",`${n}.description`,`${n}.description must be a string`)),t.enum!==void 0&&(!Array.isArray(t.enum)||t.enum.length===0?e.push(a("invalid-value",`${n}.enum`,`${n}.enum must be a non-empty list of values`)):r&&t.enum.forEach((i,o)=>{re(i,t.type)||e.push(a("invalid-value",`${n}.enum.${o}`,`${n}.enum.${o} is not a ${t.type}`))})),t.properties!==void 0)if(t.type!=="object"||!h(t.properties))e.push(a("invalid-value",`${n}.properties`,`${n}.properties belongs to an object option, as an object of option schemas`));else for(let[i,o]of Object.entries(t.properties))A.test(i)||e.push(a("invalid-name",`${n}.properties.${i}`,`${n}.properties.${i}: an option name is an identifier`)),B(o,`${n}.properties.${i}`,e);t.items!==void 0&&(t.type!=="array"?e.push(a("invalid-value",`${n}.items`,`${n}.items belongs to an array option`)):B(t.items,`${n}.items`,e))}function Te(t,n){(typeof t.id!="string"||!ve.test(t.id))&&n.push(a("invalid-value","id","id must be <owner>/<name>, in lower case letters, digits and hyphens")),(!Number.isInteger(t.version)||t.version<1)&&n.push(a("invalid-value","version","version must be a positive integer, the contract version"))}function _e(t,n){if(t!==void 0){if(!h(t)){n.push(a("invalid-value","bindings","bindings must be an object of binding kinds"));return}S(t,C,"bindings",n,"descriptor bindings");for(let e of C){let r=t[e];if(r!==void 0){if(!h(r)){n.push(a("invalid-value",`bindings.${e}`,`bindings.${e} must map role names to slots`));continue}for(let[i,o]of Object.entries(r)){let s=`bindings.${e}.${i}`;if(A.test(i)||n.push(a("invalid-name",s,`${s}: a role name is an identifier`)),!h(o)){n.push(a("invalid-value",s,`${s} must be a slot object`));continue}S(o,te,s,n,"a binding slot"),o.types!==void 0&&(e!=="parameters"||!Array.isArray(o.types)||o.types.length===0||o.types.some(c=>!N.includes(c)))&&n.push(a("invalid-value",`${s}.types`,`${s}.types is a non-empty list of global types (${N.join(", ")}), for a parameter role`)),o.required!==void 0&&typeof o.required!="boolean"&&n.push(a("invalid-value",`${s}.required`,`${s}.required must be true or false`)),o.description!==void 0&&typeof o.description!="string"&&n.push(a("invalid-value",`${s}.description`,`${s}.description must be a string`))}}}}}function se(t,n,e,r){if(!Array.isArray(t)){e.push(a("invalid-value",n,`${n} must be a list of names`));return}let i=new Set;t.forEach((o,s)=>{if(i.has(o)){e.push(a("duplicate-name",`${n}.${s}`,`${n}.${s}: ${JSON.stringify(o)} is listed twice`));return}i.add(o),r(o,`${n}.${s}`)})}function ze(t,n){let e=t.dependencies;if(e===void 0)return;if(!h(e)){n.push(a("invalid-value","dependencies","dependencies must be an object of dependency kinds"));return}S(e,L,"dependencies",n,"descriptor dependencies");let r={parameters:h(t.bindings?.parameters)?Object.keys(t.bindings.parameters):[],resources:h(t.bindings?.textures)?Object.keys(t.bindings.textures):[]};for(let i of L)e[i]!==void 0&&se(e[i],`dependencies.${i}`,n,(o,s)=>{r[i].includes(o)||n.push(a("unknown-binding",s,`${s}: ${JSON.stringify(o)} is not a ${i==="parameters"?"parameter":"texture"} role of bindings`))})}function V(t){let n=[],e;try{e=oe(t,"",n)}catch(i){return{descriptor:null,diagnostics:[a("invalid-value","",`the descriptor could not be read: ${ie(i)}`)]}}if(n.length>0)return{descriptor:null,diagnostics:n};if(!h(e))return{descriptor:null,diagnostics:[a("invalid-value","","a capability descriptor is an object")]};if(S(e,Q,"",n,"a capability descriptor"),Te(e,n),e.description!==void 0&&typeof e.description!="string"&&n.push(a("invalid-value","description","description must be a string")),e.options!==void 0)if(!h(e.options))n.push(a("invalid-value","options","options must be an object of option schemas"));else for(let[i,o]of Object.entries(e.options))A.test(i)||n.push(a("invalid-name",`options.${i}`,`options.${i}: an option name is an identifier`)),B(o,`options.${i}`,n);_e(e.bindings,n),ze(e,n);let r=h(e.bindings?.textures)&&Object.keys(e.bindings.textures).length>0;return(e.uploadOrientation!==void 0||r)&&(k.includes(e.uploadOrientation)||n.push(a("invalid-value","uploadOrientation",`uploadOrientation must be ${k.join(" or ")}; a descriptor that binds a texture states it`))),e.methods!==void 0&&se(e.methods,"methods",n,(i,o)=>{(typeof i!="string"||!A.test(i)||xe.has(i)||i.startsWith("_"))&&n.push(a("invalid-name",o,`${o}: a method name is an identifier that is not private (no leading underscore), a lifecycle hook or a field of an effect`))}),n.length>0?{descriptor:null,diagnostics:n}:{descriptor:e,diagnostics:n}}function je(t,n){return z(t)===z(n)}function Se(t,n="capabilityDescriptors"){let e=[],r=[],i=typeof n=="function"?n:s=>`${n}.${s}`;if(t==null)return{descriptors:e,diagnostics:r};if(!Array.isArray(t))return{descriptors:e,diagnostics:[a("invalid-value",typeof n=="string"?n:"","capability descriptors are a list")]};let o=[];return t.forEach((s,c)=>{let l=i(c),p=V(s);for(let f of p.diagnostics)r.push({...f,path:f.path?D(l,f.path):l});if(!p.descriptor)return;let u=e.findIndex(f=>f.id===p.descriptor.id&&f.version===p.descriptor.version);if(u>=0){je(e[u],p.descriptor)||r.push(a("conflicting-descriptor",l,`${l}: ${p.descriptor.id} version ${p.descriptor.version} differs from its descriptor at ${o[u]}`));return}e.push(p.descriptor),o.push(l)}),{descriptors:e,diagnostics:r}}function ae(t,n,e,r,i=new Set){if(!re(t,n.type)){r.push(a("invalid-option",e,`${e} must be ${n.type==="integer"||n.type==="object"||n.type==="array"?"an":"a"} ${n.type}`));return}if(n.enum&&!n.enum.some(o=>z(o)===z(t))&&r.push(a("invalid-option",e,`${e} must be one of ${n.enum.map(o=>JSON.stringify(o)).join(", ")}`)),n.minimum!==void 0&&t<n.minimum&&r.push(a("invalid-option",e,`${e} must be at least ${n.minimum}`)),n.maximum!==void 0&&t>n.maximum&&r.push(a("invalid-option",e,`${e} must be at most ${n.maximum}`)),n.type==="object"&&ce(t,n.properties??{},e,r,i),n.type==="array"&&n.items){if(i.has(t)){r.push(a("circular-value",e,`${e} references itself`));return}i.add(t);try{t.forEach((o,s)=>ae(o,n.items,`${e}.${s}`,r,i))}finally{i.delete(t)}}}function ce(t,n,e,r,i=new Set){if(i.has(t)){r.push(a("circular-value",e,`${e} references itself`));return}i.add(t);try{for(let o of Object.keys(t))Object.hasOwn(n,o)||r.push(a("unknown-option",`${e}.${o}`,`${e}.${o} is not an option of this capability`));for(let[o,s]of Object.entries(n))Object.hasOwn(t,o)?ae(t[o],s,`${e}.${o}`,r,i):s.required&&r.push(a("missing-option",`${e}.${o}`,`${e}.${o} is required by this capability`))}finally{i.delete(t)}}function Ie(t,n,e,r,i){for(let o of C){let s=n.bindings?.[o]??{},c=h(t.bindings?.[o])?t.bindings[o]:{};for(let[l,p]of Object.entries(c)){let u=`${r}.bindings.${o}.${l}`;if(!Object.hasOwn(s,l)){i.push(a("unknown-binding",u,`${u}: ${n.id} version ${n.version} has no ${o} role ${l}`));continue}let f=s[l].types,O=(h(e)&&Object.hasOwn(e,p)?e[p]:void 0)?.type;o==="parameters"&&f&&!f.includes(O)&&i.push(a("invalid-binding",u,`${u}: the role takes a ${f.join(" or ")} global, and ${p} is ${O}`))}for(let[l,p]of Object.entries(s))p.required&&!Object.hasOwn(c,l)&&i.push(a("missing-binding",`${r}.bindings.${o}.${l}`,`${r}.bindings.${o}.${l}: ${n.id} version ${n.version} needs this role bound`))}}function pe(t,n=[],e="capabilityDescriptors"){let r=Se(n,e),i=[...r.diagnostics],o=[];return(Array.isArray(t?.capabilities)?t.capabilities:[]).forEach((c,l)=>{let p=`capabilities.${l}`;if(!h(c)){i.push(a("invalid-value",p,`${p} must be a capability declaration object`));return}let u=r.descriptors.filter(y=>y.id===c.id),f=u.find(y=>y.version===c.version);if(!f){u.length>0?i.push(a("unsupported-capability-version",`${p}.version`,`${p}.version: ${c.id} is described for version ${u.map(y=>y.version).join(", ")}, not ${c.version}`)):o.push({id:c.id,version:c.version});return}ce(h(c.options)?c.options:{},f.options??{},`${p}.options`,i),Ie(c,f,t.globals,p,i)}),{diagnostics:i,complete:i.length===0&&o.length===0,unresolved:o,descriptors:r.descriptors}}function j(t,n,e){return{code:t,path:n,message:e}}function le(t){let n=new Error(`Portable capability: ${t.map(e=>e.path?`${e.message} (${e.path})`:e.message).join("; ")}`);return n.diagnostics=t,n}var K=(t,n)=>`${t}@${n}`;function Ce(){let t=new Map;return Object.freeze({register(n={}){let{id:e,version:r,descriptor:i,create:o}=n&&typeof n=="object"?n:{},s=V(i);if(!s.descriptor)throw le(s.diagnostics.map(p=>({...p,path:p.path?`descriptor.${p.path}`:"descriptor"})));let c=[];if((s.descriptor.id!==e||s.descriptor.version!==r)&&c.push(j("invalid-descriptor","descriptor",`the descriptor describes ${s.descriptor.id} version ${s.descriptor.version}, not ${e} version ${r}`)),typeof o!="function"&&c.push(j("invalid-provider","create","create must be a function")),t.has(K(e,r))&&c.push(j("duplicate-provider","id",`a provider of ${e} version ${r} is already registered`)),c.length>0)throw le(c);let l=Object.freeze({id:e,version:r,descriptor:Object.freeze(s.descriptor),create:o});return t.set(K(e,r),l),l},get(n,e){return t.get(K(n,e))??null},versions(n){return[...t.values()].filter(e=>e.id===n).map(e=>e.version)},list(){return[...t.values()].map(({id:n,version:e,descriptor:r})=>({id:n,version:e,descriptor:r}))}})}var $=Ce();function ue(t,n=$){let e=n??$;if(typeof e!="object"||typeof e.get!="function")throw new TypeError("resolvePortableCapabilities requires a capability registry");let r=Array.isArray(t?.capabilities)?t.capabilities:[],i=[],o=[];return r.forEach((s,c)=>{if(!s||typeof s!="object"){o.push(j("invalid-capability",`capabilities.${c}`,"capability declaration must be an object"));return}let l=e.get(s.id,s.version);if(l){i.push({declaration:s,provider:l});return}let p=typeof e.versions=="function"?e.versions(s.id):[];o.push(p.length>0?j("incompatible-provider",`capabilities.${c}.version`,`${s.id} is provided for version ${p.join(", ")}, not ${s.version}`):j("missing-provider",`capabilities.${c}`,`no provider is registered for capability ${s.id} version ${s.version}`))}),o.length===0&&o.push(...pe(t,i.map(s=>s.provider.descriptor)).diagnostics),{resolved:o.length===0?i:[],diagnostics:o}}var Ae=new WeakMap;function fe(t,{dependencies:n,resources:e=[]}){Ae.set(t,Object.freeze({dependencies:Object.freeze([...n]),resources:Object.freeze([...e])}))}function de(t,n){if(!t||typeof t!="object")throw new TypeError("providerContext requires an asyncInit context object");let e=n&&typeof n=="object"?n.uploadOrientation??"flipY":"flipY";return{...t,updateTexture:(r,i)=>t.updateTexture(r,i,{orientation:e})}}function me(t,n){let e=Array.isArray(n?.dependencies?.parameters)?n.dependencies.parameters:[],r=t?.bindings?.parameters&&typeof t.bindings.parameters=="object"?t.bindings.parameters:{};return e.filter(i=>Object.hasOwn(r,i)).map(i=>r[i])}function ye(t,n){let e=Array.isArray(n?.dependencies?.resources)?n.dependencies.resources:[],r=t?.bindings?.textures&&typeof t.bindings.textures=="object"?t.bindings.textures:{};return e.filter(i=>Object.hasOwn(r,i)).map(i=>r[i])}var De=new WeakMap;var We=Object.freeze({catalog:!0}),Re=["onInit","onUpdate","asyncInit","onDestroy"];function Pe(t){if(typeof t=="string")return t;if(typeof t=="symbol")return t.toString();try{return String(t)}catch{try{let n=JSON.stringify(t);if(typeof n=="string")return n}catch{}try{return Object.prototype.toString.call(t)}catch{return"[unformattable]"}}}function Me(t){let n=t;try{t!=null&&t.message!==void 0&&(n=t.message)}catch{n=t}return Pe(n)}function R(t){let n=new Error(`Portable effect: ${t.map(e=>e.path?`${e.message} (${e.path})`:e.message).join("; ")}`);return n.diagnostics=t,n}function Ne(t,n,e){let r=`capabilities.${e}`,i=`${n.id} version ${n.version}`;if(t===null||typeof t!="object"||Array.isArray(t))return[{code:"invalid-provider",path:r,message:`the provider of ${i} returned no lifecycle object`}];let o=[];for(let u of Re)t[u]!==void 0&&typeof t[u]!="function"&&o.push({code:"invalid-provider",path:r,message:`the provider of ${i} gave a ${u} that is not a function`});let s=Array.isArray(n.descriptor?.methods)?n.descriptor.methods:[],c=t.methods!==void 0,l=c&&t.methods!==null&&typeof t.methods=="object"&&!Array.isArray(t.methods)?t.methods:null;c&&!l&&o.push({code:"invalid-provider",path:r,message:`the provider of ${i} gave methods that is not an object`});let p=l?Object.keys(l):[];for(let u of s)typeof l?.[u]!="function"&&o.push({code:"invalid-provider",path:r,message:`the provider of ${i} does not give the method ${u} that its descriptor names`});for(let u of p)s.includes(u)||o.push({code:"invalid-provider",path:r,message:`the provider of ${i} gives a method ${u} that its descriptor does not name`});return o}function he(t){let{fields:n,hooks:e,methods:r,attach:i}=Ye(t,{capabilities:$,host:{},recordEmptyUse:!1});return{fields:n,hooks:e,methods:r,attach:i}}function Ye(t,{capabilities:n,host:e,recordEmptyUse:r}){let{resolved:i,diagnostics:o}=ue(t,n);if(o.length>0)throw R(o);let s=[],c=[];try{i.forEach(({declaration:m,provider:d},g)=>{let b=new AbortController;s.push(b);let x=Object.fromEntries(Object.entries(m.bindings?.parameters??{}).map(([M,X])=>[M,t.globals?.[X]?.uniform??X])),v=d.create({options:structuredClone(m.options??{}),bindings:structuredClone(m.bindings??{}),uniforms:x,host:e,signal:b.signal}),T=Ne(v,d,g);if(T.length>0)throw R(T);c.push(v)})}catch(m){for(let b of s)b.abort();let d=!1;try{d=!!m?.diagnostics}catch{d=!1}if(d)throw m;let g=Me(m);throw R([{code:"failed-provider",path:`capabilities.${c.length}`,message:`a provider failed to create its lifecycle: ${g}`}])}let l=m=>c.some(d=>typeof d[m]=="function"),p={...t};delete p.capabilities,delete p.includes,delete p.starter;let u={};l("onInit")&&(u.onInit=function(){for(let d of c)d.onInit?.call(this)}),l("onUpdate")&&(u.onUpdate=function(d){let g={};for(let b of c){let x=b.onUpdate?.call(this,d);if(x&&typeof x=="object")for(let[v,T]of Object.entries(x))Object.defineProperty(g,v,{value:T,writable:!0,enumerable:!0,configurable:!0})}return g}),l("asyncInit")&&(u.asyncInit=async function(d){for(let[g,b]of c.entries()){if(g>0&&d.isCancelled())return;b.asyncInit&&await b.asyncInit.call(this,de(d,i[g].provider.descriptor))}}),l("onDestroy")&&(u.onDestroy=function(){for(let d of[...c].reverse())d.onDestroy?.call(this)});let f={},y=new Map,O=[],E;try{let m=new _({...p,...u});if(c.forEach((b,x)=>{for(let v of Object.keys(b.methods??{}))if(v.startsWith("_")||v in m)O.push({code:"invalid-provider",path:`capabilities.${x}`,message:`the method ${v} would replace a member of the effect`});else if(y.has(v))O.push({code:"duplicate-method",path:`capabilities.${x}`,message:`the method ${v} is also added by capabilities.${y.get(v)}`});else{y.set(v,x);let T=b.methods[v];f[v]=function(...M){return T.apply(this,M)}}}),O.length>0)throw R(O);let d=[...new Set(i.flatMap(({declaration:b,provider:x})=>me(b,x.descriptor)))],g=[...new Set(i.flatMap(({declaration:b,provider:x})=>ye(b,x.descriptor)))];E=i.length>0&&(r||d.length||g.length)?{dependencies:d,resources:g}:null}catch(m){for(let d of s)d.abort();throw m}return{fields:p,hooks:u,methods:f,controllers:s,attach(m){for(let[d,g]of Object.entries(f))d in m||(m[d]=g);E&&fe(m,{dependencies:[...E.dependencies],resources:[...E.resources]}),De.set(m,s)}}}var I=Object.freeze({id:"noisemaker/program-camera",version:1,description:"Renderer-owned program camera matrices and view scalars in backend clip space",dependencies:{parameters:[],resources:[]},methods:[]}),Le=[["viewMatrix",16],["projectionMatrix",16],["inverseViewProjection",16],["viewPosition",3]],ke=["viewNear","viewFar","viewTanHalfFov","viewOrthoHeight"];function F(t){let n=new Error(`ERR_PORTABLE_EXECUTION_CAPABILITY: noisemaker/program-camera@1 requires renderer global ${t}`);throw n.code="ERR_PORTABLE_EXECUTION_CAPABILITY",n.capability=I.id,n.version=I.version,n.uniform=t,n}var P=Object.freeze({id:I.id,version:I.version,descriptor:I,create(){return{onUpdate(t){let n=t?.uniforms;for(let[e,r]of Le){let i=n?.[e];(!Array.isArray(i)&&!ArrayBuffer.isView(i)||i.length!==r)&&F(e);for(let o=0;o<r;o++)Number.isFinite(i[o])||F(e)}for(let e of ke)Number.isFinite(n?.[e])||F(e)}}}});$.get(P.id,P.version)||$.register(P);var G=he({name:"Points Render",namespace:"render",func:"pointsRender",description:"Blend agent trails with input for particle systems",tags:["agents"],globals:{density:{type:"float",default:50,min:0,max:100,uniform:"density",ui:{label:"density",control:"slider",category:"visual"}},intensity:{type:"float",default:75,min:0,max:100,uniform:"intensity",ui:{label:"trail intensity",control:"slider",category:"visual"}},inputIntensity:{type:"float",default:10.15,min:0,max:100,uniform:"inputIntensity",ui:{label:"input mix",control:"slider",category:"visual"}},viewMode:{type:"int",default:0,min:0,max:2,uniform:"viewMode",choices:{flat:0,ortho:1,perspective:2},ui:{label:"view",control:"dropdown",category:"view"}},rotation:{type:"vec3",default:[17.1887,0,0],uniform:"rotation",min:0,max:360,ui:{label:"rotation",control:"vector3",category:"view",enabledBy:"viewMode"}},translation:{type:"vec3",default:[0,0,0],uniform:"translation",min:-100,max:100,ui:{label:"translation",control:"vector3",category:"view",enabledBy:"viewMode"}},zoom:{type:"float",default:.8,uniform:"zoom",min:.01,max:100,step:.01,ui:{label:"zoom",control:"slider",category:"view",enabledBy:"viewMode"}},matteOpacity:{type:"float",default:1,min:0,max:1,randMin:.75,uniform:"matteOpacity",ui:{label:"bg opacity",control:"slider",category:"visual"}},stateSize:{type:"int",default:256,uniform:"stateSize",ui:{control:!1}}},passes:[{name:"diffuse",program:"diffuse",inputs:{trailTex:"global_points_trail"},uniforms:{intensity:"intensity"},outputs:{fragColor:"global_points_trail"}},{name:"copy",program:"copy",inputs:{sourceTex:"global_points_trail"},outputs:{fragColor:"global_points_trail"}},{name:"deposit_0",program:"deposit",drawMode:"points",count:"input",blend:!0,inputs:{xyzTex:"global_xyz",rgbaTex:"global_rgba"},uniforms:{density:"density",viewMode:"viewMode",rotation:"rotation",translation:"translation",zoom:"zoom"},outputs:{fragColor:"global_points_trail"},defines:{VIEW_MODE:0},conditions:{runIf:[{uniform:"viewMode",equals:0}]}},{name:"deposit_1",program:"deposit",drawMode:"points",count:"input",blend:!0,inputs:{xyzTex:"global_xyz",rgbaTex:"global_rgba"},uniforms:{density:"density",viewMode:"viewMode",rotation:"rotation",translation:"translation",zoom:"zoom"},outputs:{fragColor:"global_points_trail"},defines:{VIEW_MODE:1},conditions:{runIf:[{uniform:"viewMode",equals:1}]}},{name:"deposit_2",program:"deposit",drawMode:"points",count:"input",blend:!0,inputs:{xyzTex:"global_xyz",rgbaTex:"global_rgba"},uniforms:{density:"density",viewMode:"viewMode",rotation:"rotation",translation:"translation",zoom:"zoom"},outputs:{fragColor:"global_points_trail"},defines:{VIEW_MODE:2},conditions:{runIf:[{uniform:"viewMode",equals:2}]}},{name:"blend",program:"blend",inputs:{inputTex:"inputTex",trailTex:"global_points_trail"},uniforms:{inputIntensity:"inputIntensity",matteOpacity:"matteOpacity"},outputs:{fragColor:"outputTex"}}],textures:{global_points_trail:{width:"100%",height:"100%",format:"rgba16f"}},capabilities:[{id:"noisemaker/program-camera",version:1}],tiling:"none",tilingReason:"reads shared particle state buffers and scatters point primitives across the full frame",cooperatingGroups:[{group:"particles",role:"reader",resources:{global_xyz:"read",global_rgba:"read"}}]}),Ue=new class extends _{constructor(){super(),Object.assign(this,structuredClone(G.fields)),G.attach(this)}onUpdate(...t){return G.hooks.onUpdate.apply(this,t)}},w=Ue;var be={blend:{glsl:`#version 300 es
precision highp float;

uniform sampler2D inputTex;
uniform sampler2D trailTex;
uniform vec2 resolution;
uniform float inputIntensity;
uniform float matteOpacity;

out vec4 fragColor;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    
    vec4 inputColor = texture(inputTex, uv);
    vec4 trailColor = texture(trailTex, uv);
    
    // Additive blend: trail + scaled input
    // inputIntensity 0 = black, 100 = trail + full input
    float t = inputIntensity / 100.0;
    float matteAlpha = matteOpacity;
    
    // Trail presence based on max RGB channel
    float trailPresence = max(max(trailColor.r, trailColor.g), trailColor.b);
    
    // Background contribution is scaled by matte opacity (premultiplied)
    // Trail contribution is NOT affected by matte opacity
    vec3 rgb = trailColor.rgb + inputColor.rgb * t * matteAlpha;
    
    // Alpha: where trail exists, full opacity; elsewhere, matte opacity
    float alpha = max(trailPresence, matteAlpha);
    
    fragColor = clamp(vec4(rgb, alpha), 0.0, 1.0);
}
`,wgsl:`// Blend pass - combines input with accumulated trails

@group(0) @binding(0) var u_sampler : sampler;
@group(0) @binding(1) var inputTex : texture_2d<f32>;
@group(0) @binding(2) var trailTex : texture_2d<f32>;
@group(0) @binding(3) var<uniform> resolution : vec2<f32>;
@group(0) @binding(4) var<uniform> inputIntensity : f32;
@group(0) @binding(5) var<uniform> matteOpacity : f32;

@fragment
fn main(@builtin(position) position : vec4<f32>) -> @location(0) vec4<f32> {
    let size = max(resolution, vec2<f32>(1.0));
    var uv = position.xy / size;

    let inputColor = textureSample(inputTex, u_sampler, uv);
    let trailColor = textureSample(trailTex, u_sampler, uv);
    
    // Additive blend: trail + scaled input
    // inputIntensity 0 = black, 100 = trail + full input
    let t = inputIntensity / 100.0;
    let matteAlpha = matteOpacity;
    
    // Trail presence based on max RGB channel
    let trailPresence = max(max(trailColor.r, trailColor.g), trailColor.b);
    
    // Background contribution is scaled by matte opacity (premultiplied)
    // Trail contribution is NOT affected by matte opacity
    let rgb = trailColor.rgb + inputColor.rgb * t * matteAlpha;
    
    // Alpha: where trail exists, full opacity; elsewhere, matte opacity
    let alpha = max(trailPresence, matteAlpha);
    
    return clamp(vec4<f32>(rgb, alpha), vec4<f32>(0.0), vec4<f32>(1.0));
}
`},copy:{glsl:`#version 300 es
precision highp float;

// Copy Pass - Blit source to destination (for ping-pong correction)

uniform sampler2D sourceTex;
uniform vec2 resolution;

out vec4 fragColor;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    fragColor = texture(sourceTex, uv);
}
`,wgsl:`// Copy Pass - Blit source to destination (for ping-pong correction)
// Pass provides: sourceTex (binding 0), sampler (binding 1)
// No uniforms - use texture dimensions for resolution

@group(0) @binding(0) var sourceTex: texture_2d<f32>;
@group(0) @binding(1) var u_sampler: sampler;

@fragment
fn main(@builtin(position) position: vec4<f32>) -> @location(0) vec4<f32> {
    let dims = textureDimensions(sourceTex, 0);
    let uv = position.xy / vec2<f32>(f32(dims.x), f32(dims.y));
    return textureSample(sourceTex, u_sampler, uv);
}
`},deposit:{vertex:`#version 300 es
precision highp float;

// Deposit Vertex Shader - Scatter agents to trail texture

uniform sampler2D xyzTex;
uniform sampler2D rgbaTex;
uniform float density;

// 3D view: the content's own transform, read through the program camera
const int viewMode = VIEW_MODE;     // 0=flat, 1=orthographic, 2=perspective
uniform vec3 rotation;              // radians (the host converts the parameter's degrees), about the content's centre, X then Y then Z
uniform vec3 translation;           // world units
uniform float zoom;                 // image scale about its centre

// The program camera's view globals
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;
uniform float viewTanHalfFov;
uniform float viewOrthoHeight;
uniform float aspect;

out vec4 vColor;

// Rotate about X, then Y, then Z (R = Rz * Ry * Rx), angles in radians.
vec3 rotateXYZ(vec3 p, vec3 a) {
    p = vec3(p.x, p.y * cos(a.x) - p.z * sin(a.x), p.y * sin(a.x) + p.z * cos(a.x));
    p = vec3(p.x * cos(a.y) + p.z * sin(a.y), p.y, -p.x * sin(a.y) + p.z * cos(a.y));
    return vec3(p.x * cos(a.z) - p.y * sin(a.z), p.x * sin(a.z) + p.y * cos(a.z), p.z);
}

// A point of the full image, in normalized device coordinates, as this
// target's clip position. The program camera's projection maps the plane at
// view depth 1 onto the full image, so the result carries a tile's
// sub-frustum and the backend's clip conversion. Depth is 0: particles write
// none, and clip by their own distances.
vec4 imageToClip(vec2 ndc) {
    vec4 clip = projectionMatrix * vec4(ndc.x * aspect * viewTanHalfFov, ndc.y * viewTanHalfFov, -1.0, 1.0);
    return vec4(clip.xy, 0.0, clip.w);
}

void main() {
    // Get state size from xyz texture dimensions (inherited from pointsEmit)
    ivec2 texSize = textureSize(xyzTex, 0);
    int stateSize = texSize.x;
    int totalAgents = stateSize * stateSize;

    // Cull vertices beyond texture size
    if (gl_VertexID >= totalAgents) {
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        gl_PointSize = 0.0;
        vColor = vec4(0.0);
        return;
    }

    // Density-based culling
    float cullThreshold = density / 100.0;
    float particleRandom = fract(float(gl_VertexID) * 0.618033988749895);
    if (particleRandom > cullThreshold) {
        // Cull this particle by placing it off-screen
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        gl_PointSize = 0.0;
        vColor = vec4(0.0);
        return;
    }

    // Calculate UV for this agent
    int x = gl_VertexID % stateSize;
    int y = gl_VertexID / stateSize;

    // Read agent position and color
    vec4 pos = texelFetch(xyzTex, ivec2(x, y), 0);
    vec4 col = texelFetch(rgbaTex, ivec2(x, y), 0);

    // Check if agent is alive (pos.w >= 0.5 means alive)
    if (pos.w < 0.5) {
        gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
        gl_PointSize = 0.0;
        vColor = vec4(0.0);
        return;
    }

    vec2 ndc;

    if (viewMode == 0) {
        // 2D mode: positions are normalized 0..1 across the full image
        ndc = pos.xy * 2.0 - 1.0;
    } else {
        vec3 p = pos.xyz;

        // Detect if this is a 2D system (coords in 0-1) or 3D attractor (coords \xB140)
        // 2D systems have Z near 0 and XY in 0-1 range
        bool is2DSystem = viewMode == 1 && abs(p.z) < 1.0 && p.x >= 0.0 && p.x <= 1.0 && p.y >= 0.0 && p.y <= 1.0;

        if (is2DSystem) {
            // Center 2D coords around origin: 0-1 -> -0.5 to 0.5
            p.xy = p.xy - 0.5;
            p.z = 0.0;
        }

        // Content to world: agent units over 40, rotated about the content's
        // centre, then moved. Then into the program camera's view.
        vec3 world = rotateXYZ(p / 40.0, rotation) + translation;
        vec3 v = (viewMatrix * vec4(world, 1.0)).xyz;

        if (viewMode == 2) {
            // Perspective: cull at a view depth of 0.0025 world units, with no far plane.
            float depth = -v.z;
            if (depth <= 0.0025) {
                gl_Position = vec4(2.0, 2.0, 0.0, 1.0);
                gl_PointSize = 0.0;
                vColor = vec4(0.0);
                return;
            }
            ndc = v.xy / (depth * viewTanHalfFov * vec2(aspect, 1.0));
        } else {
            // Orthographic: aspect-correct, with the camera's height and no
            // near or far plane. A 2D system projects at 140 times its view
            // position, the close-up view it has always had.
            vec2 viewXY = is2DSystem ? v.xy * 140.0 : v.xy;
            ndc = 2.0 * viewXY / (viewOrthoHeight * vec2(aspect, 1.0));
        }
        ndc *= zoom;
    }

    gl_Position = imageToClip(ndc);
    gl_PointSize = 1.0;
    vColor = vec4(col.rgb, col.a);
}
`,fragment:`#version 300 es
precision highp float;

// Deposit Fragment Shader - Output agent color to trail

in vec4 vColor;
out vec4 fragColor;

void main() {
    fragColor = vColor;
}
`,wgsl:`// Deposit Shader - Scatter agents to trail texture

struct Uniforms {
    density: f32,
    // 3D view: the content's own transform, read through the program camera
    rotation: vec3<f32>,     // radians (the host converts the parameter's degrees), about the content's centre, X then Y then Z
    translation: vec3<f32>,  // world units
    zoom: f32,               // image scale about its centre
    // The program camera's view globals
    viewMatrix: mat4x4<f32>,
    projectionMatrix: mat4x4<f32>,
    viewTanHalfFov: f32,
    viewOrthoHeight: f32,
    aspect: f32,
};

struct VertexOutput {
    @builtin(position) position: vec4<f32>,
    @location(0) color: vec4<f32>,
};

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var xyzTex: texture_2d<f32>;
@group(0) @binding(2) var rgbaTex: texture_2d<f32>;

// Rotate about X, then Y, then Z (R = Rz * Ry * Rx), angles in radians.
fn rotateXYZ(q: vec3<f32>, a: vec3<f32>) -> vec3<f32> {
    var p = vec3<f32>(q.x, q.y * cos(a.x) - q.z * sin(a.x), q.y * sin(a.x) + q.z * cos(a.x));
    p = vec3<f32>(p.x * cos(a.y) + p.z * sin(a.y), p.y, -p.x * sin(a.y) + p.z * cos(a.y));
    return vec3<f32>(p.x * cos(a.z) - p.y * sin(a.z), p.x * sin(a.z) + p.y * cos(a.z), p.z);
}

// A point of the full image, in normalized device coordinates, as this
// target's clip position. The program camera's projection maps the plane at
// view depth 1 onto the full image, so the result carries a tile's
// sub-frustum and the backend's clip conversion. Depth is 0: particles write
// none, and clip by their own distances.
fn imageToClip(ndc: vec2<f32>) -> vec4<f32> {
    let clip = u.projectionMatrix * vec4<f32>(ndc.x * u.aspect * u.viewTanHalfFov, ndc.y * u.viewTanHalfFov, -1.0, 1.0);
    return vec4<f32>(clip.xy, 0.0, clip.w);
}

@vertex
fn vertexMain(@builtin(vertex_index) vertexIndex: u32) -> VertexOutput {
    var out: VertexOutput;

    // Get state size from xyz texture dimensions (inherited from pointsEmit)
    let texSize = textureDimensions(xyzTex, 0);
    let stateSize = i32(texSize.x);
    let totalAgents = stateSize * stateSize;

    // Cull vertices beyond texture size
    if (i32(vertexIndex) >= totalAgents) {
        out.position = vec4<f32>(2.0, 2.0, 0.0, 1.0);
        out.color = vec4<f32>(0.0);
        return out;
    }

    // Density-based culling
    let cullThreshold = u.density / 100.0;
    let particleRandom = fract(f32(vertexIndex) * 0.618033988749895);
    if (particleRandom > cullThreshold) {
        out.position = vec4<f32>(2.0, 2.0, 0.0, 1.0);
        out.color = vec4<f32>(0.0);
        return out;
    }

    // Calculate UV for this agent
    let x = i32(vertexIndex) % stateSize;
    let y = i32(vertexIndex) / stateSize;

    // Read agent position and color
    let pos = textureLoad(xyzTex, vec2<i32>(x, y), 0);
    let col = textureLoad(rgbaTex, vec2<i32>(x, y), 0);

    // Check if agent is alive (pos.w >= 0.5 means alive)
    if (pos.w < 0.5) {
        out.position = vec4<f32>(2.0, 2.0, 0.0, 1.0);
        out.color = vec4<f32>(0.0);
        return out;
    }

    var ndc: vec2<f32>;

    if (VIEW_MODE == 0) {
        // 2D mode: positions are normalized 0..1 across the full image
        ndc = pos.xy * 2.0 - 1.0;
    } else {
        var p = pos.xyz;

        // Detect if this is a 2D system (coords in 0-1) or 3D attractor (coords \xB140)
        // 2D systems have Z near 0 and XY in 0-1 range
        let is2DSystem = VIEW_MODE == 1 && abs(p.z) < 1.0 && p.x >= 0.0 && p.x <= 1.0 && p.y >= 0.0 && p.y <= 1.0;

        if (is2DSystem) {
            // Center 2D coords around origin: 0-1 -> -0.5 to 0.5
            p = vec3<f32>(p.x - 0.5, p.y - 0.5, 0.0);
        }

        // Content to world: agent units over 40, rotated about the content's
        // centre, then moved. Then into the program camera's view.
        let world = rotateXYZ(p / 40.0, u.rotation) + u.translation;
        let v = (u.viewMatrix * vec4<f32>(world, 1.0)).xyz;

        if (VIEW_MODE == 2) {
            // Perspective: cull at a view depth of 0.0025 world units, with no far plane.
            let depth = -v.z;
            if (depth <= 0.0025) {
                out.position = vec4<f32>(2.0, 2.0, 0.0, 1.0);
                out.color = vec4<f32>(0.0);
                return out;
            }
            ndc = v.xy / (depth * u.viewTanHalfFov * vec2<f32>(u.aspect, 1.0));
        } else {
            // Orthographic: aspect-correct, with the camera's height and no
            // near or far plane. A 2D system projects at 140 times its view
            // position, the close-up view it has always had.
            let viewXY = select(v.xy, v.xy * 140.0, is2DSystem);
            ndc = 2.0 * viewXY / (u.viewOrthoHeight * vec2<f32>(u.aspect, 1.0));
        }
        ndc = ndc * u.zoom;
    }

    out.position = imageToClip(ndc);
    out.color = vec4<f32>(col.rgb, col.a);
    return out;
}

@fragment
fn fragmentMain(in: VertexOutput) -> @location(0) vec4<f32> {
    return in.color;
}
`},diffuse:{glsl:`#version 300 es
precision highp float;

// Diffuse Pass - Decay existing trail (matches flow)

uniform sampler2D trailTex;
uniform vec2 resolution;
uniform float intensity;

out vec4 fragColor;

void main() {
    vec2 uv = gl_FragCoord.xy / resolution;
    
    // Sample the trail texture directly (no blur)
    vec4 trailColor = texture(trailTex, uv);
    
    // Apply intensity decay (persistence) - faithfully matches flow implementation
    // intensity=100 means no decay, intensity=0 means instant fade
    float decay = clamp(intensity / 100.0, 0.0, 1.0);
    fragColor = clamp(trailColor * decay, 0.0, 1.0);
}
`,wgsl:`// Diffuse Pass - Decay existing trail (matches flow)

struct Uniforms {
    resolution: vec2<f32>,
    intensity: f32,
};

@group(0) @binding(0) var<uniform> u: Uniforms;
@group(0) @binding(1) var trailTex: texture_2d<f32>;
@group(0) @binding(2) var trailSampler: sampler;

@fragment
fn main(@builtin(position) fragCoord: vec4<f32>) -> @location(0) vec4<f32> {
    let uv = fragCoord.xy / u.resolution;
    
    // Sample the trail texture directly (no blur)
    let trailColor = textureSample(trailTex, trailSampler, uv);
    
    // Apply intensity decay (persistence) - faithfully matches flow implementation
    // intensity=100 means no decay, intensity=0 means instant fade
    let decay = clamp(u.intensity / 100.0, 0.0, 1.0);
    return clamp(trailColor * decay, vec4<f32>(0.0), vec4<f32>(1.0));
}
`}},ge=`# pointsRender

Accumulate agent trails and blend with input for particle systems

## Description

Renders each agent as a single point with trail accumulation over time.

## Parameters

| Parameter | Type | Default | Range | Description |
|-----------|------|---------|-------|-------------|
| density | float | 50 | 0-100 | Density |
| intensity | float | 75 | 0-100 | Trail intensity |
| inputIntensity | float | 10.15 | 0-100 | Input intensity |
| viewMode | int | flat | flat/ortho/perspective | View |
| rotation | vec3 | 17.1887, 0, 0 | 0-360 per component | Turns the content about its centre, in degrees, X then Y then Z |
| translation | vec3 | 0, 0, 0 | -100-100 per component | Moves the turned content, in world units |
| zoom | float | 0.8 | 0.01-100 | Scales the projected image about its centre |
| matteOpacity | float | 1 | 0-1 | Background opacity |
| stateSize | int | 256 | - | Particle state texture size, inherited from upstream pointsEmit (no UI control) |

The orthographic and perspective modes show the content through the program's camera, which \`camera(\u2026)\` declares (or the scene's \`camera()\` node), and which \`pointsBillboardRender\` and the other 3D renderers share. Agent positions map to world units by dividing by 40, so an attractor's \xB140 units span \xB11 world units. \`rotation\` and \`translation\` place the content in the world; the camera's \`fov\` sets the perspective view and its \`height\` the orthographic one. Perspective clips points at or behind a view depth of 0.0025 world units, with no far plane; orthographic is aspect-correct and has no near or far plane. A 2D system (agent positions in 0..1) in orthographic mode projects at 140 times its view position. Each agent remains one pixel. Flat mode ignores \`rotation\`, \`translation\`, \`zoom\` and the camera, and in a tiled export it takes the tile as an image offset.

## Usage

\`\`\`
search points, synth, render

noise()
  .pointsEmit()
  .physical()
  .pointsRender()
  .write(o0)

render(o0)
\`\`\`
`;if(w&&Object.keys(be).length>0){w.shaders||(w.shaders={});for(let[t,n]of Object.entries(be))w.shaders[t]={...n}}w&&ge&&(w.help=ge);var at="render/pointsRender",ct="render",pt="pointsRender",lt=w;export{lt as default,at as effectId,pt as effectName,ge as help,ct as namespace};
