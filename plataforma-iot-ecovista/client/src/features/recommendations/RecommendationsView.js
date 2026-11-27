import React, { useState, useEffect, useCallback } from 'react';
import apiClient from '../../services/apiClient';
import { useToast } from '../../context/ToastContext';
import { BackButton } from '../../components/ui/eco';
import usePaginatedList from '../../hooks/usePaginatedList';
import '../../features/gestion/legacy-admin.css';

function filterRecommendation(rec, q, recFilterType, recFilterRead) {
  if (recFilterType !== 'all' && rec.type !== recFilterType) return false;
  if (recFilterRead === 'read' && !rec.is_read) return false;
  if (recFilterRead === 'unread' && rec.is_read) return false;
  if (q) {
    const hay = [rec.title, rec.description, rec.created_by_username]
      .filter(Boolean)
      .some((v) => String(v).toLowerCase().includes(q));
    if (!hay) return false;
  }
  return true;
}

export default function RecommendationsView({ onBack, onRecommendationsChange }) {
  const { pushToast } = useToast();

  const [recommendations, setRecommendations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [recFilterType, setRecFilterType] = useState('all');
  const [recFilterRead, setRecFilterRead] = useState('all');

  const filterFn = useCallback(
    (rec, q) => filterRecommendation(rec, q, recFilterType, recFilterRead),
    [recFilterType, recFilterRead],
  );

  const {
    page: recPage,
    setPage: setRecPage,
    perPage: recPerPage,
    setPerPage: setRecPerPage,
    filteredItems: filteredRecommendations,
    paginatedItems: paginatedRecommendations,
    totalPages: recTotalPages,
    renderPagination,
  } = usePaginatedList({
    items: recommendations,
    filterFn,
    initialPerPage: 5,
    perPageOptions: [5, 10, 25],
  });

  const fetchRecommendations = useCallback(async () => {
    try {
      setLoading(true);
      const response = await apiClient.get('/api/recommendations');
      setRecommendations(response.data?.recommendations || []);
    } catch {
      setRecommendations([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRecommendations();
  }, [fetchRecommendations]);

  const markRecommendationAsRead = async (id) => {
    try {
      await apiClient.put(`/api/recommendations/${id}/read`, {});
      setRecommendations((prev) => prev.map((rec) => (
        String(rec.id) === String(id) ? { ...rec, is_read: true } : rec
      )));
      onRecommendationsChange?.();
    } catch (err) {
      pushToast('error', err.response?.data?.message || 'No se pudo marcar como leída');
    }
  };

  const unreadCount = recommendations.filter((r) => !r.is_read).length;
  const readCount = recommendations.filter((r) => r.is_read).length;

  return (
    <div className="recommendations-page-section" data-tour="recomendaciones">
      <BackButton onBack={onBack} />
      <div className="section-header recommendations-page-header">
        {unreadCount > 0 && (
          <span className="recommendations-badge">
            {unreadCount} nueva{unreadCount > 1 ? 's' : ''}
          </span>
        )}
      </div>
      <p className="recommendations-page-desc">
        Recomendaciones personalizadas del administrador para ayudarte a ahorrar energía y agua.
      </p>
      {loading ? (
        <div className="loading" style={{ padding: '2rem', textAlign: 'center' }}>Cargando recomendaciones...</div>
      ) : (
        <>
          <div className="recommendations-tabs" data-tour="recomendaciones-filtros">
            <button
              type="button"
              className={`recommendations-tab ${recFilterRead === 'unread' ? 'active' : ''}`}
              onClick={() => { setRecFilterRead('unread'); setRecPage(1); }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <line x1="12" y1="16" x2="12" y2="12" />
                <line x1="12" y1="8" x2="12.01" y2="8" />
              </svg>
              Nuevas ({unreadCount})
            </button>
            <button
              type="button"
              className={`recommendations-tab ${recFilterRead === 'read' ? 'active' : ''}`}
              onClick={() => { setRecFilterRead('read'); setRecPage(1); }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                <polyline points="14 2 14 8 20 8" />
                <line x1="16" y1="13" x2="8" y2="13" />
                <line x1="16" y1="17" x2="8" y2="17" />
              </svg>
              Historial ({readCount})
            </button>
            <button
              type="button"
              className={`recommendations-tab ${recFilterRead === 'all' ? 'active' : ''}`}
              onClick={() => { setRecFilterRead('all'); setRecPage(1); }}
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="4" width="18" height="18" rx="2" />
                <line x1="16" y1="2" x2="16" y2="6" />
                <line x1="8" y1="2" x2="8" y2="6" />
                <line x1="3" y1="10" x2="21" y2="10" />
              </svg>
              Todas
            </button>
          </div>
          <div className="table-toolbar recommendations-toolbar" style={{ marginBottom: '1.5rem', display: 'flex', flexWrap: 'wrap', gap: '0.75rem', alignItems: 'center' }}>
            <select
              value={recFilterType}
              onChange={(e) => { setRecFilterType(e.target.value); setRecPage(1); }}
              className="table-filter-select"
            >
              <option value="all">Todos los tipos</option>
              <option value="electricity">Electricidad</option>
              <option value="water">Agua</option>
              <option value="general">General</option>
            </select>
          </div>
          {filteredRecommendations.length === 0 ? (
            <div className="no-recommendations no-recommendations-filtered">
              <div className="no-recommendations-icon">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="#9DB838" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="16" y1="13" x2="8" y2="13" />
                  <line x1="16" y1="17" x2="8" y2="17" />
                </svg>
              </div>
              <p>
                {recFilterRead === 'read'
                  ? 'No hay recomendaciones en el historial.'
                  : recFilterRead === 'unread'
                    ? 'No tienes recomendaciones nuevas.'
                    : 'No hay resultados para el filtro seleccionado.'}
              </p>
              <small>
                {recFilterRead === 'read'
                  ? 'Las recomendaciones que marques como leídas aparecerán aquí.'
                  : 'Cuando el administrador te envíe recomendaciones, aparecerán aquí.'}
              </small>
            </div>
          ) : (
            <>
              <div className="saving-tips-grid recommendations-grid" data-tour="recomendaciones-lista">
                {paginatedRecommendations.map((rec) => (
                  <div
                    key={rec.id}
                    className={`saving-tip-card recommendation-card ${rec.type === 'electricity' ? 'tip-electricity' : rec.type === 'water' ? 'tip-water' : 'tip-general'} ${rec.is_read ? 'read' : 'unread'}`}
                    onClick={() => !rec.is_read && markRecommendationAsRead(rec.id)}
                    onKeyDown={(e) => {
                      if (!rec.is_read && (e.key === 'Enter' || e.key === ' ')) {
                        e.preventDefault();
                        markRecommendationAsRead(rec.id);
                      }
                    }}
                    role={rec.is_read ? undefined : 'button'}
                    tabIndex={rec.is_read ? undefined : 0}
                    style={{ cursor: rec.is_read ? 'default' : 'pointer' }}
                  >
                    <div className={`tip-icon ${rec.type === 'electricity' ? 'tip-icon-yellow' : rec.type === 'water' ? 'tip-icon-blue' : 'tip-icon-green'}`}>
                      {rec.type === 'electricity' ? (
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M13 2L3 14h8l-1 8 10-12h-8l1-8z" />
                        </svg>
                      ) : rec.type === 'water' ? (
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2.69l5.66 5.66a8 8 0 1 1-11.31 0z" />
                        </svg>
                      ) : (
                        <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
                          <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                          <line x1="12" y1="19" x2="12" y2="22" />
                          <line x1="8" y1="22" x2="16" y2="22" />
                        </svg>
                      )}
                    </div>
                    <div className="recommendation-content">
                      <h3>{rec.title}</h3>
                      <p>{rec.description}</p>
                      {!rec.is_read && (
                        <span className="recommendation-new-badge">
                          <svg width="12" height="12" viewBox="0 0 12 12" fill="currentColor">
                            <circle cx="6" cy="6" r="5" />
                          </svg>
                          Nuevo
                        </span>
                      )}
                      {rec.created_by_username && (
                        <div className="recommendation-author">Por: {rec.created_by_username}</div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
              {renderPagination(
                recPage,
                setRecPage,
                recTotalPages,
                recPerPage,
                setRecPerPage,
                filteredRecommendations.length,
                [6, 12, 24],
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
