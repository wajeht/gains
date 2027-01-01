import express from 'express';
import v1 from './v1/v1.routes.ts';

import authRouter from './auth/auth.router.ts';
import adminRouter from './admin/admin.router.ts';

import { authenticateUser, authorizePermissions, authorizeUserFields } from './api.middlewares.ts';

const api = express.Router();

api.use('/auth', authRouter);
api.use('/admin', authenticateUser, authorizePermissions('admin', 'api-admin-user'), adminRouter);
api.use('/v1', authenticateUser, authorizeUserFields('user_id'), v1);

export default api;
