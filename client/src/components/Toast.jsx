import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  if (!toast) return null;
  const Icon = toast.type === 'success' ? CheckCircle2 : AlertCircle;
  return (
    <div className={`toast toast-${toast.type || 'error'}`} role="status">
      <Icon size={18} />
      <span>{toast.message}</span>
      <button className="icon-button toast-close" onClick={onClose} aria-label="Dismiss notification"><X size={16} /></button>
    </div>
  );
}
