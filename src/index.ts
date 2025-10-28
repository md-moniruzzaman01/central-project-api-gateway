import express, { Request, Response, NextFunction } from 'express';
import Redis from 'ioredis';
import helmet from 'helmet';
import cors from 'cors';
import proxy, { ProxyOptions } from 'express-http-proxy';
import { rateLimit } from 'express-rate-limit';
const { RedisStore } = require('rate-limit-redis');
//
import config from 'config';
import logger from '@libs/logger';

const app = express();
const redisClient = new Redis(config.redis.url);

app.use(helmet());
app.use(cors());
app.use(express.json());

/* -----------------------------------------------
   🚦 Rate Limiter
------------------------------------------------ */
const ratelimitOptions = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 mins
  max: 1000,
  standardHeaders: true,
  legacyHeaders: false,
  store: new RedisStore({
    sendCommand: (...args: any[]) => {
      const [command, ...params] = args;
      return redisClient.call(command, ...params);
    },
  }),

  handler: (req, res) => {
    logger.warn(`Rate limit exceeded for IP: ${req.ip}`);
    res.status(429).json({ success: false, message: 'Too many requests' });
  },
});

/* -----------------------------------------------
   proxy Options setup
------------------------------------------------ */

const proxyOptions: Partial<ProxyOptions> = {
  proxyReqPathResolver: (req: Request) => {
    return req.originalUrl.replace(/^\/v1/, '/api');
  },
  proxyErrorHandler: (err: any, res: Response, next: NextFunction) => {
    logger.error(`Proxy error: ${err.message}`);
    res.status(500).json({
      message: 'Internal server error',
      error: err.message,
    });
  },
};


app.use(ratelimitOptions);

app.use((req, res, next) => {
  logger.info(`Received ${req.method} request to ${req.url}`);
  logger.info(`Request body, ${req.body}`);
  next();
});



/* -----------------------------------------------
   setting up proxy for our identity service
------------------------------------------------ */

app.use(
  '/v1/auth',
  proxy(config.serverUrl.auth, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
      proxyReqOpts.headers['Content-Type'] = 'application/json';
      return proxyReqOpts;
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
      const requestPath = userReq.originalUrl;

      logger.info(
        `Response received from Identity service: ${proxyRes.statusCode}`,
      );

      return proxyResData;
    },
  }),
);


/* -----------------------------------------------
   setting up proxy for our global profile service
------------------------------------------------ */
app.use(
  '/v1/global',
  proxy(config.serverUrl.profile, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
      proxyReqOpts.headers['Content-Type'] = 'application/json';
      // proxyReqOpts.headers["x-user-id"] = srcReq.user.userId;

      return proxyReqOpts;
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
      logger.info(
        `Response received from Post service: ${proxyRes.statusCode}`,
      );

      return proxyResData;
    },
  }),
);

/* -----------------------------------------------
   setting up proxy for our courier service
------------------------------------------------ */

app.use(
  '/v1/courier',
  proxy(config.serverUrl.auth, {
    ...proxyOptions,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
      proxyReqOpts.headers['Content-Type'] = 'application/json';
      // proxyReqOpts.headers["x-user-id"] = srcReq.user.userId;

      return proxyReqOpts;
    },
    userResDecorator: (proxyRes, proxyResData, userReq, userRes) => {
      logger.info(
        `Response received from Post service: ${proxyRes.statusCode}`,
      );

      return proxyResData;
    },
  }),
);





//
// Define a simple route
app.get('/', (req: Request, res: Response) => {
  res.send('Hello, from GateWay!');
});



// Start the server and export the server instance
const server = app.listen(config.port, () => {
  logger.info(`API Gateway is running on port ${config.port}`);
  logger.info(`Identity service is running on port ${config.serverUrl.auth}`);
  logger.info(`Courier service is running on port ${config.serverUrl.courier}`);
  logger.info(`pps service is running on port ${config.serverUrl.pps}`);
  logger.info(`hpe service is running on port ${config.serverUrl.hpe}`);
  logger.info(`media service is running on port ${config.serverUrl.media}`);
  logger.info(`Redis Url ${config.redis.url}`);
});

// Export both the app and the server for testing later
export { app, server };
