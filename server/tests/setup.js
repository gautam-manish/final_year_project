// Tests never read server/.env: they use their own database and secret.
process.env.MONGODB_URI =
  process.env.TEST_MONGODB_URI ?? 'mongodb://localhost:27018/garageflow_test?replicaSet=rs0';
process.env.JWT_SECRET = 'test-only-secret';
