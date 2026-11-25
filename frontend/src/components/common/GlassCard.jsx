/**
 * Card surface used across the admin. (Name kept for compatibility — it is now a calm,
 * solid card: white / dark stone with a hairline border, no blur.)
 */
const GlassCard = ({
  children,
  title,
  description,
  variant = "standard",
  className = "",
  hoverable = false,
  onClick
}) => {
  const baseClasses = "bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors duration-150";

  const variantClasses = {
    standard: "rounded-xl shadow-sm",
    elevated: "rounded-xl shadow-md",
    compact: "rounded-lg shadow-sm",
    dark: "rounded-xl shadow-sm"
  };

  const hoverClasses = hoverable ? "hover:border-brand-300 dark:hover:border-brand-400/50 cursor-pointer" : "";

  const finalClasses = `${baseClasses} ${variantClasses[variant] || variantClasses.standard} ${hoverClasses} ${className}`;
  // Pages that pass their own padding (e.g. "p-4 sm:p-6") get no default inner padding or wrapper.
  const hasOwnPadding = /(^|\s)([a-z]+:)?p-\d/.test(className);

  return (
    <div className={finalClasses} onClick={onClick}>
      {(title || description) && (
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-700">
          {title && (
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">{title}</h3>
          )}
          {description && (
            <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">{description}</p>
          )}
        </div>
      )}
      {/* With its own padding, the page also controls the layout (e.g. "p-4 flex items-center"), so no wrapper */}
      {hasOwnPadding ? children : <div className="p-5">{children}</div>}
    </div>
  );
};

export default GlassCard;
