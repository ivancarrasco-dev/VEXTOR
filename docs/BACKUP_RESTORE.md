# Procedimiento de Backup y Restore de Base de Datos - VEXTOR

## 1. Introducción

Este documento describe el procedimiento para generar, almacenar, verificar y restaurar copias de seguridad de la base de datos del proyecto **VEXTOR**.

VEXTOR utiliza PostgreSQL como sistema de gestión de bases de datos y Supabase como proveedor de alojamiento de la base de datos en la nube.

El objetivo de este procedimiento es garantizar la disponibilidad de la información y facilitar su recuperación ante posibles fallos, pérdida de datos o problemas durante el mantenimiento del sistema.

## 2. Objetivos

- Generar copias de seguridad de la base de datos de VEXTOR.
- Conservar una copia de la información en un almacenamiento privado y seguro.
- Verificar que los archivos de respaldo se hayan generado correctamente.
- Comprobar que una copia de seguridad pueda restaurarse en una instancia local de PostgreSQL.
- Documentar los resultados de cada ejecución.

## 3. Alcance del respaldo

El procedimiento contempla la copia de seguridad del esquema `public` de la base de datos PostgreSQL alojada en Supabase.

El respaldo incluye:

- Estructura de las tablas.
- Registros almacenados en las tablas.
- Relaciones y restricciones.
- Índices.
- Secuencias.
- Vistas y otros objetos compatibles incluidos en el esquema.

Entre las entidades del proyecto VEXTOR se encuentran:

- Empresa.
- Usuario.
- Rol.
- Sesión de usuario.
- Vehículo.
- Marca.
- Modelo.
- Documento de vehículo.
- Imagen de vehículo.
- Conductor.
- Ruta.
- Definición de ruta.
- Viaje.
- Asignación de conductor.
- Asignación de vehículo.
- Novedad.
- Mantenimiento.
- Reporte.
- Seguimiento de ruta.
- Historial de ubicación.
- Actividad.
- Notificación.
- Inspección de unidad.

**Nota:** el respaldo del esquema `public` no incluye automáticamente los esquemas administrados de Supabase, como `auth` y `storage`, ni los archivos binarios almacenados en Supabase Storage. Si VEXTOR utiliza estos servicios, deben establecerse procedimientos adicionales para respaldarlos.

## 4. Herramientas utilizadas

| Herramienta | Función |
|---|---|
| PostgreSQL | Sistema de gestión de bases de datos. |
| Supabase | Proveedor de alojamiento de la base de datos. |
| pg_dump | Generación de copias de seguridad. |
| pg_restore | Restauración de copias de seguridad. |
| psql | Consulta y verificación de la base de datos. |
| PowerShell | Ejecución de comandos en Windows. |
| GitHub | Almacenamiento de la documentación del procedimiento. |

Se requiere tener instaladas las herramientas de línea de comandos de PostgreSQL y disponer de acceso a la base de datos de Supabase.

Para comprobar su disponibilidad, ejecutar:

```powershell
pg_dump --version
pg_restore --version
psql --version
```

Si Windows no reconoce estos comandos, se debe instalar PostgreSQL o agregar su carpeta `bin` a la variable de entorno `PATH`.

## 5. Preparación de la conexión

### 5.1. Obtener los datos de conexión

Desde el panel de Supabase, ingresar al proyecto correspondiente y abrir la opción **Connect**.

Para utilizar `pg_dump`, se recomienda seleccionar la conexión directa cuando la red permita IPv6 o utilizar el **Session Pooler**.

No se recomienda utilizar el Transaction Pooler para este procedimiento.

Se necesitan los siguientes datos:

- Host.
- Puerto.
- Nombre de la base de datos.
- Usuario de PostgreSQL.
- Contraseña de acceso.

La contraseña debe mantenerse privada y no debe almacenarse en el repositorio.

### 5.2. Configurar las variables en PowerShell

Definir los datos de conexión:

```powershell
$dbHost = "TU_HOST"
$dbPort = "TU_PUERTO"
$dbName = "postgres"
$dbUser = "TU_USUARIO"

$env:PGSSLMODE = "require"
```

Reemplazar los valores de ejemplo por los datos proporcionados por Supabase.

## 6. Generación de la copia de seguridad

### 6.1. Crear la carpeta de almacenamiento

Se recomienda guardar las copias de seguridad fuera del repositorio del proyecto.

Ejecutar:

```powershell
New-Item -ItemType Directory -Force -Path "$HOME\Respaldos\VEXTOR"
```

### 6.2. Generar el archivo `.dump`

Definir la ubicación y el nombre del archivo:

```powershell
$carpeta = "$HOME\Respaldos\VEXTOR"
$fecha = Get-Date -Format "yyyy-MM-dd_HHmmss"
$archivo = Join-Path $carpeta "vextor_$fecha.dump"
```

Ejecutar el proceso de respaldo:

```powershell
pg_dump `
    -h $dbHost `
    -p $dbPort `
    -U $dbUser `
    -d $dbName `
    -W `
    --format=custom `
    --compress=6 `
    --no-owner `
    --no-acl `
    --schema=public `
    -f $archivo
```

El parámetro `-W` solicita la contraseña de PostgreSQL durante la ejecución.

### 6.3. Comprobar la generación del archivo

Después de ejecutar el comando, comprobar el resultado:

```powershell
if ($LASTEXITCODE -eq 0) {
    Write-Host "RESPALDO GENERADO CORRECTAMENTE"

    Get-Item $archivo |
        Select-Object Name, Length, LastWriteTime
}
else {
    Write-Host "ERROR AL GENERAR EL RESPALDO"
}
```

El archivo generado tendrá un nombre similar a:

```text
vextor_2026-12-05_073000.dump
```

La fecha y hora dependerán del momento de ejecución.

## 7. Verificación del respaldo

Una vez generado el archivo, se debe comprobar que PostgreSQL pueda leer su contenido.

### 7.1. Consultar el contenido del archivo

Ejecutar:

```powershell
pg_restore --list $archivo
```

También se puede mostrar una parte del listado:

```powershell
pg_restore --list $archivo |
    Select-Object -First 20
```

### 7.2. Comprobar que existan datos respaldados

Ejecutar:

```powershell
pg_restore --list $archivo |
    Select-String "TABLE DATA"
```

Este comando permite identificar las entradas correspondientes a los datos de las tablas.

La verificación del listado no sustituye una prueba real de restauración.

## 8. Restauración de la copia de seguridad

Para comprobar que el respaldo sea utilizable, se recomienda restaurarlo en una base de datos local de pruebas.

Esta operación no debe realizarse sobre la base de datos de producción.

### 8.1. Crear la base de datos local

En PostgreSQL local, ejecutar:

```powershell
createdb `
    -h localhost `
    -p 5432 `
    -U postgres `
    -W `
    vextor_prueba_respaldo
```

La base de datos de pruebas debe estar vacía antes de iniciar la restauración.

### 8.2. Restaurar el archivo `.dump`

Ejecutar:

```powershell
pg_restore `
    -h localhost `
    -p 5432 `
    -U postgres `
    -d vextor_prueba_respaldo `
    -W `
    --no-owner `
    --no-acl `
    --exit-on-error `
    --single-transaction `
    $archivo
```

El proceso cargará la estructura y los datos respaldados en la base de datos local.

Si ocurre un error, se debe revisar el mensaje presentado por PostgreSQL antes de considerar exitosa la restauración.

## 9. Verificación de la restauración

### 9.1. Consultar las tablas restauradas

Ejecutar:

```powershell
psql -X `
    -h localhost `
    -p 5432 `
    -U postgres `
    -d vextor_prueba_respaldo `
    -W `
    -c "SELECT table_name FROM information_schema.tables WHERE table_schema = 'public' AND table_type = 'BASE TABLE' ORDER BY table_name;"
```

El resultado debe mostrar las tablas recuperadas del esquema `public`.

### 9.2. Consultar la cantidad de registros

Para comprobar los registros de las tablas, ejecutar:

```powershell
$consulta = @'
DO $$
DECLARE
    tabla RECORD;
    total BIGINT;
BEGIN
    FOR tabla IN
        SELECT tablename
        FROM pg_tables
        WHERE schemaname = 'public'
        ORDER BY tablename
    LOOP
        EXECUTE format(
            'SELECT COUNT(*) FROM public.%I',
            tabla.tablename
        ) INTO total;

        RAISE NOTICE 'Tabla %: % registros',
            tabla.tablename, total;
    END LOOP;
END $$;
'@

psql -X `
    -h localhost `
    -p 5432 `
    -U postgres `
    -d vextor_prueba_respaldo `
    -W `
    -v ON_ERROR_STOP=1 `
    -c $consulta
```

El resultado permitirá observar cuántos registros contiene cada tabla restaurada.

Se recomienda comparar los resultados con los datos de origen, teniendo en cuenta que la base de datos de producción puede recibir cambios mientras se realiza el procedimiento.

## 10. Almacenamiento y seguridad

Las copias de seguridad pueden contener información sensible del proyecto, como datos de usuarios, empresas, vehículos y registros operativos.

Por esta razón:

- Los archivos `.dump` deben almacenarse en una ubicación privada.
- No se deben subir copias de seguridad con información real al repositorio público.
- No se deben publicar contraseñas ni cadenas de conexión.
- Se recomienda conservar más de una copia de seguridad.
- Se recomienda restringir el acceso a los archivos.
- Se deben realizar pruebas periódicas de restauración.

La rama `backup` del repositorio puede contener la documentación y las evidencias del procedimiento, pero no debe utilizarse para almacenar los archivos reales de respaldo.

## 11. Registro de ejecución

Cada ejecución del procedimiento debe documentarse mediante el siguiente registro.

| Campo | Resultado |
|---|---|
| Proyecto | VEXTOR |
| Motor de base de datos | PostgreSQL |
| Proveedor | Supabase |
| Esquema respaldado | public |
| Herramienta de respaldo | pg_dump |
| Herramienta de restauración | pg_restore |
| Herramienta de consulta | psql |
| Formato | Custom (.dump) |
| Almacenamiento | Carpeta privada local |
| Base de pruebas | vextor_prueba_respaldo |
| Fecha de ejecución | Pendiente |
| Nombre del archivo | Pendiente |
| Tamaño del archivo | Pendiente |
| Verificación del archivo | Pendiente |
| Restauración | Pendiente |
| Verificación de registros | Pendiente |
| Resultado final | Pendiente |

Los resultados deben actualizarse únicamente después de realizar cada prueba.

## 12. Evidencias del procedimiento

Se recomienda conservar capturas de pantalla que permitan demostrar la ejecución de cada etapa:

1. Instalación y disponibilidad de las herramientas PostgreSQL.
2. Configuración de los datos de conexión.
3. Generación del archivo `.dump`.
4. Comprobación del archivo generado.
5. Listado del contenido del respaldo.
6. Creación de la base de datos local de pruebas.
7. Restauración de la copia de seguridad.
8. Consulta de las tablas restauradas.
9. Verificación de la cantidad de registros.

Las evidencias pueden almacenarse en una carpeta privada o en una ubicación autorizada para la documentación del proyecto, evitando publicar información confidencial.

## 13. Conclusión

El procedimiento de Backup y Restore permite establecer un mecanismo de protección y recuperación de la información de VEXTOR.

Mediante las herramientas de PostgreSQL y el almacenamiento de las copias de seguridad en una ubicación privada, se busca garantizar que la información pueda recuperarse ante posibles incidentes.

La restauración en una base de datos local permite comprobar la integridad y disponibilidad del respaldo antes de considerarlo válido.

**Estado del procedimiento:** Pendiente de ejecución y validación de las pruebas correspondientes.