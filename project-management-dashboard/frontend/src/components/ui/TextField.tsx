import type { InputHTMLAttributes } from 'react';
import clsx from 'clsx';

export default function TextField(props: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={clsx(
        'w-full rounded-md border border-canvas-line bg-canvas-raised px-3 py-2 text-sm outline-none placeholder:text-muted-text focus:border-amber focus:ring-1 focus:ring-amber',
        props.className
      )}
    />
  );
}
