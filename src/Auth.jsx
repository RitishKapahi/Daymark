import React,{useState} from 'react'
import {Brand} from './UI'
import './Auth.css'

export default function Auth({onAuthenticated}) {
  const [mode,setMode]=useState('login')
  const [email,setEmail]=useState('')
  const [password,setPassword]=useState('')
  const [error,setError]=useState('')
  const [busy,setBusy]=useState(false)
  async function submit(e){
    e.preventDefault();setError('');setBusy(true)
    try{
      const response=await fetch(`/api/auth/${mode}`,{method:'POST',credentials:'include',headers:{'Content-Type':'application/json'},body:JSON.stringify({email,password})})
      const contentType=response.headers.get('content-type')||''
      if(!contentType.includes('application/json')) {
        throw new Error('The account API is not responding. Start the full app with npm run dev:full, then try again.')
      }
      const body=await response.json()
      if(!response.ok) throw new Error(body.error?.message||'Could not sign in')
      onAuthenticated(body.user)
    }catch(e){setError(e instanceof TypeError?'The account server is unavailable. Start the full app with npm run dev:full, then try again.':e.message)}
    finally{setBusy(false)}
  }
  return <main className="auth-page"><section className="auth-card"><Brand/><div className="auth-copy"><h1>{mode==='login'?'Welcome back':'Create your account'}</h1><p>{mode==='login'?'Log in to pick up where you left off.':'Your tasks will sync across your devices.'}</p></div>
    <form onSubmit={submit}><label>Email address<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={e=>setEmail(e.target.value)} placeholder="you@example.com"/></label>
      <label>Password<input type="password" autoComplete={mode==='login'?'current-password':'new-password'} required minLength={10} maxLength={128} value={password} onChange={e=>setPassword(e.target.value)} placeholder="At least 10 characters"/></label>
      {error&&<p className="auth-error" role="alert">{error}</p>}
      <button className="primary-button auth-submit" disabled={busy}>{busy?'Please wait…':mode==='login'?'Log in':'Create account'}</button>
    </form><p className="auth-switch">{mode==='login'?"New to Daymark?":"Already have an account?"} <button onClick={()=>{setMode(mode==='login'?'signup':'login');setError('')}}>{mode==='login'?'Sign up':'Log in'}</button></p>
  </section></main>
}
