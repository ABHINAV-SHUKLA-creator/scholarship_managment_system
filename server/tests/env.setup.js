// import this FIRST in a test: env.js reads process.env when it is first imported
process.env.NODE_ENV = "test";
process.env.MONGODB_URI = "mongodb://127.0.0.1:27017/unused";
process.env.ACCESS_SECRET_TOKEN = "test-access-secret-0123456789";
process.env.REFRESH_SECRET_TOKEN = "test-refresh-secret-0123456789";
process.env.UPLOAD_DIR = "/tmp/scholarship-test-uploads";
