# Especificación de Seguridad — Dragon Ki Online (Firestore)

## Invariantes de Datos
1. Cada nombre de usuario (`usernameLower`, `^[a-z0-9_]{3,18}$`) pertenece a un único `uid` de Firebase Auth mediante `/usernames/{usernameLower}`.
2. No se almacenan contraseñas ni correos electrónicos reales en Firestore; Firebase Auth gestiona las credenciales.
3. Un documento `/users/{uid}` solo puede crearse si en el mismo lote atómico se crea su reserva `/usernames/{usernameLower}` (`existsAfter`).
4. Un personaje `/users/{uid}/character/main` solo es accesible y modificable por su propietario verificado contra el documento padre `/users/{uid}` (`Master Gate`).
5. Ninguna colección permite `list` público ni lecturas sin autenticación (previene enumeración de usuarios).
6. Campos inmutables (`uid`, `username`, `usernameLower`, `createdAt`) jamás pueden alterarse tras la creación.
7. Todos los timestamps (`createdAt`, `updatedAt`) deben coincidir exactamente con `request.time`.

## "Dirty Dozen" Payloads (deben devolver `PERMISSION_DENIED`)
1. Crear `/usernames/goku` sin autenticación.
2. Crear `/usernames/goku` con `uid` de otro usuario.
3. Sobrescribir `/usernames/goku` existente o ejecutar `update`.
4. Crear `/usernames/goku` con campo sombra (`isAdmin: true`).
5. Crear `/usernames/a` (longitud < 3) o con caracteres inválidos (`goku!`).
6. Ejecutar `list` en `/usernames` o `/users`.
7. Leer `/users/{otherUid}` siendo otro usuario autenticado.
8. Crear `/users/{uid}` sin reserva atómica `/usernames/{usernameLower}`.
9. Actualizar `/users/{uid}` intentando cambiar `username`, `usernameLower`, `uid` o `createdAt`.
10. Actualizar `/users/{uid}` con `updatedAt` falsificado (cliente) en lugar de `request.time`.
11. Crear/actualizar `/users/{uid}/character/otro_id` distinto de `main` o con `race: "dios_invalido"`.
12. Actualizar `/users/{uid}/character/main` con campo extra (`godMode: true`) o `saveData` que no sea mapa / exceda 65 claves.
