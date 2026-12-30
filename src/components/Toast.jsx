import { useToast } from '../context/ToastContext';
import successIcon from '../assets/icons/success.svg';
import errorIcon from '../assets/icons/error.svg';
import warningIcon from '../assets/icons/warning.svg';
import infoIcon from '../assets/icons/info.svg';

const toastColors = {
  success: 'border-l-teal',
  error: 'border-l-maroon',
  warning: 'border-l-gold-dark',
  info: 'border-l-gold',
};

const iconColors = {
  success: 'bg-teal',
  error: 'bg-maroon',
  warning: 'bg-gold-dark',
  info: 'bg-ink-soft',
};

const icons = {
  success: successIcon,
  error: errorIcon,
  warning: warningIcon,
  info: infoIcon,
};

export default function Toast() {
  const { toasts, removeToast } = useToast();

  if (toasts.length === 0) return null;

  return (
    <div className="pointer-events-none fixed inset-x-4 bottom-[calc(env(safe-area-inset-bottom)+5rem)] z-[45] mx-auto flex max-w-sm flex-col gap-2 sm:left-auto sm:mx-0">
      {toasts.map((toast) => (
        <div
          key={toast.id}
          role={toast.type === 'error' ? 'alert' : 'status'}
          className={`flex items-center gap-3 rounded-card border border-sand/70 border-l-4 bg-cream px-4 py-3 text-sm text-ink shadow-lift animate-slide-in ${toastColors[toast.type]}`}
        >
          <img src={icons[toast.type]} alt="" className={`h-5 w-5 shrink-0 rounded-full p-1 invert ${iconColors[toast.type]}`} />
          <span className="min-w-0 flex-1 wrap-anywhere">{toast.message}</span>
          <button
            type="button"
            aria-label="Dismiss notification"
            onClick={() => removeToast(toast.id)}
            className="pointer-events-auto grid size-8 shrink-0 place-items-center rounded text-lg leading-none text-ink-mute transition-colors hover:bg-gold-glow hover:text-ink focus-visible:outline-2 focus-visible:outline-gold-dark"
          >
            ×
          </button>
        </div>
      ))}
    </div>
  );
}
