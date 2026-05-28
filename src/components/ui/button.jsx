export function Button({
    className = "",
    variant = "default",
    disabled = false,
    onClick,
    children,
    type = "button",
  }) {
    const base =
      "px-4 py-2 font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed";
  
    const styles =
      variant === "outline"
        ? "border border-slate-300 bg-white text-slate-900 hover:bg-slate-100"
        : "bg-slate-900 text-white hover:bg-slate-700";
  
    return (
      <button
        type={type}
        disabled={disabled}
        onClick={onClick}
        className={`${base} ${styles} ${className}`}
      >
        {children}
      </button>
    );
  }