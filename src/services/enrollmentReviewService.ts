import AsyncStorage from '@react-native-async-storage/async-storage';
import API_CONFIG from '../config/api';
import {auth} from './firebase';
import {cacheableReview} from '../utils/reviewFields';
const key=(suffix:string)=>{const uid=auth.currentUser?.uid;if(!uid)throw Error('Sign in to view your corrections.');return `fims-review:${uid}:${suffix}`;};
export async function reviewRequest(params:Record<string,string>={},body?:Record<string,unknown>){
 const user=auth.currentUser;if(!user)throw Error('Sign in to view your corrections.');const uid=user.uid;
 const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),30000);
 try{const response=await fetch(API_CONFIG.BASE_URL+'/api/mobile/enrollment-reviews?'+new URLSearchParams(params),{method:body?'POST':'GET',headers:{Authorization:`Bearer ${await user.getIdToken()}`,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{}),signal:controller.signal});
 const result=await response.json();if(auth.currentUser?.uid!==uid)throw Object.assign(Error('Account changed. Sign in again.'),{status:401});if(!response.ok)throw Object.assign(Error(result.error||'Could not load corrections.'),{status:response.status});
 if(!body)try{await AsyncStorage.setItem(key(JSON.stringify(params)),JSON.stringify(cacheableReview(result)));}catch{/* A cache failure must not turn a successful FIMS response into a failed request. */}return result;
 }finally{clearTimeout(timer);}
}
export async function cachedReviews(params:Record<string,string>){const value=await AsyncStorage.getItem(key(JSON.stringify(params)));return value?JSON.parse(value):null;}
export async function saveReviewDraft(entity:string,recordId:string,value:unknown){await AsyncStorage.setItem(key(`draft:${entity}:${recordId}`),JSON.stringify(value));}
export async function loadReviewDraft(entity:string,recordId:string){const value=await AsyncStorage.getItem(key(`draft:${entity}:${recordId}`));return value?JSON.parse(value):null;}
