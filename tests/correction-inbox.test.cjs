const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),ts=require('typescript');
const file=path.join(__dirname,'../src/services/correctionInbox.ts'),source=ts.transpileModule(fs.readFileSync(file,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText;
async function main(){let remote={ready:true,total:3,statusCounts:{NEEDS_CORRECTION:3,RESUBMITTED:2},items:[{id:'assigned',recordLabel:'Fictional household'}]},cache=null,error=null,calls=[];const mock={reviewRequest:async params=>{calls.push(params);if(error)throw error;return remote;},cachedReviews:async()=>cache},m={exports:{}};new Function('require','exports','module',source)(()=>mock,m.exports,m);
 const fresh=await m.exports.loadCorrectionInbox();assert.equal(fresh.offline,false);assert.equal(fresh.total,3);assert.deepEqual(calls[0],{status:'NEEDS_CORRECTION',summary:'1'});
 error=Error('Network unavailable');cache=remote;const saved=await m.exports.loadCorrectionInbox();assert.equal(saved.offline,true);assert.equal(saved.statusCounts.NEEDS_CORRECTION,3);
 error=Object.assign(Error('Access revoked'),{status:403});cache=remote;await assert.rejects(()=>m.exports.loadCorrectionInbox(),/Access revoked/);error=Error('Network unavailable');
 cache=null;await assert.rejects(()=>m.exports.loadCorrectionInbox(),/Network unavailable/);
 error=null;remote={ready:false,items:[]};await assert.rejects(()=>m.exports.loadCorrectionInbox(),/not available/);
 console.log('Correction inbox: fresh assigned counts, offline copy labels, unavailable-server states and honest failures passed.');
}
main().catch(e=>{console.error(e);process.exitCode=1;});
