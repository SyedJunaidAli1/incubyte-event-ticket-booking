const { z } = require('zod');

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters'),
  email: z.email('A valid email is required').transform((value) => value.toLowerCase()),
  password: z.string().min(8, 'Password must be at least 8 characters'),
});

const loginSchema = z.object({
  email: z.email('A valid email is required').transform((value) => value.toLowerCase()),
  password: z.string().min(1, 'Password is required'),
});

module.exports = { registerSchema, loginSchema };
