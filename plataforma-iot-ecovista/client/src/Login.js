import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { login, forgotPassword, resetPassword as resetPasswordRequest } from './services/auth.api';
import {
  loginSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from './lib/validations/auth.schema';
import { Icon } from './components/ui/Icon';
import { Input, Button } from './components/ui';
import './Login.css';

const IS_DEV = process.env.NODE_ENV === 'development';

const LOGIN_VIDEO_SRC =
  'https://ecovista.cl/wp-content/uploads/2025/07/Ecotown-video-sin-CVS-ni-textos.mp4';

function PasswordToggle({ visible, onToggle, labelShow, labelHide }) {
  return (
    <button
      type="button"
      className="login-toggle-password"
      onClick={onToggle}
      aria-label={visible ? labelHide : labelShow}
    >
      <Icon name={visible ? 'eyeOff' : 'eye'} size={18} strokeWidth={1.75} aria-hidden />
    </button>
  );
}

function Login({ onLogin }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tokenFromUrl = searchParams.get('token');
  const videoRef = useRef(null);

  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState(tokenFromUrl ? 'reset' : 'login');

  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotError, setForgotError] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState('');

  const [resetToken, setResetToken] = useState(tokenFromUrl || '');
  const [showResetPassword, setShowResetPassword] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);
  const [resetError, setResetError] = useState('');
  const [resetSuccess, setResetSuccess] = useState('');

  const {
    register: registerLogin,
    handleSubmit: handleLoginSubmit,
  } = useForm({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: '', password: '' },
  });

  const {
    register: registerForgot,
    handleSubmit: handleForgotSubmitForm,
    reset: resetForgotForm,
    formState: { errors: forgotErrors },
  } = useForm({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: { email: '' },
  });

  const {
    register: registerReset,
    handleSubmit: handleResetSubmitForm,
    reset: resetResetForm,
    formState: { errors: resetErrors },
  } = useForm({
    resolver: zodResolver(resetPasswordSchema),
    defaultValues: { password: '', confirmPassword: '' },
  });

  useEffect(() => {
    if (tokenFromUrl) {
      setView('reset');
      setResetToken(tokenFromUrl);
    }
  }, [tokenFromUrl]);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      video.pause();
      return;
    }
    video.play().catch(() => {});
  }, []);

  const onLoginValid = async ({ username, password }) => {
    setError('');
    setLoading(true);
    try {
      const data = await login({
        username: username.trim(),
        password,
      });
      if (data.success) {
        const token = data.accessToken || data.token;
        localStorage.setItem('token', token);
        localStorage.setItem('user', JSON.stringify(data.user));
        onLogin(data.user, token);
      }
    } catch (err) {
      setError(err.response?.data?.error || 'Error al iniciar sesión');
    } finally {
      setLoading(false);
    }
  };

  const onLoginInvalid = () => {
    setError('Por favor completa todos los campos');
  };

  const onForgotValid = async ({ email }) => {
    setForgotError('');
    setForgotSuccess('');
    setForgotLoading(true);
    try {
      const data = await forgotPassword({ email: email.trim().toLowerCase() });
      if (data.success) {
        setForgotSuccess(
          IS_DEV && data.resetToken
            ? 'En desarrollo: puedes restablecer tu contraseña abajo.'
            : 'Si el correo existe en nuestra base de datos, recibirás un enlace para restablecer tu contraseña.'
        );
        if (IS_DEV && data.resetToken) {
          setResetToken(data.resetToken);
          setView('reset');
        }
      }
    } catch (err) {
      setForgotError(err.response?.data?.error || 'Error al solicitar recuperación');
    } finally {
      setForgotLoading(false);
    }
  };

  const onResetValid = async ({ password }) => {
    setResetError('');
    setResetSuccess('');
    if (!resetToken.trim()) {
      setResetError('Token de recuperación no válido o expirado');
      return;
    }
    setResetLoading(true);
    try {
      await resetPasswordRequest({
        token: resetToken.trim(),
        newPassword: password,
      });
      setResetSuccess('Contraseña actualizada correctamente. Redirigiendo al inicio de sesión...');
      setTimeout(() => {
        setView('login');
        setResetToken('');
        resetResetForm({ password: '', confirmPassword: '' });
        setResetSuccess('');
        navigate('/');
      }, 2000);
    } catch (err) {
      setResetError(err.response?.data?.error || err.response?.data?.message || 'Error al restablecer la contraseña');
    } finally {
      setResetLoading(false);
    }
  };

  const viewTitle =
    view === 'login' ? 'Iniciar sesión' : view === 'forgot' ? 'Recuperar acceso' : 'Nueva contraseña';

  const viewSubtitle =
    view === 'login'
      ? 'Accede al panel de gestión ambiental'
      : view === 'forgot'
        ? 'Te enviaremos un enlace seguro a tu correo'
        : 'Define una contraseña segura para tu cuenta';

  return (
    <div className="login-container">
      <div className="login-bg-slideshow" aria-hidden="true">
        <video
          ref={videoRef}
          className="login-bg-video"
          src={LOGIN_VIDEO_SRC}
          autoPlay
          loop
          muted
          playsInline
          preload="auto"
        />
        <div className="login-bg-overlay" />
      </div>

      <div className="login-form-wrap">
        <header className="login-brand">
          <img
            src="/logo-ecovista-inmobiliaria.png"
            alt=""
            className="login-brand-logo"
            aria-hidden="true"
          />
          <p className="login-brand-name">EcoVista</p>
          <p className="login-brand-tagline">Monitoreo IoT sustentable</p>
        </header>

        <div className="login-divider" aria-hidden="true" />

        <h1 className="login-title">{viewTitle}</h1>
        <p className="login-subtitle">{viewSubtitle}</p>

        {view === 'login' && (
          <form
            onSubmit={handleLoginSubmit(onLoginValid, onLoginInvalid)}
            className="login-form"
            noValidate
          >
            <Input
              id="login-email"
              label="Usuario o correo"
              type="text"
              placeholder="usuario@empresa.cl"
              autoComplete="email"
              required
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? 'login-error' : undefined}
              prefix={<Icon name="user" size={18} strokeWidth={1.75} aria-hidden />}
              {...registerLogin('username')}
            />
            <Input
              id="login-password"
              label="Contraseña"
              type={showPassword ? 'text' : 'password'}
              placeholder="••••••••"
              autoComplete="current-password"
              required
              aria-invalid={error ? 'true' : undefined}
              aria-describedby={error ? 'login-error' : undefined}
              prefix={<Icon name="lock" size={18} strokeWidth={1.75} aria-hidden />}
              suffix={(
                <PasswordToggle
                  visible={showPassword}
                  onToggle={() => setShowPassword((v) => !v)}
                  labelShow="Mostrar contraseña"
                  labelHide="Ocultar contraseña"
                />
              )}
              {...registerLogin('password')}
            />
            {error && (
              <div id="login-error" className="login-error" role="alert">
                <Icon name="alertCircle" size={16} aria-hidden />
                {error}
              </div>
            )}
            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={loading}
              className="login-submit"
              rightIcon={!loading ? <Icon name="arrowRight" size={18} strokeWidth={2} aria-hidden /> : undefined}
            >
              {loading ? 'Iniciando sesión…' : 'Ingresar al panel'}
            </Button>
            <button
              type="button"
              className="login-secondary-link"
              onClick={() => {
                setView('forgot');
                setForgotError('');
                setForgotSuccess('');
              }}
            >
              ¿Olvidaste tu contraseña? <span>Recuperar</span>
            </button>
          </form>
        )}

        {view === 'forgot' && (
          <form
            onSubmit={handleForgotSubmitForm(onForgotValid)}
            className="login-form"
            noValidate
          >
            <Input
              id="forgot-email"
              label="Correo electrónico"
              type="email"
              placeholder="tu@empresa.cl"
              autoComplete="email"
              autoFocus
              required
              error={forgotErrors.email?.message}
              aria-describedby={
                forgotError ? 'forgot-error' : forgotSuccess ? 'forgot-success' : undefined
              }
              prefix={<Icon name="mail" size={18} strokeWidth={1.75} aria-hidden />}
              {...registerForgot('email')}
            />
            {forgotError && (
              <div id="forgot-error" className="login-error" role="alert">
                <Icon name="alertCircle" size={16} aria-hidden />
                {forgotError}
              </div>
            )}
            {forgotSuccess && (
              <div id="forgot-success" className="login-success" role="status">
                {forgotSuccess}
              </div>
            )}
            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={forgotLoading}
              className="login-submit"
            >
              {forgotLoading ? 'Enviando…' : 'Enviar enlace de recuperación'}
            </Button>
            <button
              type="button"
              className="login-secondary-link"
              onClick={() => {
                setView('login');
                setForgotError('');
                setForgotSuccess('');
                resetForgotForm({ email: '' });
              }}
            >
              <Icon name="arrowLeft" size={14} strokeWidth={2} aria-hidden />
              Volver al <span>inicio de sesión</span>
            </button>
          </form>
        )}

        {view === 'reset' && (
          <form
            onSubmit={handleResetSubmitForm(onResetValid)}
            className="login-form"
            noValidate
          >
            <p className="login-hint">Mínimo 8 caracteres · mayúsculas, números y símbolos recomendados</p>
            <Input
              id="reset-password"
              label="Nueva contraseña"
              type={showResetPassword ? 'text' : 'password'}
              placeholder="••••••••"
              autoComplete="new-password"
              autoFocus
              required
              error={resetErrors.password?.message}
              aria-describedby={resetError ? 'reset-error' : undefined}
              prefix={<Icon name="lock" size={18} strokeWidth={1.75} aria-hidden />}
              suffix={(
                <PasswordToggle
                  visible={showResetPassword}
                  onToggle={() => setShowResetPassword((v) => !v)}
                  labelShow="Mostrar contraseña"
                  labelHide="Ocultar contraseña"
                />
              )}
              {...registerReset('password')}
            />
            <Input
              id="reset-confirm"
              label="Confirmar contraseña"
              type={showResetConfirm ? 'text' : 'password'}
              placeholder="••••••••"
              autoComplete="new-password"
              required
              error={resetErrors.confirmPassword?.message}
              aria-describedby={resetError ? 'reset-error' : undefined}
              prefix={<Icon name="lock" size={18} strokeWidth={1.75} aria-hidden />}
              suffix={(
                <PasswordToggle
                  visible={showResetConfirm}
                  onToggle={() => setShowResetConfirm((v) => !v)}
                  labelShow="Mostrar confirmación"
                  labelHide="Ocultar confirmación"
                />
              )}
              {...registerReset('confirmPassword')}
            />
            {resetError && (
              <div id="reset-error" className="login-error" role="alert">
                <Icon name="alertCircle" size={16} aria-hidden />
                {resetError}
              </div>
            )}
            {resetSuccess && (
              <div id="reset-success" className="login-success" role="status">
                {resetSuccess}
              </div>
            )}
            <Button
              type="submit"
              variant="primary"
              fullWidth
              loading={resetLoading}
              disabled={!!resetSuccess}
              className="login-submit"
            >
              {resetLoading ? 'Actualizando…' : resetSuccess ? 'Listo' : 'Restablecer contraseña'}
            </Button>
            <button
              type="button"
              className="login-secondary-link"
              onClick={() => {
                setView('login');
                setResetError('');
                setResetSuccess('');
                navigate('/');
              }}
            >
              <Icon name="arrowLeft" size={14} strokeWidth={2} aria-hidden />
              Volver al <span>inicio de sesión</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

export default Login;
