import { useEffect, useState } from 'react'
import { api, errorMessage } from './api'
import { addDays } from './reception-calendar'
import type { ReceptionException } from './reception-calendar'

const emptyExceptions: ReceptionException[] = []

export function useScheduleExceptions(departmentId:string,from:string) {
  const [result,setResult]=useState<{key:string;requestKey:string;exceptions:ReceptionException[]}|null>(null)
  const [failure,setFailure]=useState<{key:string;message:string}|null>(null)
  const [retry,setRetry]=useState(0)
  const key=JSON.stringify([departmentId,from])
  const requestKey=JSON.stringify([key,retry])
  useEffect(()=>{
    if(!departmentId)return
    const controller=new AbortController()
    const query=new URLSearchParams({departmentId,from,to:addDays(from,90)})
    api<{exceptions:ReceptionException[]}>(`/api/schedule-exceptions?${query}`,undefined,'GET',controller.signal)
      .then(data=>{if(!controller.signal.aborted)setResult({key,requestKey,exceptions:data.exceptions})})
      .catch(error=>{if(!controller.signal.aborted)setFailure({key:requestKey,message:errorMessage(error)})})
    return()=>controller.abort()
  },[departmentId,from,key,requestKey])
  const calendarReady=result?.key===key
  const ready=result?.requestKey===requestKey
  const error=failure?.key===requestKey&&!ready?failure.message:''
  return {exceptions:calendarReady?result.exceptions:emptyExceptions,calendarReady,ready,requestKey,error,refresh:()=>setRetry(value=>value+1)}
}
