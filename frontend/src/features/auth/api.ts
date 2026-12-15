import { z } from "zod";
import { groups, students } from "../attendance/model";

export const UserSchema = z.object({
  id: z.string(),
  fullName: z.string().min(2),
  email: z.string().email(),
  groupId: z.string(),
});
export type User = z.infer<typeof UserSchema>;
export const RegisterSchema = z
  .object({
    fullName: z.string().min(3, "Введите ФИО"),
    email: z.string().email("Введите корректный email"),
    password: z.string().min(6, "Минимум 6 символов"),
    confirmPassword: z.string(),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ["confirmPassword"],
    message: "Пароли не совпадают",
  });
export const LoginSchema = z.object({
  email: z.string().email("Введите корректный email"),
  password: z.string().min(6, "Минимум 6 символов"),
});
export type LoginInput = z.infer<typeof LoginSchema>;
export const mockUsers: Array<User & { password: string }> = [
  {
    id: "u1",
    fullName: "Иванов Иван Иванович",
    email: "ivanov@example.com",
    password: "password",
    groupId: "it-924-1",
  },
  {
    id: "u2",
    fullName: "Кузнецова Мария Ильинична",
    email: "maria@example.com",
    password: "password",
    groupId: "it-924-2",
  },
];
const wait = () => new Promise((resolve) => setTimeout(resolve, 300));
export const authApi = {
  async login(input: LoginInput) {
    await wait();
    const user = mockUsers.find(
      (item) => item.email === input.email && item.password === input.password,
    );
    if (!user) throw new Error("Неверный email или пароль");
    const { password: _, ...safe } = user;
    localStorage.setItem("auth_token", `mock-token-${user.id}`);
    localStorage.setItem("auth_user", JSON.stringify(safe));
    return UserSchema.parse(safe);
  },
  async register(input: z.infer<typeof RegisterSchema>) {
    await wait();
    if (mockUsers.some((user) => user.email === input.email))
      throw new Error("Пользователь уже зарегистрирован");
    return true;
  },
  currentUser(): User | null {
    try {
      const value = localStorage.getItem("auth_user");
      return value ? UserSchema.parse(JSON.parse(value)) : null;
    } catch {
      return null;
    }
  },
  logout() {
    localStorage.removeItem("auth_token");
    localStorage.removeItem("auth_user");
  },
  async group(user: User) {
    await wait();
    const group = groups.find((item) => item.id === user.groupId);
    return {
      group,
      students: students.filter((item) => item.groupId === user.groupId),
    };
  },
};
