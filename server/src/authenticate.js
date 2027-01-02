/** Return a verified account or null without revealing whether the email exists. */
export async function authenticateCredentials(email, password, { User, comparePassword }) {
  const user = await User.findOne({ email }).select('+passwordHash')
  if (!user || !(await comparePassword(password, user.passwordHash))) return null
  return user
}
