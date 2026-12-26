// All settings of the server process come from the environment (server/.env).
export const config = {
  port: Number(process.env.PORT ?? 4000),
  mongoUri: process.env.MONGODB_URI ?? 'mongodb://localhost:27018/garageflow?replicaSet=rs0',
  jwtSecret: process.env.JWT_SECRET,
};
