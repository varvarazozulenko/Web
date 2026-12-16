import { useMutation } from "@tanstack/react-query";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { authApi, RegisterSchema } from "./api";
import { AuthShell } from "./AuthShell";

export function Register() {
  const navigate = useNavigate();
  const mutation = useMutation({
    mutationFn: authApi.register,
    onSuccess: () => navigate("/login"),
  });
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(RegisterSchema) });
  return (
    <AuthShell
      title="Регистрация"
      description="Создайте учётную запись преподавателя для доступа к платформе."
    >
      <form
        className="auth-form"
        onSubmit={handleSubmit((data) => mutation.mutate(data))}
      >
        {(
          [
            ["fullName", "ФИО", "text"],
            ["email", "Email", "email"],
            ["password", "Пароль", "password"],
            ["confirmPassword", "Подтверждение пароля", "password"],
          ] as const
        ).map(([name, label, type]) => (
          <label className="field" key={name}>
            <span className="field-label">{label}</span>
            <input
              className="text-input"
              type={type}
              autoComplete={
                name === "password" || name === "confirmPassword"
                  ? "new-password"
                  : undefined
              }
              {...register(name)}
            />
            {errors[name] && (
              <small className="field-error">{errors[name]?.message}</small>
            )}
          </label>
        ))}
        {mutation.error && (
          <p className="error-box" role="alert">
            {mutation.error.message}
          </p>
        )}
        <button className="primary-button" disabled={mutation.isPending}>
          {mutation.isPending ? "Создаём…" : "Зарегистрироваться"}
        </button>
        <p className="auth-note">
          Уже есть аккаунт? <Link to="/login">Войти</Link>
        </p>
      </form>
    </AuthShell>
  );
}
