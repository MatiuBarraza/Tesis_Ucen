import React, { useState, useRef, useEffect } from 'react';
import { searchFaq } from '../services/faq.api';
import { Icon } from './ui/Icon';
import './Chatbot.css';

const RESIDENT_QUICK = [
  '¿Cómo ver mi consumo?',
  '¿Cómo reducir mi consumo energético?',
  '¿Dónde están mis recomendaciones?',
];

const ADMIN_QUICK = [
  '¿Por qué subió el consumo?',
  '¿Qué ubicación gasta más?',
  '¿Cómo usar las comparativas del panel?',
  '¿Cómo configurar alertas?',
];

export default function Chatbot({ isAdmin = false }) {
  const quickQuestions = isAdmin ? ADMIN_QUICK : RESIDENT_QUICK;
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { from: 'bot', text: 'Hola, soy el asistente EcoVista. ¿En qué puedo ayudarte?' }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const listRef = useRef(null);

  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages, open]);

  const ask = async (question) => {
    const text = (question || input || '').trim();
    if (!text) return;
    setMessages((m) => [...m, { from: 'user', text }]);
    setInput('');
    setLoading(true);
    try {
      const data = await searchFaq({ q: text });
      const items = data?.items || [];
      if (items.length === 0) {
        setMessages((m) => [
          ...m,
          { from: 'bot', text: 'No encontré una respuesta para eso. Prueba con otra pregunta o revisa la sección de Recomendaciones.' }
        ]);
      } else {
        const top = items.slice(0, 3);
        top.forEach((it) => {
          setMessages((m) => [...m, { from: 'bot', text: `${it.question}\n${it.answer}` }]);
        });
      }
    } catch (err) {
      setMessages((m) => [
        ...m,
        { from: 'bot', text: 'No pude consultar las preguntas frecuentes en este momento. Inténtalo más tarde.' }
      ]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className={`chatbot-toggle ${open ? 'chatbot-toggle-open' : ''}`}
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? 'Cerrar asistente' : 'Abrir asistente'}
        title={open ? 'Cerrar asistente' : 'Abrir asistente'}
      >
        {open ? (
          <Icon name="x" size={22} strokeWidth={2} aria-hidden />
        ) : (
          <Icon name="message" size={22} strokeWidth={1.75} aria-hidden />
        )}
      </button>

      {open && (
        <div className="chatbot-window" role="dialog" aria-label="Asistente EcoVista">
          <div className="chatbot-header">
            <strong>Asistente EcoVista</strong>
            <span className="chatbot-header-status">en línea</span>
          </div>
          <div className="chatbot-messages" ref={listRef}>
            {messages.map((m, idx) => (
              <div key={idx} className={`chatbot-msg chatbot-msg-${m.from}`}>
                {m.text.split('\n').map((line, i) => (
                  <div key={i}>{line}</div>
                ))}
              </div>
            ))}
            {loading && <div className="chatbot-msg chatbot-msg-bot">Buscando…</div>}
          </div>
          <div className="chatbot-quick">
            {quickQuestions.map((q) => (
              <button key={q} type="button" className="chatbot-quick-btn" onClick={() => ask(q)} disabled={loading}>
                {q}
              </button>
            ))}
          </div>
          <form
            className="chatbot-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              ask();
            }}
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Escribe tu pregunta..."
              className="chatbot-input"
              disabled={loading}
            />
            <button type="submit" className="chatbot-send" disabled={loading || !input.trim()}>
              Enviar
            </button>
          </form>
        </div>
      )}
    </>
  );
}
