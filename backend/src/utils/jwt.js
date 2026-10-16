import jwt from "jsonwebtoken";
import { env } from "../config/env.js";

export const signAccessToken = (user) =>
  jwt.sign(
    { sub: String(user.id), role: user.rol, email: user.correo },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );

export const verifyAccessToken = (token) => jwt.verify(token, env.JWT_SECRET);
