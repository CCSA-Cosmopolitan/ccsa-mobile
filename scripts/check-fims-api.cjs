// Read-only connectivity and route-contract checks. No credentials, uploads or record mutations.
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const origin = process.env.FIMS_CHECK_ORIGIN || 'https://fims.cosmopolitan.edu.ng';
const server = path.resolve(__dirname, '../../fims-v2');
const output = process.env.FIMS_CHECK_OUTPUT;
const contracts = [
  ['mobile/enrollment-reviews','GET,POST'], ['mobile/auth/me','GET'], ['mobile/farmers','GET,POST'], ['mobile/farmers/[id]','GET,PUT'],
  ['mobile/farms','POST'], ['mobile/farms/[id]','GET,PUT,DELETE'], ['mobile/farms/farmer/[farmerId]','GET'],
  ['mobile/households','GET,POST'], ['mobile/households/[id]','GET'], ['mobile/analytics','GET'],
  ['mobile/agents/profile','GET,PATCH'], ['mobile/attendance','GET,POST'],
  ['mobile/agribusiness','GET,POST'], ['mobile/ai/extract-kyb','POST'],
  ['mobile/correction/farmers','GET'], ['mobile/correction/farmers/[id]','GET,PATCH'],
  ['mobile/correction/farmers/[id]/farms','GET'], ['mobile/correction/farmers/[id]/referees','POST'], ['mobile/correction/farms/[farmId]','GET,PATCH'],
  ['mobile/surveys','GET'], ['mobile/surveys/[id]','GET'], ['mobile/surveys/farmers','GET'], ['mobile/surveys/[id]/responses','GET,POST'],
  ['mobile/zora/session','POST'], ['upload/agent-photo','POST'],
  ['locations/states','GET'], ['locations/local-governments','GET'], ['locations/wards','GET'], ['locations/polling-units','GET'],
  ['agents/apply','POST'], ['public/agribusiness/apply','POST'], ['farmers/check-duplicate','POST'],
  ['nin/lookup','GET'], ['temp-nin/lookup','GET'], ['sms/send-verification','POST'], ['sms/verify-code','POST'], ['email/send-verification','POST'], ['email/verify-code','POST'], ['health','GET'],
];
const protectedPaths = ['/api/mobile/enrollment-reviews?status=NEEDS_CORRECTION','/api/mobile/auth/me','/api/mobile/farmers?limit=1','/api/mobile/farmers/ui-check-no-such-record','/api/mobile/farms/ui-check-no-such-record','/api/mobile/farms/farmer/ui-check-no-such-record','/api/mobile/households?limit=1','/api/mobile/households/ui-check-no-such-record','/api/mobile/analytics','/api/mobile/agents/profile','/api/mobile/attendance','/api/mobile/agribusiness','/api/mobile/correction/farmers?limit=1','/api/mobile/correction/farmers/ui-check-no-such-record','/api/mobile/correction/farmers/ui-check-no-such-record/farms','/api/mobile/correction/farms/ui-check-no-such-record','/api/mobile/surveys','/api/mobile/surveys/ui-check-no-such-survey','/api/mobile/surveys/ui-check-no-such-survey/responses?farmerId=ui-check-no-such-record','/api/mobile/surveys/farmers?query=ui-check-no-such-record'];
async function read(route) {
  const response = await fetch(new URL(route, origin), { redirect: 'manual', signal: AbortSignal.timeout(30000), headers: { Accept: 'application/json' } });
  const json = await response.json().catch(() => null);
  return { response, json };
}
(async () => {
  assert.equal(new URL(origin).protocol, 'https:', 'Use an explicit HTTPS FIMS origin');
  const routeResults = contracts.map(([route, methods]) => {
    const file = path.join(server, 'app/api', route, 'route.ts');
    const text = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
    const missing = methods.split(',').filter(method => !new RegExp('export\\s+(?:async\\s+)?function\\s+'+method+'\\b|export\\s+const\\s+'+method+'\\b|export\\s*\\{[^}]*\\b'+method+'\\b[^}]*\\}').test(text));
    return { route: '/api/'+route, methods, missing };
  });
  const httpResults = [];
  for (let i=0;i<protectedPaths.length;i+=3) {
    await Promise.all(protectedPaths.slice(i,i+3).map(async route => {
      try { const { response, json } = await read(route); httpResults.push({ route, status: response.status, passed: [401,403].includes(response.status) && json !== null, scope: 'Anonymous access denied; authenticated behaviour not tested' }); }
      catch(error) { httpResults.push({ route, passed:false, error: error.message }); }
    }));
  }
  for (const route of ['/api/health','/api/locations/states']) {
    try { const { response, json } = await read(route); httpResults.push({ route, status: response.status, passed: response.ok && json !== null, scope: 'Public JSON response' }); }
    catch(error) { httpResults.push({ route, passed:false, error:error.message }); }
  }
  const result = { checkedOn: new Date().toISOString(), origin, routeContracts: routeResults, httpChecks: httpResults, compatibilityNotes: ['Mobile farmer deletion is not a server-supported operation. The unused client helper now rejects locally and directs the user to FIMS administration.'], limits: 'No authenticated account, record submission, phone/email delivery, external NIN lookup, AI request or offline upload was exercised. Route existence is not a successful authenticated workflow.' };
  if (output) { fs.mkdirSync(path.dirname(output), {recursive:true}); fs.writeFileSync(output, JSON.stringify(result,null,2)); }
  console.log(JSON.stringify({ contracts: routeResults.length, missingMethods: routeResults.filter(row=>row.missing.length), httpPassed:httpResults.filter(row=>row.passed).length, httpChecks:httpResults.length, failures:httpResults.filter(row=>!row.passed), limits:result.limits },null,2));
  if (routeResults.some(row=>row.missing.length) || httpResults.some(row=>!row.passed)) process.exitCode=1;
})().catch(error=>{ console.error(error.message); process.exitCode=1; });
