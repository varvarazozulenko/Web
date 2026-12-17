import { z } from "zod";
import { apiRequest } from "../../shared/api";

export const UserSchema = z
  .object({
    id: z.string().uuid(),
    full_name: z.string(),
    email: z.string().email(),
    role_id: z.string(),
  })
  .transform(({ full_name, role_id, ...user }) => ({
    ...user,
    fullName: full_name,
    roleId: role_id,
  }));
export type User = z.infer<typeof UserSchema>;
export const LoginSchema = z.object({
  email: z.string().email("Введите корректный email"),
  password: z.string().min(1, "Введите пароль"),
});
export type LoginInput = z.infer<typeof LoginSchema>;
const TokenSchema = z.object({
  access_token: z.string().min(1),
  token_type: z.string(),
});

export const authApi = {
  async login(input: LoginInput): Promise<User> {
    const token = await apiRequest("/auth/login", TokenSchema, {
      method: "POST",
      body: JSON.stringify(input),
    });
    localStorage.setItem("auth_token", token.access_token);
    try {
      const user = await apiRequest("/auth/me", UserSchema);
      localStorage.setItem("auth_user", JSON.stringify(user));
      return user;
    } catch (error) {
      localStorage.removeItem("auth_token");
      throw error;
    }
  },
  async currentUser(): Promise<User> {
    const user = await apiRequest("/auth/me", UserSchema);
    localStorage.setItem("auth_user", JSON.stringify(user));
    return user;
  },
  logout() {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
  },
};
