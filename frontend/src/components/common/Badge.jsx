const Badge = ({ 
  children, 
  variant = "default", 
  size = "medium",
  className = "" 
}) => {
  const baseClasses = "inline-flex items-center font-medium rounded-full";
  
  const sizeClasses = {
    small: "px-2 py-0.5 text-xs",
    medium: "px-2.5 py-0.5 text-xs",
    large: "px-3 py-1 text-sm"
  };

  // Same meaning as the storefront: green = done/ok, yellow = waiting/attention, red = problem, walnut = brand/in progress
  const ok = "bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300";
  const warn = "bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300";
  const bad = "bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300";
  const brand = "bg-brand-100 text-brand-800 dark:bg-brand-900/40 dark:text-brand-300";
  const neutral = "bg-slate-100 text-slate-700 dark:bg-slate-700/60 dark:text-slate-300";

  const variantClasses = {
    success: ok,
    warning: warn,
    error: bad,
    info: brand,

    // Stock status
    normal: ok,
    low: warn,
    critical: bad,

    // Production status
    completed: ok,
    "in-progress": brand,
    delayed: bad,
    pending: warn,

    // General
    default: neutral,
    primary: brand,
    secondary: neutral
  };

  const finalClasses = `${baseClasses} ${sizeClasses[size]} ${variantClasses[variant] || neutral} ${className}`;

  return (
    <span className={finalClasses}>
      {children}
    </span>
  );
};

export default Badge;
