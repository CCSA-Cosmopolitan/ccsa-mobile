import {reviewRequest,cachedReviews} from './enrollmentReviewService';
export const inboxParams={status:'NEEDS_CORRECTION',summary:'1'};
export async function loadCorrectionInbox(){
 try{const data=await reviewRequest(inboxParams);if(!data.ready)throw Error('Corrections are not available on this server yet.');return {...data,offline:false};}
 catch(error){const status=(error as {status?:number})?.status;if(status&&status<500)throw error;const cached=await cachedReviews(inboxParams).catch(()=>null);if(cached?.ready)return {...cached,offline:true};throw error;}
}
