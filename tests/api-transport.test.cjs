const fs=require('fs'),path=require('path'),vm=require('vm'),assert=require('node:assert/strict'),ts=require('typescript');
const root=path.resolve(__dirname,'..');
const auth={currentUser:{getIdToken:async()=> 'fixture-token'}};
const config={BASE_URL:'https://fims.example.invalid',ENDPOINTS:{CORRECTION_FARMERS:'/api/mobile/correction/farmers',MOBILE_SURVEYS:'/api/mobile/surveys',MOBILE_SURVEY_FARMERS:'/api/mobile/surveys/farmers',AGRIBUSINESS_MOBILE:'/api/mobile/agribusiness',EXTRACT_KYB:'/api/mobile/ai/extract-kyb'}};
let calls=[],response={ok:true,status:200,data:{id:'fixture-response'}};
function load(file){const module={exports:{}};const code=ts.transpileModule(fs.readFileSync(path.join(root,file),'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;vm.runInNewContext(code,{module,exports:module.exports,URLSearchParams,AbortController,setTimeout,clearTimeout,console:{error(){},log(){},warn(){}},require:id=>{if(id==='./firebase')return{auth};if(id==='./offlineCacheService')return{offlineCacheService:{}};if(id==='../config/api')return{default:config,__esModule:true};throw Error('Unexpected module '+id);},fetch:async(url,options={})=>{calls.push({url,options});return{ok:response.ok,status:response.status,json:async()=>response.data,text:async()=>JSON.stringify(response.data)};}},{filename:file});return module.exports;}
async function expectRequest(run,path,method='GET',body){calls=[];await run();assert.equal(calls.length,1);const call=calls[0];assert.equal(call.url,config.BASE_URL+path);assert.equal(call.options.method||'GET',method);assert.equal(call.options.headers.Authorization,'Bearer fixture-token');if(body)assert.deepEqual(JSON.parse(call.options.body),body);}
(async()=>{
const c=load('src/services/correctionService.ts').correctionService;
await expectRequest(()=>c.getFarmer('fixture-farmer'),'/api/mobile/correction/farmers/fixture-farmer');
await expectRequest(()=>c.updateFarmer('fixture-farmer',{firstName:'Fictional'}),'/api/mobile/correction/farmers/fixture-farmer','PATCH',{firstName:'Fictional'});
await expectRequest(()=>c.updateFarm('fixture-farm',{farmName:'Fictional'}),'/api/mobile/correction/farms/fixture-farm','PATCH',{farmName:'Fictional'});
await expectRequest(()=>c.updateReferees('fixture-farmer',[{type:'delete',refereeId:'fixture-referee'}]),'/api/mobile/correction/farmers/fixture-farmer/referees','POST',{ops:[{type:'delete',refereeId:'fixture-referee'}]});
const s=load('src/services/surveyService.ts').surveyService;
await expectRequest(()=>s.getActiveSurveys(),'/api/mobile/surveys');
await expectRequest(()=>s.checkCompletion('fixture-survey','fixture-farmer'),'/api/mobile/surveys/fixture-survey/responses?farmerId=fixture-farmer');
const answers=[{questionId:'fixture-question',answerText:'Fictional answer',selectedOptionIds:[]}];
await expectRequest(()=>s.submitResponse('fixture-survey','fixture-farmer',answers),'/api/mobile/surveys/fixture-survey/responses','POST',{farmerId:'fixture-farmer',answers});
const b=load('src/services/agribusinessService.js').agribusinessService;
await expectRequest(()=>b.submitAgribusinessLead({businessName:'Fictional business'}),'/api/mobile/agribusiness','POST',{businessName:'Fictional business'});
await expectRequest(()=>b.extractKybFromImage('fixture-image'),'/api/mobile/ai/extract-kyb','POST',{imageBase64:'fixture-image'});
const a=load('src/services/agentService.js').agentService;
await expectRequest(()=>a.getProfile(),'/api/mobile/agents/profile');
await expectRequest(()=>a.updateProfile({firstName:'Fictional'}),'/api/mobile/agents/profile','PATCH',{firstName:'Fictional'});
const farmer=load('src/services/farmerService.js').farmerService;
await expectRequest(()=>farmer.getFarmerById('fixture-farmer'),'/api/mobile/farmers/fixture-farmer');
await expectRequest(()=>farmer.createFarmer({nin:'00000000000',personalInfo:{firstName:'Fictional',lastName:'Farmer'},contactInfo:{phoneNumber:'00000000000',state:'Fixture state',localGovernment:'Fixture LGA'}}),'/api/mobile/farmers','POST');
const farmerPayload=JSON.parse(calls[0].options.body);assert.equal(farmerPayload.nin,'00000000000');assert.equal(farmerPayload.firstName,'Fictional');assert.equal(farmerPayload.phone,'00000000000');assert.equal(farmerPayload.state,'Fixture state');assert.equal(farmerPayload.lga,'Fixture LGA');
calls=[];await assert.rejects(()=>farmer.deleteFarmer('fixture-farmer'),/not supported in the mobile app/);assert.equal(calls.length,0,'Unsupported deletion must not issue an HTTP request');
const farm=load('src/services/farmService.js').farmService;
await expectRequest(()=>farm.createFarm('fixture-farmer',{farmName:'Fictional plot',farmPolygon:[{latitude:11,longitude:8}]}),'/api/mobile/farms','POST',{farmerId:'fixture-farmer',farmName:'Fictional plot',farmPolygon:[{latitude:11,longitude:8}]});
response={ok:false,status:503,data:{error:'Fixture server unavailable'}};
await assert.rejects(()=>s.submitResponse('fixture-survey','fixture-farmer',answers),/Fixture server unavailable/);
await assert.rejects(()=>b.submitAgribusinessLead({}),/Fixture server unavailable/);
auth.currentUser=null;calls=[];
await assert.rejects(()=>s.getActiveSurveys(),/Not authenticated/);assert.equal(calls.length,0);
console.log('API transport: existing auth headers, endpoint paths, methods, payloads and failure propagation passed. All writes were mocked; no server changes.');
})().catch(error=>{console.error(error);process.exitCode=1;});
