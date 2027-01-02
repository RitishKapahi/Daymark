import mongoose from 'mongoose'

const subjectSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  clientId: { type: String, required: true, maxlength: 80 },
  name: { type: String, required: true, trim: true, maxlength: 60 },
  color: { type: String, enum: ['violet','blue','amber','teal','rose','slate'], default: 'violet' },
  categories: { type: [String], default: [] },
}, { timestamps: true, strict: 'throw' })
subjectSchema.index({ ownerId: 1, clientId: 1 }, { unique: true })
subjectSchema.index({ ownerId: 1, name: 1 }, { unique: true })
export const Subject = mongoose.model('Subject', subjectSchema)

const taskSchema = new mongoose.Schema({
  ownerId: { type: mongoose.Schema.Types.ObjectId, required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  description: { type: String, trim: true, maxlength: 5000, default: '' },
  subjectId: { type: String, default: '' },
  category: { type: String, maxlength: 60, default: '' },
  priority: { type: String, enum: ['Low','Medium','High'], default: 'Medium' },
  due: { type: String, match: /^\d{4}-\d{2}-\d{2}$/, default: '' },
  done: { type: Boolean, default: false },
  clientId: { type: String, required: true, maxlength: 80 },
  version: { type: Number, default: 0 },
}, { timestamps: true, strict: 'throw' })
taskSchema.index({ ownerId: 1, due: 1, done: 1 })
taskSchema.index({ ownerId: 1, clientId: 1 }, { unique: true })
export const Task = mongoose.model('Task', taskSchema)

const userSchema = new mongoose.Schema({
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  passwordHash: { type: String, required: true, select: false },
  workspaceName: { type: String, default: 'Personal workspace', maxlength: 45 },
  workspaceRevision: { type: Number, default: 0, min: 0 },
}, { timestamps: true, strict: 'throw' })
export const User = mongoose.model('User', userSchema)
