import type { ButtonHTMLAttributes, ReactNode } from 'react'

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
  children: ReactNode
}

export function Button({ variant = 'primary', className = '', children, ...props }: Props) {
  const styles = {
    primary: 'bg-accent text-accent-fg shadow-sm hover:bg-accent/90',
    secondary: 'border border-line bg-surface text-ink shadow-sm hover:bg-subtle',
    ghost: 'text-body hover:bg-subtle hover:text-ink',
    danger: 'bg-danger-text text-white shadow-sm hover:opacity-90',
  }
  return <button className={`inline-flex items-center justify-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-50 ${styles[variant]} ${className}`} {...props}>{children}</button>
}
