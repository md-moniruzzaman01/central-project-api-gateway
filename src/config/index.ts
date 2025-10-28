import dotenv from 'dotenv';
import path from 'path';

dotenv.config({ path: path.join(process.cwd(), '.env') });

const baseAppUrl = process.env.APP_URL || 'http://localhost:5000/v1';

export default {
  env: process.env.NODE_ENV,
  port: process.env.PORT,
  default_super_admin:
    process.env.DEFAULT_SUPER_ADMIN ?? 'admin@necgroupbd.net',
  default_super_admin_pass: process.env.DEFAULT_SUPER_ADMIN_PASS,
  email: process.env.EMAIL,
  appPass: process.env.APP_PASS,
  APP_URL: baseAppUrl,
  jwt: {
    secret: process.env.JWT_SECRET,
    refresh_secret: process.env.JWT_REFRESH_SECRET,
    expires_in: process.env.JWT_EXPIRES_IN,
    refresh_expires_in: process.env.JWT_REFRESH_EXPIRES_IN,
  },
  redis: {
    url: process.env.REDIS_URL || 'redis://localhost:6379',
    exprires_in: process.env.REDIS_TOKEN_EXPRES_IN,
  },
  serverUrl: {
    auth: process.env.IDENTITY_SERVICE_URL ?? 'http://localhost:5001',
    courier: process.env.COURIER_SERVICE_URL ?? 'http://localhost:5002',
    pps: process.env.PPS_SERVICE_URL ?? 'http://localhost:5003',
    hpe: process.env.HPE_SERVICE_URL ?? 'http://localhost:5004',
    profile: process.env.PROFILE_SERVICE_URL ?? 'http://localhost:5005',
    media: process.env.MEDIA_SERVICE_URL ?? 'http://localhost:5006',
  },
};
