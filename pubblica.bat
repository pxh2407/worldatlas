@echo off
cd /d "%~dp0"
git add -A
git commit -m "Aggiornamento World Atlas"
rem Allinea con quanto pubblicato dal web, tenendo i file di questa cartella
git pull --rebase -X theirs
git push
echo.
echo ===== FINE PUBBLICAZIONE =====
pause
