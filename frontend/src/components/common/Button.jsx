const Button = ({ 
  children, 
  onClick, 
  type = "button", 
  className = "", 
  variant = "primary",
  size = "medium",
  disabled = false,
  loading = false,
  ariaLabel,
  ariaDescribedBy,
  ...props
}) => {
  const baseClasses = "inline-flex items-center justify-center gap-2 font-medium rounded-lg transition-colors duration-150 focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-brand-600 dark:focus-visible:ring-brand-400 focus-visible:ring-offset-white dark:focus-visible:ring-offset-slate-900";

  const sizeClasses = {
    small: "px-3 py-1.5 text-sm min-h-[32px]",
    medium: "px-4 py-2 text-sm min-h-[40px]",
    large: "px-6 py-3 text-base min-h-[48px]"
  };

  // One brand accent: walnut in light mode, light walnut (with dark text) in dark mode.
  const variantClasses = {
    primary: "bg-brand-700 hover:bg-brand-800 text-white dark:bg-brand-400 dark:hover:bg-brand-300 dark:text-slate-900",
    secondary: "border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800",
    // Kept for existing pages: now the same calm secondary style (used for icon buttons)
    "glass-secondary": "border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800",
    outline: "border border-slate-300 dark:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 bg-transparent",
    ghost: "hover:bg-slate-100 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300",
    danger: "bg-red-600 hover:bg-red-700 text-white"
  };

  const disabledClasses = "bg-slate-200 dark:bg-slate-700 text-slate-400 dark:text-slate-500 cursor-not-allowed";

  const finalClasses = `${baseClasses} ${sizeClasses[size]} ${
    disabled || loading ? disabledClasses : variantClasses[variant]
  } ${className}`;

  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled || loading}
      className={finalClasses}
      aria-label={ariaLabel}
      aria-describedby={ariaDescribedBy}
      aria-disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && (
        <div 
          className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin"
          aria-hidden="true"
        />
      )}
      {children}
    </button>
  );
};

export default Button;
