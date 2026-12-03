# Decisiones del proyecto

## Problema que resuelve

EventFlow facilita el ciclo de un evento: el organizador publica y administra eventos, el asistente encuentra uno y obtiene una entrada digital, y el personal de acceso valida el QR. Después de que el evento ocurre y la entrada se utiliza, el asistente puede dejar una valoración.

## Estado local y datos compartidos

- **Compartidos en Supabase:** cuentas y roles de Supabase Auth; eventos, inscripciones/entradas, estado de check-in y valoraciones en PostgreSQL. Las políticas RLS aplican los permisos por usuario y rol.
- **Locales en React:** estado temporal de formularios, filtros, selección de estrellas, paginación y contador de ingresos de la sesión actual.
- **Caché del dispositivo:** `useOfflineQuery` conserva en `localStorage` la lista consultada de eventos y las entradas del usuario, separadas por usuario. El caché es una copia de lectura y puede estar desactualizado; Supabase es la fuente compartida.

## Sincronización

La aplicación no implementa una cola de cambios pendientes ni sincronización en segundo plano. Las pantallas consultan Supabase al cargarse, al solicitar **Actualizar** y cuando `useOfflineQuery` detecta que vuelve la conexión. Una respuesta exitosa actualiza el caché local.

Las operaciones que modifican datos requieren conexión. Crear, editar o eliminar eventos, inscribirse, registrar el check-in y guardar valoraciones no se encolan para enviar más tarde.

## Comportamiento sin conexión

- Las listas y entradas que ya se guardaron en el dispositivo pueden mostrarse con un aviso de datos posiblemente desactualizados.
- El QR de una entrada guardada se puede consultar, pero el staff no puede validar entradas sin conexión.
- No se permite guardar cambios de eventos, nuevas inscripciones ni valoraciones sin conexión.
- Si no existe caché para la consulta solicitada, la pantalla muestra su estado de error/ausencia de datos e invita a reintentar.

El service worker precachea los recursos estáticos del build. No almacena ni sincroniza automáticamente respuestas de Supabase.

## Conflictos y regla de resolución

### Conflicto principal: dos validaciones de la misma entrada

Dos dispositivos o pestañas del staff pueden intentar validar el mismo QR casi al mismo tiempo.

**Regla: gana la primera validación que llega a la base de datos.** La función `check_in_ticket` solo actualiza la entrada si su estado todavía es `not_used`, en una única operación `UPDATE`. La primera recibe `ok`; la segunda ya no encuentra la entrada disponible y recibe `already_used`, con la hora del primer ingreso.

La regla se aplica en el servidor y no depende de lo que muestre cada pantalla. Por eso el check-in exige conexión.

### Otros casos

- **Inscripción duplicada:** una restricción única por evento y usuario impide dos entradas.
- **Ediciones simultáneas de un evento:** no se detectan; queda la última escritura.
- **Cambios sin conexión:** no se encolan, así que no hay nada que fusionar al reconectar.

## Límites de consulta

Las listas generales de eventos y las entradas de un asistente solicitan como máximo 100 elementos por consulta. La tabla de participantes del organizador usa páginas de 50 filas. El resumen de inscritos y de asistentes que ingresaron se calcula con conteos exactos independientes de la página visible, para que cambiar de página o filtrar no altere las cifras generales.
