import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from '../services/apiClient';
import { getProfile, updateAvatar } from '../services/user.api';
import { listRecommendations, listWaterAlerts } from '../services/sustainability.api';
import { queryKeys } from '../services/queryKeys';
import { captureElementAsPng, downloadDataUrl } from '../utils/captureScreenshot';
import { useToast } from './ToastContext';
import { useConfirm } from './ConfirmContext';
import { getEnvNumber } from '../config/env';
import { canShowNavItem, resolveNavRole } from '../config/navigation';
import Modal from '../components/ui/Modal';
import { Button } from '../components/ui';

const AppShellContext = createContext(null);

export function AppShellProvider({ user, onLogout, refreshUser, children }) {
  const { pushToast } = useToast();
  const { openConfirm } = useConfirm();
  const queryClient = useQueryClient();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [profileData, setProfileData] = useState({
    username: '',
    email: '',
    display_name: '',
    created_at: '',
    avatar_url: '',
  });
  const [avatarUrl, setAvatarUrl] = useState(() => {
    try {
      const savedUser = localStorage.getItem('user');
      if (savedUser) return JSON.parse(savedUser)?.avatar_url || '';
    } catch {
      /* ignore */
    }
    return '';
  });
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [avatarLoading, setAvatarLoading] = useState(false);
  const [avatarError, setAvatarError] = useState(null);
  const avatarInputRef = useRef(null);

  const { isAdmin } = resolveNavRole(user);
  const showNav = useCallback((menuKey) => canShowNavItem(menuKey, user), [user]);

  const getUserDisplayName = useCallback(
    () => profileData.display_name || user?.display_name || profileData.username || user?.username || 'Usuario',
    [profileData, user]
  );

  const getUserDisplayRole = useCallback(() => {
    const role = user?.role || 'resident';
    if (role === 'admin') return 'Administrador';
    if (role === 'viewer') return 'Visualizador';
    return 'Residente';
  }, [user]);

  const recommendationsQuery = useQuery({
    queryKey: queryKeys.shell.recommendations,
    queryFn: async () => {
      const data = await listRecommendations();
      return data?.recommendations || [];
    },
  });

  const waterAlertsQuery = useQuery({
    queryKey: queryKeys.shell.waterAlertsCount,
    queryFn: async () => {
      const data = await listWaterAlerts({ acknowledged: false });
      return data.activeCount ?? 0;
    },
    refetchInterval: getEnvNumber('DASHBOARD_POLL_MS', 60000),
  });

  const recommendations = recommendationsQuery.data || [];
  const waterAlertsCount = waterAlertsQuery.data ?? 0;

  useEffect(() => {
    const loadProfile = async () => {
      try {
        const data = await getProfile();
        if (data?.user) {
          setProfileData(data.user);
          const url = data.user.avatar_url || '';
          setAvatarUrl(url);
          const saved = localStorage.getItem('user');
          if (saved) {
            const u = { ...JSON.parse(saved), avatar_url: url };
            if (data.user.email) u.email = data.user.email;
            if (data.user.display_name) u.display_name = data.user.display_name;
            localStorage.setItem('user', JSON.stringify(u));
          }
        }
      } catch {
        const saved = localStorage.getItem('user');
        if (saved) {
          try {
            const u = JSON.parse(saved);
            if (u.avatar_url) {
              setAvatarUrl(u.avatar_url);
              setProfileData((prev) => ({ ...prev, avatar_url: u.avatar_url }));
            }
          } catch {
            /* ignore */
          }
        }
      }
    };
    const timer = setTimeout(loadProfile, 100);
    return () => clearTimeout(timer);
  }, []);

  const handleNotificationUnreadChange = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: queryKeys.shell.waterAlertsCount });
    queryClient.invalidateQueries({ queryKey: queryKeys.shell.recommendations });
  }, [queryClient]);

  const handleProfileUserUpdated = useCallback((updatedUser) => {
    setProfileData((prev) => ({ ...prev, ...updatedUser }));
    if (updatedUser.avatar_url !== undefined) setAvatarUrl(updatedUser.avatar_url || '');
    const saved = localStorage.getItem('user');
    if (saved) {
      try {
        localStorage.setItem('user', JSON.stringify({ ...JSON.parse(saved), ...updatedUser }));
      } catch {
        /* ignore */
      }
    }
    refreshUser?.();
  }, [refreshUser]);

  const openAvatarModal = () => {
    setAvatarError(null);
    setAvatarPreview(avatarUrl || '');
    setShowAvatarModal(true);
  };

  const closeAvatarModal = () => {
    setShowAvatarModal(false);
    setAvatarLoading(false);
    setAvatarError(null);
    setAvatarPreview('');
    if (avatarInputRef.current) avatarInputRef.current.value = '';
  };

  const processAvatarFile = async (file) => {
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setAvatarError('Formato no permitido. Usa PNG/JPG/WEBP.');
      return;
    }
    if (file.size > 3 * 1024 * 1024) {
      setAvatarError('Archivo demasiado grande. Máximo 3MB.');
      return;
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = () => reject(new Error('No se pudo leer el archivo'));
      reader.readAsDataURL(file);
    });
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error('Imagen inválida'));
      i.src = dataUrl;
    });
    const TARGET = 256;
    const canvas = document.createElement('canvas');
    canvas.width = TARGET;
    canvas.height = TARGET;
    const ctx = canvas.getContext('2d');
    const side = Math.min(img.width, img.height);
    const sx = Math.floor((img.width - side) / 2);
    const sy = Math.floor((img.height - side) / 2);
    ctx.drawImage(img, sx, sy, side, side, 0, 0, TARGET, TARGET);
    let out = canvas.toDataURL('image/jpeg', 0.85);
    setAvatarPreview(out);
    setAvatarError(null);
  };

  const handleSaveAvatar = async () => {
    if (!avatarPreview) {
      setAvatarError('Selecciona una imagen primero.');
      return;
    }
    try {
      setAvatarLoading(true);
      const data = await updateAvatar({ avatar: avatarPreview });
      if (data?.success && data?.user) {
        const url = data.user.avatar_url || '';
        setAvatarUrl(url);
        setProfileData((prev) => ({ ...prev, avatar_url: url }));
        const saved = localStorage.getItem('user');
        if (saved) {
          const u = JSON.parse(saved);
          u.avatar_url = url;
          localStorage.setItem('user', JSON.stringify(u));
        }
        pushToast('success', 'Foto de perfil actualizada');
        closeAvatarModal();
      }
    } catch (err) {
      setAvatarError(err.response?.data?.message || 'Error al actualizar la foto');
    } finally {
      setAvatarLoading(false);
    }
  };

  const handleDeleteAvatar = () => {
    openConfirm({
      title: 'Eliminar foto de perfil',
      message: 'Esto quitará tu foto y volverás al avatar por defecto. ¿Continuar?',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      variant: 'danger',
      onConfirm: async () => {
        try {
          setAvatarLoading(true);
          const response = await apiClient.delete('/api/user/avatar');
          if (response.data?.success) {
            setAvatarUrl('');
            setAvatarPreview('');
            setProfileData((prev) => ({ ...prev, avatar_url: '' }));
            pushToast('success', 'Foto eliminada');
            closeAvatarModal();
          }
        } catch (err) {
          pushToast('error', err.response?.data?.message || 'Error al eliminar la foto');
        } finally {
          setAvatarLoading(false);
        }
      },
    });
  };

  const handleScreenshot = async () => {
    const target = document.querySelector('.dashboard-main') || document.querySelector('#main-content');
    if (!target) {
      pushToast('error', 'No se encontró el área de captura');
      return;
    }
    const isDark = document.documentElement.classList.contains('dark-mode');
    try {
      const dataUrl = await captureElementAsPng(target, {
        backgroundColor: isDark ? '#0f172a' : '#f8fafc',
      });
      downloadDataUrl(dataUrl, `ecovista-captura-${new Date().toISOString().slice(0, 10)}.png`);
      pushToast('success', 'Captura guardada');
    } catch (err) {
      console.error('Screenshot capture failed:', err);
      pushToast('error', 'No se pudo tomar la captura');
    }
  };

  const value = {
    user,
    onLogout,
    refreshUser,
    sidebarCollapsed,
    setSidebarCollapsed,
    avatarUrl,
    openAvatarModal,
    recommendations,
    waterAlertsCount,
    showNav,
    getUserDisplayName,
    getUserDisplayRole,
    isAdmin,
    handleNotificationUnreadChange,
    handleProfileUserUpdated,
    handleScreenshot,
    profileData,
  };

  return (
    <AppShellContext.Provider value={value}>
      {children}
      {showAvatarModal && (
        <Modal open onClose={closeAvatarModal} title="Foto de perfil" size="sm">
          {avatarError && <div className="modal-message error" role="alert">{avatarError}</div>}
          <div className="avatar-uploader">
            <div className="avatar-preview">
              {avatarPreview ? (
                <img src={avatarPreview} alt="Preview avatar" />
              ) : (
                <div className="avatar-placeholder">
                  <span>Sin foto</span>
                  <small>Se ajustará a 256×256</small>
                </div>
              )}
            </div>
            <div className="avatar-controls">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => processAvatarFile(e.target.files?.[0])}
                className="avatar-file-input"
              />
            </div>
          </div>
          <div className="modal-actions" style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
            {avatarUrl && (
              <Button variant="danger" onClick={handleDeleteAvatar} disabled={avatarLoading}>
                Eliminar foto
              </Button>
            )}
            <Button variant="ghost" onClick={closeAvatarModal} disabled={avatarLoading}>
              Cancelar
            </Button>
            <Button variant="primary" onClick={handleSaveAvatar} loading={avatarLoading}>
              Guardar
            </Button>
          </div>
        </Modal>
      )}
    </AppShellContext.Provider>
  );
}

export function useAppShell() {
  const ctx = useContext(AppShellContext);
  if (!ctx) throw new Error('useAppShell must be used within AppShellProvider');
  return ctx;
}
