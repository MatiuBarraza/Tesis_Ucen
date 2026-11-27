import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { getProfile, updateProfile, changePassword } from '../../services/user.api';
import { updateProfileSchema } from '../../lib/validations/profile.schema';
import { changePasswordSchema } from '../../lib/validations/password.schema';
import { EcoViewShell } from '../../components/ui/eco';
import { Button, Input, Card } from '../../components/ui';
import { Icon } from '../../components/ui/Icon';
import '../eco-feature-view.css';

export default function ProfileView({ onBack, onLogout, onUserUpdated }) {
  const [meta, setMeta] = useState({
    username: '',
    created_at: '',
    email: '',
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [passwordError, setPasswordError] = useState(null);
  const [passwordSuccess, setPasswordSuccess] = useState(null);

  const {
    register: registerProfile,
    handleSubmit: handleProfileSubmit,
    reset: resetProfile,
    formState: { errors: profileErrors },
  } = useForm({
    resolver: zodResolver(updateProfileSchema),
    defaultValues: { email: '', display_name: '' },
  });

  const {
    register: registerPassword,
    handleSubmit: handlePasswordSubmit,
    reset: resetPassword,
    formState: { errors: passwordErrors },
  } = useForm({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const loadProfile = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getProfile();
      if (data?.user) {
        setMeta({
          username: data.user.username || '',
          created_at: data.user.created_at || '',
          email: data.user.email || '',
        });
        resetProfile({
          email: data.user.email || '',
          display_name: data.user.display_name || '',
        });
        onUserUpdated?.(data.user);
      }
    } catch (err) {
      const saved = localStorage.getItem('user');
      if (saved) {
        const user = JSON.parse(saved);
        setMeta({
          username: user.username || '',
          created_at: user.created_at || '',
          email: user.email || '',
        });
        resetProfile({
          email: user.email || '',
          display_name: user.display_name || '',
        });
      } else {
        setError('No se pudo cargar el perfil');
      }
    } finally {
      setLoading(false);
    }
  }, [onUserUpdated, resetProfile]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const onUpdateProfile = async (values) => {
    setLoading(true);
    setError(null);
    setSuccess(null);
    const prevEmail = meta.email;
    try {
      const data = await updateProfile({
        email: values.email,
        display_name: values.display_name,
      });
      if (data?.user) {
        setMeta({
          username: data.user.username || '',
          created_at: data.user.created_at || '',
          email: data.user.email || '',
        });
        resetProfile({
          email: data.user.email || '',
          display_name: data.user.display_name || '',
        });
        onUserUpdated?.(data.user);
        const emailChanged = prevEmail !== data.user.email;
        setSuccess(
          emailChanged
            ? 'Email actualizado. Serás redirigido al inicio de sesión…'
            : 'Perfil actualizado correctamente'
        );
        if (emailChanged) {
          setTimeout(() => onLogout?.(), 2000);
        }
      }
    } catch (err) {
      setError(err.response?.data?.error || err.response?.data?.message || 'Error al actualizar perfil');
    } finally {
      setLoading(false);
    }
  };

  const onChangePassword = async (values) => {
    setPasswordError(null);
    setPasswordSuccess(null);
    try {
      const data = await changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      });
      if (data?.success) {
        setPasswordSuccess('Contraseña actualizada. Serás redirigido al inicio de sesión…');
        resetPassword({
          currentPassword: '',
          newPassword: '',
          confirmPassword: '',
        });
        setTimeout(() => onLogout?.(), 2000);
      }
    } catch (err) {
      setPasswordError(err.response?.data?.error || err.response?.data?.message || 'Error al cambiar contraseña');
    }
  };

  return (
    <div className="exec-admin-page" data-tour="perfil">
      <EcoViewShell onBack={onBack} className="eco-feature-view" dataTour="perfil">
        {loading && !meta.username ? (
          <div className="loading">Cargando perfil…</div>
        ) : (
          <div className="eco-grid-2 profile-grid">
            <Card className="profile-card profile-card-main" padding="spacious" data-tour="perfil-datos">
              <h2 className="exec-section-title">Información personal</h2>
              <p className="exec-section-desc">Datos visibles para el equipo administrativo</p>

              {error && <div className="error-message" role="alert">{error}</div>}
              {success && <div className="success-message" role="status">{success}</div>}

              <form onSubmit={handleProfileSubmit(onUpdateProfile)} className="profile-form">
                <Input
                  label="Usuario"
                  type="text"
                  value={meta.username || ''}
                  disabled
                  helperText="El nombre de usuario no se puede cambiar"
                />
                <Input
                  label="Nombre para mostrar"
                  type="text"
                  placeholder="Tu nombre en la plataforma"
                  maxLength={100}
                  error={profileErrors.display_name?.message}
                  {...registerProfile('display_name')}
                />
                <Input
                  label="Correo electrónico"
                  type="email"
                  required
                  error={profileErrors.email?.message}
                  {...registerProfile('email')}
                />
                <Input
                  label="Fecha de registro"
                  type="text"
                  value={
                    meta.created_at
                      ? new Date(meta.created_at).toLocaleDateString('es-CL')
                      : ''
                  }
                  disabled
                />
                <Button type="submit" variant="primary" loading={loading} leftIcon={<Icon name="save" size={16} />}>
                  Guardar cambios
                </Button>
              </form>
            </Card>

            <Card className="profile-card profile-card-security" padding="spacious" data-tour="perfil-seguridad">
              <h2 className="exec-section-title">Seguridad</h2>
              <p className="exec-section-desc">Actualiza tu contraseña de acceso</p>

              {passwordError && <div className="error-message" role="alert">{passwordError}</div>}
              {passwordSuccess && <div className="success-message" role="status">{passwordSuccess}</div>}

              <form onSubmit={handlePasswordSubmit(onChangePassword)} className="profile-form">
                <Input
                  label="Contraseña actual"
                  type="password"
                  required
                  prefix={<Icon name="lock" size={16} />}
                  error={passwordErrors.currentPassword?.message}
                  {...registerPassword('currentPassword')}
                />
                <Input
                  label="Nueva contraseña"
                  type="password"
                  required
                  helperText="Mínimo 8 caracteres con mayúsculas, números y símbolos"
                  prefix={<Icon name="lock" size={16} />}
                  error={passwordErrors.newPassword?.message}
                  {...registerPassword('newPassword')}
                />
                <Input
                  label="Confirmar contraseña"
                  type="password"
                  required
                  prefix={<Icon name="lock" size={16} />}
                  error={passwordErrors.confirmPassword?.message}
                  {...registerPassword('confirmPassword')}
                />
                <Button type="submit" variant="secondary" leftIcon={<Icon name="shield" size={16} />}>
                  Cambiar contraseña
                </Button>
              </form>
            </Card>
          </div>
        )}
      </EcoViewShell>
    </div>
  );
}
