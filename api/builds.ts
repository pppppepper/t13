import { createBuild, databaseFilePath, deleteBuild, listBuilds } from '../server/database';

function parseBody(req: any) {
  if (!req.body) {
    return {};
  }

  if (typeof req.body === 'string') {
    return JSON.parse(req.body);
  }

  return req.body;
}

function isVoxelArray(value: unknown) {
  return Array.isArray(value) && value.every((item) => {
    if (!item || typeof item !== 'object') {
      return false;
    }

    const voxel = item as Record<string, unknown>;
    return ['x', 'y', 'z', 'color'].every((key) => typeof voxel[key] === 'number');
  });
}

export default async function handler(req: any, res: any) {
  try {
    if (req.method === 'GET') {
      const records = listBuilds();
      return res.status(200).json({
        records,
        databasePath: databaseFilePath(),
      });
    }

    if (req.method === 'POST') {
      const body = parseBody(req);
      const { name, prompt = '', mode = 'create', baseModel = null, data } = body || {};

      if (typeof name !== 'string' || !name.trim()) {
        return res.status(400).json({ error: 'Build name is required.' });
      }

      if (!['create', 'morph', 'image', 'import'].includes(mode)) {
        return res.status(400).json({ error: 'Invalid build mode.' });
      }

      if (!isVoxelArray(data) || !data.length) {
        return res.status(400).json({ error: 'Voxel data is required.' });
      }

      const record = createBuild({
        name,
        prompt,
        mode,
        baseModel: typeof baseModel === 'string' ? baseModel : null,
        data,
      });

      return res.status(201).json({ record });
    }

    if (req.method === 'DELETE') {
      const id = typeof req.query?.id === 'string'
        ? req.query.id
        : typeof parseBody(req)?.id === 'string'
          ? parseBody(req).id
          : '';

      if (!id) {
        return res.status(400).json({ error: 'Build id is required.' });
      }

      const deleted = deleteBuild(id);
      if (!deleted) {
        return res.status(404).json({ error: 'Build not found.' });
      }

      return res.status(200).json({ success: true });
    }

    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (error: any) {
    console.error('builds api failed:', error);
    return res.status(500).json({ error: error?.message || 'Unknown server error' });
  }
}
