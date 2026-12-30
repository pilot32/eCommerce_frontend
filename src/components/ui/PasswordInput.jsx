import { useState } from 'react';
import { Eye, EyeOff, KeyRound } from 'lucide-react';
import Input from './Input';

export default function PasswordInput({ id, ...props }) {
  const [visible, setVisible] = useState(false);
  const VisibilityIcon = visible ? EyeOff : Eye;
  const action = visible ? 'Hide password' : 'Show password';

  return (
    <Input
      {...props}
      id={id}
      type={visible ? 'text' : 'password'}
      leftIcon={<KeyRound size={18} aria-hidden="true" />}
      rightIcon={
        <button
          type="button"
          aria-label={action}
          aria-controls={id}
          title={action}
          onClick={() => setVisible((value) => !value)}
          className="flex size-8 items-center justify-center rounded text-ink-soft hover:text-maroon focus-visible:outline-2 focus-visible:outline-maroon"
        >
          <VisibilityIcon size={18} aria-hidden="true" />
        </button>
      }
    />
  );
}
