@echo off
echo Mengekspor database MySQL...

:: Memeriksa apakah file .env ada
if not exist ".env" (
    echo File .env tidak ditemukan. Menggunakan nilai default...
    set DB_NAME=sampahkita_db
    set DB_USER=root
    set DB_PASSWORD=your_mysql_password
    set DB_HOST=localhost
    set DB_PORT=3306
) else (
    :: Membaca variabel dari file .env
    echo Membaca konfigurasi dari file .env...
    for /f "tokens=1,* delims==" %%a in (.env) do (
        if "%%a"=="DB_NAME" set DB_NAME=%%b
        if "%%a"=="DB_USER" set DB_USER=%%b
        if "%%a"=="DB_PASSWORD" set DB_PASSWORD=%%b
        if "%%a"=="DB_HOST" set DB_HOST=%%b
        if "%%a"=="DB_PORT" set DB_PORT=%%b
    )
)

:: Membuat direktori untuk ekspor jika belum ada
if not exist "database-exports" mkdir database-exports

:: Memastikan nilai variabel tidak kosong
if "%DB_NAME%"=="" set DB_NAME=sampahkita_db
if "%DB_USER%"=="" set DB_USER=root
if "%DB_HOST%"=="" set DB_HOST=localhost
if "%DB_PORT%"=="" set DB_PORT=3306

:: Membuat nama file dengan timestamp
set timestamp=%date:~-4%-%date:~3,2%-%date:~0,2%_%time:~0,2%-%time:~3,2%-%time:~6,2%
set timestamp=%timestamp: =0%
set filename=database-exports\%DB_NAME%-%timestamp%.sql

echo Mengekspor database %DB_NAME% ke %filename%...

:: Menjalankan perintah ekspor menggunakan path Laragon
set MYSQL_PATH=C:\laragon\bin\mysql\mysql-8.0.30-winx64\bin

:: Perintah ekspor dengan password
if not "%DB_PASSWORD%"=="" (
    "%MYSQL_PATH%\mysqldump" --host=%DB_HOST% --port=%DB_PORT% --user=%DB_USER% --password=%DB_PASSWORD% %DB_NAME% > %filename%
) else (
    "%MYSQL_PATH%\mysqldump" --host=%DB_HOST% --port=%DB_PORT% --user=%DB_USER% %DB_NAME% > %filename%
)

if %ERRORLEVEL% EQU 0 (
    echo Database berhasil diekspor ke %filename%
    echo File ekspor berisi tabel: User, Jadwal, Laporan
    echo.
    echo Anda dapat mengimpor file ini ke server MySQL lain dengan perintah:
    echo mysql -u [username] -p [database_name] ^< "%filename%"
) else (
    echo Terjadi kesalahan saat mengekspor database.
)

pause