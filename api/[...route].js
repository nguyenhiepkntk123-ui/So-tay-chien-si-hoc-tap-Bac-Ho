import { handleApiRequest } from '../server/apiRouter.js';

export default async function handler(req, res) {
  await handleApiRequest(req, res);
}
