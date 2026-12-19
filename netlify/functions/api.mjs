import serverless from 'serverless-http';
import app from '../../server/index.js';

const expressHandler = serverless(app);

export const handler = async (event, context) => {
  // Netlify rewrites /api/* through the function URL. Restore the Express
  // /api prefix whether Netlify supplies the original or rewritten path.
  const functionPrefix = '/.netlify/functions/api';
  const incomingPath = event.path || '/';
  const routePath = incomingPath.startsWith(functionPrefix)
    ? incomingPath.slice(functionPrefix.length) || '/'
    : incomingPath;
  event.path = routePath.startsWith('/api')
    ? routePath
    : `/api${routePath.startsWith('/') ? routePath : `/${routePath}`}`;
  return expressHandler(event, context);
};
