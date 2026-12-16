"use client";

/** Lien vers la connexion qui ramène ici ensuite. */
export function loginHref() {
  return `/connexion?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
}
