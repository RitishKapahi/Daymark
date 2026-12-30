import 'dotenv/config'
import express from 'express'
import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'
import session from 'express-session'
import MongoStore from 'connect-mongo'
import helmet from 'helmet'
import cors from 'cors'
import { rateLimit } from 'express-rate-limit'
import { z } from 'zod'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Task, Subject, User } from './src/models.js'

const env = z.object({
  MONGODB_URI: z.string().min(1),
  SESSION_SECRET: z.string().min(32),
  CLIENT_ORIGIN: z.string().trim().url(),
  PORT: z.coerce.number().default(3000),
  NODE_ENV: z.enum(['development','production','test']).default('development'),
}).parse(process.env)
const allowedOrigins = new Set([
  env.CLIENT_ORIGIN,
  process.env.VERCEL_PROJECT_PRODUCTION_URL && `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`,
  process.env.VERCEL_URL && `https://${process.env.VERCEL_URL}`,
  process.env.VERCEL_BRANCH_URL && `https://${process.env.VERCEL_BRANCH_URL}`,
].filter(Boolean).map(value => new URL(value).origin))
while (mongoose.connection.readyState !== 1) {
  try {
    await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 })
  } catch (error) {
    console.error('MongoDB connection failed. Check Atlas Network Access and MONGODB_URI.')
    console.error(`Connection type: ${error.name || 'Error'}; code: ${error.code || 'UNKNOWN'}`)
    const safeMessage = String(error.message || '')
      .replace(/mongodb(?:\+srv)?:\/\/\S+/gi, '[redacted MongoDB URI]')
      .slice(0, 500)
    if (safeMessage) console.error(`Connection detail: ${safeMessage}`)
    if (env.NODE_ENV === 'production') process.exit(1)
    console.error('Development server will retry MongoDB in 5 seconds.')
    await new Promise(resolve => setTimeout(resolve, 5000))
  }
}

const app = express()
app.disable('x-powered-by')
app.set('trust proxy', env.NODE_ENV === 'production' ? 1 : false)
app.use(helmet())
app.use(cors({
  origin(origin, callback) {
    callback(null, !origin || allowedOrigins.has(origin))
  },
  credentials: true,
}))
app.use(express.json({ limit: '256kb' }))
app.use(session({
  name: 'daymark.sid',
  secret: env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({ mongoUrl: env.MONGODB_URI, collectionName: 'sessions', ttl: 60 * 60 * 24 * 14 }),
  cookie: { httpOnly: true, secure: env.NODE_ENV === 'production', sameSite: 'strict', maxAge: 14 * 86400000 },
}))
app.use((req, res, next) => {
  if (['POST','PUT','PATCH','DELETE'].includes(req.method) && req.path.startsWith('/api/')) {
    const origin = req.get('origin')
    if (!origin || !allowedOrigins.has(origin)) return res.status(403).json({ error: { code:'ORIGIN_DENIED', message:'Request origin denied' } })
  }
  next()
})
const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 10, standardHeaders: 'draft-8', legacyHeaders: false })
const emailSchema = z.string().email().max(254).transform(s => s.toLowerCase().trim())
const credentials = z.object({ email: emailSchema, password: z.string().min(10).max(128) })
const requireAuth = (req,res,next) => req.session.userId ? next() : res.status(401).json({error:{code:'UNAUTHENTICATED',message:'Please log in'}})
const fail = (res, status, code, message) => res.status(status).json({error:{code,message}})
app.get('/healthz', (req,res) => res.json({ ok:true }))
app.get('/readyz', (req,res) => res.status(mongoose.connection.readyState === 1 ? 200 : 503).json({ready:mongoose.connection.readyState === 1}))
app.post('/api/auth/signup', authLimit, async (req,res,next) => {
  try {
    const input = credentials.parse(req.body)
    if (await User.exists({email:input.email})) return fail(res,409,'EMAIL_TAKEN','An account with this email already exists')
    const user = await User.create({email:input.email,passwordHash:await bcrypt.hash(input.password,12)})
    req.session.regenerate(err => {
      if (err) return next(err)
      req.session.userId = String(user._id)
      req.session.save(e => e ? next(e) : res.status(201).json({user:{email:user.email,workspaceName:user.workspaceName}}))
    })
  } catch (e) { if(e instanceof z.ZodError) return fail(res,400,'INVALID_INPUT','Enter a valid email and password of at least 10 characters'); next(e) }
})
app.post('/api/auth/login', authLimit, async (req,res,next) => {
  try {
    const input = credentials.parse(req.body)
    const user = await User.findOne({email:input.email}).select('+passwordHash')
    if (!user || !(await bcrypt.compare(input.password,user.passwordHash))) return fail(res,401,'INVALID_CREDENTIALS','Email or password is incorrect')
    req.session.regenerate(err => {
      if (err) return next(err)
      req.session.userId = String(user._id)
      req.session.save(e => e ? next(e) : res.json({user:{email:user.email,workspaceName:user.workspaceName}}))
    })
  } catch (e) { if(e instanceof z.ZodError) return fail(res,400,'INVALID_INPUT','Enter a valid email and password'); next(e) }
})
app.post('/api/auth/logout', requireAuth, (req,res,next) => req.session.destroy(e => e ? next(e) : res.clearCookie('daymark.sid',{httpOnly:true,sameSite:'strict',secure:env.NODE_ENV==='production'}).status(204).end()))
app.get('/api/auth/me', requireAuth, async (req,res,next) => {
  try { const user = await User.findById(req.session.userId); if(!user) return fail(res,401,'UNAUTHENTICATED','Please log in'); res.json({user:{email:user.email,workspaceName:user.workspaceName}}) } catch(e){next(e)}
})
app.get('/api/workspace', requireAuth, async (req,res,next) => {
  try {
    const ownerId = req.session.userId
    if (!await Subject.exists({ownerId})) await Subject.insertMany([
      {ownerId,clientId:'math',name:'Mathematics',color:'violet',categories:['Notes','Assignment','Practical']},
      {ownerId,clientId:'cs',name:'Computer Science',color:'blue',categories:['Notes','Assignment','Practical']},
      {ownerId,clientId:'physics',name:'Physics',color:'amber',categories:['Notes','Assignment','Practical']},
      {ownerId,clientId:'personal',name:'Personal',color:'teal',categories:['Errands','Planning']},
    ])
    const [user,subjects,tasks] = await Promise.all([
      User.findById(ownerId).select('workspaceName'),
      Subject.find({ownerId}).sort({createdAt:1}).lean(),
      Task.find({ownerId}).sort({createdAt:1}).limit(5000).lean(),
    ])
    res.json({workspaceName:user.workspaceName,subjects:subjects.map(({clientId,name,color,categories})=>({id:clientId,name,color,categories})),tasks:tasks.map(({clientId,title,description,subjectId,category,priority,due,done,createdAt,version})=>({id:clientId,title,description,subjectId,category,priority,due,done,created:createdAt?.getTime()||0,version}))})
  } catch(e){next(e)}
})
const workspaceSchema = z.object({
  workspaceName:z.string().trim().min(1).max(45).optional(),
  subjects:z.array(z.object({id:z.string().min(1).max(80),name:z.string().trim().min(1).max(60),color:z.enum(['violet','blue','amber','teal','rose','slate']),categories:z.array(z.string().trim().min(1).max(60)).max(30)})).max(100),
  tasks:z.array(z.object({id:z.string().min(1).max(80),title:z.string().trim().min(1).max(160),description:z.string().max(5000).default(''),subjectId:z.string().max(80).default(''),category:z.string().max(60).default(''),priority:z.enum(['Low','Medium','High']),due:z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal('')),done:z.boolean(),version:z.number().int().min(0).optional()})).max(5000),
})
app.put('/api/workspace', requireAuth, async (req,res,next) => {
  try {
    const input=workspaceSchema.parse(req.body), ownerId=req.session.userId
    const subjectIds=new Set(input.subjects.map(s=>s.id))
    if(input.tasks.some(t=>t.subjectId && !subjectIds.has(t.subjectId))) return fail(res,400,'INVALID_SUBJECT','Task references an unknown subject')
    const subjectOps=input.subjects.map(s=>({updateOne:{filter:{ownerId,clientId:s.id},update:{$set:{name:s.name,color:s.color,categories:s.categories},$setOnInsert:{ownerId,clientId:s.id}},upsert:true}}))
    if(subjectOps.length) await Subject.bulkWrite(subjectOps)
    await Subject.deleteMany({ownerId,clientId:{$nin:input.subjects.map(s=>s.id)}})
    const ops=input.tasks.map(t=>({updateOne:{filter:{ownerId,clientId:t.id},update:{$set:{title:t.title,description:t.description,subjectId:t.subjectId,category:t.category,priority:t.priority,due:t.due,done:t.done},$inc:{version:1},$setOnInsert:{ownerId,clientId:t.id}},upsert:true}}))
    const ids=input.tasks.map(t=>t.id)
    if(ops.length) await Task.bulkWrite(ops)
    await Task.deleteMany({ownerId,clientId:{$nin:ids}})
    if(input.workspaceName) await User.updateOne({_id:ownerId},{$set:{workspaceName:input.workspaceName}})
    res.json({ok:true})
  }catch(e){if(e instanceof z.ZodError)return fail(res,400,'INVALID_INPUT','Workspace data is invalid');next(e)}
})
app.use('/api', (req,res)=>fail(res,404,'NOT_FOUND','API route not found'))
const here=path.dirname(fileURLToPath(import.meta.url))
app.use(express.static(path.join(here,'../dist'),{index:false,fallthrough:true,maxAge:env.NODE_ENV==='production'?'1y':0}))
app.get('*',(req,res,next)=>res.sendFile(path.join(here,'../dist/index.html'),err=>err&&next(err)))
app.use((err,req,res,next)=>{
  const requestId=req.get('x-request-id') || crypto.randomUUID()
  console.error(JSON.stringify({requestId,error:err.message}))
  res.status(500).json({error:{code:'INTERNAL_ERROR',message:'Something went wrong',requestId}})
})
// Vercel imports the Express app as a serverless function; local/Render runs listen normally.
if (process.env.VERCEL !== '1') {
  const server=app.listen(env.PORT,()=>console.log(`Daymark API listening on ${env.PORT}`))
  for(const signal of ['SIGTERM','SIGINT']) process.on(signal,()=>server.close(async()=>{await mongoose.disconnect();process.exit(0)}))
}

export default app
