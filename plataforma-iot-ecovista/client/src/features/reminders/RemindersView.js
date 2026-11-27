import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { useConfirm } from '../../context/ConfirmContext';
import { BackButton } from '../../components/ui/eco';
import Modal from '../../components/ui/Modal';
import { Button, Input, Textarea } from '../../components/ui';
import ViewSkeleton from '../../components/ui/ViewSkeleton';
import EmptyState from '../../components/ui/EmptyState';

export default function RemindersView({ onBack }) {
  const { pushToast } = useToast();
  const { openConfirm } = useConfirm();
  const [remindersList, setRemindersList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ title: '', description: '', reminder_at: '', type: 'manual' });

  const fetchReminders = useCallback(async () => {
    try {
      setLoading(true);
      const r = await apiClient.get('/api/reminders');
      setRemindersList(r.data?.reminders || []);
    } catch {
      setRemindersList([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchReminders();
  }, [fetchReminders]);

  const createReminder = async () => {
    try {
      await apiClient.post('/api/reminders', form);
      pushToast('success', 'Recordatorio creado');
      setShowModal(false);
      setForm({ title: '', description: '', reminder_at: '', type: 'manual' });
      fetchReminders();
    } catch (err) {
      pushToast('error', err.response?.data?.message || 'Error al crear recordatorio');
    }
  };

  const markReminderRead = async (id) => {
    try {
      await apiClient.patch(`/api/reminders/${id}/read`, {});
      setRemindersList((prev) => prev.map((r) => (r.id === id ? { ...r, is_read: true } : r)));
    } catch (err) {
      pushToast('error', err.response?.data?.message || 'Error');
    }
  };

  const deleteReminder = async (id) => {
    try {
      await apiClient.delete(`/api/reminders/${id}`);
      pushToast('success', 'Recordatorio eliminado');
      fetchReminders();
    } catch (err) {
      pushToast('error', err.response?.data?.message || 'Error al eliminar');
    }
  };

  if (loading) return <ViewSkeleton label="Recordatorios" />;

  return (
    <div className="general-settings-section eco-feature-view" data-tour="recordatorios">
      <BackButton onBack={onBack} />
      <div className="avisos-page-header">
        <Button
          variant="primary"
          onClick={() => {
            setForm({
              title: '',
              description: '',
              reminder_at: new Date().toISOString().slice(0, 16),
              type: 'manual',
            });
            setShowModal(true);
          }}
        >
          Nuevo recordatorio
        </Button>
      </div>

      {remindersList.length === 0 ? (
        <EmptyState
          title="No tienes recordatorios"
          description="Crea recordatorios para no olvidar pagos, mantenimientos u otras tareas importantes."
        />
      ) : (
        <div data-tour="recordatorios-lista">
          {remindersList.map((r) => (
            <div key={r.id} className={`reminder-card ${r.is_read ? 'reminder-read' : ''}`}>
              <div className="reminder-card-content">
                <h3 className="reminder-card-title">{r.title}</h3>
                {r.description && <p className="reminder-card-desc">{r.description}</p>}
                <div className="reminder-card-meta">
                  {new Date(r.reminder_at).toLocaleString()} · {r.type}
                </div>
              </div>
              <div className="reminder-card-actions">
                {!r.is_read && (
                  <Button size="sm" variant="secondary" onClick={() => markReminderRead(r.id)}>
                    Marcar leído
                  </Button>
                )}
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() =>
                    openConfirm({
                      title: 'Eliminar recordatorio',
                      message: '¿Eliminar este recordatorio?',
                      onConfirm: () => deleteReminder(r.id),
                    })
                  }
                >
                  Eliminar
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={showModal} onClose={() => setShowModal(false)} title="Nuevo recordatorio" size="sm">
        <Input
          label="Título"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          placeholder="Ej: Pago de servicios"
          required
        />
        <Input
          label="Fecha y hora"
          type="datetime-local"
          value={form.reminder_at}
          onChange={(e) => setForm({ ...form, reminder_at: e.target.value })}
          required
        />
        <Textarea
          label="Descripción (opcional)"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          rows={2}
          placeholder="Detalles..."
        />
        <div style={{ display: 'flex', gap: '0.5rem', justifyContent: 'flex-end', marginTop: '1rem' }}>
          <Button variant="ghost" onClick={() => setShowModal(false)}>
            Cancelar
          </Button>
          <Button
            variant="primary"
            disabled={!form.title || !form.reminder_at}
            onClick={createReminder}
          >
            Crear
          </Button>
        </div>
      </Modal>
    </div>
  );
}
