import { useMutation, useQueryClient } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { authApi, LoginSchema, type LoginInput } from "./api";
import { AuthShell } from "./AuthShell";

export function Login() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const mutation = useMutation({
    mutationFn: authApi.login,
    onSuccess: (user) => {
      queryClient.setQueryData(["current-user"], user);
      void navigate("/");
    },
  });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginInput>({ resolver: zodResolver(LoginSchema) });
  return (
    <AuthShell
      title="Вход в систему"
      description="Войдите с учётной записью кафедры."
    >
      <form
        className="auth-form"
        onSubmit={handleSubmit((data) => mutation.mutate(data))}
      >
        <label className="field">
          <span className="field-label">Email</span>
          <input
            className="text-input"
            type="email"
            autoComplete="username"
            {...register("email")}
          />
          {errors.email && (
            <small className="field-error">{errors.email.message}</small>
          )}
        </label>
        <label className="field">
          <span className="field-label">Пароль</span>
          <input
            className="text-input"
            type="password"
            autoComplete="current-password"
            {...register("password")}
          />
          {errors.password && (
            <small className="field-error">{errors.password.message}</small>
          )}
        </label>
        {mutation.error && (
          <p className="error-box" role="alert">
            {mutation.error.message}
          </p>
        )}
        <button className="primary-button" disabled={mutation.isPending}>
          {mutation.isPending ? "Входим…" : "Войти"}
        </button>
        <p className="auth-note">
          Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
        </p>
      </form>
    </AuthShell>
  );
}
