// RN-03: Límites de solicitudes pendientes según participación.
export const getPendingRequestLimit = (nivelParticipacion) => nivelParticipacion === "FRECUENTE" ? 5 : 2;

export const getPendingRequestCapacity = (nivelParticipacion, pendientes) => {
  const nivel = nivelParticipacion === "FRECUENTE" ? "FRECUENTE" : "INICIAL";
  const limite = getPendingRequestLimit(nivel);
  return {
    nivelParticipacion: nivel,
    pendientes,
    limite,
    disponibles: Math.max(0, limite - pendientes)
  };
};
