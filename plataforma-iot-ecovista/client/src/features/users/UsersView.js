import React, { useState, useEffect, useCallback } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import apiClient from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { BackButton } from '../../components/ui/eco';
import { Modal, Button, Input, Select, EmptyState } from '../../components/ui';
import { Icon } from '../../components/ui/Icon';
import usePaginatedList from '../../hooks/usePaginatedList';
import { createUserSchema, updateUserSchema } from '../../lib/validations/user.schema';
import '../../features/gestion/legacy-admin.css';

const ROLE_OPTIONS = [
  { value: 'resident', label: 'Residente' },
  { value: 'admin', label: 'Administrador' },
  { value: 'viewer', label: 'Visualizador' },
];

const CREATE_DEFAULTS = {
  username: '',
  email: '',
  password: '',
  display_name: '',
  role: 'resident',
};

function filterUser(u, q, roleFilter) {
  const matchesSearch = !q
    || u.username.toLowerCase().includes(q)
    || (u.display_name && u.display_name.toLowerCase().includes(q))
    || (u.email && u.email.toLowerCase().includes(q));
  const matchesRole = roleFilter === 'all' || (u.role || 'resident') === roleFilter;
  return matchesSearch && matchesRole;
}

function sortUser(a, b, sortBy) {
  switch (sortBy) {
    case 'username':
      return (a.username || '').localeCompare(b.username || '');
    case 'role':
      return (a.role || 'resident').localeCompare(b.role || 'resident');
    case 'date':
      return new Date(b.created_at || 0) - new Date(a.created_at || 0);
    default:
      return (a.display_name || a.username || '').localeCompare(b.display_name || b.username || '');
  }
}

function UserModalForm({
  editingUser,
  onSubmit,
  userModalLoading,
  userModalError,
  userSuccess,
}) {
  const isEdit = Boolean(editingUser);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(isEdit ? updateUserSchema : createUserSchema),
    defaultValues: isEdit
      ? {
          username: editingUser.username || '',
          email: editingUser.email || '',
          display_name: editingUser.display_name || '',
        }
      : CREATE_DEFAULTS,
  });

  return (
    <form id="user-form" onSubmit={handleSubmit(onSubmit)} className="users-modal-form">
      {userModalError && <div className="modal-message error">{userModalError}</div>}
      {userSuccess && <div className="modal-message success">{userSuccess}</div>}
      <Input
        label="Nombre de usuario (para iniciar sesión)"
        type="text"
        required
        minLength={3}
        maxLength={50}
        disabled={userModalLoading}
        placeholder="Mínimo 3 caracteres"
        error={errors.username?.message}
        {...register('username')}
      />
      <Input
        label="Nombre para mostrar"
        type="text"
        maxLength={100}
        disabled={userModalLoading}
        placeholder="Nombre completo (opcional)"
        error={errors.display_name?.message}
        {...register('display_name')}
      />
      <Input
        label="Email"
        type="email"
        required
        disabled={userModalLoading}
        error={errors.email?.message}
        {...register('email')}
      />
      {!isEdit && (
        <>
          <Select
            label="Rol"
            required
            disabled={userModalLoading}
            options={ROLE_OPTIONS}
            error={errors.role?.message}
            {...register('role')}
          />
          <Input
            label="Contraseña"
            type="password"
            required
            minLength={8}
            disabled={userModalLoading}
            placeholder="Mínimo 8 caracteres"
            error={errors.password?.message}
            {...register('password')}
          />
        </>
      )}
    </form>
  );
}

export default function UsersView({ user, onBack, onLogout, isAdmin }) {
  const { pushToast } = useToast();
  const { openConfirm } = useConfirm();

  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [usersRoleFilter, setUsersRoleFilter] = useState('all');
  const [userError, setUserError] = useState(null);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [originalUserData, setOriginalUserData] = useState(null);
  const [userModalError, setUserModalError] = useState(null);
  const [userSuccess, setUserSuccess] = useState(null);
  const [userModalLoading, setUserModalLoading] = useState(false);

  const filterFn = useCallback(
    (u, q) => filterUser(u, q, usersRoleFilter),
    [usersRoleFilter],
  );

  const {
    search: searchTerm,
    setSearch: setSearchTerm,
    sortBy: usersSortBy,
    setSortBy: setUsersSortBy,
    page: usersPage,
    setPage: setUsersPage,
    perPage: usersPerPage,
    setPerPage: setUsersPerPage,
    filteredItems: filteredUsers,
    paginatedItems: paginatedUsers,
    totalPages,
    renderPagination,
  } = usePaginatedList({
    items: users,
    filterFn,
    sortFn: sortUser,
    initialSortBy: 'name',
    initialPerPage: 5,
  });

  const fetchUsers = useCallback(async () => {
    try {
      setUsersLoading(true);
      setUserError(null);
      const response = await apiClient.get('/api/users');
      if (response.data?.users) {
        setUsers(response.data.users);
        setUserError(null);
      } else {
        setUsers([]);
      }
    } catch (err) {
      let errorMessage = 'Error al cargar usuarios';
      if (!err.response) {
        if (err.code === 'ECONNREFUSED' || err.message?.includes('Network Error')) {
          errorMessage = 'No se puede conectar al servidor. Verifica que esté corriendo.';
        } else {
          errorMessage = `Error de conexión: ${err.message}`;
        }
        setUserError(errorMessage);
      } else if (err.response.status === 403) {
        setUsers([]);
        setUserError(null);
      } else if (err.response.status === 401) {
        setUserError('Sesión expirada. Por favor, inicia sesión nuevamente.');
      } else {
        errorMessage = err.response?.data?.error || err.message || errorMessage;
        setUserError(errorMessage);
      }
      setUsers([]);
    } finally {
      setUsersLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) fetchUsers();
  }, [isAdmin, fetchUsers]);

  const closeUserModal = () => {
    setShowUserModal(false);
    setUserModalError(null);
    setUserSuccess(null);
    setEditingUser(null);
    setOriginalUserData(null);
  };

  const openUserModal = (editUser = null) => {
    setUserModalError(null);
    setUserSuccess(null);
    if (editUser) {
      setEditingUser({ ...editUser });
      setOriginalUserData({
        username: editUser.username,
        email: editUser.email,
        display_name: editUser.display_name,
      });
    } else {
      setEditingUser(null);
      setOriginalUserData(null);
    }
    setShowUserModal(true);
  };

  const handleCreateUser = async (values) => {
    try {
      setUserModalLoading(true);
      setUserModalError(null);
      setUserSuccess(null);
      const response = await apiClient.post('/api/users', values);
      if (response.data?.success) {
        setUserSuccess('Usuario creado correctamente');
        await fetchUsers();
        setTimeout(() => {
          closeUserModal();
        }, 1500);
      }
    } catch (err) {
      setUserModalError(err.response?.data?.error || err.message || 'Error al crear usuario');
    } finally {
      setUserModalLoading(false);
    }
  };

  const handleUpdateUser = async (values) => {
    try {
      setUserModalLoading(true);
      setUserModalError(null);
      setUserSuccess(null);

      const response = await apiClient.put(`/api/users/${editingUser.id}`, {
        username: values.username.trim(),
        email: values.email,
        display_name: values.display_name || null,
      });

      if (response.data?.success) {
        const isCurrentUser = editingUser.id === user?.id;
        const usernameChanged = originalUserData && originalUserData.username !== response.data.user.username;
        const emailChanged = originalUserData && originalUserData.email !== response.data.user.email;
        const hasImportantChange = usernameChanged || emailChanged;

        if (isCurrentUser && hasImportantChange) {
          setUserSuccess('Usuario actualizado correctamente. Serás redirigido al login para iniciar sesión nuevamente.');
          await fetchUsers();
          setTimeout(() => {
            closeUserModal();
            onLogout?.();
          }, 2000);
        } else {
          setUserSuccess('Usuario actualizado correctamente');
          await fetchUsers();
          setTimeout(() => {
            closeUserModal();
          }, 1500);
        }
      }
    } catch (err) {
      setUserModalError(err.response?.data?.error || err.message || 'Error al actualizar usuario');
    } finally {
      setUserModalLoading(false);
    }
  };

  const handleDeleteUser = (userId) => {
    openConfirm({
      title: 'Eliminar usuario',
      message: 'Esta acción eliminará el usuario y su acceso. ¿Deseas continuar?',
      confirmText: 'Eliminar',
      cancelText: 'Cancelar',
      variant: 'danger',
      onConfirm: async () => {
        try {
          await apiClient.delete(`/api/users/${userId}`);
          pushToast('success', 'Usuario eliminado correctamente');
          fetchUsers();
        } catch (err) {
          pushToast('error', err.response?.data?.error || 'Error al eliminar usuario');
        }
      },
    });
  };

  const handleChangeUserRole = async (userId, newRole) => {
    try {
      const userToChange = users.find((u) => u.id === userId);
      const originalRole = userToChange?.role;
      const isCurrentUser = userId === user?.id;
      const roleChanged = originalRole !== newRole;

      const response = await apiClient.put(`/api/users/${userId}/role`, { role: newRole });

      if (response.data?.success) {
        if (isCurrentUser && roleChanged) {
          pushToast('success', 'Rol actualizado correctamente. Serás redirigido al login para iniciar sesión nuevamente.');
          await fetchUsers();
          setTimeout(() => onLogout?.(), 2000);
        } else {
          pushToast('success', response.data.message || 'Rol actualizado correctamente');
          fetchUsers();
        }
      }
    } catch (err) {
      pushToast('error', err.response?.data?.error || 'Error al cambiar el rol del usuario');
    }
  };

  if (!isAdmin) {
    return (
      <div className="exec-admin-page">
        <div className="system-section">
          <BackButton onBack={onBack} />
          <p>No tienes permisos para gestionar usuarios.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="exec-admin-page" data-tour="gestion-usuarios">
      <div className="system-section">
        <BackButton onBack={onBack} />
        <div className="system-card">
          <div className="card-header" data-tour="gestion-usuarios-acciones">
            <h2>Usuarios</h2>
            <div className="card-actions">
              <Input
                type="search"
                placeholder="Buscar usuario..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="users-search-input"
                prefix={<Icon name="search" size={16} />}
              />
              <Select
                value={usersRoleFilter}
                onChange={(e) => { setUsersRoleFilter(e.target.value); setUsersPage(1); }}
                className="users-filter-select"
                options={[
                  { value: 'all', label: 'Todos los roles' },
                  ...ROLE_OPTIONS,
                ]}
                aria-label="Filtrar por rol"
              />
              <Select
                value={usersSortBy}
                onChange={(e) => { setUsersSortBy(e.target.value); setUsersPage(1); }}
                className="users-filter-select"
                options={[
                  { value: 'name', label: 'Ordenar: Nombre' },
                  { value: 'username', label: 'Ordenar: Usuario' },
                  { value: 'role', label: 'Ordenar: Rol' },
                  { value: 'date', label: 'Ordenar: Fecha' },
                ]}
                aria-label="Ordenar por"
              />
              <Button type="button" variant="primary" onClick={() => openUserModal()} leftIcon={<Icon name="userPlus" size={16} />}>
                Añadir Nuevo Usuario
              </Button>
            </div>
          </div>

          {userError && !showUserModal && (
            <div className="modal-message error" style={{ marginBottom: '1rem' }}>{userError}</div>
          )}

          {usersLoading ? (
            <div className="loading">Cargando usuarios...</div>
          ) : (
            <>
              <div className="users-table" data-tour="gestion-usuarios-tabla">
                <div className="users-header">
                  <span>NOMBRE</span>
                  <span>USUARIO</span>
                  <span>ROL</span>
                  <span>EMAIL</span>
                  <span>FECHA REGISTRO</span>
                  <span className="users-header-actions">ACCIONES</span>
                </div>

                {filteredUsers.length === 0 ? (
                  <EmptyState
                    icon={<Icon name="users" size={28} strokeWidth={1.5} />}
                    title={
                      searchTerm || usersRoleFilter !== 'all'
                        ? 'No se encontraron usuarios con esos filtros'
                        : 'No hay usuarios registrados'
                    }
                    description={
                      searchTerm || usersRoleFilter !== 'all'
                        ? 'Prueba con otros filtros o limpia la búsqueda.'
                        : 'Crea el primer usuario para comenzar.'
                    }
                    action={(
                      <Button variant="primary" size="sm" onClick={() => openUserModal()}>
                        Añadir usuario
                      </Button>
                    )}
                  />
                ) : (
                  paginatedUsers.map((row) => (
                    <div key={row.id} className="users-row">
                      <span className="user-name">{row.display_name || row.username}</span>
                      <span className="user-username">{row.username}</span>
                      <span className="user-role-cell">
                        <select
                          className={`role-select ${(row.role === 'admin' || row.username === 'admin') ? 'administrador' : row.role === 'viewer' ? 'viewer' : 'residente'}`}
                          value={row.role || 'resident'}
                          onChange={(e) => {
                            const newRole = e.target.value;
                            if (newRole !== row.role) {
                              openConfirm({
                                title: 'Cambiar rol de usuario',
                                message: `¿Cambiar el rol de "${row.username}" a ${newRole === 'admin' ? 'Administrador' : newRole === 'resident' ? 'Residente' : 'Visualizador'}?`,
                                confirmText: 'Cambiar',
                                cancelText: 'Cancelar',
                                variant: 'warning',
                                onConfirm: () => handleChangeUserRole(row.id, newRole),
                              });
                            }
                          }}
                          disabled={row.username === 'admin' && row.role === 'admin'}
                          title={row.username === 'admin' && row.role === 'admin' ? 'No se puede cambiar el rol del administrador principal' : 'Cambiar rol'}
                        >
                          <option value="admin">Administrador</option>
                          <option value="resident">Residente</option>
                          <option value="viewer">Visualizador</option>
                        </select>
                      </span>
                      <span>{row.email}</span>
                      <span>{new Date(row.created_at).toLocaleDateString('es-ES')}</span>
                      <span className="user-actions-cell">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          iconOnly
                          className="btn-action btn-edit"
                          onClick={() => openUserModal(row)}
                          aria-label="Editar usuario"
                          title="Editar usuario"
                          leftIcon={<Icon name="edit" size={18} strokeWidth={2} />}
                        />
                        {row.username !== 'admin' && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="btn-action btn-delete"
                            onClick={() => handleDeleteUser(row.id)}
                            title="Eliminar usuario"
                            aria-label="Eliminar usuario"
                            leftIcon={<Icon name="trash" size={18} strokeWidth={2} />}
                          >
                            <span className="btn-action-label">Eliminar</span>
                          </Button>
                        )}
                      </span>
                    </div>
                  ))
                )}
              </div>

              {filteredUsers.length > 0 && renderPagination(
                usersPage,
                setUsersPage,
                totalPages,
                usersPerPage,
                setUsersPerPage,
                filteredUsers.length,
              )}
            </>
          )}
        </div>
      </div>

      <Modal
        open={showUserModal}
        onClose={closeUserModal}
        title={editingUser ? 'Editar Usuario' : 'Nuevo Usuario'}
        size="md"
        footer={(
          <div className="modal-actions users-modal-actions">
            {editingUser && editingUser.username !== 'admin' && (
              <Button
                variant="danger"
                onClick={() => {
                  const userId = editingUser.id;
                  closeUserModal();
                  handleDeleteUser(userId);
                }}
                disabled={userModalLoading}
              >
                Eliminar usuario
              </Button>
            )}
            <Button variant="ghost" onClick={closeUserModal} disabled={userModalLoading}>
              Cancelar
            </Button>
            <Button
              variant="primary"
              type="submit"
              form="user-form"
              loading={userModalLoading}
            >
              {editingUser ? 'Actualizar' : 'Crear'}
            </Button>
          </div>
        )}
      >
        {showUserModal && (
          <UserModalForm
            key={editingUser?.id ?? 'create'}
            editingUser={editingUser}
            onSubmit={editingUser ? handleUpdateUser : handleCreateUser}
            userModalLoading={userModalLoading}
            userModalError={userModalError}
            userSuccess={userSuccess}
          />
        )}
      </Modal>
    </div>
  );
}
