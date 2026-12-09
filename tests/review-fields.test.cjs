const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const filename=path.join(__dirname,'../src/utils/reviewFields.ts'),compiled=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,mod={exports:{}};new Function('require','exports','module',compiled)(require,mod.exports,mod);
const {cacheableReview,reviewFieldLabel,isReviewPhoto}=mod.exports;
const photo='data:image/jpeg;base64,'+'A'.repeat(500000),source={values:{houseFrontPhotoUrl:photo,childrenCount:0},media:{houseFrontPhotoUrl:{present:true}},review:{proposal:{changes:{houseFrontPhotoUrl:photo,childrenCount:2},explanation:'Captured evidence'}}};
const cached=cacheableReview(source);assert.equal(cached.values.houseFrontPhotoUrl,null);assert.equal(cached.values.childrenCount,0);assert.equal(cached.review.proposal.changes.childrenCount,2);assert.equal(cached.media.houseFrontPhotoUrl.present,true);assert.equal(source.values.houseFrontPhotoUrl,photo);assert.equal(cached.review.proposal.explanation,source.review.proposal.explanation);assert.ok(JSON.stringify(cached).length<1000);
assert.equal(reviewFieldLabel('houseFrontPhotoUrl'),'House front capture');assert.equal(reviewFieldLabel('farmCapture'),'Capture a farm');assert.ok(isReviewPhoto('headPhotoUrl'));assert.ok(!isReviewPhoto('farmCapture'));
console.log('PASS correction caches retain field values and evidence status without duplicating inline photos');
async function transport(){
 const file=path.join(__dirname,'../src/services/enrollmentReviewService.ts'),code=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,esModuleInterop:true}}).outputText,module={exports:{}},calls=[];
 const user={uid:'isolated-user',getIdToken:async()=> 'isolated-token'},auth={currentUser:user};
 const fakeRequire=name=>name==='@react-native-async-storage/async-storage'?{setItem:async()=>{throw Error('Device cache unavailable');}}:name==='../config/api'?{BASE_URL:'https://example.invalid'}:name==='./firebase'?{auth}:name==='../utils/reviewFields'?mod.exports:require(name);
 new Function('require','exports','module',code)(fakeRequire,module.exports,module);const prior=global.fetch;global.fetch=async(url,options)=>{calls.push({url,options});return {ok:true,json:async()=>source};};
 try{const response=await module.exports.reviewRequest({entity:'household',recordId:'isolated-record'});assert.equal(response,source);assert.equal(calls[0].options.headers.Authorization,'Bearer isolated-token');assert.ok(calls[0].url.startsWith('https://example.invalid/api/mobile/enrollment-reviews?'));console.log('PASS a failed device cache does not block successful authenticated FIMS responses');}finally{global.fetch=prior;}
}
transport().catch(e=>{console.error(e);process.exitCode=1;});
