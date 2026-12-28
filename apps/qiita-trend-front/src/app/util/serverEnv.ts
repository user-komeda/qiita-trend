type ServerEnvironmentVariable =
  | 'CLIENT_ID'
  | 'JWT_SECRET'
  | 'NODE_ENV'
  | 'REDIS_URL'

export const getServerEnv = (
  name: ServerEnvironmentVariable,
): string | undefined => process.env[name]
