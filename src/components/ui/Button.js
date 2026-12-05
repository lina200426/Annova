import Link from "next/link";

export default function Button({
  children,
  href,
  variant = "primary",
  type = "button",
  onClick,
  disabled = false,
}) {
  const baseClass = "btn";

  const variantClass =
    variant === "outline" ? "btn-outline" : "btn-primary";

  const className = `${baseClass} ${variantClass}`;

  // Si le bouton contient un lien
  if (href) {
    return (
      <Link
        href={disabled ? "#" : href}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : undefined}
        onClick={disabled ? (event) => event.preventDefault() : undefined}
        className={`${className} ${disabled ? "opacity-50 cursor-not-allowed pointer-events-none" : ""}`}
      >
        {children}
      </Link>
    );
  }

  // Si le bouton exécute une action
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${className} ${disabled ? "opacity-50 cursor-not-allowed" : ""}`}
    >
      {children}
    </button>
  );
}
