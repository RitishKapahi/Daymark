/** Persist a full workspace snapshot only when its client revision is current. */
export async function persistWorkspaceSnapshot(input, ownerId, { User, Subject, Task }, session) {
  const revisionCheck = input.revision === 0
    ? { $or: [{ workspaceRevision: 0 }, { workspaceRevision: { $exists: false } }] }
    : { workspaceRevision: input.revision }
  const userUpdate = await User.updateOne(
    { _id: ownerId, ...revisionCheck },
    { $inc: { workspaceRevision: 1 }, ...(input.workspaceName ? { $set: { workspaceName: input.workspaceName } } : {}) },
    { session },
  )
  if (userUpdate.matchedCount !== 1) return false

  const subjectOps = input.subjects.map(subject => ({ updateOne: {
    filter: { ownerId, clientId: subject.id },
    update: { $set: { name: subject.name, color: subject.color, categories: subject.categories }, $setOnInsert: { ownerId, clientId: subject.id } },
    upsert: true,
  } }))
  if (subjectOps.length) await Subject.bulkWrite(subjectOps, { session })
  await Subject.deleteMany({ ownerId, clientId: { $nin: input.subjects.map(subject => subject.id) } }, { session })

  const taskOps = input.tasks.map(task => ({ updateOne: {
    filter: { ownerId, clientId: task.id },
    update: {
      $set: { title: task.title, description: task.description, subjectId: task.subjectId, category: task.category, priority: task.priority, due: task.due, done: task.done },
      $inc: { version: 1 },
      $setOnInsert: { ownerId, clientId: task.id },
    },
    upsert: true,
  } }))
  if (taskOps.length) await Task.bulkWrite(taskOps, { session })
  await Task.deleteMany({ ownerId, clientId: { $nin: input.tasks.map(task => task.id) } }, { session })
  return true
}
