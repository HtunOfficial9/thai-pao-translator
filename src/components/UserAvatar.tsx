import React, { useState, useEffect } from "react";

interface UserAvatarProps {
  photoURL?: string | null;
  displayName?: string | null;
  email?: string | null;
  size?: "xs" | "sm" | "md" | "lg";
  className?: string;
}

export const UserAvatar: React.FC<UserAvatarProps> = ({
  photoURL,
  displayName,
  email,
  size = "md",
  className = "",
}) => {
  const [hasError, setHasError] = useState(false);

  // When photoURL changes, reset the error state to attempt fresh load
  useEffect(() => {
    setHasError(false);
  }, [photoURL]);

  const cleanPhotoURL =
    photoURL && typeof photoURL === "string" && photoURL.trim().startsWith("http")
      ? photoURL.trim()
      : null;

  const initial =
    (displayName || email || "U").trim().charAt(0).toUpperCase() || "U";

  const sizeClasses = {
    xs: "w-5 h-5 text-[10px]",
    sm: "w-8 h-8 text-xs",
    md: "w-10 h-10 text-sm",
    lg: "w-12 h-12 text-base",
  }[size];

  // If there's no photo URL or loading failed, show a beautiful gradient avatar with initial
  if (!cleanPhotoURL || hasError) {
    return (
      <div
        className={`${sizeClasses} rounded-full bg-gradient-to-tr from-emerald-600 via-teal-600 to-emerald-500 text-white font-bold flex items-center justify-center shadow-inner ring-2 ring-emerald-500/30 shrink-0 select-none ${className}`}
        aria-hidden="true"
      >
        <span>{initial}</span>
      </div>
    );
  }

  return (
    <img
      src={cleanPhotoURL}
      alt="" // Left empty so broken image alt text will never display or overflow
      referrerPolicy="no-referrer"
      crossOrigin="anonymous"
      loading="lazy"
      onError={() => setHasError(true)}
      className={`${sizeClasses} rounded-full ring-2 ring-emerald-500/30 object-cover shrink-0 ${className}`}
    />
  );
};
