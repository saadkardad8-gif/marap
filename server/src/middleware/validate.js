import { z } from 'zod';

/** validate({ body, query, params }) — parses and replaces the request parts with typed values. */
export const validate = (schemas) => (req, _res, next) => {
  for (const part of ['body', 'query', 'params']) {
    if (!schemas[part]) continue;
    const parsed = schemas[part].parse(req[part] ?? {});
    // Express 5 makes req.query a getter, so store parsed values separately.
    if (part === 'query') req.q = parsed;
    else req[part] = parsed;
  }
  next();
};

export const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
export const i18n = z.object({ en: z.string().trim().min(1).max(600), fr: z.string().trim().max(600).optional().default(''), dr: z.string().trim().max(600).optional().default('') });
export const i18nOptional = z.object({ en: z.string().trim().max(600).default(''), fr: z.string().trim().max(600).default(''), dr: z.string().trim().max(600).default('') });
